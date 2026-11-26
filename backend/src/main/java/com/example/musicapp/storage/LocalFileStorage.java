package com.example.musicapp.storage;

import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;

// Fișierele stau într-un folder de pe disc (implicit "uploads"), exact ca până acum
public class LocalFileStorage implements FileStorage {

    private final Path root;

    public LocalFileStorage(String dir) {
        this.root = Paths.get(dir).toAbsolutePath().normalize();
    }

    // Nu lăsăm un nume de fișier să iasă din folderul "uploads" (de ex. "../ceva")
    private Path resolve(String key) {
        Path path = root.resolve(key).normalize();
        if (!path.startsWith(root)) {
            throw new IllegalArgumentException("Cale invalidă: " + key);
        }
        return path;
    }

    @Override
    public void save(String key, Path source, String contentType) throws IOException {
        Path target = resolve(key);
        Files.createDirectories(target.getParent());
        Files.copy(source, target, StandardCopyOption.REPLACE_EXISTING);
    }

    @Override
    public void save(String key, byte[] data, String contentType) throws IOException {
        Path target = resolve(key);
        Files.createDirectories(target.getParent());
        Files.write(target, data);
    }

    @Override
    public Resource load(String key) {
        Path path = resolve(key);
        return Files.exists(path) ? new FileSystemResource(path) : null;
    }

    @Override
    public String directUrl(String key) {
        return null; // local, fișierul îl trimite backendul
    }

    @Override
    public void delete(String key) {
        try {
            Files.deleteIfExists(resolve(key));
        } catch (IOException e) {
            e.printStackTrace();
        }
    }
}