package com.example.musicapp.controller;

import com.example.musicapp.model.Track;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

// Regula: o piesă publică o vede oricine, una privată doar proprietarul ei
class TrackVisibilityTest {

    private static Track track(String owner, Boolean isPublic) {
        Track t = new Track();
        t.setId(1L);
        t.setTitle("Piesă de test");
        t.setOwner(owner);
        t.setIsPublic(isPublic);
        return t;
    }

    private static Authentication logatCa(String username) {
        return new UsernamePasswordAuthenticationToken(username, null, List.of());
    }

    @Test
    @DisplayName("O piesă publică o vede oricine, chiar și fără cont")
    void piesaPublicaEsteVizibilaTuturor() {
        Track t = track("ana", true);
        assertTrue(TrackController.canSee(t, logatCa("ana")));
        assertTrue(TrackController.canSee(t, logatCa("bogdan")));
        assertTrue(TrackController.canSee(t, null));
    }

    @Test
    @DisplayName("O piesă privată o vede doar proprietarul")
    void piesaPrivataODoarProprietarul() {
        Track t = track("ana", false);
        assertTrue(TrackController.canSee(t, logatCa("ana")));
        assertFalse(TrackController.canSee(t, logatCa("bogdan")));
        assertFalse(TrackController.canSee(t, null));
    }

    @Test
    @DisplayName("Piesele vechi, fără valoare salvată, rămân publice")
    void piesaFaraValoareEstePublica() {
        Track t = track("ana", null);
        assertTrue(TrackController.canSee(t, logatCa("bogdan")));
    }

    @Test
    @DisplayName("O piesă privată fără proprietar nu o vede nimeni")
    void piesaPrivataFaraProprietar() {
        Track t = track(null, false);
        assertFalse(TrackController.canSee(t, logatCa("ana")));
        assertFalse(TrackController.canSee(t, null));
    }
}