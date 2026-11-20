package com.example.musicapp.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "play_history")
@Getter
@Setter
@NoArgsConstructor
public class PlayHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String username;

    private Long trackId;

    private Instant playedAt;

    public PlayHistory(String username, Long trackId) {
        this.username = username;
        this.trackId = trackId;
        this.playedAt = Instant.now();
    }
}