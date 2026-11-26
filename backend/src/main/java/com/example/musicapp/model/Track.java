package com.example.musicapp.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "tracks")
@Getter
@Setter
@NoArgsConstructor
public class Track {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    private String title;

    private String artist;

    private Integer durationSeconds;

    private String filePath;

    private String coverPath;

    private String owner;

    // true = o văd toți; false = doar proprietarul.
    // "default true": piesele care există deja în baza de date devin publice, ca până acum.
    @Column(name = "is_public", nullable = false, columnDefinition = "boolean not null default true")
    private Boolean isPublic = true;

    // Nu se salvează în tabelul tracks: se calculează la fiecare cerere,
    // în funcție de utilizatorul care o face (vezi TrackLike).
    @Transient
    private Boolean liked = false;
}