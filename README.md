# Music App

Aplicație web de streaming muzical, inspirată de Spotify, cu conturi de utilizator. Proiect personal, făcut pentru a
învăța dezvoltarea full-stack (Spring Boot + React).

## Funcționalități

### Muzică și bibliotecă

- **Conturi:** înregistrare și autentificare; parolele sunt criptate (BCrypt), sesiunea folosește token JWT
- **Încărcare de piese MP3 cu drag & drop:** tragi unul sau mai multe fișiere; titlul, artistul, durata și coperta se
  citesc automat din etichete; fiecare fișier are bara lui de progres
- **Proprietar:** doar cel care a postat o piesă o poate edita (titlu, artist, copertă) sau șterge
- **Piese apreciate:** like-urile sunt separate pe utilizator
- **Playlisturi private:** fiecare utilizator își vede doar playlisturile lui; coperta e un mozaic din primele 4 coperte
- **Pagină de artist:** click pe numele unui artist; câmpul „artist" se desparte după `,`, `&`, `x`, `feat`
- **Ascultate recent** și **căutare** după titlu sau artist
- **Sortare și filtre:** după data adăugării, titlu, artist sau durată (în ambele sensuri) și „Doar ale mele";
  alegerea se ține minte

### Player

- Pauză, anterioara/următoarea, shuffle, repeat (off / toate / una), volum cu 3 trepte
- **Bară de progres:** la hover arată timpul din dreptul mouse-ului; se poate trage
- **Coadă de redare:** „Adaugă în coadă" pe orice piesă; piesele din coadă cântă primele, apoi playerul continuă din
  listă; în panoul din dreapta se pot reordona prin tragere, scoate sau porni imediat
- **Ecran „Acum cântă" pe tot ecranul:** coperta mare, iar în spate poza piesei, estompată, care plutește
- **Vizualizator audio:** cu Web Audio API se măsoară basul și spectrul în timp real; fundalul și coperta pulsează pe
  loviturile piesei, iar sub butoane un rând de puncte urmează sunetul
- **Taste rapide și Media Session:** tastele media ale tastaturii sau căștilor controlează playerul, iar sistemul de
  operare afișează piesa care cântă

### Statistici

- Ascultări, minute de muzică, piese și artiști diferiți, activitatea pe zile, top piese și top artiști
- Pe ultimele 7 zile, 30 de zile sau tot timpul

### Aspect

- Culoarea paginii se adaptează la coperta piesei care cântă
- **Temă luminoasă / întunecată:** urmează setarea sistemului, iar alegerea manuală se ține minte
- **Layout pentru telefon:** bară de navigare jos, player compact, rânduri cu meniu „⋯" care urcă de jos
- **Skeleton loaders și tranziții** între pagini

## Taste rapide

| Tastă  | Acțiune                      |
|--------|------------------------------|
| Spațiu | Play / pauză                 |
| ← / →  | Înapoi / înainte 5 secunde   |
| ↑ / ↓  | Volum                        |
| M      | Oprește / pornește sunetul   |
| N / P  | Piesa următoare / anterioară |
| Esc    | Închide ecranul „Acum cântă" |

## Tehnologii

| Parte        | Tehnologii                                                                                      |
|--------------|-------------------------------------------------------------------------------------------------|
| Backend      | Java 21, Spring Boot, Spring Security, Spring Data JPA (Hibernate), JWT (jjwt), Lombok, mp3agic |
| Bază de date | PostgreSQL 16 (în Docker)                                                                       |
| Frontend     | React 19, TypeScript, Vite, Web Audio API, Media Session API                                    |
| Planificat   | Aplicație mobilă Flutter                                                                        |

## Structura proiectului

```
backend/                      API-ul Spring Boot
  src/main/java/com/example/musicapp/
    config/                   CorsConfig, SecurityConfig (securitate, CORS, parole)
    controller/               AuthController, TrackController, PlaylistController, HistoryController, StatsController
    model/                    User, Track, TrackLike, Playlist, PlayHistory
    repository/               câte un repository JPA pentru fiecare model
    security/                 JwtService (creare/verificare token), JwtFilter (citește tokenul din cerere)
    util/                     Mp3Reader (citește etichetele MP3)
  src/main/resources/         application.properties
  uploads/                    fișierele încărcate (melodii, coperte în uploads/covers); se creează la prima încărcare
web/                          aplicația React
  src/api.ts                  toate cererile către backend (adaugă tokenul automat; upload cu progres)
  src/artists.ts              despărțirea artiștilor dintr-un text
  src/colors.ts               culoarea dominantă a copertei
  src/audioLevel.ts           nivelul basului și spectrul, de la player către ecranul mare
  src/theme.ts, theme.css     tema luminoasă / întunecată
  src/layout.css, mobile.css  aranjarea pe calculator și pe telefon
  src/components/             Sidebar, MobileNav, TrackList, SortBar, Player, NowPlaying, FullPlayer, StatsPage,
                              AddTrackForm, PlaylistsView, PlaylistMosaic, ArtistPage, RecentRow, ThemeToggle, ...
docker-compose.yml            baza de date PostgreSQL
```

## Modelul de date

| Tabel             | Conținut                                                                        |
|-------------------|---------------------------------------------------------------------------------|
| `users`           | username (unic), parola criptată                                                |
| `tracks`          | titlu, artist, durată, fișier audio, copertă, **owner** (cine a încărcat piesa) |
| `track_likes`     | utilizator + piesă apreciată                                                    |
| `playlists`       | nume, **owner**                                                                 |
| `playlist_tracks` | legătura playlist ↔ piese                                                       |
| `play_history`    | utilizator, piesă, momentul ascultării (folosit și pentru statistici)           |

Tabelele se creează automat la pornire (`spring.jpa.hibernate.ddl-auto=update`).
Câmpul `liked` din JSON-ul unei piese nu e salvat în baza de date: backendul îl calculează la fiecare cerere, după
like-urile utilizatorului care o face. Coada de redare, sortarea și tema sunt păstrate doar în browser.

## Securitate

- Parolele se salvează criptat (BCrypt), niciodată în clar
- API fără sesiune (stateless): fiecare cerere poartă `Authorization: Bearer <token>`; tokenul expiră după 7 zile
- Răspunsuri: `401` fără token valid, `403` dacă încerci să modifici ceva care nu e al tău
- `GET .../stream` și `GET .../cover` sunt publice, deoarece tag-urile `<audio>` și `<img>` din browser nu pot trimite
  antete
- CORS permite doar originea `http://localhost:5173`; playerul cere audio cu `crossOrigin="anonymous"`, ca browserul să
  permită analiza sunetului (Web Audio)
- Parola bazei de date și cheia JWT nu sunt în cod: se citesc din variabile de mediu

## Cum o rulezi local

### Cerințe

Java 21, Node.js, Docker (pe Windows: Docker Desktop, care trebuie să fie pornit înainte de a rula comenzile Docker).

### Ordinea de pornire

1. Docker Desktop
2. Baza de date (`docker compose up -d`)
3. Backendul
4. Frontendul

### 1. Baza de date

Mai întâi pornește **Docker Desktop** și așteaptă până apare „Engine running" în colțul din stânga jos.

PostgreSQL 16 pornește apoi în Docker, din fișierul `docker-compose.yml`. Rulează comenzile din folderul în care se află
acest fișier:

```
docker compose up -d
docker ps
```

`docker ps` trebuie să arate containerul `musicapp-db` pornit.

Configurația din `docker-compose.yml` (doar pentru dezvoltare locală):

| Setare       | Valoare    |
|--------------|------------|
| Bază de date | `musicapp` |
| Utilizator   | `music`    |
| Parolă       | `music123` |
| Port         | `5432`     |

Datele se păstrează într-un volum Docker (`pgdata`), deci rămân după `docker compose down`. Se șterg doar dacă rulezi
`docker compose down -v`.

Parola din `docker-compose.yml` trebuie să fie aceeași cu variabila `DB_PASSWORD` de la pasul următor.

### 2. Backend

Variabile de mediu necesare:

| Variabilă     | Ce este                                                                                                                  |
|---------------|--------------------------------------------------------------------------------------------------------------------------|
| `DB_PASSWORD` | parola bazei de date (local: `music123`, cea din `docker-compose.yml`)                                                   |
| `JWT_SECRET`  | șir aleatoriu de minim 32 de caractere (generează unul și păstrează-l; dacă îl schimbi, toți utilizatorii sunt delogați) |

Generare cheie (Windows, în cmd):

```
powershell -NoProfile -Command "$b=New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)"
```

Pornire din IntelliJ: *Run > Edit Configurations > Application*, cu:

- **Main class:** `com.example.musicapp.MusicappApplication`
- **Module (`-cp`):** `musicapp`, JDK 21
- **Working directory:** folderul `backend` (important: melodiile și pozele se caută în `backend/uploads/`, relativ la
  acest folder; dacă rulezi din alt folder, nu le găsește)
- **Environment variables:** `DB_PASSWORD=...;JWT_SECRET=...`

Backendul pornește pe `http://localhost:8080`. E gata când în consolă apare `Started MusicappApplication`.

### 3. Frontend

```
cd web
npm install
npm run dev
```

Se deschide pe `http://localhost:5173`. Pe Windows, dacă PowerShell blochează `npm`, folosește `npm.cmd run dev` sau
rulează o dată `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser`.

Apoi creezi un cont din pagina de autentificare.

Pentru a vedea varianta de telefon pe calculator: în Chrome, F12, apoi Ctrl+Shift+M și alegi un telefon din listă.

## Probleme frecvente

| Problemă                                                                                 | Cauză și soluție                                                                                                                                                                                                                                 |
|------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `docker compose` dă eroare că nu se poate conecta la Docker                              | Docker Desktop nu e pornit. Deschide-l și așteaptă „Engine running".                                                                                                                                                                             |
| `Port 8080 was already in use`                                                           | Rulează deja o altă instanță a backendului. Oprește toate tab-urile din fereastra Run (pătratul roșu) și pornește una singură.                                                                                                                   |
| Aplicația e deschisă, dar lista de piese e goală sau apare „Nu mă pot conecta la server" | Backendul încă pornește sau nu rulează. Așteaptă `Started MusicappApplication` în consolă, apoi apasă Ctrl+Shift+R în browser.                                                                                                                   |
| `Could not resolve placeholder 'JWT_SECRET'` (sau `DB_PASSWORD`)                         | Variabilele de mediu lipsesc din configurația de rulare. Verifică în *Edit Configurations* că linia e scrisă fără spații: `DB_PASSWORD=...;JWT_SECRET=...`                                                                                       |
| `password authentication failed for user "music"`                                        | `DB_PASSWORD` nu coincide cu parola din `docker-compose.yml`. Dacă ai schimbat parola după prima pornire, volumul păstrează-o pe cea veche: fie revii la parola veche, fie rulezi `docker compose down -v` (șterge datele!) și pornești din nou. |
| Pozele de copertă dau 404 și apar litere în loc; melodiile nu pornesc                    | Backendul nu găsește folderul `uploads`. Trebuie să fie în `backend/uploads/` (cu `covers/` înăuntru), iar *Working directory* din IntelliJ trebuie să fie folderul `backend`. Dacă l-ai mutat, repornește backendul.                            |
| Pozele par în regulă, dar dispar după Ctrl+Shift+R                                       | Înainte se vedeau doar din cache-ul browserului. Cauza reală e cea de mai sus (calea către `uploads`).                                                                                                                                           |
| Muzica nu mai pornește după ce s-a adăugat analiza audio                                 | Backendul trebuie să permită CORS pe `/api/tracks/*/stream` (vezi `CorsConfig`). Ca test, scoate `crossOrigin="anonymous"` din `Player.tsx`; fără el muzica merge, dar fără vizualizatorul audio.                                                 |
| În consolă apare `ERR_CONTENT_LENGTH_MISMATCH` la `/stream`                              | Descărcarea melodiei a fost întreruptă (ai schimbat piesa sau ai repornit backendul cât se încărca). E inofensivă dacă muzica merge.                                                                                                            |
| Ești delogat după ce ai schimbat `JWT_SECRET`                                            | E normal: tokenurile vechi nu mai sunt valide. Te autentifici din nou.                                                                                                                                                                           |
| `npm.ps1 cannot be loaded` (PowerShell)                                                  | Rulează `npm.cmd run dev` sau `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser`.                                                                                                                                                             |
| IntelliJ deschide un fișier `.class` decompilat                                          | Ai deschis un fișier din `target/`. Deschide sursa din `src/main/java` (Ctrl+Shift+N).                                                                                                                                                           |

## API (pe scurt)

| Metodă        | Adresă                                  | Ce face                                              |
|---------------|-----------------------------------------|------------------------------------------------------|
| POST          | `/api/auth/register`, `/api/auth/login` | cont nou / autentificare (publice)                   |
| GET           | `/api/tracks`                           | toate piesele, cu `liked` pentru utilizatorul curent |
| POST          | `/api/tracks`                           | creează o piesă (devii proprietar)                   |
| PUT / DELETE  | `/api/tracks/{id}`                      | editare / ștergere (doar proprietarul)               |
| POST          | `/api/tracks/analyze`                   | citește etichetele unui MP3 înainte de încărcare     |
| POST          | `/api/tracks/{id}/upload`, `/cover`     | încarcă fișierul audio / coperta (doar proprietarul) |
| GET           | `/api/tracks/{id}/stream`, `/cover`     | redare și copertă (publice)                          |
| PUT           | `/api/tracks/{id}/like?liked=true`      | apreciază / elimină like-ul                          |
| GET / POST    | `/api/playlists`                        | playlisturile tale / creare                          |
| DELETE        | `/api/playlists/{id}`                   | șterge un playlist                                   |
| POST / DELETE | `/api/playlists/{id}/tracks/{trackId}`  | adaugă / scoate o piesă                              |
| POST          | `/api/history/{trackId}`                | salvează o ascultare                                 |
| GET           | `/api/history/recent`                   | ultimele 20 de piese ascultate, fără dubluri         |
| GET           | `/api/stats?days=30`                    | statisticile tale (7, 30 sau 0 = tot timpul)         |

## Limitări cunoscute

- `ddl-auto=update` e potrivit pentru dezvoltare; pentru producție ar trebui migrări controlate (Flyway/Liquibase)
- Fișierele încărcate stau pe discul local al serverului (`backend/uploads/`); la deploy trebuie un disc persistent sau
  un serviciu de stocare
- Adresa backendului (`http://localhost:8080`) e scrisă în `web/src/api.ts`; la deploy trebuie înlocuită
- Parola din `docker-compose.yml` e scrisă direct în fișier (potrivit doar pentru dezvoltare locală)
- Tokenul JWT e păstrat în `localStorage`
- Toate piesele sunt vizibile tuturor utilizatorilor (piesele private sunt în lucru)
- Minutele din statistici sunt estimate din durata pieselor pornite, nu din cât s-a ascultat efectiv
- Coada de redare nu se vede încă pe telefon (doar pe calculator, în panoul din dreapta)
- Nu există încă limitare a numărului de cereri (rate limiting) și nici recuperare de parolă
- Istoricul de ascultare nu se curăță când o piesă e ștearsă (piesele șterse sunt doar ignorate la afișare)


## Teste

Testele folosesc o bază de date H2 în memorie (`src/test/resources/application.properties`), deci nu ating
PostgreSQL-ul și nu au nevoie de Docker sau de variabile de mediu.

- `TrackVisibilityTest`: regulile de vizibilitate (publică / privată), fără server
- `ApiIntegrationTest`: pornește aplicația și o folosește prin HTTP: 401 fără token, cont nou și token valid,
  proprietarul unei piese, 403 la piesele și playlisturile altcuiva, piese private ascunse altor utilizatori

Rulare din IntelliJ: click dreapta pe `src/test/java` → *Run 'Tests in java'* (Ctrl+Shift+F10).
Rulare din terminal, din folderul `backend`:

```
mvnw test
```

## De făcut

- Piese publice sau private
- Teste automate (JUnit pentru backend)
- Deploy (backend, bază de date, frontend, stocare pentru fișiere)
- Coada de redare pe telefon
- Pagină de profil (schimbare parolă), redenumire playlist
- Aplicație mobilă Flutter