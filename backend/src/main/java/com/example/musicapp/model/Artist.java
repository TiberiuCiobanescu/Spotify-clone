package com.example.musicapp.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

// Profilul unui artist: poză, fundal, descriere și contul care îl administrează (după aprobare)
@Entity
@Table(name = "artists")
@Getter
@Setter
@NoArgsConstructor
public class Artist {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // numele cu litere mici, unic (vezi ArtistNames.key)
    @Column(name = "name_key", unique = true, nullable = false)
    private String nameKey;

    // numele așa cum se afișează
    @Column(nullable = false)
    private String name;

    private String photoPath;

    private String bannerPath;

    // ce parte din banner se vede, de sus (0) până jos (100); null = mijlocul
    private Integer bannerPosition;

    @Column(length = 1000)
    private String bio;

    // contul care administrează pagina (null = nerevendicată)
    private String ownerUsername;

    @Column(nullable = false, columnDefinition = "boolean not null default false")
    private boolean verified = false;

    // se schimbă la fiecare modificare, ca browserul să încarce poza nouă
    @Column(nullable = false)
    private Instant updatedAt = Instant.now();
}