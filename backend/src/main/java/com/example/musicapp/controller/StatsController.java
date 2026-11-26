package com.example.musicapp.controller;

import com.example.musicapp.model.PlayHistory;
import com.example.musicapp.model.Track;
import com.example.musicapp.model.TrackLike;
import com.example.musicapp.repository.PlayHistoryRepository;
import com.example.musicapp.repository.TrackLikeRepository;
import com.example.musicapp.repository.TrackRepository;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/stats")
public class StatsController {

    // Aceleași reguli ca în frontend (artists.ts): "A, B", "A & B", "A x B", "A feat B"
    private static final Pattern ARTIST_SPLIT = Pattern.compile(
            "\\s*(?:,|&|\\s+x\\s+|\\s+feat\\.?\\s+|\\s+ft\\.?\\s+|\\s+featuring\\s+)\\s*",
            Pattern.CASE_INSENSITIVE);

    private static final int TOP = 10;

    public record TopTrack(Track track, long plays) {
    }

    public record TopArtist(String name, long plays) {
    }

    public record DayCount(String date, long plays) {
    }

    public record Stats(int days, long plays, long minutes, int distinctTracks, int distinctArtists,
                        List<TopTrack> topTracks, List<TopArtist> topArtists, List<DayCount> perDay) {
    }

    private final PlayHistoryRepository historyRepository;
    private final TrackRepository trackRepository;
    private final TrackLikeRepository trackLikeRepository;

    public StatsController(PlayHistoryRepository historyRepository,
                           TrackRepository trackRepository,
                           TrackLikeRepository trackLikeRepository) {
        this.historyRepository = historyRepository;
        this.trackRepository = trackRepository;
        this.trackLikeRepository = trackLikeRepository;
    }

    // days = 7 sau 30 pentru o perioadă, 0 pentru tot timpul
    @GetMapping
    public Stats stats(@RequestParam(defaultValue = "30") int days, Authentication auth) {
        String user = auth.getName();
        int period = Math.max(0, Math.min(days, 3650));
        ZoneId zone = ZoneId.systemDefault();
        LocalDate today = LocalDate.now(zone);

        List<PlayHistory> history;
        if (period > 0) {
            // de la începutul zilei de acum (period - 1) zile, ca "7 zile" să însemne exact 7 zile din calendar
            Instant since = today.minusDays(period - 1).atStartOfDay(zone).toInstant();
            history = historyRepository.findByUsernameAndPlayedAtAfter(user, since);
        } else {
            history = historyRepository.findByUsername(user);
        }

        Set<Long> ids = history.stream().map(PlayHistory::getTrackId).collect(Collectors.toSet());
        Map<Long, Track> byId = trackRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Track::getId, Function.identity()));

        // Piesele șterse între timp nu se mai numără
        List<PlayHistory> plays = history.stream()
                .filter(h -> byId.containsKey(h.getTrackId()))
                .filter(h -> TrackController.canSee(byId.get(h.getTrackId()), auth))
                .toList();
        long seconds = 0;
        Map<Long, Long> playsByTrack = new HashMap<>();
        Map<String, String> artistNames = new HashMap<>(); // cheie cu litere mici -> numele afișat
        Map<String, Long> playsByArtist = new HashMap<>();

        for (PlayHistory h : plays) {
            Track t = byId.get(h.getTrackId());
            Number duration = t.getDurationSeconds();
            if (duration != null) {
                seconds += duration.longValue();
            }
            playsByTrack.merge(t.getId(), 1L, Long::sum);
            for (String name : splitArtists(t.getArtist())) {
                String key = name.toLowerCase(Locale.ROOT);
                artistNames.putIfAbsent(key, name);
                playsByArtist.merge(key, 1L, Long::sum);
            }
        }

        Set<Long> likedIds = trackLikeRepository.findByUsername(user).stream()
                .map(TrackLike::getTrackId)
                .collect(Collectors.toSet());

        List<TopTrack> topTracks = playsByTrack.entrySet().stream()
                .sorted(Map.Entry.<Long, Long>comparingByValue().reversed()
                        .thenComparing(e -> byId.get(e.getKey()).getTitle(), String.CASE_INSENSITIVE_ORDER))
                .limit(TOP)
                .map(e -> {
                    Track t = byId.get(e.getKey());
                    t.setLiked(likedIds.contains(t.getId()));
                    return new TopTrack(t, e.getValue());
                })
                .toList();

        List<TopArtist> topArtists = playsByArtist.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed()
                        .thenComparing(Map.Entry::getKey))
                .limit(TOP)
                .map(e -> new TopArtist(artistNames.get(e.getKey()), e.getValue()))
                .toList();

        // Activitatea pe zile, doar pentru perioadele scurte
        List<DayCount> perDay = new ArrayList<>();
        if (period > 0 && period <= 31) {
            Map<LocalDate, Long> byDay = plays.stream()
                    .collect(Collectors.groupingBy(
                            h -> LocalDate.ofInstant(h.getPlayedAt(), zone),
                            Collectors.counting()));
            for (int i = period - 1; i >= 0; i--) {
                LocalDate d = today.minusDays(i);
                perDay.add(new DayCount(d.toString(), byDay.getOrDefault(d, 0L)));
            }
        }

        return new Stats(
                period,
                plays.size(),
                Math.round(seconds / 60.0),
                playsByTrack.size(),
                playsByArtist.size(),
                topTracks,
                topArtists,
                perDay);
    }

    private static List<String> splitArtists(String text) {
        if (text == null || text.isBlank()) return List.of();
        Map<String, String> seen = new LinkedHashMap<>();
        for (String part : ARTIST_SPLIT.split(text.trim())) {
            String name = part.trim();
            if (!name.isEmpty()) {
                seen.putIfAbsent(name.toLowerCase(Locale.ROOT), name);
            }
        }
        return new ArrayList<>(seen.values());
    }
}