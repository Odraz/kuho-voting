'use client';

import { useState } from 'react';
import { CalendarDays, Clapperboard, Clock, ExternalLink, Film, Hourglass, Popcorn, Ruler, Sigma, Star } from 'lucide-react';
import {
  ARCHIVE, ARCHIVE_TOTAL, formatDuration, formatNumber, formatShortDuration, groupByDay,
  type ArchiveFilm, type ArchiveYear, type YearStats,
} from '@/lib/archive';

interface Props {
  archive: ArchiveYear;
  onSelectYear: (year: number) => void;
}

export function ArchiveView({ archive, onSelectYear }: Props) {
  return (
    <div className="space-y-10">
      <YearStatsPanel archive={archive} />
      <FilmList archive={archive} />
      <AllYears selected={archive.year} onSelectYear={onSelectYear} />
    </div>
  );
}

// --- Helpers -----------------------------------------------------------------

const filmName = (f: ArchiveFilm) => `${f.film.title}${f.version ? ` – ${f.version.label}` : ''}`;
const joinNames = (films: ArchiveFilm[]) => films.map(filmName).join(', ');
const min = (n: number) => `${formatNumber(n)} min`;

function plural(n: number, one: string, few: string, many: string) {
  return n === 1 ? one : n >= 2 && n <= 4 ? few : many;
}

function Section({ icon: Icon, title, children, aside }: { icon: typeof Film; title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section>
      <div className="flex items-baseline justify-between gap-4 mb-4">
        <h2 className="text-lg font-bold text-white flex items-center gap-2"><Icon size={18} className="text-yellow-500" /> {title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Tile({ label, value, sub, icon: Icon }: { label: string; value: React.ReactNode; sub?: React.ReactNode; icon: typeof Film }) {
  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-4 min-w-0">
      <div className="text-[11px] uppercase tracking-wider text-gray-500 font-bold flex items-center gap-1.5"><Icon size={12} /> {label}</div>
      <div className="text-2xl md:text-3xl font-black text-white mt-1 tabular-nums truncate">{value}</div>
      {sub && <div className="text-xs text-gray-400 mt-0.5">{sub}</div>}
    </div>
  );
}

// --- Year stats --------------------------------------------------------------

function YearStatsPanel({ archive }: { archive: ArchiveYear }) {
  const s = archive.stats;
  return (
    <Section icon={Sigma} title={`KUHO ${archive.year} v číslech`}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Tile icon={Film} label="Filmů" value={s.count} sub={`z ${s.countries} ${plural(s.countries, 'země', 'zemí', 'zemí')}`} />
        <Tile icon={Clock} label="Celkový čas" value={min(s.totalMinutes)} sub={formatDuration(s.totalMinutes)} />
        <Tile icon={Hourglass} label="Průměrná délka" value={min(s.average)} sub={formatDuration(s.average)} />
        <Tile icon={Ruler} label="Medián délky" value={min(s.median)} sub={formatDuration(s.median)} />
      </div>
      <div className="grid md:grid-cols-2 gap-3 mt-3">
        <Extreme label="Nejkratší film" films={s.shortest} />
        <Extreme label="Nejdelší film" films={s.longest} />
      </div>

      <WeekendStrip archive={archive} />

      <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-2 mt-5 text-sm">
        <Fact label="Nejstarší film" value={`${joinNames(s.oldest)} (${s.oldest[0]?.film.year})`} />
        <Fact label="Nejnovější film" value={`${joinNames(s.newest)} (${s.newest[0]?.film.year})`} />
        {s.averageRating != null && <Fact label="Průměrné hodnocení ČSFD" value={`${formatNumber(s.averageRating)} %`} />}
        {s.bestRated[0] && <Fact label="Nejlépe hodnocený" value={`${joinNames(s.bestRated)} (${s.bestRated[0].film.rating} %)`} />}
        {s.worstRated[0] && <Fact label="Nejhůře hodnocený" value={`${joinNames(s.worstRated)} (${s.worstRated[0].film.rating} %)`} />}
      </dl>

      <Footnotes stats={s} note={archive.note} />
    </Section>
  );
}

function Extreme({ label, films }: { label: string; films: ArchiveFilm[] }) {
  if (!films.length) return null;
  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-4 flex items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="text-[11px] uppercase tracking-wider text-gray-500 font-bold">{label}</div>
        <div className="text-white font-bold truncate" title={joinNames(films)}>{joinNames(films)}</div>
      </div>
      <div className="text-right shrink-0">
        <div className="text-xl font-black text-yellow-500 tabular-nums">{min(films[0].minutes)}</div>
        <div className="text-xs text-gray-500">{formatShortDuration(films[0].minutes)}</div>
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-gray-800/80 pb-2">
      <dt className="text-gray-500 shrink-0">{label}</dt>
      <dd className="text-gray-200 text-right">{value}</dd>
    </div>
  );
}

function Footnotes({ stats, note }: { stats: YearStats; note?: string }) {
  const lines: string[] = [];
  if (stats.partial.length) {
    lines.push(`${stats.partial.map(f => `${f.film.title} (${f.note ?? 'promítnut jen zčásti'})`).join(', ')} – ve statistice s plnou délkou; reálně se promítalo ${min(stats.screenedMinutes)} (${formatDuration(stats.screenedMinutes)}).`);
  }
  if (stats.bonus.length) {
    lines.push(`Bonus ${stats.bonus.map(f => `${f.film.title} (${min(f.minutes)})`).join(', ')} není součástí programu a do statistik se nepočítá.`);
  }
  if (note) lines.push(note);
  if (!lines.length) return null;
  return (
    <ul className="mt-4 space-y-1 text-xs text-gray-500">
      {lines.map(l => <li key={l}>* {l}</li>)}
    </ul>
  );
}

/** The whole weekend as one bar: every film is a segment proportional to its runtime. */
function WeekendStrip({ archive }: { archive: ArchiveYear }) {
  const films = archive.films.filter(f => !f.bonus);
  const total = archive.stats.totalMinutes || 1;
  const [active, setActive] = useState<ArchiveFilm | null>(null);
  const days = groupByDay(films).filter(g => g.day);

  return (
    <div className="mt-5">
      <div className="flex gap-0.5 h-7" onMouseLeave={() => setActive(null)}>
        {films.map(f => (
          <a
            key={f.csfd}
            href={f.film.url}
            target="_blank"
            rel="noreferrer"
            aria-label={`${filmName(f)}, ${f.minutes} minut`}
            onMouseEnter={() => setActive(f)}
            onFocus={() => setActive(f)}
            style={{ flexGrow: f.minutes, flexBasis: 0 }}
            className={`min-w-[3px] first:rounded-l last:rounded-r transition-colors ${active === f ? 'bg-yellow-300' : active ? 'bg-yellow-500/40' : 'bg-yellow-500/80'}`}
          />
        ))}
      </div>
      <div className="flex justify-between gap-4 mt-1.5 text-xs h-4">
        {active ? (
          <span className="text-white truncate"><span className="font-bold">{filmName(active)}</span> · {min(active.minutes)}{active.day ? ` · ${active.day}` : ''}</span>
        ) : days.length ? (
          <span className="flex w-full text-gray-500">
            {days.map(g => (
              <span key={g.day} style={{ flexGrow: g.films.reduce((a, f) => a + f.minutes, 0), flexBasis: 0 }} className="truncate border-l border-gray-700 pl-1.5">{g.day}</span>
            ))}
          </span>
        ) : (
          <span className="text-gray-500">Celý víkend jako jeden pás – najeď na film</span>
        )}
        <span className="text-gray-500 shrink-0 hidden sm:inline">{formatShortDuration(total)}</span>
      </div>
    </div>
  );
}

// --- Film list ---------------------------------------------------------------

function FilmList({ archive }: { archive: ArchiveYear }) {
  const groups = groupByDay(archive.films);
  return (
    <Section icon={Clapperboard} title="Promítané filmy" aside={<span className="text-xs text-gray-500">data z ČSFD</span>}>
      <div className="space-y-6">
        {groups.map(g => (
          <div key={g.day ?? 'all'}>
            {g.day && <h3 className="text-xs uppercase tracking-widest text-gray-500 font-bold mb-2 flex items-center gap-2"><CalendarDays size={12} /> {g.day}</h3>}
            <ol className="grid gap-2">
              {g.films.map(f => <FilmRow key={f.csfd} f={f} />)}
            </ol>
          </div>
        ))}
      </div>
    </Section>
  );
}

function ratingClass(rating: number | null) {
  if (rating == null) return 'bg-gray-800 text-gray-400';
  if (rating >= 70) return 'bg-red-700 text-white';
  if (rating >= 30) return 'bg-sky-800 text-white';
  return 'bg-gray-700 text-white';
}

function Badge({ children, tone = 'gray' }: { children: React.ReactNode; tone?: 'gray' | 'yellow' }) {
  return (
    <span className={`text-[11px] px-1.5 py-0.5 rounded border ${tone === 'yellow' ? 'border-yellow-700 bg-yellow-950/50 text-yellow-300' : 'border-gray-700 bg-gray-800 text-gray-300'}`}>{children}</span>
  );
}

function Poster({ src, alt }: { src?: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return <div className="w-12 h-[68px] rounded bg-gray-800 flex items-center justify-center text-gray-600 shrink-0"><Popcorn size={18} /></div>;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- small remote poster, no optimisation needed
    <img src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="w-12 h-[68px] rounded object-cover bg-gray-800 shrink-0" />
  );
}

function FilmRow({ f }: { f: ArchiveFilm }) {
  const { film } = f;
  const meta = [film.year, film.countries.join(' / '), `${f.minutes} min`].filter(Boolean).join(' · ');
  return (
    <li>
      <a
        href={film.url}
        target="_blank"
        rel="noreferrer"
        className={`group flex gap-3 items-center rounded-lg border p-2 pr-3 transition-colors ${f.bonus ? 'border-dashed border-gray-700 bg-transparent hover:bg-gray-900' : 'border-gray-800 bg-gray-900/60 hover:border-gray-600 hover:bg-gray-900'}`}
      >
        <Poster src={film.poster} alt={film.title} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="font-bold text-white group-hover:text-yellow-400 transition-colors">{film.title}</span>
            {film.aka && <span className="text-sm text-gray-500 truncate">{film.aka}</span>}
          </div>
          <div className="text-xs text-gray-400 mt-0.5">{meta}{film.genres.length > 0 && <span className="text-gray-500"> · {film.genres.slice(0, 3).join(', ')}</span>}</div>
          {(f.version || f.fraction || f.bonus || film.kind || f.note) && (
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {f.bonus && <Badge tone="yellow">bonus</Badge>}
              {f.version && <Badge tone="yellow">{f.version.label} verze · {f.version.runtime} min</Badge>}
              {f.fraction && <Badge tone="yellow">promítnuto {f.fraction === 0.5 ? 'z půlky' : `z ${Math.round(f.fraction * 100)} %`}</Badge>}
              {film.kind && <Badge>{film.kind}</Badge>}
              {f.note && !f.fraction && <Badge>{f.note}</Badge>}
            </div>
          )}
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <span className={`text-xs font-bold px-1.5 py-0.5 rounded tabular-nums ${ratingClass(film.rating)}`} title="Hodnocení ČSFD">{film.rating != null ? `${film.rating} %` : '–'}</span>
          <ExternalLink size={12} className="text-gray-600 group-hover:text-gray-300" />
        </div>
      </a>
    </li>
  );
}

// --- All years ---------------------------------------------------------------

function AllYears({ selected, onSelectYear }: { selected: number; onSelectYear: (year: number) => void }) {
  const t = ARCHIVE_TOTAL;
  const max = Math.max(...ARCHIVE.map(a => a.stats.totalMinutes));
  const newest = ARCHIVE[0].year;
  const oldest = ARCHIVE[ARCHIVE.length - 1].year;
  const rows: (ArchiveYear | number)[] = [];
  for (let y = newest; y >= oldest; y--) rows.push(ARCHIVE.find(a => a.year === y) ?? y);

  return (
    <Section icon={Star} title="Všechny ročníky" aside={<span className="text-xs text-gray-500">{oldest}–{newest}</span>}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <Tile icon={Film} label="Filmů celkem" value={t.count} sub={`${ARCHIVE.length} ročníků`} />
        <Tile icon={Clock} label="Celkový čas" value={`${Math.floor(t.totalMinutes / 60)} h`} sub={`${formatDuration(t.totalMinutes)} ≈ ${Math.round(t.totalMinutes / 60 / 24)} dní nonstop`} />
        <Tile icon={Hourglass} label="Průměrná délka" value={min(t.average)} sub={`medián ${min(t.median)}`} />
        <Tile icon={CalendarDays} label="Nejstarší film" value={t.oldest[0]?.film.year} sub={joinNames(t.oldest)} />
      </div>
      <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-2 mb-6 text-sm">
        <Fact label="Nejdelší film historie" value={`${joinNames(t.longest)} (${min(t.longest[0].minutes)})`} />
        <Fact label="Nejkratší film historie" value={`${joinNames(t.shortest)} (${min(t.shortest[0].minutes)})`} />
      </dl>

      <h3 className="text-xs uppercase tracking-widest text-gray-500 font-bold mb-2">Celkový čas podle ročníku</h3>
      <div className="space-y-1" role="list">
        {rows.map(r => typeof r === 'number' ? (
          <div key={r} role="listitem" className="grid grid-cols-[3rem_1fr_7.5rem] items-center gap-3 text-xs text-gray-600 h-7">
            <span className="tabular-nums">{r}</span><span className="italic">bez záznamu</span>
          </div>
        ) : (
          <button
            key={r.year}
            role="listitem"
            onClick={() => onSelectYear(r.year)}
            title={`${r.year}: ${r.stats.count} filmů, ${formatDuration(r.stats.totalMinutes)}, průměr ${min(r.stats.average)}, medián ${min(r.stats.median)}`}
            className={`w-full grid grid-cols-[3rem_1fr_7.5rem] items-center gap-3 text-left rounded px-0 h-7 group ${r.year === selected ? '' : 'hover:bg-gray-900'}`}
          >
            <span className={`tabular-nums text-sm ${r.year === selected ? 'text-yellow-400 font-bold' : 'text-gray-400 group-hover:text-white'}`}>{r.year}</span>
            <span className="h-4 min-w-0">
              <span
                style={{ width: `${(r.stats.totalMinutes / max) * 100}%` }}
                className={`block h-full rounded-r min-w-[4px] transition-colors ${r.year === selected ? 'bg-yellow-400' : 'bg-yellow-500/35 group-hover:bg-yellow-500/60'}`}
              />
            </span>
            <span className={`text-xs tabular-nums whitespace-nowrap ${r.year === selected ? 'text-white' : 'text-gray-400'}`}>
              {formatShortDuration(r.stats.totalMinutes)} <span className="text-gray-600">· {r.stats.count} filmů</span>
            </span>
          </button>
        ))}
      </div>
    </Section>
  );
}
