package com.example.musicapp;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Paginile de artist, prin HTTP, ca frontendul: revendicare, aprobare de către administrator,
// cine are voie să editeze, „Populare" și artiștii citiți din titlu.
// Contul „admin_test" e administrator doar în aceste teste.
@SpringBootTest(properties = "app.admin.usernames=admin_test")
class ArtistApiTest {

    private static final String ADMIN = "admin_test";
    private static final String PAROLA = "parola-de-test-123";

    @Autowired
    private WebApplicationContext context;

    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(springSecurity())
                .build();
    }

    // ---------- Ajutoare ----------

    // Un nume unic la fiecare test, ca testele să nu se încurce între ele
    private static String unic(String nume) {
        return nume + UUID.randomUUID().toString().substring(0, 6);
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }

    private static String json(String username) {
        return """
                {"username": "%s", "password": "%s"}
                """.formatted(username, PAROLA);
    }

    // Creează un cont și întoarce tokenul primit
    private String inregistreaza(String username) throws Exception {
        String response = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(username)))
                .andExpect(status().is2xxSuccessful())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(response, "$.token");
    }

    // Tokenul administratorului: contul se creează o singură dată, apoi doar ne logăm
    private String tokenAdmin() throws Exception {
        var login = mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(ADMIN)))
                .andReturn().getResponse();
        if (login.getStatus() == 200) {
            return JsonPath.read(login.getContentAsString(), "$.token");
        }
        return inregistreaza(ADMIN);
    }

    // Creează o piesă publică (fără fișier audio) și întoarce id-ul ei
    private long creeazaPiesa(String token, String titlu, String artist) throws Exception {
        String body = """
                {"title": "%s", "artist": "%s", "isPublic": true}
                """.formatted(titlu, artist);
        String response = mvc.perform(post("/api/tracks")
                        .header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        Number id = JsonPath.read(response, "$.id");
        return id.longValue();
    }

    private void revendica(String token, String artist, int statusAsteptat) throws Exception {
        mvc.perform(post("/api/artists/claim")
                        .header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name": "%s", "message": "Sunt eu, uite Instagramul meu"}
                                """.formatted(artist)))
                .andExpect(status().is(statusAsteptat));
    }

    // Id-ul cererii în așteptare pentru un artist, din lista văzută de administrator
    private long idCerere(String tokenAdmin, String artist) throws Exception {
        String response = mvc.perform(get("/api/artists/claims").header("Authorization", bearer(tokenAdmin)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        List<Number> ids = JsonPath.read(response, "$[?(@.artistName == '%s')].id".formatted(artist));
        assertFalse(ids.isEmpty(), "cererea pentru " + artist + " ar trebui să fie în listă");
        return ids.get(0).longValue();
    }

    // Id-ul profilului de artist, așa cum îl vede utilizatorul cu tokenul dat
    private long idArtist(String token, String artist) throws Exception {
        String response = mvc.perform(get("/api/artists/profile").param("name", artist)
                        .header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        Number id = JsonPath.read(response, "$.id");
        return id.longValue();
    }

    private void schimbaDescrierea(String token, long idArtist, String bio, int statusAsteptat) throws Exception {
        mvc.perform(put("/api/artists/" + idArtist + "/bio")
                        .header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bio\": \"%s\"}".formatted(bio)))
                .andExpect(status().is(statusAsteptat));
    }

    // ---------- Pagina artistului ----------

    @Test
    @DisplayName("Un artist care nu apare în nicio piesă nu are pagină (404)")
    void artistInexistent() throws Exception {
        String token = inregistreaza(unic("ana"));
        mvc.perform(get("/api/artists/profile").param("name", unic("nimeni"))
                        .header("Authorization", bearer(token)))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("Pagina artistului se găsește indiferent de literele mari și mici")
    void literelMariNuConteaza() throws Exception {
        String token = inregistreaza(unic("ana"));
        String artist = unic("artist");
        creeazaPiesa(token, "Piesa 1", artist.toUpperCase());

        mvc.perform(get("/api/artists/profile").param("name", artist)
                        .header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.trackCount").value(1))
                .andExpect(jsonPath("$.verified").value(false))
                .andExpect(jsonPath("$.canEdit").value(false))
                .andExpect(jsonPath("$.claimable").value(true));
    }

    @Test
    @DisplayName("Un invitat scris în titlu (A x B - Piesa) are și el pagină")
    void artistulDinTitlu() throws Exception {
        String token = inregistreaza(unic("ana"));
        String a = unic("artista");
        String b = unic("artistb");
        creeazaPiesa(token, a + " x " + b + " - Piesa", a);

        mvc.perform(get("/api/artists/profile").param("name", b)
                        .header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.trackCount").value(1));
    }

    // ---------- Revendicare și aprobare ----------

    @Test
    @DisplayName("Revendicare aprobată: insignă, iar doar artistul (și adminul) editează pagina")
    void revendicareAprobata() throws Exception {
        String tokenAna = inregistreaza(unic("ana"));
        String tokenBogdan = inregistreaza(unic("bogdan"));
        String admin = tokenAdmin();
        String artist = unic("artist");
        creeazaPiesa(tokenAna, "Piesa", artist);

        // Bogdan spune că el e artistul; cererea așteaptă
        revendica(tokenBogdan, artist, 200);
        mvc.perform(get("/api/artists/profile").param("name", artist)
                        .header("Authorization", bearer(tokenBogdan)))
                .andExpect(jsonPath("$.claimStatus").value("PENDING"))
                .andExpect(jsonPath("$.canEdit").value(false));

        // Administratorul aprobă
        long cerere = idCerere(admin, artist);
        mvc.perform(post("/api/artists/claims/" + cerere + "/approve").header("Authorization", bearer(admin)))
                .andExpect(status().isNoContent());

        // Acum pagina e a lui Bogdan
        mvc.perform(get("/api/artists/profile").param("name", artist)
                        .header("Authorization", bearer(tokenBogdan)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verified").value(true))
                .andExpect(jsonPath("$.canEdit").value(true))
                .andExpect(jsonPath("$.claimable").value(false))
                .andExpect(jsonPath("$.claimStatus").value("APPROVED"));

        long id = idArtist(tokenBogdan, artist);
        schimbaDescrierea(tokenBogdan, id, "Salut, sunt eu", 200);
        schimbaDescrierea(tokenAna, id, "Nu e pagina mea", 403);
        schimbaDescrierea(admin, id, "Corectat de admin", 200);

        // o pagină deja revendicată nu mai poate fi cerută de altcineva
        revendica(tokenAna, artist, 409);
    }

    @Test
    @DisplayName("Revendicare respinsă: nu primești drept de editare")
    void revendicareRespinsa() throws Exception {
        String tokenAna = inregistreaza(unic("ana"));
        String tokenBogdan = inregistreaza(unic("bogdan"));
        String admin = tokenAdmin();
        String artist = unic("artist");
        creeazaPiesa(tokenAna, "Piesa", artist);

        revendica(tokenBogdan, artist, 200);
        long cerere = idCerere(admin, artist);
        mvc.perform(post("/api/artists/claims/" + cerere + "/reject").header("Authorization", bearer(admin)))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/artists/profile").param("name", artist)
                        .header("Authorization", bearer(tokenBogdan)))
                .andExpect(jsonPath("$.claimStatus").value("REJECTED"))
                .andExpect(jsonPath("$.canEdit").value(false))
                .andExpect(jsonPath("$.verified").value(false));

        // după respingere poate trimite o cerere nouă
        revendica(tokenBogdan, artist, 200);
    }

    @Test
    @DisplayName("Cereri greșite: a doua cerere la rând (409) și un artist inexistent (404)")
    void cereriGresite() throws Exception {
        String tokenAna = inregistreaza(unic("ana"));
        String artist = unic("artist");
        creeazaPiesa(tokenAna, "Piesa", artist);

        revendica(tokenAna, artist, 200);
        revendica(tokenAna, artist, 409);
        revendica(tokenAna, unic("nimeni"), 404);
    }

    @Test
    @DisplayName("Doar administratorul vede și decide cererile (403 pentru ceilalți)")
    void doarAdminulDecide() throws Exception {
        String tokenAna = inregistreaza(unic("ana"));
        String tokenBogdan = inregistreaza(unic("bogdan"));
        String admin = tokenAdmin();
        String artist = unic("artist");
        creeazaPiesa(tokenAna, "Piesa", artist);
        revendica(tokenBogdan, artist, 200);
        long cerere = idCerere(admin, artist);

        mvc.perform(get("/api/artists/claims").header("Authorization", bearer(tokenAna)))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/artists/claims/" + cerere + "/approve").header("Authorization", bearer(tokenAna)))
                .andExpect(status().isForbidden());
        // Bogdan nu își poate aproba singur cererea
        mvc.perform(post("/api/artists/claims/" + cerere + "/approve").header("Authorization", bearer(tokenBogdan)))
                .andExpect(status().isForbidden());
    }

    // ---------- Administratorul și piesele altora ----------

    @Test
    @DisplayName("Adminul corectează titlul piesei altcuiva, dar nu o poate șterge sau ascunde")
    void adminulEditeazaDarNuSterge() throws Exception {
        String ana = unic("ana");
        String tokenAna = inregistreaza(ana);
        String admin = tokenAdmin();
        long id = creeazaPiesa(tokenAna, "Titlu gresit", "Ana");

        mvc.perform(get("/api/tracks/permissions").header("Authorization", bearer(admin)))
                .andExpect(jsonPath("$.admin").value(true));
        mvc.perform(get("/api/tracks/permissions").header("Authorization", bearer(tokenAna)))
                .andExpect(jsonPath("$.admin").value(false));

        mvc.perform(put("/api/tracks/" + id)
                        .header("Authorization", bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\": \"Titlu corect\", \"artist\": \"Ana\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Titlu corect"))
                .andExpect(jsonPath("$.owner").value(ana)); // piesa rămâne a Anei

        mvc.perform(delete("/api/tracks/" + id).header("Authorization", bearer(admin)))
                .andExpect(status().isForbidden());
        mvc.perform(put("/api/tracks/" + id + "/visibility?public=false").header("Authorization", bearer(admin)))
                .andExpect(status().isForbidden());
    }

    // ---------- Populare ----------

    @Test
    @DisplayName("„Populare” numără ascultările tuturor și le pune pe primul loc pe cele mai ascultate")
    void populare() throws Exception {
        String tokenAna = inregistreaza(unic("ana"));
        String tokenBogdan = inregistreaza(unic("bogdan"));
        String artist = unic("artist");
        long hit = creeazaPiesa(tokenAna, "Hitul", artist);
        long alta = creeazaPiesa(tokenAna, "Alta", artist);

        // hitul e ascultat de 3 ori (de doi oameni), cealaltă o dată
        for (String token : List.of(tokenAna, tokenBogdan, tokenBogdan)) {
            mvc.perform(post("/api/history/" + hit).header("Authorization", bearer(token)))
                    .andExpect(status().is2xxSuccessful());
        }
        mvc.perform(post("/api/history/" + alta).header("Authorization", bearer(tokenAna)))
                .andExpect(status().is2xxSuccessful());

        String response = mvc.perform(get("/api/artists/popular").param("name", artist)
                        .header("Authorization", bearer(tokenBogdan)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        Number primul = JsonPath.read(response, "$[0].trackId");
        Number ascultari = JsonPath.read(response, "$[0].plays");
        Number totalPiese = JsonPath.read(response, "$.length()");
        assertEquals(hit, primul.longValue());
        assertEquals(3, ascultari.intValue());
        assertEquals(2, totalPiese.intValue());
    }
}