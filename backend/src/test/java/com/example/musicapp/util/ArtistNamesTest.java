package com.example.musicapp.util;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

// Regulile după care recunoaștem artiștii unei piese (din câmpul „artist" și din titlu).
// Teste simple, fără server și fără bază de date.
class ArtistNamesTest {

    // ---------- Cheia: același artist, indiferent cum e scris ----------

    @Test
    void cheiaIgnoraLitereleMariSiSpatiile() {
        assertEquals("idk", ArtistNames.key("IDK"));
        assertEquals("denis ramniceanu", ArtistNames.key("  Denis   Ramniceanu "));
        assertEquals(ArtistNames.key("RAVA"), ArtistNames.key("rava"));
    }

    // ---------- Câmpul „artist" ----------

    @Test
    void despartePrinVirgulaAndXSiFeat() {
        assertEquals(List.of("Youngrrr", "RAVA"), ArtistNames.split("Youngrrr, RAVA"));
        assertEquals(List.of("A", "B"), ArtistNames.split("A & B"));
        assertEquals(List.of("A", "B"), ArtistNames.split("A x B"));
        assertEquals(List.of("A", "B"), ArtistNames.split("A X B"));
        assertEquals(List.of("A", "B", "C"), ArtistNames.split("A feat. B ft C"));
    }

    @Test
    void nuTaieNumeleCareContinLiteraX() {
        // „x" desparte doar când e cuvânt separat
        assertEquals(List.of("Xzibit"), ArtistNames.split("Xzibit"));
        assertEquals(List.of("Max Korzh"), ArtistNames.split("Max Korzh"));
    }

    @Test
    void scoateDublurileSiSemneleDeLaConturi() {
        assertEquals(List.of("IDK"), ArtistNames.split("IDK, idk"));
        assertEquals(List.of("youngrrr"), ArtistNames.split("_youngrrr"));
        assertEquals(List.of("youngrrr"), ArtistNames.split("@youngrrr"));
    }

    @Test
    void textGolInseamnaNiciunArtist() {
        assertEquals(List.of(), ArtistNames.split(null));
        assertEquals(List.of(), ArtistNames.split("   "));
    }

    // ---------- Artiștii din titlu ----------

    @Test
    void artistiiDinInceputulTitlului() {
        assertEquals(List.of("Denis Ramniceanu", "youngrrr"),
                ArtistNames.ofTrack("Denis Ramniceanu", "Denis Ramniceanu x youngrrr - Ochii lumii"));
    }

    @Test
    void cratimaLipitaDupaMaiMultiArtisti() {
        assertEquals(List.of("Denis Ramniceanu", "youngrrr"),
                ArtistNames.ofTrack("Denis Ramniceanu", "Denis Ramniceanu x youngrrr-VIS EXP3"));
    }

    @Test
    void maiMultiArtistiInTitluChiarDacaArtistulEAltul() {
        assertEquals(List.of("Denis Ramniceanu", "Andrew Barabancea", "youngrrr"),
                ArtistNames.ofTrack("Denis Ramniceanu", "Andrew Barabancea X _youngrrr - Piesa"));
    }

    @Test
    void invitatiiCuFeatDinTitlu() {
        assertEquals(List.of("JenniferLopezVEVO", "Pitbull"),
                ArtistNames.ofTrack("JenniferLopezVEVO", "Jennifer Lopez - On The Floor ft. Pitbull"));
        assertEquals(List.of("Jay-Z", "A", "B"),
                ArtistNames.ofTrack("Jay-Z", "Jay-Z - Song (feat. A & B)"));
    }

    @Test
    void unSingurNumeInFataCratimeiNuDevineArtist() {
        // „Colaj - Live" nu trebuie să creeze artistul „Colaj"
        assertEquals(List.of("Denis Ramniceanu"), ArtistNames.ofTrack("Denis Ramniceanu", "Colaj - Live"));
    }

    @Test
    void numeleCuCratimaRamanIntregi() {
        assertEquals(List.of("Jay-Z"), ArtistNames.ofTrack("Jay-Z", "Jay-Z-Song"));
    }

    @Test
    void faraArtistLuamNumeleDinTitlu() {
        assertEquals(List.of("Ana"), ArtistNames.ofTrack(null, "Ana - Piesa"));
    }

    @Test
    void titlulFaraArtistiNuSchimbaNimic() {
        assertEquals(List.of("Youngrrr", "RAVA"), ArtistNames.ofTrack("Youngrrr, RAVA", "XXX"));
        assertEquals(List.of("Youngrrr", "RAVA"), ArtistNames.ofTrack("Youngrrr, RAVA", null));
    }
}