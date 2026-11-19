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

    // Boolean (cu B mare): piesele vechi au NULL în coloana nouă, iar NULL înseamnă "neapreciată"
    private Boolean liked = false;

    // Username-ul celui care a încărcat piesa; doar el o poate edita sau șterge
    private String owner;
}