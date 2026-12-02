import type { Material } from '../engine/typy';

/** Podklady, do kterých se kotví. Kategorie použití podle EAD 330196. */
export const MATERIALY: Material[] = [
  { id: 'beton', nazev: 'Beton C12/15 – C50/60', kategorie: 'A' },
  { id: 'mz', nazev: 'Plná pálená cihla (Mz, CP)', kategorie: 'B' },
  { id: 'ks', nazev: 'Plná vápenopísková cihla (KS)', kategorie: 'B' },
  { id: 'vbl', nazev: 'Plný blok z lehkého betonu (Vbl)', kategorie: 'B' },
  { id: 'hlz', nazev: 'Děrovaná pálená cihla (HLz, CD, Porotherm)', kategorie: 'C' },
  { id: 'ksl', nazev: 'Děrovaná vápenopísková cihla (KSL)', kategorie: 'C' },
  { id: 'hbl', nazev: 'Dutinová tvárnice z lehkého betonu (Hbl)', kategorie: 'C' },
  { id: 'lac', nazev: 'Lehký beton z pórovitého kameniva (LAC, Liapor)', kategorie: 'D' },
  { id: 'aac', nazev: 'Pórobeton (Ytong, Porfix, plynosilikát)', kategorie: 'E' },
  { id: 'drevo', nazev: 'Dřevo, OSB, dřevovláknité a cementotřískové desky', kategorie: 'drevo' },
];

export const materialPodleId = (id: string) => MATERIALY.find((m) => m.id === id);
