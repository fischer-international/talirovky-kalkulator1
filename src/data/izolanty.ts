/**
 * Konkrétní izolanty se zkoušenou odolností proti protažení hmoždinky (Rpanel / Rjoint, kN, průměry zkoušek).
 * Hodnoty platí pro talíř Ø 60 mm a tloušťku desky od tlZkousky výše (ČSN 73 2902, tab. 5).
 */
export interface IzolantZkouseny {
  id: string;
  nazev: string;
  zdroj: string;
  tlZkousky: number;
  povrchova: { panel: number; joint: number };
  zapustna?: { panel: number; joint: number };
}

export const MW_ZKOUSENE: IzolantZkouseny[] = [
  {
    id: 'frontrock-s',
    nazev: 'Rockwool Frontrock S',
    zdroj: 'protokol TZÚS 020-037337 (Termoz CS 8/150)',
    tlZkousky: 100,
    povrchova: { panel: 0.743, joint: 0.588 },
    zapustna: { panel: 0.561, joint: 0.494 },
  },
  {
    id: 'frontrock-35',
    nazev: 'Rockwool Frontrock 35',
    zdroj: 'protokol TZÚS 020-037337 (Termoz CS 8/150)',
    tlZkousky: 100,
    povrchova: { panel: 0.441, joint: 0.368 },
    zapustna: { panel: 0.423, joint: 0.345 },
  },
];

export const zkousenyIzolant = (id?: string) => MW_ZKOUSENE.find((x) => x.id === id);
