package com.example.musicapp.storage;

import org.springframework.core.io.Resource;

import java.io.IOException;
import java.nio.file.Path;

/**
 * Locul unde stau MP3-urile și coperțile.
 * Pe laptop: folderul "uploads". Online: Cloudflare R2.
 * <p>
 * "key" e numele fișierului, de ex. "abc.mp3" sau "covers/abc.jpg".
 */
public interface FileStorage {

    // Salvează un fișier de pe disc (folosit pentru MP3-uri)
    void save(String key, Path source, String contentType) throws IOException;

    // Salvează bytes (folosit pentru coperți)
    void save(String key, byte[] data, String contentType) throws IOException;

    // Citește fișierul; întoarce null dacă nu există
    Resource load(String key);

    // Un link direct către fișier (R2), sau null dacă fișierul trebuie trimis prin backend (local)
    String directUrl(String key);

    // Șterge fișierul (fără eroare dacă nu există)
    void delete(String key);
}