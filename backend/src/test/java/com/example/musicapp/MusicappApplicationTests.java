package com.example.musicapp;

import com.example.musicapp.model.Playlist;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
class MusicappApplicationTests {

    @Test
    void contextLoads() {
    }

    public static interface PlaylistRepository extends JpaRepository<Playlist, Long> {
        @Modifying
        @Transactional
        @Query(value = "DELETE FROM playlist_tracks WHERE track_id= :trackID", nativeQuery = true)
        void removeTrackFromAll(@Param("trackID") Long trackID);
    }
}
