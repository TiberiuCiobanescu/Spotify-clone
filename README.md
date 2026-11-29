# Music App

Aplicație web de streaming muzical, inspirată de Spotify, cu conturi de utilizator. Proiect personal, făcut pentru a
învăța dezvoltarea full-stack (Spring Boot + React) și punerea unei aplicații online.

**Demo live:** https://musicapp-rho-ebon.vercel.app

> Serverul rulează pe un plan gratuit și „adoarme" după 15 minute fără vizitatori. Prima deschidere poate dura
> aproximativ un minut (aplicația arată „Se pornește serverul..." și reîncearcă singură), apoi merge normal.

**Pe telefon:** deschide linkul în Safari (iPhone) sau Chrome (Android) și alege *Add to Home Screen*. Aplicația
primește iconiță proprie și se deschide pe tot ecranul, fără bara browserului.

## Funcționalități

### Muzică și bibliotecă

- **Conturi:** înregistrare și autentificare; parolele sunt criptate (BCrypt), sesiunea folosește token JWT
- **Încărcare de piese MP3 cu drag & drop:** tragi unul sau mai multe fișiere; titlul, artistul, durata și coperta se
  citesc automat din etichete; fiecare fișier are bara lui de progres
- **Piese publice sau private:** o piesă privată o vede și o ascultă doar cel care a încărcat-o
- **Proprietar:** doar cel care a postat o piesă o poate șterge sau face privată; titlul, artistul și coperta le poate
  corecta și administratorul
- **Piese apreciate:** like-urile sunt separate pe utilizator
- **Playlisturi private:** fiecare utilizator își vede doar playlisturile lui; se pot redenumi; coperta e un mozaic din
  primele 4 coperte
- **Pagini de artist:** vezi secțiunea de mai jos
- **Pagina Acasă:** ascultate recent, apoi rânduri care se derulează în lateral cu playlisturile tale și artiștii
  tăi (calculați din piese)
- **Căutare** după titlu sau artist
- **Sortare și filtre:** după data adăugării, titlu, artist sau durată (în ambele sensuri) și „Doar ale mele";
  alegerea se ține minte
- **Profil:** numărul de piese (și câte sunt private), playlisturi și like-uri; schimbarea parolei

### Pagini de artist

- **Ca în Spotify:** coperta e poza artistului, pe toată lățimea și până sus (sub bara cu contul), care se stinge
  jos în fundal; numele mare, insigna „Artist verificat", numărul de piese și ascultările din ultima lună
- **Populare:** cele mai ascultate piese ale artistului în ultimele 30 de zile, de toți utilizatorii (din
  `play_history`, numărate în baza de date cu `GROUP BY`)
- **Despre:** card cu poza și începutul descrierii; un click deschide textul întreg, pe paragrafe
- **Revendicarea paginii:** un utilizator trimite cererea „Sunt acest artist" (cu un mesaj, de ex. un link de
  Instagram); administratorul o aprobă sau o respinge din *Profil*. După aprobare, pagina primește insigna și
  artistul își poate schimba singur poza și descrierea
- **Editarea profilului:** poza (tras în sus / în jos ca să alegi ce se vede în copertă) și descrierea (max. 1000 de
  caractere); o poate face artistul aprobat sau administratorul
- **Recunoașterea artiștilor:** un artist e recunoscut indiferent de litere mari / mici și de spații în plus („IDK" =
  „idk"). Câmpul „artist" se desparte după `,`, `&`, `x`, `feat`, `ft.`; artiștii se citesc și din titlu:
  `A x B - Piesă`, `A x B-Piesă`, `Piesă ft. C`, `(feat. C & D)`; `@` și `_` din fața numelor (conturi de
  Instagram) se ignoră. Aceleași reguli sunt în backend (`ArtistNames.java`) și în frontend (`artists.ts`)
- Numele artiștilor din player, din panoul „Acum cântă" și din ecranul mare duc la pagina lor
- Poza artistului apare și în cercurile de pe pagina Acasă

### Player

- Pauză, anterioara/următoarea, shuffle, repeat (off / toate / una), volum cu 3 trepte
- **Bară de progres:** la hover arată timpul din dreptul mouse-ului; se poate trage
- **Coadă de redare:** „Adaugă în coadă" pe orice piesă; piesele din coadă cântă primele, apoi playerul continuă din
  listă; în panoul din dreapta se pot reordona prin tragere, scoate sau porni imediat
- **Ecran „Acum cântă" pe tot ecranul:** coperta mare, iar în spate poza piesei, estompată, care plutește; bară de
  progres care se poate trage, shuffle, repeat, inimioară și **coada de redare** (panou care urcă de jos, cu
  reordonare)
- **Vizualizator audio:** cu Web Audio API se măsoară basul și spectrul în timp real; fundalul și coperta pulsează pe
  loviturile piesei, iar sub butoane un rând de puncte urmează sunetul
- **Taste rapide și Media Session:** tastele media ale tastaturii sau căștilor controlează playerul, iar sistemul de
  operare afișează piesa care cântă (pe iPhone: pe ecranul de blocare, cu anterioara / pauză / următoarea)

### Statistici

- Ascultări, minute de muzică, piese și artiști diferiți, activitatea pe zile, top piese și top artiști
- Pe ultimele 7 zile, 30 de zile sau tot timpul

### Aplicație pe telefon (PWA)

- **Se instalează pe ecranul de pornire** (manifest + iconițe): se deschide pe tot ecranul, ca o aplicație
- **Ecran fix, ca într-o aplicație nativă:** butoanele de sus (fără bară în spate) și meniul de jos stau pe loc, se
  derulează doar conținutul; fără „elastic" și fără glisare laterală
- **Muzica merge cu ecranul blocat și din alte aplicații** (vezi mai jos, *Redarea pe iPhone*)
- **Login cu parola salvată** (iCloud Keychain / Google Password Manager), datorită unui formular cu `autocomplete`
- **Player compact** cu anterioara / pauză / următoarea; o atingere pe copertă deschide ecranul mare
- **Iconițe SVG proprii** (`Icons.tsx`), toate pe aceeași grilă și grosime de linie, fără emoji; la pagina curentă
  iconița din meniu devine plină, ca în iOS
- Fontul sistemului (SF Pro pe iPhone), câmpuri de 16 px (iPhone nu mai mărește pagina la atingere)

### Aspect

- Culoarea paginii se adaptează la coperta piesei care cântă
- **Temă luminoasă / întunecată:** urmează setarea sistemului, iar alegerea manuală se ține minte
- **Layout pentru telefon:** bară de navigare jos, player compact, rânduri cu meniu „⋯" care urcă de jos
- **Skeleton loaders și tranziții** între pagini
- **Lista de piese pe calculator:** rânduri curate, fără „carduri"; butoanele apar doar pe rândul de sub mouse;
  bara de derulare e subțire și apare doar la nevoie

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

| Parte           | Tehnologii                                                                                      |
|-----------------|-------------------------------------------------------------------------------------------------|
| Backend         | Java 21, Spring Boot, Spring Security, Spring Data JPA (Hibernate), JWT (jjwt), Lombok, mp3agic |
| Stocare fișiere | AWS SDK for Java (S3), compatibil cu Supabase Storage și Cloudflare R2                          |
| Bază de date    | PostgreSQL (local în Docker, online pe Supabase)                                                |
| Frontend        | React 19, TypeScript, Vite, Web Audio API, Media Session API                                    |
| Teste           | JUnit 5, MockMvc, H2 în memorie                                                                 |
| Deploy          | Docker, Render (backend), Vercel (frontend), Supabase (bază de date + fișiere), GitHub Actions  |
| Planificat      | Aplicație mobilă Flutter                                                                        |

## Redarea pe iPhone

Vizualizatorul audio citește sunetul cu Web Audio API (`AnalyserNode`). Pe iOS, dacă piesa trece prin Web Audio,
sistemul oprește sunetul când blochezi telefonul sau treci în altă aplicație.

Soluția din `Player.tsx`:

- pe iPhone și iPad, piesa se aude **direct** din elementul `<audio>`, fără Web Audio, deci merge și cu ecranul blocat
- pentru vizualizator există o **a doua copie a piesei, mută** (volum 0 printr-un `GainNode`), legată la analizor;
  pornește doar cât ecranul mare e deschis și aplicația e în prim-plan, sincronizată cu piesa principală, și se
  oprește la `visibilitychange`
- iOS permite pornirea automată a unei surse audio doar după ce a fost pornită o dată la o atingere, așa că copia
  mută se „deblochează" la prima atingere pe ecran
- pe ecranul de blocare, iOS arată fie „±10 secunde", fie anterioara / următoarea; pe iPhone nu oferim
  `seekbackward` / `seekforward` în Media Session, ca să apară anterioara / următoarea

Pe calculator, piesa trece direct prin analizor, ca înainte.

## Arhitectura online

```
 Browser / telefon
        │
        ▼
 ┌──────────────┐   cereri API (JWT)   ┌───────────────────┐   SQL    ┌─────────────────────┐
 │   Vercel     │ ───────────────────▶ │      Render       │ ───────▶ │  Supabase Postgres  │
 │  (React)     │                      │ (Spring Boot în   │          └─────────────────────┘
 └──────────────┘                      │  Docker)          │   S3     ┌─────────────────────┐
        ▲                              └───────────────────┘ ───────▶ │  Supabase Storage   │
        │   MP3 și coperți, prin link temporar semnat (1 oră)          │  (MP3 + coperți)    │
        └──────────────────────────────────────────────────────────── └─────────────────────┘
```

- **Vercel** construiește și găzduiește frontendul; la fiecare `git push` pe `main` se reface automat
- **Render** construiește backendul din `backend/Dockerfile` și îl rulează; tot la fiecare `git push`
- **Supabase** păstrează baza de date și fișierele, într-un bucket **privat**
- La `GET /api/tracks/{id}/stream` sau `/cover`, backendul verifică dacă utilizatorul are voie să vadă piesa, apoi
  răspunde cu o redirecționare către un **link semnat, valabil o oră**; browserul descarcă fișierul direct din
  Supabase, cu derulare (HTTP Range), fără să încarce serverul
- **GitHub Actions** (`.github/workflows/keepalive.yml`) trezește backendul la fiecare 3 zile, ca proiectul gratuit
  Supabase să nu fie pus pe pauză din lipsă de activitate

## Structura proiectului

```
.github/workflows/
  keepalive.yml               ping automat la 3 zile
backend/                      API-ul Spring Boot
  Dockerfile, .dockerignore   imaginea Docker folosită de Render
  src/main/java/com/example/musicapp/
    config/                   SecurityConfig (securitate, CORS, parole), StorageConfig (local sau S3),
                              AdminService (cine e administrator, din ADMIN_USERNAMES)
    controller/               Auth, Account, Track, Playlist, History, Stats, Artist
    model/                    User, Track, TrackLike, Playlist, PlayHistory, Artist, ArtistClaim
    repository/               câte un repository JPA pentru fiecare model
    security/                 JwtService (creare/verificare token), JwtFilter (citește tokenul din cerere)
    storage/                  FileStorage (interfață), LocalFileStorage (folderul uploads), S3FileStorage (cloud)
    util/                     Mp3Reader (citește etichetele MP3), ArtistNames (artiștii unei piese, din artist și titlu)
  src/main/resources/         application.properties (totul din variabile de mediu)
  src/test/                   teste + application.properties pentru teste (H2)
  uploads/                    fișierele încărcate, doar când rulezi local (nu ajunge pe GitHub)
web/                          aplicația React
  .env.example                adresa backendului (VITE_API_URL)
  index.html                  meta pentru aplicația de pe ecranul de pornire (iPhone / Android)
  public/                     manifest.webmanifest, iconițele aplicației (192, 512, apple-touch-icon), favicon
  src/api.ts                  toate cererile către backend (adaugă tokenul automat; upload cu progres)
  src/artists.ts              artiștii unei piese (din câmpul „artist" și din titlu)
  src/polish.css              finisaje: lista de piese, bara de derulare, bara de sus pe telefon
  src/scrollState.ts          știe când ai derulat (pentru marginea de sus care se stinge)
  src/colors.ts               culoarea dominantă a copertei
  src/audioLevel.ts           nivelul basului și spectrul, de la player către ecranul mare
  src/theme.ts, theme.css     tema luminoasă / întunecată
  src/layout.css, mobile.css  aranjarea pe calculator și pe telefon (ecran fix, bara de sus, aspectul de pe telefon)
  src/components/             Sidebar, MobileNav, TrackList, SortBar, Player, NowPlaying, FullPlayer, StatsPage,
                              AddTrackForm, PlaylistsView, PlaylistMosaic, ArtistPage, ProfilePage, AuthPage,
                              HomeShelves, VisibilityToggle, RecentRow, ThemeToggle, Icons (iconițele SVG),
                              ArtistClaims (cererile din Profil), ArtistLinks (nume de artist apăsabile), ...
docker-compose.yml            baza de date PostgreSQL pentru dezvoltare locală
```

## Modelul de date

| Tabel             | Conținut                                                                                          |
|-------------------|---------------------------------------------------------------------------------------------------|
| `users`           | username (unic), parola criptată                                                                  |
| `tracks`          | titlu, artist, durată, fișier audio, copertă, **owner** (cine a încărcat piesa), **is_public**    |
| `track_likes`     | utilizator + piesă apreciată                                                                      |
| `playlists`       | nume, **owner**                                                                                   |
| `playlist_tracks` | legătura playlist ↔ piese                                                                         |
| `play_history`    | utilizator, piesă, momentul ascultării (folosit pentru statistici și „Populare")                  |
| `artists`         | profilul unui artist: nume, poză, poziția pozei, descriere, **owner** (contul aprobat), verificat |
| `artist_claims`   | cererile „Sunt acest artist": cine, ce artist, mesaj, stare (în așteptare / aprobată / respinsă)  |

Tabelele se creează automat la pornire (`spring.jpa.hibernate.ddl-auto=update`). Un artist nu e legat direct de
piese: piesele îl numesc în text, iar `artists.name_key` (numele cu litere mici) face legătura. Rândul din `artists`
apare abia când cineva pune o poză, o descriere sau revendică pagina.
Câmpul `liked` din JSON-ul unei piese nu e salvat în baza de date: backendul îl calculează la fiecare cerere, după
like-urile utilizatorului care o face. Coada de redare, sortarea și tema sunt păstrate doar în browser.

## Securitate

- Parolele se salvează criptat (BCrypt), niciodată în clar
- API fără sesiune (stateless): fiecare cerere poartă `Authorization: Bearer <token>`; tokenul expiră după 7 zile
- Răspunsuri: `401` fără token valid, `403` dacă încerci să modifici ceva care nu e al tău
- **Administratorul** e ales din variabila `ADMIN_USERNAMES` (nu din baza de date, deci nu se poate „promova" singur
  cineva): aprobă cererile de artist și poate corecta titlul, artistul și coperta oricărei piese, dar nu le poate
  șterge
- `GET .../stream` și `GET .../cover` primesc tokenul și ca `?token=...`, pentru că `<audio>` și `<img>` nu pot trimite
  antete; controllerul verifică cine are voie să vadă piesa (piesele private doar proprietarul)
- Fișierele stau într-un bucket **privat**; browserul primește doar linkuri semnate, valabile o oră
- CORS permite doar adresele din `CORS_ORIGINS` (local `http://localhost:5173`, online adresa de pe Vercel)
- Parolele, cheia JWT și cheile de stocare nu sunt în cod: se citesc din variabile de mediu (IntelliJ local, panoul
  Render online)
- În Supabase, accesul direct la tabele (Data API) e oprit și Row Level Security e pornit; doar backendul se conectează
  la baza de date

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

PostgreSQL pornește apoi în Docker, din fișierul `docker-compose.yml`. Rulează comenzile din folderul în care se află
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

### 2. Backend

Toate setările se citesc din variabile de mediu. Fără ele se folosesc valorile pentru laptop (Postgres din Docker,
folderul `uploads`).

| Variabilă                                                                 | Obligatorie  | Ce este                                                                        |
|---------------------------------------------------------------------------|--------------|--------------------------------------------------------------------------------|
| `DB_PASSWORD`                                                             | da           | parola bazei de date (local: `music123`)                                       |
| `JWT_SECRET`                                                              | da           | șir aleatoriu de minim 32 de caractere; dacă îl schimbi, toți sunt delogați    |
| `DB_URL`                                                                  | nu           | implicit `jdbc:postgresql://localhost:5432/musicapp`                           |
| `DB_USER`                                                                 | nu           | implicit `music`                                                               |
| `DB_POOL_SIZE`                                                            | nu           | conexiuni maxime la baza de date, implicit `5`                                 |
| `CORS_ORIGINS`                                                            | nu           | adresele frontendului, separate prin virgulă; implicit `http://localhost:5173` |
| `STORAGE_TYPE`                                                            | nu           | `local` (implicit, folderul `uploads`) sau `s3`                                |
| `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` | doar la `s3` | datele bucketului S3                                                           |
| `ADMIN_USERNAMES`                                                         | nu           | conturile de administrator, separate prin virgulă (ex. `tiberiu`)              |
| `PORT`                                                                    | nu           | portul serverului, implicit `8080` (Render îl setează singur)                  |

Generare cheie (Windows, în cmd):

```
powershell -NoProfile -Command "$b=New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)"
```

Pornire din IntelliJ: *Run > Edit Configurations > Application*, cu:

- **Main class:** `com.example.musicapp.MusicappApplication`
- **Module (`-cp`):** `musicapp`, JDK 21
- **Working directory:** folderul `backend` (melodiile și pozele se caută în `backend/uploads/`)
- **Environment variables:** `DB_PASSWORD=...;JWT_SECRET=...`

Eu folosesc două configurații:

- **Musicapp LOCAL:** doar `DB_PASSWORD` și `JWT_SECRET`; lucrează cu Postgres din Docker și folderul `uploads`
- **Musicapp ONLINE:** în plus `DB_URL`, `DB_USER`, `STORAGE_TYPE=s3` și `S3_...`; lucrează cu aceleași date ca site-ul

Backendul pornește pe `http://localhost:8080`. E gata când în consolă apare `Started MusicappApplication`.

### 3. Frontend

```
cd web
npm install
npm run dev
```

Se deschide pe `http://localhost:5173`. Adresa backendului se ia din `VITE_API_URL` (vezi `web/.env.example`); local nu
trebuie setată.

Pe Windows, dacă PowerShell blochează `npm`, folosește `npm.cmd run dev` sau rulează o dată
`Set-ExecutionPolicy RemoteSigned -Scope CurrentUser`.

Pentru a vedea varianta de telefon pe calculator: în Chrome, F12, apoi Ctrl+Shift+M și alegi un telefon din listă.

## Deploy

| Unde     | Ce                                              | Setări                                                                                              |
|----------|-------------------------------------------------|-----------------------------------------------------------------------------------------------------|
| Supabase | baza de date + bucket `musicapp-files` (privat) | conexiune prin **Session pooler**; S3 activat din Storage → S3                                      |
| Render   | backend, *Web Service* gratuit, Docker          | Root Directory `backend`; variabilele din tabelul de mai sus                                        |
| Vercel   | frontend, plan Hobby                            | Root Directory `web`, preset Vite; `VITE_API_URL=https://<backend>.onrender.com/api` (tip *Config*) |

După orice modificare de variabile:

- **Render** repornește singur serviciul
- **Vercel** are nevoie de **Redeploy**: Vite pune `VITE_API_URL` în cod abia la construire

Adresa de pe Vercel trebuie adăugată în `CORS_ORIGINS` pe Render.

### Copii de siguranță

O dată pe lună, din rădăcina proiectului (folderul `backups/` e în `.gitignore`):

```
docker run --rm -e PGPASSWORD="..." -e PGSSLMODE=require postgres:17 pg_dump -h <host-pooler> -p 5432 -U <user> -d postgres -n public --no-owner --no-privileges > backups\db-AAAA-LL.sql

docker run --rm -v "%cd%\backups\files:/data" -e AWS_ACCESS_KEY_ID=... -e AWS_SECRET_ACCESS_KEY=... amazon/aws-cli s3 sync s3://musicapp-files /data --endpoint-url <endpoint-S3> --region <regiune>
```

A doua comandă descarcă doar fișierele noi față de data trecută.

## Probleme frecvente

| Problemă                                                                                 | Cauză și soluție                                                                                                                                       |
|------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------|
| `docker compose` dă eroare că nu se poate conecta la Docker                              | Docker Desktop nu e pornit. Deschide-l și așteaptă „Engine running".                                                                                   |
| `Port 8080 was already in use`                                                           | Rulează deja o altă instanță a backendului (din IntelliJ sau un container Docker). Oprește-le și pornește una singură.                                 |
| Aplicația e deschisă, dar lista de piese e goală sau apare „Nu mă pot conecta la server" | Backendul încă pornește sau nu rulează. Așteaptă `Started MusicappApplication`, apoi apasă Ctrl+Shift+R.                                               |
| `Could not resolve placeholder 'JWT_SECRET'` (sau `DB_PASSWORD`)                         | Variabilele de mediu lipsesc din configurația de rulare. Linia trebuie scrisă fără spații: `DB_PASSWORD=...;JWT_SECRET=...`                            |
| Testele pică toate cu `Could not resolve placeholder 'app.cors.allowed-origins'`         | Lipsește setarea din `src/test/resources/application.properties`.                                                                                      |
| `password authentication failed for user "music"`                                        | `DB_PASSWORD` nu coincide cu parola din `docker-compose.yml`.                                                                                          |
| Pozele de copertă dau 404 și melodiile nu pornesc (local)                                | Backendul nu găsește folderul `uploads`. Trebuie să fie în `backend/uploads/`, iar *Working directory* trebuie să fie folderul `backend`.              |
| Piesele vechi nu au copertă după trecerea pe `s3`                                        | Fișierele lor sunt încă doar în `uploads/`. Trebuie urcate în bucket cu aceleași nume (MP3-urile în rădăcină, pozele în `covers/`).                    |
| Pe Vercel, build-ul dă `Module not found` pentru un fișier care există                   | Pe Windows numele de fișiere nu țin cont de litere mari/mici, pe Linux da. Repară cu `git mv -f vechi.css Nou.css`.                                    |
| Site-ul online răspunde 401 la login, fără erori în logurile Render                      | Verifică în F12 → Network → *Request URL*. Dacă adresa e greșită, corectează `VITE_API_URL` pe Vercel și fă **Redeploy**.                              |
| Site-ul online dă eroare de CORS                                                         | Adresa exactă de pe Vercel (fără `/` la final) lipsește din `CORS_ORIGINS` pe Render.                                                                  |
| Containerul Docker se conectează la `localhost:5432` deși ai dat `DB_URL`                | `application.properties` din imagine e vechi. Verifică fișierul și refă imaginea cu `docker build`.                                                    |
| Prima deschidere a site-ului durează aproape un minut                                    | Planul gratuit Render oprește serverul după 15 minute fără vizitatori. E normal; aplicația arată „Se pornește serverul..." și reîncearcă singură.      |
| Pe iPhone, pagina alunecă în lateral sau meniul de jos coboară la derulare               | Ceva e mai lat decât ecranul sau se derulează pagina întreagă. În `mobile.css`, `html`/`body` au `overflow: hidden` și se derulează doar `.main-view`. |
| Pe iPhone, muzica tace când blochezi ecranul                                             | Piesa trece prin Web Audio. Pe iOS trebuie redată direct (vezi *Redarea pe iPhone*).                                                                   |
| Pe ecranul de blocare apar „±10 secunde" în loc de anterioara / următoarea               | Media Session oferă `seekbackward` / `seekforward`; pe iPhone nu le oferim.                                                                            |
| Iconița sau numele de pe ecranul de pornire nu se schimbă                                | iPhone-ul ține minte varianta veche: șterge iconița și adaug-o din nou (*Add to Home Screen*).                                                         |
| Ești delogat după ce ai schimbat `JWT_SECRET`                                            | E normal: tokenurile vechi nu mai sunt valide.                                                                                                         |
| `npm.ps1 cannot be loaded` (PowerShell)                                                  | Rulează `npm.cmd run dev` sau `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser`.                                                                   |
| IntelliJ deschide un fișier `.class` decompilat                                          | Ai deschis un fișier din `target/`. Deschide sursa din `src/main/java` (Ctrl+Shift+N).                                                                 |

## API (pe scurt)

| Metodă        | Adresă                                        | Ce face                                                       |
|---------------|-----------------------------------------------|---------------------------------------------------------------|
| POST          | `/api/auth/register`, `/api/auth/login`       | cont nou / autentificare (publice)                            |
| GET           | `/api/account`                                | datele contului: piese, piese private, playlisturi, like-uri  |
| PUT           | `/api/account/password`                       | schimbă parola (cere parola actuală)                          |
| GET           | `/api/tracks`                                 | piesele pe care le poți vedea, cu `liked`                     |
| POST          | `/api/tracks`                                 | creează o piesă (devii proprietar)                            |
| PUT / DELETE  | `/api/tracks/{id}`                            | editare (proprietarul sau adminul) / ștergere (proprietarul)  |
| GET           | `/api/tracks/permissions`                     | `{ "admin": true }` pentru administrator                      |
| PUT           | `/api/tracks/{id}/visibility?public=false`    | publică / privată (doar proprietarul)                         |
| POST          | `/api/tracks/analyze`                         | citește etichetele unui MP3 înainte de încărcare              |
| POST          | `/api/tracks/{id}/upload`, `/cover`           | încarcă fișierul audio / coperta (doar proprietarul)          |
| GET           | `/api/tracks/{id}/stream`, `/cover`           | redare și copertă (local direct, online link semnat)          |
| PUT           | `/api/tracks/{id}/like?liked=true`            | apreciază / elimină like-ul                                   |
| GET / POST    | `/api/playlists`                              | playlisturile tale / creare                                   |
| PUT / DELETE  | `/api/playlists/{id}`                         | redenumește / șterge un playlist                              |
| POST / DELETE | `/api/playlists/{id}/tracks/{trackId}`        | adaugă / scoate o piesă                                       |
| POST          | `/api/history/{trackId}`                      | salvează o ascultare                                          |
| GET           | `/api/history/recent`                         | ultimele piese ascultate, fără dubluri                        |
| GET           | `/api/stats?days=30`                          | statisticile tale (7, 30 sau 0 = tot timpul)                  |
| GET           | `/api/artists/profile?name=...`               | pagina unui artist: descriere, poză, verificat, ce poți face  |
| GET           | `/api/artists/popular?name=...&days=30`       | piesele lui, după ascultările tuturor din ultimele 30 de zile |
| GET           | `/api/artists/photos`                         | artiștii care au poză (pentru pagina Acasă)                   |
| GET           | `/api/artists/{id}/photo`                     | poza artistului (publică; online, link semnat)                |
| POST / DELETE | `/api/artists/{id}/photo`                     | încarcă / șterge poza (artistul aprobat sau adminul)          |
| PUT           | `/api/artists/{id}/bio`, `/banner-position`   | descrierea / ce parte din poză se vede în copertă             |
| POST          | `/api/artists/claim`                          | trimite cererea „Sunt acest artist"                           |
| GET           | `/api/artists/claims`                         | cererile în așteptare (doar adminul)                          |
| POST          | `/api/artists/claims/{id}/approve`, `/reject` | aprobă / respinge o cerere (doar adminul)                     |

## Teste

18 teste. Folosesc o bază de date H2 în memorie (`src/test/resources/application.properties`), deci nu ating
PostgreSQL-ul și nu au nevoie de Docker sau de variabile de mediu.

- `TrackVisibilityTest`: regulile de vizibilitate (publică / privată), fără server
- `ApiIntegrationTest`: pornește aplicația și o folosește prin HTTP: 401 fără token și cu token invalid, cont nou și
  token valid, proprietarul unei piese, 403 la piesele și playlisturile altcuiva, piese private ascunse altor
  utilizatori, schimbarea vizibilității, redenumirea playlisturilor, schimbarea parolei

Rulare din IntelliJ: click dreapta pe `src/test/java` → *Run 'All Tests'* (Ctrl+Shift+F10).
Rulare din terminal, din folderul `backend`:

```
mvnw test
```

## Limitări cunoscute

- Planul gratuit: serverul adoarme după 15 minute (prima cerere durează ~1 minut), 1 GB pentru fișiere în Supabase
- `ddl-auto=update` e potrivit pentru un proiect mic; pentru producție ar trebui migrări controlate (Flyway/Liquibase)
- Tokenul JWT e păstrat în `localStorage`; după schimbarea parolei, tokenurile vechi rămân valabile până expiră
- Minutele din statistici sunt estimate din durata pieselor pornite, nu din cât s-a ascultat efectiv
- Pe iPhone, vizualizatorul descarcă piesa a doua oară (copia mută) cât timp ecranul mare e deschis
- Nu există încă limitare a numărului de cereri (rate limiting) și nici recuperare de parolă
- Încarcă doar muzică pe care ai dreptul să o distribui: piesele publice pot fi ascultate de oricine are cont

## De făcut

- Teste pentru paginile de artist (revendicare, aprobare, drepturi de editare) și pentru `ArtistNames`
- Diacriticele să nu conteze la numele artiștilor („Râmniceanu" = „Ramniceanu")
- Aplicație mobilă Flutter (pe același backend)
- Pulsare pe bas calculată pe server (o „hartă" a ritmului salvată la încărcare), ca vizualizatorul de pe iPhone să
  nu mai aibă nevoie de copia mută