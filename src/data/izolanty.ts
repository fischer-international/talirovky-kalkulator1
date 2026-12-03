/**
 * Konkrétní izolanty se zkoušenou odolností proti protažení hmoždinky (Rpanel / Rjoint, kN, průměry zkoušek).
 * Hodnoty platí pro talíř Ø 60 mm a tloušťku desky od tlZkousky výše (ČSN 73 2902, tab. 5).
 */
export interface IzolantZkouseny {
  id: string;
  nazev: string;
  /** Druh MW; výchozí desky s podélným vláknem. */
  druh?: 'mw-deska' | 'mw-lamela';
  zdroj: string;
  tlZkousky: number;
  povrchova?: Hodnoty;
  zapustna?: Hodnoty;
  /** Hodnoty pro konkrétní kotvu s talířem jiným než Ø 60 mm (platí jen pro ni). */
  kotvy?: Record<string, { zdroj: string; tlZkousky?: number; povrchova?: Hodnoty; zapustna?: Hodnoty }>;
}

/** joint chybí = ve spáře nezkoušeno, použije se směrná hodnota. zdroj přepíše zdroj izolantu. */
type Hodnoty = { panel: number; joint?: number; zdroj?: string };

export const MW_ZKOUSENE: IzolantZkouseny[] = [
  {
    id: 'frontrock-s',
    nazev: 'Rockwool Frontrock S',
    zdroj: 'protokol TZÚS 020-037337 (Termoz CS 8/150)',
    tlZkousky: 100,
    povrchova: { panel: 0.743, joint: 0.588 },
    zapustna: { panel: 0.561, joint: 0.494 },
    kotvy: {
      'termoz-cs-ii-dt110': {
        zdroj: 'protokol TZÚS 020-037338 (Termoz CS 8/150 + DT 110 V, zápustně)',
        zapustna: { panel: 1.147, joint: 0.901 },
      },
    },
  },
  {
    id: 'frontrock-35',
    nazev: 'Rockwool Frontrock 35',
    zdroj: 'protokol TZÚS 020-037337 (Termoz CS 8/150)',
    tlZkousky: 100,
    povrchova: { panel: 0.441, joint: 0.368 },
    zapustna: { panel: 0.423, joint: 0.345 },
    kotvy: {
      'termoz-cs-ii-dt110': {
        zdroj: 'protokol TZÚS 020-037338 (Termoz CS 8/150 + DT 110 V, zápustně)',
        zapustna: { panel: 0.750, joint: 0.678 },
      },
    },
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
    kotvy: {
      'termoz-cs-ii-dt110': {
        zdroj: 'protokol TZÚS 060-042108 (Termoz CS 8 + DT 110 V, zápustně)',
        zapustna: { panel: 0.874, joint: 0.745 },
      },
      'termoz-sv-ii': {
        zdroj: 'protokol TZÚS 060-036632 (Termoz SV II, zápustně)',
        zapustna: { panel: 0.406, joint: 0.422 },
      },
    },
  },
  {
    id: 'isover-tf-profi',
    nazev: 'Isover TF Profi (TR10)',
    zdroj: 'protokol TZÚS 020-038780 (Termoz CS 8, zápustně)',
    tlZkousky: 100,
    zapustna: { panel: 0.485, joint: 0.395 },
    kotvy: {
      'termoz-cs-ii-dt110': {
        zdroj: 'protokol TZÚS 060-042108 (Termoz CS 8 + DT 110 V, zápustně)',
        zapustna: { panel: 0.785, joint: 0.701 },
      },
    },
  },
  {
    id: 'frontrock-max-e',
    nazev: 'Rockwool Frontrock MAX E',
    zdroj: 'bez zkoušky pro talíř Ø 60 mm',
    tlZkousky: 100,
    kotvy: {
      'termoz-cs-ii-dt110': {
        zdroj: 'protokol TZÚS A020-032723 (Termoz CS 8/150 DT 110 V)',
        zapustna: { panel: 0.845, joint: 0.727 },
      },
    },
  },
  {
    id: 'isover-nf-333',
    nazev: 'Isover NF 333 (lamely)',
    druh: 'mw-lamela',
    zdroj: 'bez zkoušky pro talíř Ø 60 mm',
    tlZkousky: 100,
    kotvy: {
      'termoz-cs-ii-dt110': {
        zdroj: 'protokol TZÚS 060-059220 (Termoz CS II 8/155 DT 110 V, povrchově, jen v ploše)',
        povrchova: { panel: 0.596 },
      },
    },
  },
];

/** EPS 70F (TR100), platí i pro EPS 100F; pro šedý EPS se násobí 0,9 (ČSN 73 2902, příloha G). */
export const EPS_ZKOUSENY: Omit<IzolantZkouseny, 'id' | 'nazev'> = {
  zdroj: 'EPS 70F',
  tlZkousky: 100,
  povrchova: { panel: 0.816, joint: 0.695, zdroj: 'EPS 70F, protokol TZÚS 060-043097 (Termoz CS 8, povrchově)' },
  zapustna: { panel: 0.804, joint: 0.697, zdroj: 'EPS 70F, protokol TZÚS 020-038780 (Termoz CS 8, zápustně)' },
  kotvy: {
    // Protokol uvádí u EPS tloušťku 120 mm, hodnoty proto platí od 120 mm.
    'termoz-sv-ii': {
      zdroj: 'EPS 70F, protokol TZÚS 060-036632 (Termoz SV II, zápustně)',
      tlZkousky: 120,
      zapustna: { panel: 0.536, joint: 0.483 },
    },
  },
};

export const zkousenyIzolant = (id?: string) => MW_ZKOUSENE.find((x) => x.id === id);
