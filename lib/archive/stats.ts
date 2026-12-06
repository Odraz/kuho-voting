// Pure helpers shared by the app and by `scripts/sync-csfd.mjs` (keep value imports out of this file).
import type { Day, Screening, ScreeningYear } from './screenings';

/** Film details downloaded from ČSFD (see `csfd.json`). */
export interface CsfdFilm {
  id: number;
  title: string;
  /** English / original name when it differs from the Czech title. */
  aka?: string;
  year: number | null;
  /** Main runtime in minutes according to ČSFD. */
  runtime: number | null;
  /** Other versions as listed by ČSFD, e.g. "Director's Cut: 77 min". */
  versions?: string;
  countries: string[];
  genres: string[];
  /** ČSFD rating in % (rounded). */
  rating: number | null;
  /** e.g. "TV film", "amatérský film". */
  kind?: string;
  poster?: string;
  url: string;
}

export interface ArchiveFilm extends Screening {
  film: CsfdFilm;
  /** Runtime of the screened version (main runtime unless `version` says otherwise). */
  minutes: number;
}

export interface ArchiveYear {
  year: number;
  note?: string;
  films: ArchiveFilm[];
  stats: YearStats;
}

export interface YearStats {
  /** Programme films (bonus extras excluded). */
  count: number;
  totalMinutes: number;
  /** Minutes really on screen – partial screenings counted by their fraction. */
  screenedMinutes: number;
  average: number;
  median: number;
  shortest: ArchiveFilm[];
  longest: ArchiveFilm[];
  oldest: ArchiveFilm[];
  newest: ArchiveFilm[];
  averageRating: number | null;
  bestRated: ArchiveFilm[];
  worstRated: ArchiveFilm[];
  countries: number;
  partial: ArchiveFilm[];
  bonus: ArchiveFilm[];
}

export function resolveYear(entry: ScreeningYear, csfd: Record<string, CsfdFilm>): ArchiveYear {
  const films = entry.films.map(s => {
    const film = csfd[String(s.csfd)];
    if (!film) throw new Error(`ČSFD data for film ${s.csfd} (${entry.year}) are missing – run npm run sync-csfd.`);
    return { ...s, film, minutes: s.version?.runtime ?? film.runtime ?? 0 };
  });
  return { year: entry.year, note: entry.note, films, stats: computeStats(films) };
}

/** All films sharing the extreme value (ties are kept). */
function extremes(films: ArchiveFilm[], value: (f: ArchiveFilm) => number | null, pick: 'min' | 'max'): ArchiveFilm[] {
  const withValue = films.filter(f => value(f) != null);
  if (!withValue.length) return [];
  const values = withValue.map(f => value(f) as number);
  const target = pick === 'min' ? Math.min(...values) : Math.max(...values);
  return withValue.filter(f => value(f) === target);
}

export function median(values: number[]): number {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export function computeStats(all: ArchiveFilm[]): YearStats {
  const films = all.filter(f => !f.bonus);
  const minutes = films.map(f => f.minutes);
  const total = minutes.reduce((a, b) => a + b, 0);
  const ratings = films.map(f => f.film.rating).filter((r): r is number => r != null);
  return {
    count: films.length,
    totalMinutes: total,
    screenedMinutes: Math.round(films.reduce((a, f) => a + f.minutes * (f.fraction ?? 1), 0)),
    average: films.length ? total / films.length : 0,
    median: median(minutes),
    shortest: extremes(films, f => f.minutes, 'min'),
    longest: extremes(films, f => f.minutes, 'max'),
    oldest: extremes(films, f => f.film.year, 'min'),
    newest: extremes(films, f => f.film.year, 'max'),
    averageRating: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null,
    bestRated: extremes(films, f => f.film.rating, 'max'),
    worstRated: extremes(films, f => f.film.rating, 'min'),
    countries: new Set(films.flatMap(f => f.film.countries)).size,
    partial: films.filter(f => f.fraction != null && f.fraction < 1),
    bonus: all.filter(f => f.bonus),
  };
}

/** Stats over several years (programme films only, every screening counts). */
export function computeOverallStats(years: ArchiveYear[]): YearStats {
  return computeStats(years.flatMap(y => y.films));
}

export function groupByDay(films: ArchiveFilm[]): { day: Day | null; films: ArchiveFilm[] }[] {
  if (!films.some(f => f.day)) return [{ day: null, films }];
  const groups: { day: Day | null; films: ArchiveFilm[] }[] = [];
  for (const f of films) {
    const day = f.day ?? null;
    const last = groups[groups.length - 1];
    if (last && last.day === day) last.films.push(f);
    else groups.push({ day, films: [f] });
  }
  return groups;
}

// --- Formatting --------------------------------------------------------------

const cz = (n: number, digits = 0) => n.toLocaleString('cs-CZ', { minimumFractionDigits: digits, maximumFractionDigits: digits });

export function formatNumber(n: number, maxDigits = 1): string {
  return Number.isInteger(n) ? cz(n) : cz(Math.round(n * 10 ** maxDigits) / 10 ** maxDigits, maxDigits);
}

function plural(n: number, one: string, few: string, many: string) {
  if (n === 1) return one;
  if (n >= 2 && n <= 4) return few;
  return many;
}

/** 1238 → "20 hodin a 38 minut" */
export function formatDuration(totalMinutes: number): string {
  const m = Math.round(totalMinutes);
  const h = Math.floor(m / 60);
  const rest = m % 60;
  const hours = `${h} ${plural(h, 'hodina', 'hodiny', 'hodin')}`;
  const mins = `${rest} ${plural(rest, 'minuta', 'minuty', 'minut')}`;
  if (!h) return mins;
  if (!rest) return hours;
  return `${hours} a ${mins}`;
}

/** 123.8 → "2 h 4 min" (short form) */
export function formatShortDuration(totalMinutes: number): string {
  const m = Math.round(totalMinutes);
  const h = Math.floor(m / 60);
  const rest = m % 60;
  if (!h) return `${rest} min`;
  return rest ? `${h} h ${rest} min` : `${h} h`;
}
