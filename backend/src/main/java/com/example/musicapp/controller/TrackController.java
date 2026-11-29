package com.example.musicapp.controller;

import org.springframework.data.domain.Sort;
import com.example.musicapp.config.AdminService;
import com.example.musicapp.model.Track;
import com.example.musicapp.model.TrackLike;
import com.example.musicapp.repository.PlaylistRepository;
import com.example.musicapp.repository.TrackLikeRepository;
import com.example.musicapp.repository.TrackRepository;
import com.example.musicapp.storage.FileStorage;
import com.example.musicapp.util.Mp3Reader;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/tracks")
public class TrackController {
    private final TrackRepository trackRepository;
    private final PlaylistRepository playlistRepository;
    private final TrackLikeRepository trackLikeRepository;
    private final FileStorage storage;
    private final AdminService adminService;

    public TrackController(TrackRepository trackRepository,
                           PlaylistRepository playlistRepository,
                           TrackLikeRepository trackLikeRepository,
                           FileStorage storage,
                           AdminService adminService) {
        this.trackRepository = trackRepository;
        this.playlistRepository = playlistRepository;
        this.trackLikeRepository = trackLikeRepository;
        this.storage = storage;
        this.adminService = adminService;
    }

    // ---------- Ajutoare ----------

    private static final ResponseEntity<Track> FORBIDDEN = ResponseEntity.status(HttpStatus.FORBIDDEN).build();

    // Doar cel care a postat piesa o poate modifica
    private static boolean isOwner(Track track, Authentication auth) {
        return auth != null && track.getOwner() != null && track.getOwner().equals(auth.getName());
    }

    // Titlul, artistul și coperta: le poate schimba cel care a postat piesa sau administratorul
    // (ca să poată corecta nume scrise greșit). Ștergerea și vizibilitatea rămân doar ale proprietarului.
    private boolean canEditInfo(Track track, Authentication auth) {
        return isOwner(track, auth) || adminService.isAdmin(auth);
    }

    // O piesă publică o vede oricine; una privată doar proprietarul ei
    public static boolean canSee(Track track, Authentication auth) {
        return !Boolean.FALSE.equals(track.getIsPublic()) || isOwner(track, auth);
    }

    // Completează câmpul "liked" după like-urile utilizatorului curent
    private Track mark(Track track, Authentication auth) {
        track.setLiked(trackLikeRepository.existsByUsernameAndTrackId(auth.getName(), track.getId()));
        return track;
    }

    private List<Track> markAll(List<Track> tracks, Authentication auth) {
        Set<Long> likedIds = trackLikeRepository.findByUsername(auth.getName()).stream()
                .map(TrackLike::getTrackId)
                .collect(Collectors.toSet());
        tracks.forEach(t -> t.setLiked(likedIds.contains(t.getId())));
        return tracks;
    }

    // Coperțile stau în subfolderul "covers"; MP3-urile direct în rădăcină
    private static String coverKey(String filename) {
        return "covers/" + filename;
    }

    // Trimite un fișier: online (R2) redirecționează browserul direct la el,
    // local îl trimite backendul, ca până acum
    private ResponseEntity<Resource> serve(String key, MediaType type, CacheControl cache) {
        String url = storage.directUrl(key);
        if (url != null) {
            // Linkul e valabil o oră; browserul îl poate refolosi ~50 de minute
            return ResponseEntity.status(HttpStatus.FOUND)
                    .location(URI.create(url))
                    .cacheControl(CacheControl.maxAge(Duration.ofMinutes(50)).cachePrivate())
                    .build();
        }
        Resource resource = storage.load(key);
        if (resource == null) {
            return ResponseEntity.notFound().build();
        }
        ResponseEntity.BodyBuilder ok = ResponseEntity.ok().contentType(type);
        if (cache != null) {
            ok.cacheControl(cache);
        }
        return ok.body(resource);
    }

    // ---------- Citire ----------

    // GET /api/tracks/permissions → { "admin": true } pentru administrator
    // (site-ul arată atunci creionul de editare la toate piesele)
    @GetMapping("/permissions")
    public Map<String, Boolean> permissions(Authentication auth) {
        return Map.of("admin", adminService.isAdmin(auth));
    }

    @GetMapping
    public List<Track> getAll(Authentication auth) {
        List<Track> visible = trackRepository.findAll(Sort.by("id")).stream()
                .filter(t -> canSee(t, auth))
                .collect(Collectors.toList());
        return markAll(visible, auth);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Track> getById(@PathVariable Long id, Authentication auth) {
        Track track = trackRepository.findById(id).orElse(null);
        if (track == null || !canSee(track, auth)) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(mark(track, auth));
    }

    // ---------- Creare și modificare ----------

    @PostMapping
    public Track create(@Valid @RequestBody Track track, Authentication auth) {
        track.setId(null);
        track.setOwner(auth.getName());
        if (track.getIsPublic() == null) {
            track.setIsPublic(true);
        }
        return mark(trackRepository.save(track), auth);
    }

    // Schimbă titlul și artistul (vizibilitatea are endpoint-ul ei, mai jos)
    @PutMapping("/{id}")
    public ResponseEntity<Track> update(@PathVariable Long id, @RequestBody Track data, Authentication auth) {
        Track track = trackRepository.findById(id).orElse(null);
        if (track == null) {
            return ResponseEntity.notFound().build();
        }
        if (!canEditInfo(track, auth)) {
            return FORBIDDEN;
        }
        String title = data.getTitle() == null ? "" : data.getTitle().trim();
        if (title.isEmpty()) {
            return ResponseEntity.badRequest().build();
        }
        track.setTitle(title);
        track.setArtist(data.getArtist() == null ? null : data.getArtist().trim());
        return ResponseEntity.ok(mark(trackRepository.save(track), auth));
    }

    // Publică sau privată: PUT /api/tracks/5/visibility?public=false
    @PutMapping("/{id}/visibility")
    public ResponseEntity<Track> setVisibility(@PathVariable Long id, @RequestParam("public") boolean isPublic,
                                               Authentication auth) {
        Track track = trackRepository.findById(id).orElse(null);
        if (track == null) {
            return ResponseEntity.notFound().build();
        }
        if (!isOwner(track, auth)) {
            return FORBIDDEN;
        }
        track.setIsPublic(isPublic);
        return ResponseEntity.ok(mark(trackRepository.save(track), auth));
    }

    // ---------- Citirea informațiilor din MP3 ----------

    // Folosit de formular: citește titlul, artistul și durata înainte să creezi piesa
    @PostMapping("/analyze")
    public ResponseEntity<Map<String, Object>> analyze(@RequestParam("file") MultipartFile file) throws IOException {
        if (file.isEmpty()) {
            return ResponseEntity.badRequest().build();
        }
        Path tmp = Files.createTempFile("analyze-", ".mp3");
        try {
            Files.copy(file.getInputStream(), tmp, StandardCopyOption.REPLACE_EXISTING);
            Mp3Reader.Info info = Mp3Reader.read(tmp);

            Map<String, Object> body = new HashMap<>();
            body.put("title", info.title());
            body.put("artist", info.artist());
            body.put("durationSeconds", info.durationSeconds());
            body.put("hasCover", info.cover() != null && info.cover().length > 0);
            return ResponseEntity.ok(body);
        } finally {
            Files.deleteIfExists(tmp);
        }
    }

    // O singură dată, pentru piesele deja încărcate: completează durata și coperta din MP3
    @GetMapping("/refresh-metadata")
    public Map<String, Integer> refreshMetadata() {
        int updated = 0;
        for (Track track : trackRepository.findAll()) {
            if (track.getFilePath() == null) continue;
            if (track.getDurationSeconds() != null && track.getCoverPath() != null) continue;

            Resource resource = storage.load(track.getFilePath());
            if (resource == null) continue;

            Path tmp = null;
            try {
                tmp = Files.createTempFile("refresh-", ".mp3");
                try (InputStream in = resource.getInputStream()) {
                    Files.copy(in, tmp, StandardCopyOption.REPLACE_EXISTING);
                }
                Mp3Reader.Info info = Mp3Reader.read(tmp);
                boolean changed = false;

                if (track.getDurationSeconds() == null && info.durationSeconds() != null) {
                    track.setDurationSeconds(info.durationSeconds());
                    changed = true;
                }
                if (track.getCoverPath() == null) {
                    String cover = saveEmbeddedCover(info.cover(), info.coverMime());
                    if (cover != null) {
                        track.setCoverPath(cover);
                        changed = true;
                    }
                }
                if (changed) {
                    trackRepository.save(track);
                    updated++;
                }
            } catch (IOException e) {
                e.printStackTrace();
            } finally {
                if (tmp != null) {
                    try {
                        Files.deleteIfExists(tmp);
                    } catch (IOException ignored) {
                    }
                }
            }
        }
        return Map.of("updated", updated);
    }

    // ---------- Fișierul audio ----------

    @PostMapping("/{id}/upload")
    public ResponseEntity<Track> upload(@PathVariable Long id, @RequestParam("file") MultipartFile file,
                                        Authentication auth) throws IOException {
        Track track = trackRepository.findById(id).orElse(null);
        if (track == null) {
            return ResponseEntity.notFound().build();
        }
        if (!isOwner(track, auth)) {
            return FORBIDDEN;
        }
        if (file.isEmpty()) {
            return ResponseEntity.badRequest().build();
        }

        // Îl punem întâi într-un fișier temporar, ca să putem citi etichetele MP3
        Path tmp = Files.createTempFile("upload-", ".mp3");
        try {
            Files.copy(file.getInputStream(), tmp, StandardCopyOption.REPLACE_EXISTING);
            Mp3Reader.Info info = Mp3Reader.read(tmp);

            String filename = UUID.randomUUID() + ".mp3";
            storage.save(filename, tmp, "audio/mpeg");

            String oldFile = track.getFilePath();
            track.setFilePath(filename);

            // Completăm automat ce lipsește, din etichetele MP3-ului
            if (track.getDurationSeconds() == null && info.durationSeconds() != null) {
                track.setDurationSeconds(info.durationSeconds());
            }
            if (track.getCoverPath() == null) {
                String cover = saveEmbeddedCover(info.cover(), info.coverMime());
                if (cover != null) {
                    track.setCoverPath(cover);
                }
            }
            Track saved = trackRepository.save(track);

            // Dacă piesa avea deja un MP3, îl ștergem pe cel vechi
            if (oldFile != null && !oldFile.equals(filename)) {
                storage.delete(oldFile);
            }
            return ResponseEntity.ok(mark(saved, auth));
        } finally {
            Files.deleteIfExists(tmp);
        }
    }

    // Public pentru piesele publice; o piesă privată cere tokenul proprietarului (?token=...)
    @GetMapping("/{id}/stream")
    public ResponseEntity<Resource> stream(@PathVariable Long id, Authentication auth) {
        Track track = trackRepository.findById(id).orElse(null);
        if (track == null || track.getFilePath() == null || !canSee(track, auth)) {
            return ResponseEntity.notFound().build();
        }
        return serve(track.getFilePath(), MediaType.parseMediaType("audio/mpeg"), null);
    }

    // ---------- Coperta piesei ----------

    @PostMapping("/{id}/cover")
    public ResponseEntity<Track> uploadCover(@PathVariable Long id, @RequestParam("file") MultipartFile file,
                                             Authentication auth) throws IOException {
        Track track = trackRepository.findById(id).orElse(null);
        if (track == null) {
            return ResponseEntity.notFound().build();
        }
        if (!canEditInfo(track, auth)) {
            return FORBIDDEN;
        }
        String ext = coverExtension(file.getContentType());
        if (file.isEmpty() || ext == null) {
            return ResponseEntity.badRequest().build(); // doar jpg, png sau webp
        }

        String filename = UUID.randomUUID() + ext;
        storage.save(coverKey(filename), file.getBytes(), coverMime(filename));

        deleteCoverFile(track); // scoatem coperta veche, dacă exista
        track.setCoverPath(filename);
        return ResponseEntity.ok(mark(trackRepository.save(track), auth));
    }

    @GetMapping("/{id}/cover")
    public ResponseEntity<Resource> cover(@PathVariable Long id, Authentication auth) {
        Track track = trackRepository.findById(id).orElse(null);
        if (track == null || track.getCoverPath() == null || !canSee(track, auth)) {
            return ResponseEntity.notFound().build();
        }
        // Pozele private nu se păstrează în cache-uri comune
        CacheControl cache = Boolean.FALSE.equals(track.getIsPublic())
                ? CacheControl.maxAge(Duration.ofDays(30)).cachePrivate()
                : CacheControl.maxAge(Duration.ofDays(30));
        return serve(coverKey(track.getCoverPath()),
                MediaType.parseMediaType(coverMime(track.getCoverPath())), cache);
    }

    // Salvează poza găsită în MP3 și întoarce numele fișierului (sau null dacă nu e nicio poză)
    private String saveEmbeddedCover(byte[] data, String mime) throws IOException {
        if (data == null || data.length == 0) return null;
        String ext = mime != null && mime.toLowerCase().contains("png") ? ".png" : ".jpg";
        String filename = UUID.randomUUID() + ext;
        storage.save(coverKey(filename), data, coverMime(filename));
        return filename;
    }

    private static String coverExtension(String contentType) {
        if (contentType == null) return null;
        return switch (contentType) {
            case "image/jpeg" -> ".jpg";
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> null;
        };
    }

    private static String coverMime(String filename) {
        if (filename.endsWith(".png")) return "image/png";
        if (filename.endsWith(".webp")) return "image/webp";
        return "image/jpeg";
    }

    private void deleteCoverFile(Track track) {
        if (track.getCoverPath() == null) return;
        storage.delete(coverKey(track.getCoverPath()));
    }

    // ---------- Piese apreciate (pe utilizator) ----------

    @PutMapping("/{id}/like")
    public ResponseEntity<Track> setLiked(@PathVariable Long id, @RequestParam boolean liked,
                                          Authentication auth) {
        Track track = trackRepository.findById(id).orElse(null);
        if (track == null || !canSee(track, auth)) {
            return ResponseEntity.notFound().build();
        }
        String user = auth.getName();
        boolean alreadyLiked = trackLikeRepository.existsByUsernameAndTrackId(user, id);
        if (liked && !alreadyLiked) {
            trackLikeRepository.save(new TrackLike(user, id));
        } else if (!liked && alreadyLiked) {
            trackLikeRepository.deleteByUsernameAndTrackId(user, id);
        }
        track.setLiked(liked);
        return ResponseEntity.ok(track);
    }

    // ---------- Ștergere ----------

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id, Authentication auth) {
        Track track = trackRepository.findById(id).orElse(null);
        if (track == null) {
            return ResponseEntity.notFound().build();
        }
        if (!isOwner(track, auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        // Întâi baza de date: scoatem piesa din playlisturi și like-uri, apoi o ștergem
        playlistRepository.removeTrackFromAll(id);
        trackLikeRepository.deleteByTrackId(id);
        trackRepository.deleteById(id);

        // Abia apoi fișierele
        if (track.getFilePath() != null) {
            storage.delete(track.getFilePath());
        }
        deleteCoverFile(track);

        return ResponseEntity.noContent().build();
    }
}