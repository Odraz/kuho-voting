import csfd from './csfd.json';
import { SCREENINGS } from './screenings';
import { computeOverallStats, resolveYear, type ArchiveYear, type CsfdFilm } from './stats';

export * from './stats';

/** Every KUHO with its screened films, newest first. */
export const ARCHIVE: ArchiveYear[] = SCREENINGS
  .map(y => resolveYear(y, csfd as Record<string, CsfdFilm>))
  .sort((a, b) => b.year - a.year);

export const ARCHIVE_TOTAL = computeOverallStats(ARCHIVE);

export function archiveFor(year: number | null | undefined): ArchiveYear | null {
  return ARCHIVE.find(a => a.year === year) ?? null;
}
