'use client';

import { useEffect, useMemo, useState } from 'react';
import { onSnapshot } from 'firebase/firestore';
import { onAuthStateChanged, signInAnonymously, type User } from 'firebase/auth';
import { Archive, ChevronLeft, ChevronRight, Clapperboard, LogOut, RefreshCw, Vote } from 'lucide-react';
import { getFirebase, isFirebaseConfigured } from '@/lib/firebase';
import { checkIsAdmin, paths, toBallot, toEdition, toMovie } from '@/lib/data';
import { loadPlayer, savePlayer } from '@/lib/nickname';
import { describeError } from '@/lib/toast';
import { PHASE_LABELS, type Ballot, type Edition, type Movie, type Player } from '@/lib/types';
import { LoginScreen } from '@/components/LoginScreen';
import { NominationPhase } from '@/components/NominationPhase';
import { VotingPhase } from '@/components/VotingPhase';
import { ResultsPhase } from '@/components/ResultsPhase';
import { AdminPanel } from '@/components/AdminPanel';
import { ArchiveView } from '@/components/ArchiveView';
import { ARCHIVE, archiveFor } from '@/lib/archive';
import { FullScreenMessage, Spinner, Toaster } from '@/components/ui';

const PHASE_DOT = { nomination: 'bg-blue-500', voting: 'bg-green-500', results: 'bg-yellow-500' };

type View = 'filmy' | 'hlasovani';

/** `?rocnik=2019&zobrazit=filmy` – lets people share a link to a given year/view. */
function readUrlState(): { year: number | null; view: View | null } {
  if (typeof window === 'undefined') return { year: null, view: null };
  const q = new URLSearchParams(window.location.search);
  const year = Number(q.get('rocnik')) || null;
  const v = q.get('zobrazit');
  return { year, view: v === 'filmy' || v === 'hlasovani' ? v : null };
}

function writeUrlState(year: number | null, view: View | null) {
  const q = new URLSearchParams(window.location.search);
  if (year) q.set('rocnik', String(year)); else q.delete('rocnik');
  if (view) q.set('zobrazit', view); else q.delete('zobrazit');
  const qs = q.toString();
  window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`);
}

export default function Home() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [fatalError, setFatalError] = useState<string | null>(null);
  const [player, setPlayer] = useState<Player | null>(() => (typeof window === 'undefined' ? null : loadPlayer()));
  const [isAdmin, setIsAdmin] = useState(false);

  const [configLoaded, setConfigLoaded] = useState(false);
  const [currentEditionId, setCurrentEditionId] = useState<string | null>(null);
  const [editions, setEditions] = useState<Edition[]>([]);
  const [editionsLoaded, setEditionsLoaded] = useState(false);
  const [selectedYear, setSelectedYear] = useState<number | null>(() => readUrlState().year);
  const [view, setView] = useState<View | null>(() => readUrlState().view);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [ballots, setBallots] = useState<Ballot[]>([]);
  const [dataError, setDataError] = useState<string | null>(null);

  // --- Auth: every visitor gets an anonymous Firebase session (needed by security rules).
  useEffect(() => {
    if (!isFirebaseConfigured()) return;
    const { auth } = getFirebase();
    return onAuthStateChanged(auth, u => {
      if (u) {
        setAuthUser(u);
        checkIsAdmin(u.uid).then(setIsAdmin);
      } else {
        setAuthUser(null);
        signInAnonymously(auth).catch(err => setFatalError(describeError(err, 'Nepodařilo se připojit.')));
      }
    });
  }, []);

  // --- Global data: config + list of editions.
  useEffect(() => {
    if (!authUser) return;
    const onError = (err: unknown) => setDataError(describeError(err, 'Nepodařilo se načíst data.'));
    const unsubConfig = onSnapshot(paths.config(), snap => {
      setCurrentEditionId((snap.data()?.currentEdition as string | undefined) ?? null);
      setConfigLoaded(true);
      setDataError(null);
    }, onError);
    const unsubEditions = onSnapshot(paths.editions(), snap => {
      setEditions(snap.docs.map(d => toEdition(d.id, d.data())).sort((a, b) => b.year - a.year));
      setEditionsLoaded(true);
    }, onError);
    return () => { unsubConfig(); unsubEditions(); };
  }, [authUser]);

  // Years come from two sources: Firestore editions (voting) and the static archive (screened films).
  const years = useMemo(
    () => [...new Set([...editions.map(e => e.year), ...ARCHIVE.map(a => a.year)])].sort((a, b) => b - a),
    [editions],
  );
  const currentEdition = editions.find(e => e.id === currentEditionId) ?? null;
  const currentYear = currentEdition?.year ?? years[0];
  const viewedYear = selectedYear != null && years.includes(selectedYear) ? selectedYear : currentYear;
  const edition = useMemo(
    () => editions.find(e => e.year === viewedYear && e.id === currentEditionId) ?? editions.find(e => e.year === viewedYear) ?? null,
    [editions, viewedYear, currentEditionId],
  );
  const viewedId = edition?.id ?? null;
  const archive = archiveFor(viewedYear);

  const selectYear = (year: number) => {
    const next = year === currentYear ? null : year;
    setSelectedYear(next);
    writeUrlState(next, view);
  };
  const selectView = (v: View) => {
    setView(v);
    writeUrlState(selectedYear, v);
  };

  // --- Data of the edition being viewed.
  useEffect(() => {
    if (!authUser || !viewedId) return;
    const onError = (err: unknown) => setDataError(describeError(err, 'Nepodařilo se načíst data.'));
    const unsubMovies = onSnapshot(paths.movies(viewedId), snap => {
      setMovies(snap.docs.map(d => toMovie(d.id, d.data({ serverTimestamps: 'estimate' }))));
    }, onError);
    const unsubVotes = onSnapshot(paths.votes(viewedId), snap => {
      setBallots(snap.docs.map(d => toBallot(d.id, d.data())));
    }, onError);
    return () => { unsubMovies(); unsubVotes(); setMovies([]); setBallots([]); };
  }, [authUser, viewedId]);

  const login = (p: Player) => { savePlayer(p); setPlayer(p); };
  const logout = () => { savePlayer(null); setPlayer(null); };

  const blockingError = isFirebaseConfigured()
    ? fatalError
    : 'Chybí konfigurace Firebase (proměnné NEXT_PUBLIC_FIREBASE_*).';

  if (blockingError) {
    return (
      <FullScreenMessage>
        <p className="text-red-400">{blockingError}</p>
        <button onClick={() => window.location.reload()} className="inline-flex items-center gap-2 bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded"><RefreshCw size={16} /> Zkusit znovu</button>
      </FullScreenMessage>
    );
  }

  if (!authUser) return <FullScreenMessage><Spinner label="Připojuji…" /></FullScreenMessage>;

  // Login (nickname) is only needed while people nominate or vote; otherwise anyone can browse.
  const loginRequired = Boolean(currentEdition && !currentEdition.archived && currentEdition.phase !== 'results');
  if (!player) {
    if (!(configLoaded && editionsLoaded) && !dataError) return <FullScreenMessage><Spinner /></FullScreenMessage>;
    if (loginRequired) return <><LoginScreen onLogin={login} /><Toaster /></>;
  }

  const isCurrent = edition?.id === currentEditionId;
  const readOnly = !edition || edition.archived || !isCurrent;
  const phase = edition ? (readOnly ? 'results' : edition.phase) : null;
  const live = Boolean(edition && !readOnly && edition.phase !== 'results');
  // A running nomination/vote wins by default; otherwise the screened films are the more interesting page.
  const defaultView: View = live || !archive ? 'hlasovani' : 'filmy';
  const activeView: View = view === 'filmy' && archive ? 'filmy' : view === 'hlasovani' && edition ? 'hlasovani' : defaultView;
  const yearIndex = years.indexOf(viewedYear);

  return (
    <div className="min-h-screen bg-black text-gray-200 font-sans selection:bg-yellow-500 selection:text-black pb-20">
      <Toaster />
      <div className="max-w-4xl mx-auto p-4 md:p-8">
        <header className="flex justify-between items-end gap-4 mb-8 border-b border-gray-800 pb-4 flex-wrap">
          <div className="space-y-2">
            <h1 className="text-4xl font-black text-white tracking-tighter uppercase">
              <span className="text-yellow-500">KUHO</span>{viewedYear && <span className="text-gray-500 text-2xl ml-2">{viewedYear}</span>}
            </h1>
            {(edition || archive) && (
              <div className="flex items-center gap-2 text-sm text-gray-400">
                {!edition || readOnly ? (
                  <><Archive size={14} /> <span className="text-white uppercase font-bold tracking-wide">{!edition || edition.archived || viewedYear < currentYear ? 'Archiv' : 'Jiný ročník'}</span></>
                ) : (
                  <><span className={`w-2 h-2 rounded-full ${PHASE_DOT[edition.phase]}`}></span>
                    Aktuální stav: <span className="text-white uppercase font-bold tracking-wide">{PHASE_LABELS[edition.phase]}</span></>
                )}
              </div>
            )}
          </div>
          <div className="flex items-end gap-4">
            {years.length > 1 && (
              <div className="text-xs text-gray-500">
                <label htmlFor="year-select">Ročník</label>
                <div className="flex items-center gap-1 mt-1">
                  <button onClick={() => selectYear(years[yearIndex + 1])} disabled={yearIndex >= years.length - 1} aria-label="Starší ročník" className="p-1 rounded text-gray-400 hover:text-white hover:bg-gray-800 disabled:opacity-30 disabled:hover:bg-transparent"><ChevronLeft size={16} /></button>
                  <select id="year-select" value={viewedYear} onChange={e => selectYear(Number(e.target.value))} className="bg-gray-900 border border-gray-700 rounded px-2 py-1 text-sm text-white">
                    {years.map(y => (
                      <option key={y} value={y}>{y}{y === currentYear ? ' (aktuální)' : ''}</option>
                    ))}
                  </select>
                  <button onClick={() => selectYear(years[yearIndex - 1])} disabled={yearIndex <= 0} aria-label="Novější ročník" className="p-1 rounded text-gray-400 hover:text-white hover:bg-gray-800 disabled:opacity-30 disabled:hover:bg-transparent"><ChevronRight size={16} /></button>
                </div>
              </div>
            )}
            {player && (
              <div className="text-right">
                <div className="text-xs text-gray-500">Přihlášen/a jako</div>
                <div className="font-bold text-yellow-500">{player.name}</div>
                <button onClick={logout} className="text-xs text-gray-500 hover:text-white mt-1 inline-flex items-center gap-1 transition-colors">
                  <LogOut size={10} /> Odhlásit
                </button>
              </div>
            )}
          </div>
        </header>

        {dataError && (
          <div className="mb-6 p-3 rounded border border-red-800 bg-red-950/40 text-red-300 text-sm flex justify-between items-center gap-4">
            <span>{dataError}</span>
            <button onClick={() => window.location.reload()} className="shrink-0 inline-flex items-center gap-1 underline"><RefreshCw size={14} /> Načíst znovu</button>
          </div>
        )}

        <main>
          {!configLoaded && !dataError && <Spinner />}
          {configLoaded && !edition && !archive && (
            <p className="text-center text-gray-400 py-16">Letošní ročník ještě nebyl založen. Vydrž, admin to brzy spustí. 🎬</p>
          )}
          {configLoaded && (edition || archive) && (
            <ViewSwitch
              active={activeView}
              onChange={selectView}
              filmsCount={archive?.stats.count ?? null}
              votingLabel={!edition ? null : live ? PHASE_LABELS[edition.phase] : 'Hlasování'}
              live={live}
            />
          )}
          {configLoaded && activeView === 'filmy' && archive && <ArchiveView archive={archive} onSelectYear={selectYear} />}
          {activeView === 'hlasovani' && edition && player && phase === 'nomination' && <NominationPhase edition={edition} player={player} movies={movies} isAdmin={isAdmin} />}
          {activeView === 'hlasovani' && edition && player && phase === 'voting' && <VotingPhase edition={edition} player={player} movies={movies} ballots={ballots} />}
          {activeView === 'hlasovani' && edition && phase === 'results' && <ResultsPhase edition={edition} movies={movies} ballots={ballots} />}
        </main>

        <AdminPanel
          uid={authUser.uid}
          isAdmin={isAdmin}
          onAdminChange={setIsAdmin}
          editions={editions}
          currentEditionId={currentEditionId}
          edition={edition}
          movies={movies}
          ballots={ballots}
        />
      </div>
    </div>
  );
}

interface ViewSwitchProps {
  active: View;
  onChange: (v: View) => void;
  /** null = no archive for this year */
  filmsCount: number | null;
  /** null = this year had no voting in the app */
  votingLabel: string | null;
  live: boolean;
}

/** Segmented control: screened films vs. voting of the selected year. */
function ViewSwitch({ active, onChange, filmsCount, votingLabel, live }: ViewSwitchProps) {
  const base = 'flex-1 sm:flex-none inline-flex items-center justify-center gap-2 whitespace-nowrap px-3 sm:px-4 py-2 rounded-md text-sm font-bold transition-colors';
  const tab = (v: View) => (active === v ? `${base} bg-yellow-500 text-black shadow` : `${base} text-gray-400 hover:text-white hover:bg-gray-800`);
  const disabled = `${base} text-gray-600 cursor-not-allowed`;
  return (
    <div className="mb-8">
      <div role="tablist" aria-label="Co zobrazit" className="flex sm:inline-flex gap-1 p-1 rounded-lg bg-gray-900 border border-gray-800">
        {filmsCount != null ? (
          <button role="tab" aria-selected={active === 'filmy'} onClick={() => onChange('filmy')} className={tab('filmy')}>
            <Clapperboard size={16} /> Promítané filmy
            <span className={`text-xs font-normal ${active === 'filmy' ? 'text-black/60' : 'text-gray-500'}`}>{filmsCount}</span>
          </button>
        ) : (
          <span role="tab" aria-disabled="true" title="Seznam promítaných filmů zatím není" className={disabled}><Clapperboard size={16} /> Promítané filmy</span>
        )}
        {votingLabel ? (
          <button role="tab" aria-selected={active === 'hlasovani'} onClick={() => onChange('hlasovani')} className={tab('hlasovani')}>
            {live ? (
              <span className="relative flex w-2 h-2">
                <span className="absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75 animate-ping"></span>
                <span className="relative inline-flex rounded-full w-2 h-2 bg-green-500"></span>
              </span>
            ) : <Vote size={16} />}
            {votingLabel}
          </button>
        ) : (
          <span role="tab" aria-disabled="true" title="V tomhle ročníku se v aplikaci nehlasovalo" className={disabled}><Vote size={16} /> Hlasování</span>
        )}
      </div>
      {!votingLabel && <p className="text-xs text-gray-600 mt-2">V aplikaci hlasujeme až od roku 2025 – u starších ročníků zůstal jen seznam promítaných filmů.</p>}
    </div>
  );
}
