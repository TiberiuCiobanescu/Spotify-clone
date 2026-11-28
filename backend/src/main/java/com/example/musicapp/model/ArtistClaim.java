package com.example.musicapp.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

// O cerere de revendicare a unei pagini de artist, aprobată sau respinsă de administrator
@Entity
@Table(name = "artist_claims")
@Getter
@Setter
@NoArgsConstructor
public class ArtistClaim {

    public enum Status {PENDING, APPROVED, REJECTED}

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "artist_key", nullable = false)
    private String artistKey;

    @Column(nullable = false)
    private String artistName;

    @Column(nullable = false)
    private String username;

    // ce scrie cel care cere, ca administratorul să poată verifica (ex. link spre Instagram)
    @Column(length = 500)
    private String message;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status = Status.PENDING;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    private Instant decidedAt;
}