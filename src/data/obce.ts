import oblasti from './vetrne-oblasti.json';

/** [kód obce, název, okres, PSČ, šířka, délka] */
export type ObecRadek = [number, string, string, string, number, number];

export interface Obec {
  kod: number;
  nazev: string;
  okres: string;
  psc: string;
  lat: number;
  lon: number;
}

const naObec = ([kod, nazev, okres, psc, lat, lon]: ObecRadek): Obec => ({ kod, nazev, okres, psc, lat, lon });

let cache: Promise<Obec[]> | undefined;

/** Načte seznam obcí (asi 370 kB) až při prvním použití. */
export function nactiObce(): Promise<Obec[]> {
  cache ??= fetch('./obce.json')
    .then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json() as Promise<ObecRadek[]>;
    })
    .then((rows) => rows.map(naObec))
    .catch((e) => {
      cache = undefined;
      throw e;
    });
  return cache;
}

/** Malá písmena bez diakritiky a mezer navíc. */
export const normalizuj = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

/** Hledá podle začátku PSČ, nebo podle názvu (nejdřív shoda začátku, pak kdekoli). */
export function hledej(obce: Obec[], dotaz: string, max = 8): Obec[] {
  const q = normalizuj(dotaz);
  if (!q) return [];
  const cislice = q.replace(/\s/g, '');
  if (/^\d+$/.test(cislice)) return obce.filter((o) => o.psc.startsWith(cislice)).slice(0, max);
  const zacatek: Obec[] = [];
  const uvnitr: Obec[] = [];
  for (const o of obce) {
    const n = normalizuj(o.nazev);
    if (n.startsWith(q)) zacatek.push(o);
    else if (n.includes(q)) uvnitr.push(o);
  }
  return [...zacatek, ...uvnitr].slice(0, max);
}

/** Nejbližší obec k zadaným souřadnicím (vzdálenost v km). */
export function nejblizsi(obce: Obec[], lat: number, lon: number): { obec: Obec; km: number } | undefined {
  const kx = Math.cos((lat * Math.PI) / 180) * 111.32;
  let best: { obec: Obec; km: number } | undefined;
  for (const o of obce) {
    const km = Math.hypot((o.lon - lon) * kx, (o.lat - lat) * 110.57);
    if (!best || km < best.km) best = { obec: o, km };
  }
  return best;
}

type Oblast = 1 | 2 | 3 | 4 | 5;
const platna = (x: number | undefined): Oblast | undefined => (x && x >= 1 && x <= 5 ? (x as Oblast) : undefined);

/** Větrná oblast obce podle mapy ČSN EN 1991-1-4. */
export const oblastObce = (kod: number) => platna((oblasti.obce as Record<string, number>)[String(kod)]);

/** Vyšší oblast, která začíná do ~3 km od obce (pokud nějaká). */
export const vyssiOblastVOkoli = (kod: number) =>
  platna(((oblasti as { hranice?: Record<string, number> }).hranice ?? {})[String(kod)]);

export const RIMSKE = ['I', 'II', 'III', 'IV', 'V'];
