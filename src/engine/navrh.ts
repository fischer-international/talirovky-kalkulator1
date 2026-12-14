import type {
  Doporuceni,
  Prislusenstvi,
  RodinaKotvy,
  VariantaKotvy,
  Vstupy,
  Vyrazena,
  VysledekNavrhu,
} from './typy';
import { navrhoveSani } from './vitr';
import { ECOTWIST_MAX } from './schema';
import { ETA_EPS_G, GAMMA_MB, KK, SMERNE, gammaMc, psiTloustkaMw, veSparach } from './norma';
import { EPS_ZKOUSENY, zkousenyIzolant } from '../data/izolanty';

/** Normové minimum a největší prakticky použitelný počet kotev (ks/m²). */
export const N_MIN_NORMA = 6;
export const N_MAX = 16;

/** Zaokrouhlí počet kotev nahoru na sudé číslo a nejméně na normové minimum. */
export const sudyPocet = (n: number, nMin = N_MIN_NORMA) => {
  const x = Math.max(N_MIN_NORMA, nMin, Math.ceil(n - 1e-9));
  return x % 2 === 0 ? x : x + 1;
};

/** Odvozené odolnosti proti protažení Rpanel / Rjoint (kN) pro kotvu a izolant podle ČSN 73 2902. */
const DT110 = 'termoz-cs-ii-dt110';
export const ECOTWIST = 'termoz-sv-ii';
type Hodnoty = { panel: number; joint?: number; zdroj?: string };

export function odolnostProtazeni(
  rodina: Pick<RodinaKotvy, 'id' | 'prumerTalire'>,
  v: Pick<Vstupy, 'izolant' | 'barvaEps' | 'montaz' | 'tlIzolace' | 'mwTyp'>,
): { panel: number; joint: number; zdroj: string } {
  const eps = v.izolant === 'eps';
  const eta = eps && v.barvaEps === 'seda' ? ETA_EPS_G : 1;
  const sEta = eta < 1 ? ' × 0,9 (šedý EPS)' : '';
  const mw = eps ? undefined : zkousenyIzolant(v.mwTyp);
  const typ = eps ? { nazev: '', ...EPS_ZKOUSENY } : mw && (mw.druh ?? 'mw-deska') === v.izolant ? mw : undefined;
  const sm = eps ? SMERNE.eps : SMERNE.mw;
  const popis = (t: { nazev: string; zdroj: string }) => (t.nazev ? `${t.nazev}, ${t.zdroj}` : t.zdroj);
  // Zkoušené hodnoty platí pro talíř Ø 60 mm, s jiným talířem jen pro zkoušenou kotvu (ČSN 73 2902, 5.4.2.4).
  // Výjimka: DT 110 V je kotva CS 8 s rozšiřujícím talířem, bez vlastního protokolu bere hodnoty talíře Ø 60
  // (rozhodnutí fischer, větší talíř protažení nezhoršuje).
  const kandidati: { nazev: string; zdroj: string; tlZkousky?: number; povrchova?: Hodnoty; zapustna?: Hodnoty; pozn?: string }[] = [];
  if (typ?.kotvy?.[rodina.id]) kandidati.push({ nazev: typ.nazev, ...typ.kotvy[rodina.id] });
  if (typ && rodina.prumerTalire === 60) kandidati.push(typ);
  if (typ && rodina.id === DT110) kandidati.push({ ...typ, pozn: ', hodnoty pro talíř Ø 60 (bez zkoušky s DT 110 V)' });
  for (const zdrojTyp of kandidati) {
    const h = v.montaz === 'povrchova' ? zdrojTyp.povrchova : zdrojTyp.zapustna;
    const tlZk = zdrojTyp.tlZkousky ?? typ!.tlZkousky;
    const plati = h && (v.montaz === 'povrchova' || v.tlIzolace >= tlZk);
    if (h && plati) {
      const psi = v.montaz === 'zapustna' || eps || v.tlIzolace >= tlZk ? 1 : psiTloustkaMw(v.tlIzolace);
      const zdroj = (h.zdroj ?? popis(zdrojTyp)) + (zdrojTyp.pozn ?? '');
      return {
        panel: h.panel * psi * eta,
        joint: (h.joint ?? sm.joint) * psi * eta,
        zdroj:
          zdroj +
          (h.joint === undefined ? ', ve spáře směrná hodnota' : '') +
          (psi < 1 ? ', redukce na tloušťku × 0,9' : '') +
          sEta,
      };
    }
  }
  return {
    panel: sm.panel * eta,
    joint: sm.joint * eta,
    zdroj: (eps ? 'směrné hodnoty pro EPS' : 'směrné hodnoty pro minerální vlnu') + sEta,
  };
}

type Katalog = {
  kotvy: RodinaKotvy[];
  polozka: (cislo: number) => Doporuceni['polozka'];
};

export const klicNrk = (idKotvy: string, idMaterialu: string) => `${idKotvy}:${idMaterialu}`;

/** Tloušťka souvrství, které kotva prochází nad nosným podkladem (mm). */
export const potrebnaTfix = (v: Pick<Vstupy, 'tlIzolace' | 'tlLepidla' | 'tlOmitky'>) =>
  v.tlIzolace + v.tlLepidla + v.tlOmitky;

/** Vybere nejkratší variantu, která pokryje potřebnou tloušťku. */
export function vyberVariantu(
  rodina: RodinaKotvy,
  v: Vstupy,
): { varianta?: VariantaKotvy; duvod?: string } {
  if (rodina.rozsahIzolace) {
    const [min, max] = rodina.rozsahIzolace;
    if (v.tlIzolace < min || v.tlIzolace > max) {
      return { duvod: `tloušťka izolantu mimo rozsah ${min}–${max} mm` };
    }
    const tol = v.tlLepidla + v.tlOmitky;
    const varianta = rodina.varianty.find((x) => x.tolerance && tol >= x.tolerance[0] && tol <= x.tolerance[1]);
    return varianta ? { varianta } : { duvod: `nenosné vrstvy ${tol} mm mimo rozsah variant` };
  }
  const tfix = potrebnaTfix(v);
  const hefNavic = (rodina.hefPodleMaterialu?.[v.materialId] ?? rodina.hef) - rodina.hef;
  const vhodne = rodina.varianty
    .filter((x) => {
      const max = x.tfixMax?.[v.montaz];
      return max !== undefined && max - hefNavic >= tfix;
    })
    .sort((a, b) => a.tfixMax![v.montaz]! - b.tfixMax![v.montaz]!);
  if (vhodne.length === 0) return { duvod: `žádná délka nepokryje souvrství ${tfix} mm` };
  return { varianta: vhodne[0] };
}

function prislusenstvi(rodina: RodinaKotvy, v: Vstupy, katalog: Katalog): Prislusenstvi[] {
  const p = (cislo: number) => katalog.polozka(cislo) ?? { cislo, nazev: `položka ${cislo}` };
  const out: Prislusenstvi[] = [];
  const zatkaEps = v.barvaEps === 'seda' ? 643691 : 541342;
  if (rodina.id.startsWith('termoz-cs-ii') && v.montaz === 'zapustna') {
    out.push({ polozka: p(v.izolant === 'eps' ? zatkaEps : 525654), mnozstvi: 'kotva' });
    out.push({ polozka: p(532618), mnozstvi: 'jednorazove', poznamka: 'nebo varianta SDS PLUS (532619)' });
  }
  if (rodina.id === 'termoz-sv-ii') {
    out.push({ polozka: p(v.barvaEps === 'seda' ? 530654 : 561346), mnozstvi: 'kotva' });
    out.push({
      polozka: p(v.tlIzolace <= 200 ? 530356 : 530357),
      mnozstvi: 'jednorazove',
      poznamka: 'délku přípravku podle tloušťky izolantu ověřit',
    });
  }
  if (rodina.id === 'termoz-6h' && v.montaz === 'zapustna') {
    out.push({ polozka: p(v.izolant === 'eps' ? zatkaEps : 525654), mnozstvi: 'kotva' });
    out.push({ polozka: p(551734), mnozstvi: 'jednorazove' });
  }
  if (v.izolant === 'mw-lamela' && v.montaz === 'povrchova' && rodina.prumerTalire < 90) {
    out.push({
      polozka: p(8690),
      mnozstvi: 'kotva',
      poznamka: 'přídavný talíř pro lamely; kompatibilitu s kotvou ověřit',
    });
  }
  return out;
}

export function navrhni(v: Vstupy, katalog: Katalog): VysledekNavrhu {
  const vitr = navrhoveSani(v.vyska, v.delka, v.sirka, v.vetrnaOblast, v.teren);
  const doporuceni: Doporuceni[] = [];
  const vyrazene: Vyrazena[] = [];
  const vyrad = (rodina: RodinaKotvy, duvod: string, chybiNrk = false) =>
    vyrazene.push({ rodina, duvod, ...(chybiNrk ? { chybiNrk } : {}) });

  for (const rodina of katalog.kotvy) {
    if (!(v.materialId in rodina.nrk)) {
      vyrad(rodina, 'není určena pro zvolený podklad');
      continue;
    }
    if (!rodina.izolanty.includes(v.izolant)) {
      vyrad(rodina, 'není určena pro zvolený izolant');
      continue;
    }
    if (!rodina.montaze.includes(v.montaz)) {
      vyrad(rodina, v.montaz === 'zapustna' ? 'neumožňuje zápustnou montáž' : 'jen pro zápustnou montáž');
      continue;
    }
    if (v.ocelovyTrn && rodina.trn === 'plast') {
      vyrad(rodina, 'má plastový trn, požadován ocelový');
      continue;
    }
    const nrkRucne = v.nrkRucne?.[klicNrk(rodina.id, v.materialId)];
    const zdroj: Doporuceni['nrkZdroj'] =
      v.nrkZkouska !== undefined ? 'zkouska' : nrkRucne ? 'rucne' : 'eta';
    const nrk = zdroj === 'zkouska' ? v.nrkZkouska : zdroj === 'rucne' ? nrkRucne : rodina.nrk[v.materialId];
    if (nrk === null || nrk === undefined || !(nrk > 0)) {
      vyrad(rodina, 'chybí únosnost NRk / FRk pro tento podklad', true);
      continue;
    }
    const { varianta, duvod } = vyberVariantu(rodina, v);
    if (!varianta) {
      vyrad(rodina, duvod!);
      continue;
    }
    const gMc = gammaMc(v.materialId, rodina.sroubovaci);
    const gMb = GAMMA_MB[v.izolant][v.montaz];
    const prot = odolnostProtazeni(rodina, v);
    const nrd = nrk / gMc;
    /** Návrhové odolnosti na m² podle vztahů (2) a (3) při n kotvách na m². */
    // Ecotwist se podle kotevního plánu výrobce kotví jen v ploše desky (žádné hmoždinky ve spárách).
    // Kotevní plán ecotwistu končí na 12 ks/m², víc se nenabízí.
    const nMax = rodina.id === ECOTWIST ? ECOTWIST_MAX : N_MAX;
    const spar = (n: number) => (rodina.id === ECOTWIST ? 0 : veSparach(n));
    const rdIzolant = (n: number) => ((prot.panel * (n - spar(n)) + prot.joint * spar(n)) * KK) / gMb;
    const rdKotva = (n: number) => n * nrd;
    const nMin = sudyPocet(0, v.nMin);
    const pocet = (w: number) => {
      for (let n = nMin; n <= nMax; n += 2) if (rdIzolant(n) >= w - 1e-9 && rdKotva(n) >= w - 1e-9) return n;
      return undefined;
    };
    const nPlocha = pocet(vitr.wEdPlocha);
    const nOkraj = pocet(vitr.wEdOkraj);
    if (nPlocha === undefined || nOkraj === undefined) {
      vyrad(rodina, `potřebuje víc než ${nMax} ks/m² v okraji` + (nMax < N_MAX ? ' (kotevní plán výrobce)' : ''));
      continue;
    }
    const nKotva = sudyPocet(vitr.wEdOkraj / nrd, v.nMin);
    let nIzol = nMin;
    while (nIzol <= nMax && rdIzolant(nIzol) < vitr.wEdOkraj - 1e-9) nIzol += 2;
    const pol = katalog.polozka(varianta.cislo);
    const pris = prislusenstvi(rodina, v, katalog);
    const upozorneni: string[] = [];
    if (!rodina.overeno) upozorneni.push('Technické údaje kotvy zatím nebyly ověřeny.');
    if (zdroj === 'zkouska') upozorneni.push('Použita únosnost z výtažné zkoušky.');
    if (zdroj === 'rucne') upozorneni.push('Použita ručně zadaná únosnost NRk / FRk.');
    doporuceni.push({
      rodina,
      varianta,
      polozka: pol,
      nrk,
      nrkZdroj: zdroj,
      nrd,
      gammaMc: gMc,
      gammaMb: gMb,
      rpanel: prot.panel,
      rjoint: prot.joint,
      zdrojProtazeni: prot.zdroj,
      rozhoduje: nOkraj === nMin ? 'minimum' : nKotva >= nIzol ? 'kotva' : 'izolant',
      nPlocha,
      nOkraj,
      prislusenstvi: pris,
      upozorneni,
    });
  }

  // Nejméně kotev napřed, při shodě pořadí katalogu.
  doporuceni.sort((a, b) => a.nPlocha - b.nPlocha || a.nOkraj - b.nOkraj);
  return { vitr, tfixPotrebna: potrebnaTfix(v), doporuceni, vyrazene };
}
