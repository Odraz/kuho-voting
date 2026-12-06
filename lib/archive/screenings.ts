/**
 * What was actually screened at each KUHO, keyed by ČSFD film id.
 *
 * This file is the single source of truth for the archive. Film details (title,
 * runtime, year, country, rating…) are NOT typed here – they are downloaded from
 * ČSFD by `npm run sync-csfd`, which writes `csfd.json` and prints per-year stats.
 *
 * Adding a new year: append an entry with the ČSFD ids (the number in
 * https://www.csfd.cz/film/<ID>-nazev/) and run `npm run sync-csfd`.
 */

export type Day = 'Pátek' | 'Sobota' | 'Neděle';

export interface Screening {
  /** ČSFD film id. */
  csfd: number;
  day?: Day;
  /** Short remark shown next to the film. */
  note?: string;
  /** Screened version differs from the ČSFD main runtime (e.g. an uncut version). */
  version?: { label: string; runtime: number };
  /** Only part of the film was screened (0.5 = half). Stats still use the full runtime. */
  fraction?: number;
  /** Extra that is not a regular programme film – listed, but excluded from stats. */
  bonus?: boolean;
}

export interface ScreeningYear {
  year: number;
  films: Screening[];
  /** Optional remark for the whole year. */
  note?: string;
}

export const SCREENINGS: ScreeningYear[] = [
  {
    year: 2026,
    films: [
      { csfd: 27972, day: 'Pátek' }, // Roar
      { csfd: 1899627, day: 'Pátek' }, // Uvidíš všechno
      { csfd: 12877, day: 'Sobota', version: { label: 'Uncut', runtime: 180 } }, // Caligula
      { csfd: 1499806, day: 'Sobota' }, // Bugonia
      { csfd: 592223, day: 'Sobota' }, // Prase
      { csfd: 9138, day: 'Sobota' }, // Tetsuo
      { csfd: 1723245, day: 'Sobota' }, // Slepice
      { csfd: 68837, day: 'Sobota' }, // Pokání
      { csfd: 7953, day: 'Sobota' }, // The Devils
      { csfd: 1584125, day: 'Neděle' }, // Dům bez východu
    ],
  },
  {
    year: 2025,
    films: [
      { csfd: 1664445, day: 'Pátek' }, // Sirát
      { csfd: 24715, day: 'Pátek' }, // Mandragora
      { csfd: 1535731, day: 'Pátek' }, // Na plech
      { csfd: 1530042, day: 'Pátek' }, // Hurikán
      { csfd: 1027361, day: 'Sobota' }, // Do morku kostí
      { csfd: 3372, day: 'Sobota' }, // Topení po číslech
      { csfd: 16094, day: 'Sobota' }, // Death Race 2000
      { csfd: 1476388, day: 'Sobota' }, // Jedna bitva za druhou
      { csfd: 110444, day: 'Sobota' }, // Kin-dza-dza!
      { csfd: 1452018, day: 'Sobota' }, // Letní škola, 2001
      { csfd: 18342, day: 'Sobota' }, // Pavoučí teror
      { csfd: 872708, day: 'Neděle' }, // Nebe
      { csfd: 1329730, day: 'Neděle' }, // Modlitba za Armagedon
      { csfd: 1518669, day: 'Neděle', note: 'Last, but also least' }, // Krtkův svět
      { csfd: 1612908, day: 'Neděle', note: 'Last, but also least' }, // High School Heist
    ],
  },
  {
    year: 2024,
    films: [
      { csfd: 1473914 }, // Kneecap
      { csfd: 38791 }, // Mzda strachu
      { csfd: 431725 }, // Máma má raka
      { csfd: 1479706 }, // Substance
      { csfd: 270832 }, // Jehovova pomsta
      { csfd: 132090 }, // Hezké vesnice hezky hoří
      { csfd: 884238 }, // Megalopolis
      { csfd: 600842 }, // Heavy Trip
      { csfd: 1444253 }, // Fighter
      { csfd: 1240536 }, // Stovky bobrů
      { csfd: 1313411 }, // Disco Boy
      { csfd: 271225 }, // Vojížděči vodpadků
      { csfd: 475373 }, // Den osvobození
      { csfd: 1782 }, // Crash
    ],
  },
  {
    year: 2023,
    films: [
      { csfd: 1059251 }, // On se bojí
      { csfd: 165 }, // Boj o oheň
      { csfd: 1147997 }, // Vocasy na tripu
      { csfd: 7870 }, // Německo v roce nula
      { csfd: 704415 }, // RRR
      { csfd: 210443 }, // Angst
      { csfd: 1328 }, // Oni žijí!
      { csfd: 1143534 }, // Rimini
      { csfd: 1052550 }, // Párty Hárder: Summer Massacre
      { csfd: 755072 }, // Chyby
      { csfd: 1135640 }, // Weird: The Al Yankovic Story
    ],
  },
  {
    year: 2022,
    films: [
      { csfd: 29541, day: 'Pátek' }, // La Haine
      { csfd: 1000488, day: 'Pátek' }, // Thirteen Lives
      { csfd: 40038, day: 'Sobota' }, // Cemetery Man
      { csfd: 1052728, day: 'Sobota' }, // Hit the Road
      { csfd: 88170, day: 'Sobota' }, // Pusher
      { csfd: 8344, day: 'Sobota' }, // In the Name of the Father
      { csfd: 124195, day: 'Sobota' }, // Bitva o Alžír
      { csfd: 841939, day: 'Sobota' }, // Jackass Forever
      { csfd: 56206, day: 'Sobota' }, // Swiss Army Man
      { csfd: 988751, day: 'Neděle' }, // Smolný pich aneb Pitomý porno
      { csfd: 72676, day: 'Neděle', bonus: true, note: 'Jako dip – americký pokus o remake Červeného trpaslíka' }, // Red Dwarf (USA pilot)
    ],
  },
  {
    year: 2021,
    films: [
      { csfd: 36507 }, // Shaolin fotbal
      { csfd: 975421 }, // Titan
      { csfd: 754354 }, // Párty Hárd
      { csfd: 789916 }, // Jiu Jitsu
      { csfd: 743603 }, // Hejtr
      { csfd: 76506 }, // Variola vera
      { csfd: 812644 }, // Shubh Mangal Zyada Saavdhan
      { csfd: 649810 }, // Zabiják proti své vůli
      { csfd: 657386 }, // U Zlaté rukavice
      { csfd: 723541 }, // Bídníci
      { csfd: 872 }, // Zardoz
      { csfd: 513000 }, // Králové videa
    ],
  },
  {
    year: 2019,
    films: [
      { csfd: 642698 }, // Slunovrat
      { csfd: 99087 }, // Jdi a dívej se
      { csfd: 527699 }, // Tenkrát v Hollywoodu
      { csfd: 8575 }, // Štěstí
      { csfd: 564692 }, // John Wick 3
      { csfd: 659023 }, // Nikdy nezestárnou
      { csfd: 505790 }, // Parazit
      { csfd: 343384 }, // Fateful Findings
      { csfd: 605821 }, // Umění sebeobrany
      { csfd: 617503 }, // Léto
      { csfd: 528090 }, // Ad Astra
    ],
  },
  {
    year: 2018,
    note: 'Do finále se nedostaly: Růžoví plameňáci a Berlin Calling.',
    films: [
      { csfd: 416621 }, // The Disaster Artist
      { csfd: 434636 }, // Blok 99
      { csfd: 275652 }, // Welcome Home Brother Charles
      { csfd: 530171 }, // Všechno bude fajn
      { csfd: 262537 }, // Robogejša
      { csfd: 56807 }, // Baahubali 2
      { csfd: 542209 }, // Kapitán
      { csfd: 89052 }, // Den cvoka
      { csfd: 168893 }, // Old Boy
      { csfd: 585890 }, // Tísňové volání
      { csfd: 184530 }, // Lady Terminator
      { csfd: 224878 }, // Postal
    ],
  },
  {
    year: 2017,
    films: [
      { csfd: 108934 }, // Trestanec
      { csfd: 222914 }, // Taxidermia
      { csfd: 395509 }, // Samurai Cop 2
      { csfd: 288902 }, // Orel Eddie
      { csfd: 292664 }, // Who Killed Captain Alex?
      { csfd: 421906 }, // Hon na pačlověky
      { csfd: 397905 }, // Fan
      { csfd: 343017 }, // Žralokonádo
      { csfd: 15745 }, // Jakubův žebřík
      { csfd: 374067 }, // Bílý Bůh
      { csfd: 15294 }, // Komando
      { csfd: 544827 }, // Mečiar
    ],
  },
  {
    year: 2016,
    films: [
      { csfd: 374793 }, // Grimsby
      { csfd: 21635 }, // Flash Gordon
      { csfd: 1329 }, // Věc
      { csfd: 309345 }, // Zombie Ass
      { csfd: 1683043, fraction: 1 / 2, note: 'promítnuta jen půlka' }, // Pán rohlíků
      { csfd: 30994 }, // Saulův syn
      { csfd: 209259 }, // Samurai Cop
      { csfd: 374052 }, // Kmen
      { csfd: 328872 }, // Kluk ve světě příšer
      { csfd: 45771 }, // Under sandet
      { csfd: 270365 }, // The Room
      { csfd: 286801, fraction: 1 / 3, note: 'promítnuta jen třetina' }, // Rubber
    ],
  },
  {
    year: 2015,
    films: [
      { csfd: 272160 }, // Pomáhat a chránit
      { csfd: 248800 }, // Mrtvý sníh
      { csfd: 357422 }, // Interview
      { csfd: 6851 }, // Faust
      { csfd: 24235 }, // Vojna a mír
      { csfd: 358014 }, // Dead Snow: Rudí vs. Mrtví
      { csfd: 1084 }, // Můj nejmilejší bar
      { csfd: 370681 }, // Co jsme komu udělali?
      { csfd: 351648 }, // Coherence
      { csfd: 141680 }, // Harakiri
      { csfd: 49357 }, // Kung Prásk: Smrtonosná smrt
      { csfd: 203234 }, // Dünyayı Kurtaran Adam
      { csfd: 324487 }, // Final Cut – Dámy a pánové
      { csfd: 8 }, // Přísně tajné!
    ],
  },
];
