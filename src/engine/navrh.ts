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

/** Normové minimum a největší prakticky použitelný počet kotev (ks/m²). */
export const N_MIN_NORMA = 6;
export const N_MAX = 16;

/** Zaokrouhlí počet kotev nahoru na sudé číslo a nejméně na normové minimum. */
export const sudyPocet = (n: number, nMin = N_MIN_NORMA) => {
  const x = Math.max(N_MIN_NORMA, nMin, Math.ceil(n - 1e-9));
  return x % 2 === 0 ? x : x + 1;
};

/** Dílčí součinitel spolehlivosti plastových kotev (EAD 330196). */
export const GAMMA_M = 2.0;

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
    const nrd = nrk / GAMMA_M;
    const rd = Math.min(nrd, v.rdIzolace);
    const pocet = (w: number) => sudyPocet(w / rd, v.nMin);
    const nPlocha = pocet(vitr.wEdPlocha);
    const nOkraj = pocet(vitr.wEdOkraj);
    if (nOkraj > N_MAX) {
      vyrad(rodina, `potřebuje ${nOkraj} ks/m² v okraji, víc než ${N_MAX} ks/m²`);
      continue;
    }
    const pol = katalog.polozka(varianta.cislo);
    const pris = prislusenstvi(rodina, v, katalog);
    const cenaKs =
      (pol?.cenaBezDph ?? 0) +
      pris
        .filter((x) => x.mnozstvi === 'kotva')
        .reduce((s, x) => s + (('cenaBezDph' in x.polozka && x.polozka.cenaBezDph) || 0), 0);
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
      rd,
      rozhoduje: nrd <= v.rdIzolace ? 'kotva' : 'izolant',
      nPlocha,
      nOkraj,
      cenaM2Plocha: pol?.cenaBezDph != null ? cenaKs * nPlocha : undefined,
      cenaM2Okraj: pol?.cenaBezDph != null ? cenaKs * nOkraj : undefined,
      prislusenstvi: pris,
      upozorneni,
    });
  }

  doporuceni.sort(
    (a, b) =>
      a.nPlocha - b.nPlocha ||
      (a.cenaM2Plocha ?? Infinity) - (b.cenaM2Plocha ?? Infinity),
  );
  return { vitr, tfixPotrebna: potrebnaTfix(v), doporuceni, vyrazene };
}
