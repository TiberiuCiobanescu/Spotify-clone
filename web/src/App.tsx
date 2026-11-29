import { useCallback, useEffect, useRef, useState } from "react";
import "./App.css";
import SplashScreen from "./SplashScreen";
import Sidebar, { type Tab } from "./components/Sidebar";
import type { Playlist, Track } from "./types";
import {
  getTracks,
  deleteTrack,
  getPlaylists,
  createPlaylist,
  deletePlaylist,
  addToPlaylist,
  removeFromPlaylist,
  renamePlaylist,
  setLiked,
  updateTrack,
  uploadCover,
  getToken,
  getUsername,
  clearSession,
  recordPlay,
  getRecent,
  getIsAdmin,
} from "./api";
import TrackList from "./components/TrackList";
import TrackListSkeleton from "./components/TrackListSkeleton";
import Player, { type RepeatMode } from "./components/Player";
import AddTrackForm from "./components/AddTrackForm";
import PlaylistsView from "./components/PlaylistsView";
import NowPlaying from "./components/NowPlaying";
import FullPlayer from "./components/FullPlayer";
import EditTrackModal from "./components/EditTrackModal";
import AuthPage from "./components/AuthPage";
import ArtistPage from "./components/ArtistPage";
import RecentRow from "./components/RecentRow";
import HomeShelves from "./components/HomeShelves";
import StatsPage from "./components/StatsPage";
import ProfilePage from "./components/ProfilePage";
import MobileNav from "./components/MobileNav";
import ThemeToggle from "./components/ThemeToggle";
import SortBar, {
  type SortDir,
  type SortKey,
  SORT_DIRS,
  SORT_KEYS,
  loadPref,
  savePref,
  sortTracks,
} from "./components/SortBar";
import { trackHasArtist } from "./artists";
import "./layout.css";
import "./accent.css";
import "./components/Skeleton.css";
import { getAccent } from "./colors";
import Notifications from "./components/Notifications";
import { toast, confirmDialog } from "./notify";
import "./mobile.css";
import "./theme.css";
import "./polish.css";
import "./scrollState";
import "./theme";

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return "Bună dimineața";
  if (h < 18) return "Bună ziua";
  return "Bună seara";
};

function App() {
  const [user, setUser] = useState<string | null>(getToken() ? getUsername() : null);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loadingTracks, setLoadingTracks] = useState(true);
  // Serverul gratuit „doarme" după 15 minute; cât se trezește, arătăm un mesaj și reîncercăm singuri
  const [serverWaking, setServerWaking] = useState(false);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  // Administratorul poate corecta titlul și artistul oricărei piese
  const [isAdmin, setIsAdmin] = useState(false);
  const [recent, setRecent] = useState<Track[]>([]);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<number | null>(null);
  const [selectedArtist, setSelectedArtist] = useState<string | null>(null);
  const [current, setCurrent] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [tab, setTab] = useState<Tab>("home");
  const [searchTerm, setSearchTerm] = useState("");
  const [editing, setEditing] = useState<Track | null>(null);
  const [showSplash, setShowSplash] = useState(true);
  const hideSplash = useCallback(() => setShowSplash(false), []);

  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>("off");
  const [replayTick, setReplayTick] = useState(0);

  // Coada de redare: piesele adăugate manual, cântate înaintea listei
  const [queue, setQueue] = useState<Track[]>([]);
  // Ultima piesă pornită din listă (nu din coadă): de aici continuăm după ce se golește coada
  const [contextId, setContextId] = useState<number | null>(null);

  // Sortare și filtru, păstrate în browser
  const [sortKey, setSortKey] = useState<SortKey>(() => loadPref("sortKey", SORT_KEYS, "added"));
  const [sortDir, setSortDir] = useState<SortDir>(() => loadPref("sortDir", SORT_DIRS, "asc"));
  const [mineOnly, setMineOnly] = useState(() => loadPref("mineOnly", ["true", "false"], "false") === "true");

  const shellRef = useRef<HTMLDivElement>(null);

  // La fiecare piesă nouă, calculăm culoarea ei și o punem pe pagină
  useEffect(() => {
    if (!current) return;
    let cancelled = false;
    getAccent(current).then(([r, g, b]) => {
      if (cancelled || !shellRef.current) return;
      const s = shellRef.current.style;
      s.setProperty("--np-r", String(r));
      s.setProperty("--np-g", String(g));
      s.setProperty("--np-b", String(b));
    });
    return () => {
      cancelled = true;
    };
  }, [current]);

  const loadTracks = (attempt = 0) => {
    getTracks()
      .then((list) => {
        setTracks(list);
        setLoadingTracks(false);
        if (attempt > 0) {
          // serverul tocmai s-a trezit: încărcăm și restul
          setServerWaking(false);
          loadPlaylists();
          loadRecent();
        }
      })
      .catch(() => {
        // Dacă tokenul a expirat, api.ts ne-a scos deja din cont; nu arătăm eroarea de server
        if (!getToken()) {
          setLoadingTracks(false);
          return;
        }
        // Reîncercăm la 5 secunde, cam 2 minute în total, cât pornește serverul
        if (attempt < 24) {
          setServerWaking(true);
          setTimeout(() => loadTracks(attempt + 1), 5000);
          return;
        }
        setServerWaking(false);
        setLoadingTracks(false);
        toast("Nu mă pot conecta la server. Încearcă din nou peste câteva minute.");
      });
  };

  const loadPlaylists = () => {
    getPlaylists().then(setPlaylists).catch(() => {});
  };

  const loadRecent = () => {
    getRecent().then(setRecent).catch(() => {});
  };

  // La fiecare piesă nouă pornită, o salvăm în istoric și reîmprospătăm lista
  useEffect(() => {
    if (!current) return;
    recordPlay(current.id).then(loadRecent);
  }, [current?.id]);

  // Când tokenul expiră (server răspunde 401), ne întoarcem la pagina de login
  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener("auth-expired", onExpired);
    return () => window.removeEventListener("auth-expired", onExpired);
  }, []);

  // Încărcăm datele doar când ești autentificat
  useEffect(() => {
    if (!user) return;
    setLoadingTracks(true);
    loadTracks();
    loadPlaylists();
    loadRecent();
    getIsAdmin().then(setIsAdmin);
  }, [user]);

  const handleLogout = () => {
    clearSession();
    setUser(null);
    setIsAdmin(false);
    setTracks([]);
    setPlaylists([]);
    setRecent([]);
    setCurrent(null);
    setIsPlaying(false);
    setFullscreen(false);
    setQueue([]);
    setContextId(null);
    setSelectedPlaylistId(null);
    setSelectedArtist(null);
    setTab("home");
  };

  // Schimbarea paginii, folosită de meniul din stânga și de bara de jos (telefon)
  const changeTab = (t: Tab) => {
    setSelectedArtist(null);
    setTab(t);
    if (t === "playlists") setSelectedPlaylistId(null);
  };

  const handleSort = (key: SortKey, dir: SortDir) => {
    setSortKey(key);
    setSortDir(dir);
    savePref("sortKey", key);
    savePref("sortDir", dir);
  };

  const handleMineOnly = (value: boolean) => {
    setMineOnly(value);
    savePref("mineOnly", String(value));
  };

  const selectedPlaylist = playlists.find((p) => p.id === selectedPlaylistId) ?? null;

  // Piesele apreciate; id-urile se iau din lista principală, ca inimioara să fie la fel peste tot
  const likedIds = new Set(tracks.filter((t) => t.liked).map((t) => t.id));

  // Lista afișată = coada pe care merg anterior/următor
  const term = searchTerm.toLowerCase();
  let visibleTracks: Track[] = tracks;
  if (selectedArtist) {
    visibleTracks = tracks.filter((t) => trackHasArtist(t, selectedArtist));
  } else if (tab === "search") {
    visibleTracks = tracks.filter(
      (t) =>
        t.title.toLowerCase().includes(term) ||
        (t.artist && t.artist.toLowerCase().includes(term))
    );
  } else if (tab === "liked") {
    visibleTracks = tracks.filter((t) => t.liked);
  } else if (tab === "playlists") {
    visibleTracks = selectedPlaylist ? selectedPlaylist.tracks : [];
  }

  // Sortarea și filtrul se aplică peste tot, mai puțin în playlisturi (acolo contează ordinea lor)
  const sortable = selectedArtist !== null || tab !== "playlists";
  if (sortable) {
    if (mineOnly) visibleTracks = visibleTracks.filter((t) => t.owner === user);
    visibleTracks = sortTracks(visibleTracks, sortKey, sortDir);
  }

  const playable = visibleTracks.filter((t) => t.filePath);

  // Poziția în listă: piesa din listă pornită ultima (dacă acum cântă una din coadă, rămânem acolo)
  const anchorId = contextId ?? current?.id ?? null;
  const anchorIndex = anchorId === null ? -1 : playable.findIndex((t) => t.id === anchorId);

  // Următoarele piese din listă, pentru panoul din dreapta
  const upcoming = anchorIndex === -1 ? [] : playable.slice(anchorIndex + 1, anchorIndex + 6);

  // Pornește o piesă din listă (devine noul punct de plecare)
  const jumpTo = (target: Track) => {
    setContextId(target.id);
    if (current && target.id === current.id) setReplayTick((n) => n + 1);
    else setCurrent(target);
  };

  // Pornește o piesă din coadă (nu schimbă poziția în listă)
  const playQueued = (target: Track) => {
    if (current && target.id === current.id) setReplayTick((n) => n + 1);
    else setCurrent(target);
  };

  const goNext = () => {
    // Întâi coada
    if (queue.length > 0) {
      const [nextTrack, ...rest] = queue;
      setQueue(rest);
      playQueued(nextTrack);
      return;
    }

    if (!current || playable.length === 0) return;

    if (shuffle) {
      const others = playable.filter((t) => t.id !== current.id);
      if (others.length === 0) {
        if (repeat !== "off") jumpTo(current);
        return;
      }
      jumpTo(others[Math.floor(Math.random() * others.length)]);
      return;
    }

    if (anchorIndex + 1 < playable.length) jumpTo(playable[anchorIndex + 1]);
    else if (repeat === "all") jumpTo(playable[0]);
  };

  const goPrev = () => {
    if (!current || playable.length === 0) return;
    const i = playable.findIndex((t) => t.id === current.id);
    if (i > 0) jumpTo(playable[i - 1]);
    else if (repeat === "all") jumpTo(playable[playable.length - 1]);
    else setReplayTick((n) => n + 1);
  };

  // ---------- Coada ----------

  const addToQueue = (track: Track) => {
    if (!track.filePath) {
      toast("Piesa nu are fișier audio.");
      return;
    }
    setQueue((q) => [...q, track]);
    toast(`„${track.title}" a fost adăugată în coadă`, "success");
  };

  // Click pe o piesă din coadă: o pornește acum și sare peste cele dinaintea ei
  const playFromQueue = (index: number) => {
    const target = queue[index];
    if (!target) return;
    setQueue((q) => q.slice(index + 1));
    playQueued(target);
  };

  const removeFromQueue = (index: number) => {
    setQueue((q) => q.filter((_, i) => i !== index));
  };

  const moveInQueue = (from: number, to: number) => {
    setQueue((q) => {
      if (from < 0 || from >= q.length || to < 0 || to >= q.length) return q;
      const next = [...q];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  };

  const clearQueue = () => setQueue([]);

  // Play / pauză din ecranul mare: trimitem aceeași tastă (Spațiu) pe care o ascultă playerul
  const togglePlay = () => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: " ", code: "Space", bubbles: true }));
  };

  const closeFullscreen = useCallback(() => setFullscreen(false), []);

  // Click pe numele artistului din player, din panoul din dreapta sau din ecranul mare
  const openArtist = (name: string) => {
    setFullscreen(false);
    setSelectedArtist(name);
    document.querySelector(".main-view")?.scrollTo({ top: 0 });
  };

  const cycleRepeat = () =>
    setRepeat((r) => (r === "off" ? "all" : r === "all" ? "one" : "off"));

  const handleDelete = async (id: number) => {
    if (!(await confirmDialog("Ștergi această piesă? Fișierul audio se șterge definitiv."))) return;
    if (!(await deleteTrack(id))) {
      toast("Eroare la ștergerea piesei.");
      return;
    }
    if (current?.id === id) {
      setCurrent(null);
      setIsPlaying(false);
      setFullscreen(false);
    }
    setQueue((q) => q.filter((t) => t.id !== id));
    toast("Piesă ștearsă", "success");
    loadTracks();
    loadPlaylists();
    loadRecent();
  };

  // Adaugă piesa în playlist, sau o scoate dacă e deja acolo
  const handleTogglePlaylist = async (trackId: number, playlist: Playlist) => {
    const inList = playlist.tracks.some((t) => t.id === trackId);
    const track = tracks.find((t) => t.id === trackId);
    const ok = inList
      ? await removeFromPlaylist(playlist.id, trackId)
      : await addToPlaylist(playlist.id, trackId);
    if (!ok) toast("Nu am putut modifica playlistul.");
    else
      toast(
        inList
          ? `„${track?.title ?? "Piesa"}" a fost eliminată din „${playlist.name}"`
          : `„${track?.title ?? "Piesa"}" a fost adăugată în „${playlist.name}"`,
        "success"
      );
    loadPlaylists();
  };

  const handleToggleLike = async (track: Track) => {
    const next = !track.liked;
    const updated = await setLiked(track.id, next);
    if (!updated) {
      toast("Nu am putut actualiza piesa.");
      return;
    }
    setTracks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    toast(
      next
        ? `„${track.title}" a fost adăugată la Piese apreciate`
        : `„${track.title}" a fost eliminată din Piese apreciate`,
      "success"
    );
  };

  // Salvează modificările din fereastra de editare (titlu, artist, poză)
  const handleEditSave = async (id: number, title: string, artist: string, cover: File | null) => {
    const updated = await updateTrack(id, title, artist);
    if (!updated) {
      toast("Nu am putut salva modificările.");
      return false;
    }
    let result = updated;
    if (cover) {
      const withCover = await uploadCover(id, cover);
      if (withCover) result = withCover;
      else toast("Titlul s-a salvat, dar poza nu s-a încărcat.");
    }
    setTracks((prev) => prev.map((t) => (t.id === result.id ? result : t)));
    setQueue((q) => q.map((t) => (t.id === result.id ? result : t)));
    if (current?.id === result.id) setCurrent(result);
    loadPlaylists(); // playlisturile păstrează o copie a piesei
    loadRecent();
    toast("Modificările au fost salvate", "success");
    return true;
  };

  const handleCreatePlaylist = async (name: string) => {
    if (!(await createPlaylist(name))) toast("Nu am putut crea playlistul.");
    loadPlaylists();
  };

  const handleRenamePlaylist = async (id: number, name: string) => {
    const ok = await renamePlaylist(id, name);
    if (!ok) toast("Nu am putut redenumi playlistul.");
    else toast(`Playlistul se numește acum „${name}"`, "success");
    loadPlaylists();
    return ok;
  };

  const handleDeletePlaylist = async (id: number) => {
    if (!(await confirmDialog("Ștergi playlistul? Piesele rămân în librărie."))) return;
    if (!(await deletePlaylist(id))) {
      toast("Nu am putut șterge playlistul.");
      return;
    }
    if (selectedPlaylistId === id) setSelectedPlaylistId(null);
    loadPlaylists();
  };

  // Butonul de scoatere din interiorul unui playlist
  const handleRemoveFromPlaylist = async (trackId: number) => {
    if (!selectedPlaylist) return;
    const track = selectedPlaylist.tracks.find((t) => t.id === trackId);
    const ok = await removeFromPlaylist(selectedPlaylist.id, trackId);
    if (!ok) toast("Nu am putut scoate piesa din playlist.");
    else
      toast(
        `„${track?.title ?? "Piesa"}" a fost eliminată din „${selectedPlaylist.name}"`,
        "success"
      );
    loadPlaylists();
  };

  // Nu ești autentificat: arătăm doar pagina de login
  if (!user) {
    return (
      <>
        {showSplash && <SplashScreen onDone={hideSplash} />}
        <AuthPage onAuthed={setUser} />
      </>
    );
  }

  const showArtist = selectedArtist !== null;

  // La schimbarea acestei chei, conținutul paginii apare din nou cu o tranziție
  const pageKey = showArtist
    ? `artist-${selectedArtist}`
    : tab === "playlists"
      ? `playlists-${selectedPlaylistId ?? "all"}`
      : tab;

  // Rândul cu sortare și filtru, deasupra listelor
  const sortBar = (
    <SortBar
      sortKey={sortKey}
      sortDir={sortDir}
      onSort={handleSort}
      mineOnly={mineOnly}
      onMineOnly={handleMineOnly}
      count={visibleTracks.length}
    />
  );

  const emptyFiltered = mineOnly
    ? "Nicio piesă de-a ta aici. Oprește „Doar ale mele” ca să le vezi pe toate."
    : undefined;

  return (
    <div ref={shellRef} className={`shell ${current ? "has-player" : ""}`}>
      {showSplash && <SplashScreen onDone={hideSplash} />}
      <Notifications />

      <Sidebar
        tab={tab}
        onChange={changeTab}
        playlists={playlists}
        selectedPlaylistId={selectedPlaylistId}
        onOpenPlaylist={(id) => {
          setSelectedArtist(null);
          setSelectedPlaylistId(id);
          setTab("playlists");
        }}
        onCreatePlaylist={handleCreatePlaylist}
        likedCount={likedIds.size}
      />

      <main className="main-view">
        <div className="main-inner">
          <div className="user-bar">
            <button className="user-add mobile-only" onClick={() => changeTab("add")}>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
              Adaugă
            </button>
            <ThemeToggle />
            <button
              className="user-name user-name-btn"
              onClick={() => changeTab("profile")}
              title="Profilul tău"
            >
              <span className="user-avatar" aria-hidden="true">
                {user.charAt(0).toUpperCase()}
              </span>
              <span className="user-name-text">{user}</span>
            </button>
            <button className="user-logout" onClick={handleLogout}>
              Ieși din cont
            </button>
          </div>

          {serverWaking && (
            <div className="server-waking" role="status">
              <span className="server-waking-dot" aria-hidden="true" />
              Se pornește serverul. Prima dată poate dura până la un minut.
            </div>
          )}

          <div key={pageKey} className="page-fade">
            {showArtist && (
              <ArtistPage
                name={selectedArtist}
                trackCount={visibleTracks.length}
                canPlay={playable.length > 0}
                onBack={() => setSelectedArtist(null)}
                onPlay={() => playable.length > 0 && jumpTo(playable[0])}
                tracks={tracks}
                currentId={current?.id ?? null}
                isPlaying={isPlaying}
                onPlayTrack={jumpTo}
              >
                {sortBar}
                {loadingTracks ? (
                  <TrackListSkeleton rows={3} />
                ) : (
                  <TrackList
                    tracks={visibleTracks}
                    currentId={current?.id ?? null}
                    isPlaying={isPlaying}
                    onSelect={jumpTo}
                    currentUser={user}
                    likedIds={likedIds}
                    onToggleLike={handleToggleLike}
                    onEdit={setEditing}
                    canEditAll={isAdmin}
                    onDelete={handleDelete}
                    onArtistClick={setSelectedArtist}
                    onAddToQueue={addToQueue}
                    playlists={playlists}
                    onTogglePlaylist={handleTogglePlaylist}
                    emptyText={emptyFiltered}
                  />
                )}
              </ArtistPage>
            )}

            {!showArtist && tab === "add" && (
              <AddTrackForm
                onAdded={() => {
                  setTab("home");
                  loadTracks();
                }}
              />
            )}

            {!showArtist && tab === "profile" && <ProfilePage username={user} onLogout={handleLogout} />}

            {!showArtist && tab === "stats" && (
              <StatsPage
                currentId={current?.id ?? null}
                refreshKey={current?.id ?? null}
                onSelect={jumpTo}
                onArtistClick={setSelectedArtist}
              />
            )}

            {!showArtist && tab === "playlists" && (
              <PlaylistsView
                playlists={playlists}
                selected={selectedPlaylist}
                onOpen={setSelectedPlaylistId}
                onBack={() => setSelectedPlaylistId(null)}
                onCreate={handleCreatePlaylist}
                onDeletePlaylist={handleDeletePlaylist}
                onRename={handleRenamePlaylist}
              >
                <TrackList
                  tracks={visibleTracks}
                  currentId={current?.id ?? null}
                  isPlaying={isPlaying}
                  onSelect={jumpTo}
                  currentUser={user}
                  likedIds={likedIds}
                  onToggleLike={handleToggleLike}
                  onRemove={handleRemoveFromPlaylist}
                  onArtistClick={setSelectedArtist}
                  onAddToQueue={addToQueue}
                  emptyText="Playlistul e gol. Adaugă piese din meniul unei piese, de pe pagina Acasă."
                />
              </PlaylistsView>
            )}

            {!showArtist && tab === "home" && (
              <>
                <h1 className="greeting">{greeting()}</h1>

                {recent.length > 0 && (
                  <>
                    <h2 className="section-title">Ascultate recent</h2>
                    <RecentRow tracks={recent} currentId={current?.id ?? null} onSelect={jumpTo} />
                  </>
                )}

                <HomeShelves
                  playlists={playlists}
                  tracks={tracks}
                  onOpenPlaylist={(id) => {
                    setSelectedArtist(null);
                    setSelectedPlaylistId(id);
                    setTab("playlists");
                  }}
                  onArtistClick={setSelectedArtist}
                />

                <h2 className="section-title">Toate piesele</h2>
                {sortBar}
                {loadingTracks ? (
                  <TrackListSkeleton />
                ) : (
                  <TrackList
                    tracks={visibleTracks}
                    currentId={current?.id ?? null}
                    isPlaying={isPlaying}
                    onSelect={jumpTo}
                    currentUser={user}
                    likedIds={likedIds}
                    onToggleLike={handleToggleLike}
                    onEdit={setEditing}
                    canEditAll={isAdmin}
                    onDelete={handleDelete}
                    onArtistClick={setSelectedArtist}
                    onAddToQueue={addToQueue}
                    playlists={playlists}
                    onTogglePlaylist={handleTogglePlaylist}
                    emptyText={emptyFiltered}
                  />
                )}
              </>
            )}

            {!showArtist && tab === "liked" && (
              <>
                <h1 className="greeting">Piese apreciate</h1>
                {sortBar}
                {loadingTracks ? (
                  <TrackListSkeleton rows={4} />
                ) : (
                  <TrackList
                    tracks={visibleTracks}
                    currentId={current?.id ?? null}
                    isPlaying={isPlaying}
                    onSelect={jumpTo}
                    currentUser={user}
                    likedIds={likedIds}
                    onToggleLike={handleToggleLike}
                    onEdit={setEditing}
                    canEditAll={isAdmin}
                    onArtistClick={setSelectedArtist}
                    onAddToQueue={addToQueue}
                    playlists={playlists}
                    onTogglePlaylist={handleTogglePlaylist}
                    emptyText={
                      emptyFiltered ??
                      "Încă nu ai apreciat nicio piesă. Apasă inima de lângă o piesă ca să o găsești aici."
                    }
                  />
                )}
              </>
            )}

            {!showArtist && tab === "search" && (
              <>
                <h1 className="greeting">Caută</h1>
                <div className="search-field">
                  <svg
                    className="search-field-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="7" />
                    <path d="M20 20l-3.6-3.6" />
                  </svg>
                  <input
                    type="search"
                    placeholder="Caută o piesă sau un artist"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="spotify-input"
                    enterKeyHint="search"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                  />
                </div>
                {sortBar}
                {loadingTracks ? (
                  <TrackListSkeleton rows={4} />
                ) : (
                  <TrackList
                    tracks={visibleTracks}
                    currentId={current?.id ?? null}
                    isPlaying={isPlaying}
                    onSelect={jumpTo}
                    currentUser={user}
                    likedIds={likedIds}
                    onToggleLike={handleToggleLike}
                    onEdit={setEditing}
                    canEditAll={isAdmin}
                    onDelete={handleDelete}
                    onArtistClick={setSelectedArtist}
                    onAddToQueue={addToQueue}
                    playlists={playlists}
                    onTogglePlaylist={handleTogglePlaylist}
                    emptyText={emptyFiltered}
                  />
                )}
              </>
            )}
          </div>
        </div>
      </main>

      <NowPlaying
        track={current}
        isPlaying={isPlaying}
        shuffle={shuffle}
        upcoming={upcoming}
        onSelect={jumpTo}
        onOpenFullscreen={() => setFullscreen(true)}
        queue={queue}
        onPlayFromQueue={playFromQueue}
        onRemoveFromQueue={removeFromQueue}
        onMoveInQueue={moveInQueue}
        onClearQueue={clearQueue}
        onArtistClick={openArtist}
      />

      <MobileNav tab={tab} onChange={changeTab} />

      {editing && (
        <EditTrackModal
          key={editing.id}
          track={editing}
          onClose={() => setEditing(null)}
          onSave={(title, artist, cover) => handleEditSave(editing.id, title, artist, cover)}
        />
      )}

      {current && (
        // Click pe coperta sau pe titlul din player deschide ecranul mare
        <div
          className="player-host"
          style={{ display: "contents" }}
          onClick={(e) => {
            if ((e.target as HTMLElement).closest(".player-left-info")) setFullscreen(true);
          }}
        >
          <Player
            track={current}
            shuffle={shuffle}
            repeat={repeat}
            replayTick={replayTick}
            onToggleShuffle={() => setShuffle((s) => !s)}
            onCycleRepeat={cycleRepeat}
            onPlayingChange={setIsPlaying}
            onPrev={goPrev}
            onNext={goNext}
            onArtistClick={openArtist}
          />
        </div>
      )}

      {fullscreen && current && (
        <FullPlayer
          track={current}
          isPlaying={isPlaying}
          onClose={closeFullscreen}
          onPrev={goPrev}
          onNext={goNext}
          onToggle={togglePlay}
          shuffle={shuffle}
          repeat={repeat}
          onToggleShuffle={() => setShuffle((s) => !s)}
          onCycleRepeat={cycleRepeat}
          liked={likedIds.has(current.id)}
          onToggleLike={() => {
            // folosim varianta din listă, ca inimioara să fie la fel peste tot
            const fresh = tracks.find((t) => t.id === current.id) ?? current;
            handleToggleLike(fresh);
          }}
          queue={queue}
          upcoming={upcoming}
          onPlayFromQueue={playFromQueue}
          onRemoveFromQueue={removeFromQueue}
          onMoveInQueue={moveInQueue}
          onClearQueue={clearQueue}
          onSelectUpcoming={jumpTo}
          onArtistClick={openArtist}
        />
      )}
    </div>
  );
}

export default App;