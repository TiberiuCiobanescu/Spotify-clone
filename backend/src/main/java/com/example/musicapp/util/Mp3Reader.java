package com.example.musicapp.util;

import com.mpatric.mp3agic.ID3v1;
import com.mpatric.mp3agic.ID3v2;
import com.mpatric.mp3agic.Mp3File;

import java.nio.file.Path;

// Citește durata și etichetele (titlu, artist, poza de copertă) dintr-un fișier MP3
public final class Mp3Reader {

    public record Info(String title, String artist, Integer durationSeconds, byte[] cover, String coverMime) {
        public static Info empty() {
            return new Info(null, null, null, null, null);
        }
    }

    private Mp3Reader() {
    }

    public static Info read(Path file) {
        try {
            Mp3File mp3 = new Mp3File(file.toString());

            long length = mp3.getLengthInSeconds();
            Integer duration = length > 0 ? (int) length : null;

            String title = null;
            String artist = null;
            byte[] cover = null;
            String mime = null;

            if (mp3.hasId3v2Tag()) {
                ID3v2 tag = mp3.getId3v2Tag();
                title = clean(tag.getTitle());
                artist = clean(tag.getArtist());
                cover = tag.getAlbumImage();
                mime = tag.getAlbumImageMimeType();
            }
            if (mp3.hasId3v1Tag()) {
                ID3v1 tag = mp3.getId3v1Tag();
                if (title == null) title = clean(tag.getTitle());
                if (artist == null) artist = clean(tag.getArtist());
            }
            return new Info(title, artist, duration, cover, mime);
        } catch (Exception e) {
            // fișier fără etichete sau format neobișnuit: continuăm fără informații
            return Info.empty();
        }
    }

    private static String clean(String s) {
        if (s == null) return null;
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }
}