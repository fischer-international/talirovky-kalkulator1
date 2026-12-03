/**
 * Konkrétní izolanty se zkoušenou odolností proti protažení hmoždinky (Rpanel / Rjoint, kN, průměry zkoušek).
 * Hodnoty platí pro talíř Ø 60 mm a tloušťku desky od tlZkousky výše (ČSN 73 2902, tab. 5).
 */
export interface IzolantZkouseny {
  id: string;
  nazev: string;
  zdroj: string;
  tlZkousky: number;
  povrchova?: { panel: number; joint: number };
  zapustna?: { panel: number; joint: number };
  /** Hodnoty platí jen pro tyto kotvy (zkoušeno s talířem jiným než Ø 60 mm). Jinak pro talíř Ø 60 mm. */
  jenKotvy?: string[];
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
  {
    id: 'knauf-fkd',
    nazev: 'Knauf FKD (TR15)',
    zdroj: 'protokol TZÚS 020-038780 (Termoz CS 8, zápustně)',
    tlZkousky: 100,
    zapustna: { panel: 0.682, joint: 0.603 },
  },
  {
    id: 'knauf-fkd-s',
    nazev: 'Knauf FKD S (TR10)',
    zdroj: 'protokol TZÚS 020-038780 (Termoz CS 8, zápustně)',
    tlZkousky: 100,
    zapustna: { panel: 0.459, joint: 0.338 },
  },
  {
    id: 'isover-tf-profi',
    nazev: 'Isover TF Profi (TR10)',
    zdroj: 'protokol TZÚS 020-038780 (Termoz CS 8, zápustně)',
    tlZkousky: 100,
    zapustna: { panel: 0.485, joint: 0.395 },
  },
  {
    id: 'frontrock-max-e',
    nazev: 'Rockwool Frontrock MAX E',
    zdroj: 'protokol TZÚS A020-032723 (Termoz CS 8/150 DT 110 V)',
    tlZkousky: 100,
    zapustna: { panel: 0.845, joint: 0.727 },
    jenKotvy: ['termoz-cs-ii-dt110'],
  },
];

/** EPS 70F (TR100), platí i pro EPS 100F; pro šedý EPS se násobí 0,9 (ČSN 73 2902, příloha G). */
export const EPS_ZKOUSENY: Omit<IzolantZkouseny, 'id' | 'nazev'> = {
  zdroj: 'EPS 70F, protokol TZÚS 020-038780 (Termoz CS 8, zápustně)',
  tlZkousky: 100,
  zapustna: { panel: 0.804, joint: 0.697 },
};

export const zkousenyIzolant = (id?: string) => MW_ZKOUSENE.find((x) => x.id === id);
