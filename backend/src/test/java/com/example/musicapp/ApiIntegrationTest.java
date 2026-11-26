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

import java.util.UUID;

import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Pornește toată aplicația (cu baza de date de test din memorie) și o folosește prin HTTP,
// exact cum o folosește frontendul: cont nou, token, piese, permisiuni.
@SpringBootTest
class ApiIntegrationTest {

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

    // Creează un cont și întoarce tokenul primit
    private String inregistreaza(String username) throws Exception {
        String body = """
                {"username": "%s", "password": "parola-de-test-123"}
                """.formatted(username);
        String response = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().is2xxSuccessful())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(response, "$.token");
    }

    // Creează o piesă (fără fișier audio) și întoarce id-ul ei
    private long creeazaPiesa(String token, String titlu, boolean publica) throws Exception {
        String body = """
                {"title": "%s", "artist": "Artist de test", "isPublic": %s}
                """.formatted(titlu, publica);
        String response = mvc.perform(post("/api/tracks")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        Number id = JsonPath.read(response, "$.id");
        return id.longValue();
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }

    // ---------- Autentificare ----------

    @Test
    @DisplayName("Fără token, API-ul răspunde 401")
    void faraTokenPrimesti401() throws Exception {
        mvc.perform(get("/api/tracks"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Cu un token invalid, API-ul răspunde 401")
    void tokenInvalidPrimesti401() throws Exception {
        mvc.perform(get("/api/tracks").header("Authorization", "Bearer nu-e-un-token-bun"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("După înregistrare, tokenul primit deschide lista de piese")
    void inregistrareaDaUnTokenValid() throws Exception {
        String token = inregistreaza(unic("ana"));
        mvc.perform(get("/api/tracks").header("Authorization", bearer(token)))
                .andExpect(status().isOk());
    }

    // ---------- Piese ----------

    @Test
    @DisplayName("Piesa creată primește ca proprietar utilizatorul logat")
    void piesaNouaAreProprietarCorect() throws Exception {
        String ana = unic("ana");
        String token = inregistreaza(ana);
        long id = creeazaPiesa(token, "Piesa Anei", true);

        mvc.perform(get("/api/tracks/" + id).header("Authorization", bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.owner").value(ana))
                .andExpect(jsonPath("$.isPublic").value(true));
    }

    @Test
    @DisplayName("O piesă privată nu apare la alt utilizator")
    void piesaPrivataNuApareLaAltUtilizator() throws Exception {
        String tokenAna = inregistreaza(unic("ana"));
        String tokenBogdan = inregistreaza(unic("bogdan"));
        long id = creeazaPiesa(tokenAna, "Secretul Anei", false);
        String filtru = "$[?(@.id == %d)]".formatted(id);

        // Ana își vede piesa, în listă și separat
        mvc.perform(get("/api/tracks").header("Authorization", bearer(tokenAna)))
                .andExpect(status().isOk())
                .andExpect(jsonPath(filtru).isNotEmpty());
        mvc.perform(get("/api/tracks/" + id).header("Authorization", bearer(tokenAna)))
                .andExpect(status().isOk());

        // Bogdan nu o vede deloc
        mvc.perform(get("/api/tracks").header("Authorization", bearer(tokenBogdan)))
                .andExpect(status().isOk())
                .andExpect(jsonPath(filtru).isEmpty());
        mvc.perform(get("/api/tracks/" + id).header("Authorization", bearer(tokenBogdan)))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("O piesă publică apare și la alți utilizatori")
    void piesaPublicaApareLaToti() throws Exception {
        String tokenAna = inregistreaza(unic("ana"));
        String tokenBogdan = inregistreaza(unic("bogdan"));
        long id = creeazaPiesa(tokenAna, "Hitul Anei", true);

        mvc.perform(get("/api/tracks").header("Authorization", bearer(tokenBogdan)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == %d)]".formatted(id)).isNotEmpty());
    }

    @Test
    @DisplayName("Nimeni nu poate modifica sau șterge piesa altcuiva (403)")
    void nuPotiModificaPiesaAltcuiva() throws Exception {
        String tokenAna = inregistreaza(unic("ana"));
        String tokenBogdan = inregistreaza(unic("bogdan"));
        long id = creeazaPiesa(tokenAna, "Piesa Anei", true);

        mvc.perform(put("/api/tracks/" + id)
                        .header("Authorization", bearer(tokenBogdan))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\": \"Furată\", \"artist\": \"Bogdan\"}"))
                .andExpect(status().isForbidden());

        mvc.perform(put("/api/tracks/" + id + "/visibility?public=false")
                        .header("Authorization", bearer(tokenBogdan)))
                .andExpect(status().isForbidden());

        mvc.perform(delete("/api/tracks/" + id).header("Authorization", bearer(tokenBogdan)))
                .andExpect(status().isForbidden());

        // piesa a rămas neatinsă
        mvc.perform(get("/api/tracks/" + id).header("Authorization", bearer(tokenAna)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Piesa Anei"));
    }

    @Test
    @DisplayName("Proprietarul își poate face piesa privată și apoi din nou publică")
    void proprietarulSchimbaVizibilitatea() throws Exception {
        String tokenAna = inregistreaza(unic("ana"));
        String tokenBogdan = inregistreaza(unic("bogdan"));
        long id = creeazaPiesa(tokenAna, "Piesa Anei", true);

        mvc.perform(put("/api/tracks/" + id + "/visibility?public=false")
                        .header("Authorization", bearer(tokenAna)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isPublic").value(false));
        mvc.perform(get("/api/tracks/" + id).header("Authorization", bearer(tokenBogdan)))
                .andExpect(status().isNotFound());

        mvc.perform(put("/api/tracks/" + id + "/visibility?public=true")
                        .header("Authorization", bearer(tokenAna)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isPublic").value(true));
        mvc.perform(get("/api/tracks/" + id).header("Authorization", bearer(tokenBogdan)))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Editarea titlului nu schimbă vizibilitatea piesei")
    void editareaNuFacePiesaPublica() throws Exception {
        String tokenAna = inregistreaza(unic("ana"));
        long id = creeazaPiesa(tokenAna, "Piesa Anei", false);

        mvc.perform(put("/api/tracks/" + id)
                        .header("Authorization", bearer(tokenAna))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\": \"Titlu nou\", \"artist\": \"Ana\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Titlu nou"))
                .andExpect(jsonPath("$.isPublic").value(false));
    }

    // ---------- Playlisturi ----------

    @Test
    @DisplayName("Playlisturile sunt private: altcineva primește 403")
    void playlistulAltcuivaEsteInterzis() throws Exception {
        String tokenAna = inregistreaza(unic("ana"));
        String tokenBogdan = inregistreaza(unic("bogdan"));

        String response = mvc.perform(post("/api/playlists")
                        .header("Authorization", bearer(tokenAna))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"Playlistul Anei\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        Number id = JsonPath.read(response, "$.id");

        mvc.perform(get("/api/playlists/" + id).header("Authorization", bearer(tokenBogdan)))
                .andExpect(status().isForbidden());
        mvc.perform(delete("/api/playlists/" + id).header("Authorization", bearer(tokenBogdan)))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Proprietarul își poate redenumi playlistul; altcineva primește 403")
    void redenumirePlaylist() throws Exception {
        String tokenAna = inregistreaza(unic("ana"));
        String tokenBogdan = inregistreaza(unic("bogdan"));
        String response = mvc.perform(post("/api/playlists")
                        .header("Authorization", bearer(tokenAna))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"Vechi\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        Number id = JsonPath.read(response, "$.id");

        mvc.perform(put("/api/playlists/" + id)
                        .header("Authorization", bearer(tokenAna))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"  Nou  \"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Nou"));

        mvc.perform(put("/api/playlists/" + id)
                        .header("Authorization", bearer(tokenBogdan))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"Furat\"}"))
                .andExpect(status().isForbidden());

        mvc.perform(put("/api/playlists/" + id)
                        .header("Authorization", bearer(tokenAna))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"   \"}"))
                .andExpect(status().isBadRequest());
    }

    // ---------- Profil ----------

    @Test
    @DisplayName("Schimbarea parolei cere parola actuală corectă")
    void schimbareParolaCuParolaGresita() throws Exception {
        String token = inregistreaza(unic("ana"));
        mvc.perform(put("/api/account/password")
                        .header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\": \"gresita\", \"newPassword\": \"parola-noua-123\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("După schimbarea parolei, merge doar parola nouă")
    void schimbareParolaFunctioneaza() throws Exception {
        String ana = unic("ana");
        String token = inregistreaza(ana);

        mvc.perform(put("/api/account/password")
                        .header("Authorization", bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\": \"parola-de-test-123\", \"newPassword\": \"parola-noua-123\"}"))
                .andExpect(status().isOk());

        mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\": \"%s\", \"password\": \"parola-de-test-123\"}".formatted(ana)))
                .andExpect(status().isUnauthorized());

        mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\": \"%s\", \"password\": \"parola-noua-123\"}".formatted(ana)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());
    }
}