package com.example.musicapp.repository;

import com.example.musicapp.model.TrackLike;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface TrackLikeRepository extends JpaRepository<TrackLike, Long> {

    List<TrackLike> findByUsername(String username);

    boolean existsByUsernameAndTrackId(String username, Long trackId);

    @Transactional
    void deleteByUsernameAndTrackId(String username, Long trackId);

    @Transactional
    void deleteByTrackId(Long trackId);
}