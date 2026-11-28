package com.example.musicapp.util;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

// Despărțirea câmpului „artist" al unei piese în nume separate.
// Aceleași reguli ca în frontend (artists.ts): "A, B", "A & B", "A x B", "A feat B", "A ft. B", "A featuring B"
public final class ArtistNames {

    private static final Pattern SPLIT = Pattern.compile(
            "\\s*(?:,|&|\\s+x\\s+|\\s+feat\\.?\\s+|\\s+ft\\.?\\s+|\\s+featuring\\s+)\\s*",
            Pattern.CASE_INSENSITIVE);

    private static final Pattern SPACES = Pattern.compile("\\s+");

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

    // Cheia după care recunoaștem același artist: litere mici, fără spații în plus ("RAVA" = "rava")
    public static String key(String name) {
        if (name == null) return "";
        return SPACES.matcher(name.trim()).replaceAll(" ").toLowerCase(Locale.ROOT);
    }
}