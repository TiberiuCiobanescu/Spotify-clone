package com.example.musicapp.repository;

import com.example.musicapp.model.ArtistClaim;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ArtistClaimRepository extends JpaRepository<ArtistClaim, Long> {
    List<ArtistClaim> findByStatusOrderByCreatedAtAsc(ArtistClaim.Status status);

    List<ArtistClaim> findByArtistKeyAndStatus(String artistKey, ArtistClaim.Status status);

    Optional<ArtistClaim> findFirstByArtistKeyAndUsernameOrderByCreatedAtDesc(String artistKey, String username);
}