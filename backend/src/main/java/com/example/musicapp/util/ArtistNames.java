package com.example.musicapp.util;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

// Despărțirea câmpului „artist" al unei piese în nume separate.
// Aceleași reguli ca în frontend (artists.ts): "A, B", "A & B", "A x B", "A feat B", "A ft. B", "A featuring B"
public final class ArtistNames {

    private static final Pattern SPLIT = Pattern.compile(
            "\\s*(?:,|&|\\s+x\\s+|\\s+feat\\.?\\s+|\\s+ft\\.?\\s+|\\s+featuring\\s+)\\s*",
            Pattern.CASE_INSENSITIVE);

    private static final Pattern SPACES = Pattern.compile("\\s+");

    // Titlul începe cu artiștii: "Denis Ramniceanu x youngrrr - Piesa" (cratimă urmată de spațiu,
    // ca "Jay-Z" să nu fie tăiat)
    private static final Pattern TITLE_PREFIX = Pattern.compile("^(.+?)\\s*[-–—]\\s+");

    // Titlul are invitați: "Piesa ft. youngrrr", "Piesa (feat. A & B)"
    private static final Pattern TITLE_FEAT = Pattern.compile(
            "(?:^|[\\s(\\[])(?:feat\\.?|ft\\.?|featuring)\\s+([^)\\]|–—-]+)",
            Pattern.CASE_INSENSITIVE);

    private ArtistNames() {
    }

    public static List<String> split(String text) {
        if (text == null || text.isBlank()) return List.of();
        Map<String, String> seen = new LinkedHashMap<>();
        for (String part : SPLIT.split(text.trim())) {
            String name = SPACES.matcher(part.trim()).replaceAll(" ");
            if (!name.isEmpty()) {
                seen.putIfAbsent(key(name), name);
            }
        }
        return new ArrayList<>(seen.values());
    }

    // Toți artiștii unei piese: cei din câmpul „artist" plus cei scriși în titlu.
    // Din începutul titlului ("A x B - Piesa") îi luăm doar dacă măcar unul e deja în câmpul „artist"
    // (sau câmpul e gol), ca un titlu ca "Colaj - Live" să nu creeze artistul „Colaj".
    // Invitații marcați cu ft./feat. îi luăm mereu.
    public static List<String> ofTrack(String artist, String title) {
        Map<String, String> seen = new LinkedHashMap<>();
        for (String n : split(artist)) seen.putIfAbsent(key(n), n);

        if (title != null && !title.isBlank()) {
            Matcher m = TITLE_PREFIX.matcher(title.trim());
            if (m.find()) {
                List<String> prefix = split(m.group(1));
                boolean linked = seen.isEmpty() || prefix.stream().anyMatch(p -> seen.containsKey(key(p)));
                if (linked) {
                    for (String p : prefix) seen.putIfAbsent(key(p), p);
                }
            }
            Matcher f = TITLE_FEAT.matcher(title);
            while (f.find()) {
                for (String p : split(f.group(1))) seen.putIfAbsent(key(p), p);
            }
        }
        return new ArrayList<>(seen.values());
    }

    // Cheia după care recunoaștem același artist: litere mici, fără spații în plus ("RAVA" = "rava")
    public static String key(String name) {
        if (name == null) return "";
        return SPACES.matcher(name.trim()).replaceAll(" ").toLowerCase(Locale.ROOT);
    }
}