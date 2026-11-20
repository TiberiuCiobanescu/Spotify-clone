package com.example.musicapp.repository;

import com.example.musicapp.model.PlayHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface PlayHistoryRepository extends JpaRepository<PlayHistory, Long> {

    // Ultimele 100 de ascultări ale unui utilizator, cele mai noi primele
    List<PlayHistory> findTop100ByUsernameOrderByPlayedAtDesc(String username);

    // Folosit când se șterge o piesă
    @Transactional
    void deleteByTrackId(Long trackId);
}