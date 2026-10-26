package com.example.musicapp.repository;

import com.example.musicapp.model.Playlist;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface PlaylistRepository extends JpaRepository<Playlist, Long> {

    // Când ștergi o piesă, o scoatem mai întâi din toate playlisturile
    @Modifying
    @Transactional
    @Query(value = "DELETE FROM playlist_tracks WHERE track_id = :trackId", nativeQuery = true)
    void removeTrackFromAll(@Param("trackId") Long trackId);
}