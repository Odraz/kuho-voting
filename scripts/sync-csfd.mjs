#!/usr/bin/env node
/**
 * Downloads film details for every film in lib/archive/screenings.ts from ČSFD,
 * writes lib/archive/csfd.json and prints the per-year statistics for a check.
 *
 *   npm run sync-csfd            # uses cached pages in .csfd-cache/
 *   npm run sync-csfd -- --fresh # re-download everything (e.g. to refresh ratings)
 *
 * Requires Node 22.18+ (imports the TypeScript sources directly).
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SCREENINGS } from '../lib/archive/screenings.ts';
import { resolveYear, formatDuration, formatNumber, computeOverallStats } from '../lib/archive/stats.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cacheDir = path.join(root, '.csfd-cache');
const outFile = path.join(root, 'lib', 'archive', 'csfd.json');
const fresh = process.argv.includes('--fresh');

const decode = s => s
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const text = s => decode(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function page(id) {
  const file = path.join(cacheDir, `film-${id}.html`);
  if (!fresh && existsSync(file)) return readFile(file, 'utf8');
  const res = await fetch(`https://www.csfd.cz/film/${id}/`, { redirect: 'follow' });
  const html = await res.text();
  if (!res.ok) throw new Error(`ČSFD ${id}: HTTP ${res.status}`);
  if (/Making sure you.*not a bot/i.test(html)) throw new Error(`ČSFD ${id}: blocked by bot protection, try again later`);
  await writeFile(file, html);
  await sleep(800);
  return html;
}

function parse(id, html) {
  const ldRaw = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
  const ld = ldRaw ? JSON.parse(ldRaw) : {};
  const title = text(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '') || decode(ld.name ?? '');

  // <div class="origin">Itálie / USA • <span>1979 • </span>102 min (Alternativní 180 min)</div>
  const originHtml = html.match(/<div class="origin">([\s\S]*?)<\/div>/)?.[1] ?? '';
  const parts = originHtml.split(/<span class="bullet"><\/span>/).map(text).filter(Boolean);
  const countries = (parts[0] && !/^\d{4}/.test(parts[0]) ? parts[0] : '').split('/').map(s => s.trim()).filter(Boolean);
  const runtimePart = parts.find(p => /\d+\s*min/.test(p)) ?? '';
  const versions = runtimePart.match(/\((.*)\)/)?.[1];
  const yearMatch = originHtml.match(/\b(18|19|20)\d{2}\b/);

  const runtime = Number(ld.duration?.match(/PT(\d+)M/)?.[1] ?? runtimePart.match(/(\d+)\s*min/)?.[1]) || null;
  const genres = (html.match(/<div class="genres">([\s\S]*?)<\/div>/)?.[1] ?? '').split(/<span class="bullet"><\/span>/).map(text).filter(Boolean);
  // The span after <h1> is either the kind of work ("TV film") or the kind of title ("festivalový název").
  const typeLabel = text(html.match(/<\/h1>\s*<span class="type">\(([^)]*)\)<\/span>/)?.[1] ?? '');
  const kind = typeLabel && !/název$/.test(typeLabel) ? typeLabel : undefined;
  const url = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1] ?? `https://www.csfd.cz/film/${id}/`;
  const ratingValue = ld.aggregateRating?.ratingValue;

  // Alternative names: <img ... class="flag" title="USA" .../> Name
  const names = [...html.matchAll(/<img[^>]*class="flag"[^>]*title="([^"]+)"[^>]*\/?>\s*([^<]+)/g)].map(m => ({ country: decode(m[1]), name: text(m[2]) }));
  const local = ['Česko', 'Slovensko', 'Československo'];
  const english = names.find(n => ['USA', 'Velká Británie'].includes(n.country))?.name;
  const isLocal = countries.length > 0 && countries.every(c => local.includes(c));
  const aka = !isLocal && english && english.toLowerCase() !== title.toLowerCase() ? english : undefined;

  return {
    id,
    title,
    ...(aka ? { aka } : {}),
    year: Number(ld.dateCreated) || (yearMatch ? Number(yearMatch[0]) : null),
    runtime,
    ...(versions ? { versions } : {}),
    countries,
    genres,
    rating: typeof ratingValue === 'number' ? Math.round(ratingValue) : null,
    ...(kind ? { kind } : {}),
    ...(ld.image && !/empty-image/.test(ld.image) ? { poster: ld.image.replace(/\/resized\/w\d+\//, '/resized/w140/') } : {}),
    url: url.startsWith('http') ? url : `https://www.csfd.cz${url}`,
  };
}

await mkdir(cacheDir, { recursive: true });
const ids = [...new Set(SCREENINGS.flatMap(y => y.films.map(f => f.csfd)))].sort((a, b) => a - b);
const films = {};
for (const id of ids) {
  films[id] = parse(id, await page(id));
  if (!films[id].runtime) console.warn(`! ${id} ${films[id].title}: runtime missing`);
}
await writeFile(outFile, JSON.stringify(films, null, 1) + '\n');
console.log(`Wrote ${ids.length} films to ${path.relative(root, outFile)}\n`);

// --- Report & sanity checks ---------------------------------------------------
let problems = 0;
const years = SCREENINGS.map(y => resolveYear(y, films));
for (const y of years) {
  const dup = y.films.map(f => f.csfd).filter((id, i, a) => a.indexOf(id) !== i);
  if (dup.length) { problems++; console.error(`! ${y.year}: duplicate films ${dup.join(', ')}`); }
  const s = y.stats;
  const names = list => list.map(f => `${f.film.title}${f.version ? ` – ${f.version.label}` : ''} (${f.minutes} min)`).join(', ');
  console.log(`${y.year}  ${s.count} filmů${s.bonus.length ? ` + ${s.bonus.length} bonus` : ''}`);
  console.log(`  celkem ${s.totalMinutes} min (${formatDuration(s.totalMinutes)})${s.partial.length ? `, reálně promítnuto ${s.screenedMinutes} min` : ''}`);
  console.log(`  průměr ${formatNumber(s.average)} min, medián ${formatNumber(s.median)} min`);
  console.log(`  nejkratší ${names(s.shortest)}, nejdelší ${names(s.longest)}`);
  for (const f of y.films) console.log(`    ${String(f.csfd).padStart(8)}  ${String(f.minutes).padStart(3)} min  ${f.film.year}  ${f.film.title}${f.bonus ? '  [bonus]' : ''}${f.fraction ? `  [${formatNumber(f.fraction, 2)}]` : ''}`);
}
const all = computeOverallStats(years);
console.log(`\nVšechny ročníky: ${all.count} projekcí, ${formatDuration(all.totalMinutes)}`);
const again = ids.filter(id => years.filter(y => y.films.some(f => f.csfd === id)).length > 1);
if (again.length) console.log(`Promítnuto ve více ročnících: ${again.map(id => films[id].title).join(', ')}`);
if (problems) process.exit(1);
