package com.example.musicapp.repository;

import com.example.musicapp.model.Artist;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ArtistRepository extends JpaRepository<Artist, Long> {
    Optional<Artist> findByNameKey(String nameKey);

    List<Artist> findByOwnerUsername(String ownerUsername);
}
