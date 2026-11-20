package com.example.musicapp.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(
        name = "track_likes",
        uniqueConstraints = @UniqueConstraint(columnNames = {"username", "trackId"})
)
@Getter
@Setter
@NoArgsConstructor
public class TrackLike {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String username;

    private Long trackId;

    public TrackLike(String username, Long trackId) {
        this.username = username;
        this.trackId = trackId;
    }
}