package com.example.musicapp.controller;

import com.example.musicapp.config.AdminService;
import com.example.musicapp.model.Artist;
import com.example.musicapp.model.ArtistClaim;
import com.example.musicapp.model.Track;
import com.example.musicapp.repository.ArtistClaimRepository;
import com.example.musicapp.repository.ArtistRepository;
import com.example.musicapp.repository.TrackRepository;
import com.example.musicapp.storage.FileStorage;
import com.example.musicapp.util.ArtistNames;
import jakarta.persistence.EntityManager;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.URI;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/artists")
public class ArtistController {

    private static final long MAX_IMAGE_BYTES = 8L * 1024 * 1024; // 8 MB
    private static final int MAX_BIO = 1000;

    private final ArtistRepository artistRepository;
    private final ArtistClaimRepository claimRepository;
    private final TrackRepository trackRepository;
    private final FileStorage storage;
    private final AdminService adminService;
    private final EntityManager entityManager;

    public ArtistController(ArtistRepository artistRepository,
                            ArtistClaimRepository claimRepository,
                            TrackRepository trackRepository,
                            FileStorage storage,
                            AdminService adminService,
                            EntityManager entityManager) {
        this.artistRepository = artistRepository;
        this.claimRepository = claimRepository;
        this.trackRepository = trackRepository;
        this.storage = storage;
        this.adminService = adminService;
        this.entityManager = entityManager;
    }

    // ---------- Ce trimitem frontendului ----------

    // Pagina unui artist. claimStatus: null (nicio cerere), PENDING, REJECTED, APPROVED
    public record ArtistProfile(Long id, String name, String bio, boolean verified,
                                boolean hasPhoto, boolean hasBanner, long version,
                                boolean canEdit, boolean claimable, String claimStatus,
                                int trackCount, int bannerPosition) {
    }

    // Pentru cercurile de pe Acasă: doar artiștii care au poză
    public record ArtistPhoto(Long id, String name, String key, long version) {
    }

    public record ClaimRequest(String name, String message) {
    }

    public record ClaimView(Long id, String artistName, String username, String message, Instant createdAt) {
    }

    public record BioRequest(String bio) {
    }

    public record BannerPositionRequest(Integer position) {
    }

    // O piesă din „Populare": id-ul ei și de câte ori a fost ascultată în perioada aleasă
    public record PopularTrack(Long trackId, long plays) {
    }

    // ---------- Ajutoare ----------

    // Câte piese vizibile pentru tine îl au pe artist (și cu ce nume e scris în ele)
    private record Found(int count, String displayName) {
    }

    private Found findInTracks(String key, Authentication auth) {
        int count = 0;
        String display = null;
        for (Track t : trackRepository.findAll()) {
            if (!TrackController.canSee(t, auth)) continue;
            for (String n : ArtistNames.ofTrack(t.getArtist(), t.getTitle())) {
                if (ArtistNames.key(n).equals(key)) {
                    count++;
                    if (display == null) display = n;
                    break;
                }
            }
        }
        return new Found(count, display);
    }

    private boolean canEdit(Artist a, Authentication auth) {
        return adminService.isAdmin(auth)
                || (auth != null && a.getOwnerUsername() != null && a.getOwnerUsername().equals(auth.getName()));
    }

    private ArtistProfile toProfile(Artist a, String key, String fallbackName, int trackCount, Authentication auth) {
        String claimStatus = null;
        if (auth != null) {
            claimStatus = claimRepository.findFirstByArtistKeyAndUsernameOrderByCreatedAtDesc(key, auth.getName())
                    .map(c -> c.getStatus().name())
                    .orElse(null);
        }
        if (a == null) {
            return new ArtistProfile(null, fallbackName, null, false, false, false, 0,
                    adminService.isAdmin(auth), true, claimStatus, trackCount, 50);
        }
        return new ArtistProfile(a.getId(), a.getName(), a.getBio(), a.isVerified(),
                a.getPhotoPath() != null, a.getBannerPath() != null, a.getUpdatedAt().toEpochMilli(),
                canEdit(a, auth), a.getOwnerUsername() == null, claimStatus, trackCount,
                a.getBannerPosition() == null ? 50 : a.getBannerPosition());
    }

    // Profilul există în baza de date sau îl creăm acum (doar pentru un artist care apare în piese)
    private Artist getOrCreate(String key, String displayName) {
        return artistRepository.findByNameKey(key).orElseGet(() -> {
            Artist a = new Artist();
            a.setNameKey(key);
            a.setName(displayName);
            return artistRepository.save(a);
        });
    }

    private static String imageExtension(String contentType) {
        if (contentType == null) return null;
        return switch (contentType) {
            case "image/jpeg" -> ".jpg";
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> null;
        };
    }

    private static String imageMime(String path) {
        if (path.endsWith(".png")) return "image/png";
        if (path.endsWith(".webp")) return "image/webp";
        return "image/jpeg";
    }

    // ---------- Pagina artistului ----------

    // GET /api/artists/profile?name=RAVA
    @GetMapping("/profile")
    public ResponseEntity<ArtistProfile> profile(@RequestParam String name, Authentication auth) {
        String key = ArtistNames.key(name);
        if (key.isEmpty()) return ResponseEntity.badRequest().build();
        Found found = findInTracks(key, auth);
        Optional<Artist> artist = artistRepository.findByNameKey(key);
        if (artist.isEmpty() && found.count() == 0) return ResponseEntity.notFound().build();
        String display = found.displayName() != null ? found.displayName() : name.trim();
        // administratorul poate edita orice pagină, deci îi creăm profilul ca să aibă un id
        if (artist.isEmpty() && adminService.isAdmin(auth)) {
            artist = Optional.of(getOrCreate(key, display));
        }
        return ResponseEntity.ok(toProfile(artist.orElse(null), key, display, found.count(), auth));
    }

    // ---------- Populare ----------

    // GET /api/artists/popular?name=RAVA&days=30
    // Piesele artistului ascultate de toți utilizatorii în ultimele `days` zile, de la cea mai ascultată.
    // Frontendul arată primele 5 (sau 10) și adună totul pentru „ascultări luna aceasta”.
    @GetMapping("/popular")
    public List<PopularTrack> popular(@RequestParam String name,
                                      @RequestParam(defaultValue = "30") int days,
                                      Authentication auth) {
        String key = ArtistNames.key(name);
        if (key.isEmpty()) return List.of();

        // întâi piesele artistului pe care le poți vedea (cele private ale altora nu apar)
        List<Long> ids = new ArrayList<>();
        for (Track t : trackRepository.findAll()) {
            if (!TrackController.canSee(t, auth)) continue;
            for (String n : ArtistNames.ofTrack(t.getArtist(), t.getTitle())) {
                if (ArtistNames.key(n).equals(key)) {
                    ids.add(t.getId());
                    break;
                }
            }
        }
        if (ids.isEmpty()) return List.of();

        int period = Math.max(1, Math.min(days, 365));
        Instant since = Instant.now().minus(Duration.ofDays(period));

        // apoi numărăm ascultările lor din istoric, direct în baza de date
        List<Object[]> rows = entityManager.createQuery(
                        "select p.trackId, count(p) from PlayHistory p " +
                                "where p.trackId in :ids and p.playedAt >= :since " +
                                "group by p.trackId order by count(p) desc", Object[].class)
                .setParameter("ids", ids)
                .setParameter("since", since)
                .getResultList();

        return rows.stream()
                .map(r -> new PopularTrack((Long) r[0], ((Number) r[1]).longValue()))
                .toList();
    }

    // Toți artiștii cu poză, pentru cercurile de pe Acasă și din căutare
    @GetMapping("/photos")
    public List<ArtistPhoto> photos() {
        return artistRepository.findAll().stream()
                .filter(a -> a.getPhotoPath() != null)
                .map(a -> new ArtistPhoto(a.getId(), a.getName(), a.getNameKey(), a.getUpdatedAt().toEpochMilli()))
                .toList();
    }

    // Pozele sunt publice (le afișează <img>, care nu poate trimite tokenul)
    @GetMapping("/{id}/photo")
    public ResponseEntity<Resource> photo(@PathVariable Long id) {
        return artistRepository.findById(id)
                .filter(a -> a.getPhotoPath() != null)
                .map(a -> serveImage(a.getPhotoPath()))
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/banner")
    public ResponseEntity<Resource> banner(@PathVariable Long id) {
        return artistRepository.findById(id)
                .filter(a -> a.getBannerPath() != null)
                .map(a -> serveImage(a.getBannerPath()))
                .orElse(ResponseEntity.notFound().build());
    }

    private ResponseEntity<Resource> serveImage(String key) {
        String url = storage.directUrl(key);
        if (url != null) {
            return ResponseEntity.status(HttpStatus.FOUND)
                    .location(URI.create(url))
                    // redirecționarea se ține minte doar 5 minute: linkul semnat expiră după o oră,
                    // iar o poză abia urcată trebuie să apară repede și pe telefon
                    .cacheControl(CacheControl.maxAge(Duration.ofMinutes(5)))
                    .build();
        }
        Resource resource = storage.load(key);
        if (resource == null) return ResponseEntity.notFound().build();
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(imageMime(key)))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)))
                .body(resource);
    }

    // ---------- Editare (artistul verificat sau administratorul) ----------

    @PutMapping("/{id}/bio")
    public ResponseEntity<ArtistProfile> updateBio(@PathVariable Long id, @RequestBody BioRequest body,
                                                   Authentication auth) {
        Artist a = artistRepository.findById(id).orElse(null);
        if (a == null) return ResponseEntity.notFound().build();
        if (!canEdit(a, auth)) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        String bio = body.bio() == null ? null : body.bio().trim();
        if (bio != null && bio.length() > MAX_BIO) return ResponseEntity.badRequest().build();
        a.setBio(bio == null || bio.isEmpty() ? null : bio);
        a.setUpdatedAt(Instant.now());
        artistRepository.save(a);
        Found found = findInTracks(a.getNameKey(), auth);
        return ResponseEntity.ok(toProfile(a, a.getNameKey(), a.getName(), found.count(), auth));
    }

    // PUT /api/artists/{id}/banner-position  { "position": 35 }
    // Ce parte din banner se vede: 0 = sus, 50 = mijloc, 100 = jos
    @PutMapping("/{id}/banner-position")
    public ResponseEntity<ArtistProfile> updateBannerPosition(@PathVariable Long id,
                                                              @RequestBody BannerPositionRequest body,
                                                              Authentication auth) {
        Artist a = artistRepository.findById(id).orElse(null);
        if (a == null) return ResponseEntity.notFound().build();
        if (!canEdit(a, auth)) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        if (body.position() == null) return ResponseEntity.badRequest().build();
        a.setBannerPosition(Math.max(0, Math.min(100, body.position())));
        artistRepository.save(a);
        Found found = findInTracks(a.getNameKey(), auth);
        return ResponseEntity.ok(toProfile(a, a.getNameKey(), a.getName(), found.count(), auth));
    }

    // POST /api/artists/{id}/photo sau /banner, cu fișierul în câmpul "file"
    @PostMapping("/{id}/{kind}")
    public ResponseEntity<ArtistProfile> uploadImage(@PathVariable Long id, @PathVariable String kind,
                                                     @RequestParam("file") MultipartFile file,
                                                     Authentication auth) throws IOException {
        boolean isPhoto = "photo".equals(kind);
        if (!isPhoto && !"banner".equals(kind)) return ResponseEntity.notFound().build();

        Artist a = artistRepository.findById(id).orElse(null);
        if (a == null) return ResponseEntity.notFound().build();
        if (!canEdit(a, auth)) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();

        String ext = imageExtension(file.getContentType());
        if (file.isEmpty() || ext == null || file.getSize() > MAX_IMAGE_BYTES) {
            return ResponseEntity.badRequest().build(); // doar jpg, png sau webp, cel mult 8 MB
        }

        String newKey = "artists/" + UUID.randomUUID() + ext;
        storage.save(newKey, file.getBytes(), imageMime(newKey));

        String oldKey = isPhoto ? a.getPhotoPath() : a.getBannerPath();
        if (isPhoto) a.setPhotoPath(newKey);
        else {
            a.setBannerPath(newKey);
            a.setBannerPosition(null); // bannerul nou pornește de la mijloc
        }
        a.setUpdatedAt(Instant.now());
        artistRepository.save(a);
        if (oldKey != null) storage.delete(oldKey);

        Found found = findInTracks(a.getNameKey(), auth);
        return ResponseEntity.ok(toProfile(a, a.getNameKey(), a.getName(), found.count(), auth));
    }

    @DeleteMapping("/{id}/{kind}")
    public ResponseEntity<ArtistProfile> deleteImage(@PathVariable Long id, @PathVariable String kind,
                                                     Authentication auth) {
        boolean isPhoto = "photo".equals(kind);
        if (!isPhoto && !"banner".equals(kind)) return ResponseEntity.notFound().build();
        Artist a = artistRepository.findById(id).orElse(null);
        if (a == null) return ResponseEntity.notFound().build();
        if (!canEdit(a, auth)) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();

        String oldKey = isPhoto ? a.getPhotoPath() : a.getBannerPath();
        if (isPhoto) a.setPhotoPath(null);
        else a.setBannerPath(null);
        a.setUpdatedAt(Instant.now());
        artistRepository.save(a);
        if (oldKey != null) storage.delete(oldKey);

        Found found = findInTracks(a.getNameKey(), auth);
        return ResponseEntity.ok(toProfile(a, a.getNameKey(), a.getName(), found.count(), auth));
    }

    // ---------- Revendicare ----------

    // „Ești acest artist?" → cererea ajunge la administrator
    @PostMapping("/claim")
    public ResponseEntity<Map<String, String>> claim(@RequestBody ClaimRequest body, Authentication auth) {
        String key = ArtistNames.key(body.name());
        if (key.isEmpty()) return ResponseEntity.badRequest().build();

        Found found = findInTracks(key, auth);
        if (found.count() == 0) return ResponseEntity.notFound().build();

        Optional<Artist> existing = artistRepository.findByNameKey(key);
        if (existing.isPresent() && existing.get().getOwnerUsername() != null) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "Pagina acestui artist e deja revendicată."));
        }

        Optional<ArtistClaim> last =
                claimRepository.findFirstByArtistKeyAndUsernameOrderByCreatedAtDesc(key, auth.getName());
        if (last.isPresent() && last.get().getStatus() == ArtistClaim.Status.PENDING) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "Ai trimis deja o cerere. Așteaptă răspunsul."));
        }

        String message = body.message() == null ? "" : body.message().trim();
        if (message.length() > 500) message = message.substring(0, 500);

        ArtistClaim c = new ArtistClaim();
        c.setArtistKey(key);
        c.setArtistName(found.displayName());
        c.setUsername(auth.getName());
        c.setMessage(message.isEmpty() ? null : message);
        claimRepository.save(c);
        return ResponseEntity.ok(Map.of("message", "Cererea a fost trimisă."));
    }

    // ---------- Administrator ----------

    // Cererile care așteaptă; 403 pentru cine nu e administrator (frontendul ascunde atunci secțiunea)
    @GetMapping("/claims")
    public ResponseEntity<List<ClaimView>> pendingClaims(Authentication auth) {
        if (!adminService.isAdmin(auth)) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        List<ClaimView> list = claimRepository.findByStatusOrderByCreatedAtAsc(ArtistClaim.Status.PENDING).stream()
                .map(c -> new ClaimView(c.getId(), c.getArtistName(), c.getUsername(), c.getMessage(), c.getCreatedAt()))
                .toList();
        return ResponseEntity.ok(list);
    }

    @PostMapping("/claims/{id}/approve")
    public ResponseEntity<Void> approve(@PathVariable Long id, Authentication auth) {
        if (!adminService.isAdmin(auth)) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        ArtistClaim c = claimRepository.findById(id).orElse(null);
        if (c == null || c.getStatus() != ArtistClaim.Status.PENDING) return ResponseEntity.notFound().build();

        Artist a = getOrCreate(c.getArtistKey(), c.getArtistName());
        a.setOwnerUsername(c.getUsername());
        a.setVerified(true);
        a.setUpdatedAt(Instant.now());
        artistRepository.save(a);

        Instant now = Instant.now();
        c.setStatus(ArtistClaim.Status.APPROVED);
        c.setDecidedAt(now);
        claimRepository.save(c);

        // celelalte cereri pentru același artist nu mai au sens
        for (ArtistClaim other : claimRepository.findByArtistKeyAndStatus(c.getArtistKey(), ArtistClaim.Status.PENDING)) {
            other.setStatus(ArtistClaim.Status.REJECTED);
            other.setDecidedAt(now);
            claimRepository.save(other);
        }
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/claims/{id}/reject")
    public ResponseEntity<Void> reject(@PathVariable Long id, Authentication auth) {
        if (!adminService.isAdmin(auth)) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        ArtistClaim c = claimRepository.findById(id).orElse(null);
        if (c == null || c.getStatus() != ArtistClaim.Status.PENDING) return ResponseEntity.notFound().build();
        c.setStatus(ArtistClaim.Status.REJECTED);
        c.setDecidedAt(Instant.now());
        claimRepository.save(c);
        return ResponseEntity.noContent().build();
    }

    // Administratorul poate lua înapoi pagina unui artist (de ex. o revendicare greșită)
    @PostMapping("/{id}/unclaim")
    public ResponseEntity<Void> unclaim(@PathVariable Long id, Authentication auth) {
        if (!adminService.isAdmin(auth)) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        Artist a = artistRepository.findById(id).orElse(null);
        if (a == null) return ResponseEntity.notFound().build();
        a.setOwnerUsername(null);
        a.setVerified(false);
        a.setUpdatedAt(Instant.now());
        artistRepository.save(a);
        return ResponseEntity.noContent().build();
    }
}