export type Kategorie = 'A' | 'B' | 'C' | 'D' | 'E' | 'drevo';
export type Izolant = 'eps' | 'mw-deska' | 'mw-lamela';
export type Montaz = 'povrchova' | 'zapustna';
export type Trn = 'plast' | 'ocel' | 'plastokov';
export type Teren = '0' | 'I' | 'II' | 'III' | 'IV';
export type BarvaEps = 'bila' | 'seda';

export interface Material {
  id: string;
  nazev: string;
  kategorie: Kategorie;
}

export interface VariantaKotvy {
  cislo: number;
  nazev: string;
  /** Délka hmoždinky v mm (informativně). */
  delka: number;
  /**
   * Max. tloušťka upevňovaného souvrství (izolant + lepidlo + stará omítka) v mm
   * při základní kotevní hloubce. Klíč = způsob montáže.
   */
  tfixMax?: Partial<Record<Montaz, number>>;
  /** Jen pro kotvy s pevnou délkou (SV II): rozsah nenosných vrstev v mm. */
  tolerance?: [number, number];
}

export interface RodinaKotvy {
  id: string;
  nazev: string;
  popis: string;
  eta: string;
  trn: Trn;
  /** Šroubovací hmoždinka (ČSN 73 2902 tab. 4, způsob a); jinak zatloukací (b). */
  sroubovaci: boolean;
  izolanty: Izolant[];
  montaze: Montaz[];
  prumerTalire: number;
  /** Základní kotevní hloubka hef v mm, ke které se vztahuje tfixMax. */
  hef: number;
  /** Jiná kotevní hloubka pro některé podklady (zkracuje tfixMax o rozdíl). */
  hefPodleMaterialu?: Record<string, number>;
  /**
   * Charakteristická únosnost NRk v kN podle podkladu.
   * Chybějící klíč = kotva pro podklad není určena; null = určena, ale hodnota chybí.
   */
  nrk: Record<string, number | null>;
  /** Odkud jsou hodnoty NRk a hef, a zda je uživatel ověřil. */
  zdroj: string;
  overeno: boolean;
  /** Rozsah tloušťky izolantu, pokud ho výrobce omezuje (mm). */
  rozsahIzolace?: [number, number];
  /** Bodový činitel prostupu tepla χ ve W/K. */
  chi?: number;
  varianty: VariantaKotvy[];
  poznamky?: string[];
}

export interface Polozka {
  cislo: number;
  nazev: string;
  baleni: number | null;
  cenaBezDph: number | null;
  cenaSDph: number | null;
  ean: string | null;
}

export interface Vstupy {
  /** Místo stavby (jen pro zobrazení a doplnění větrné oblasti). */
  obec?: { kod: number; nazev: string; okres: string; psc: string };
  materialId: string;
  /** NRk z výtažné zkoušky na stavbě (kN); přepíše hodnotu z ETA. */
  nrkZkouska?: number;
  /**
   * Ručně zadaná únosnost NRk / FRk (kN) pro kotvy, u kterých chybí hodnota z ETA.
   * Klíč = `${idKotvy}:${idMaterialu}`.
   */
  nrkRucne?: Record<string, number>;
  izolant: Izolant;
  tlIzolace: number;
  tlLepidla: number;
  tlOmitky: number;
  montaz: Montaz;
  barvaEps: BarvaEps;
  vyska: number;
  delka: number;
  sirka: number;
  vetrnaOblast: 1 | 2 | 3 | 4 | 5;
  teren: Teren;
  ocelovyTrn: boolean;
  /** Konkrétní zkoušený typ minerální vaty (id z MW_ZKOUSENE); bez něj směrné hodnoty. */
  mwTyp?: string;
  /** Zastaralé, nepoužívá se (dříve odhad odolnosti izolantu). */
  rdIzolace?: number;
  /** Minimální počet kotev na m². */
  nMin: number;
}

export interface VysledekVetru {
  vb: number;
  qp: number;
  wEdPlocha: number;
  wEdOkraj: number;
  sirkaOkraje: number;
}

export interface Prislusenstvi {
  polozka: Polozka | { cislo: number; nazev: string };
  /** 'kotva' = 1 ks na každou kotvu, 'jednorazove' = nástroj. */
  mnozstvi: 'kotva' | 'jednorazove';
  poznamka?: string;
}

export interface Doporuceni {
  rodina: RodinaKotvy;
  varianta: VariantaKotvy;
  polozka?: Polozka;
  nrk: number;
  nrkZdroj: 'eta' | 'zkouska' | 'rucne';
  /** NRk / γMc na jednu kotvu (kN). */
  nrd: number;
  gammaMc: number;
  gammaMb: number;
  /** Odvozené průměrné odolnosti proti protažení (kN), už včetně redukcí. */
  rpanel: number;
  rjoint: number;
  zdrojProtazeni: string;
  /** Co rozhoduje o počtu v okraji. */
  rozhoduje: 'kotva' | 'izolant' | 'minimum';
  nPlocha: number;
  nOkraj: number;
  cenaM2Plocha?: number;
  cenaM2Okraj?: number;
  prislusenstvi: Prislusenstvi[];
  upozorneni: string[];
}

export interface Vyrazena {
  rodina: RodinaKotvy;
  duvod: string;
  /** true = kotva je pro podklad určena, jen chybí NRk; lze ji zadat ručně. */
  chybiNrk?: boolean;
}

export interface VysledekNavrhu {
  vitr: VysledekVetru;
  tfixPotrebna: number;
  doporuceni: Doporuceni[];
  vyrazene: Vyrazena[];
}
