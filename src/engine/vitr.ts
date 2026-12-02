import type { Teren, VysledekVetru } from './typy';

/** Výchozí základní rychlost větru vb,0 pro větrné oblasti I–V v ČR (m/s), ČSN EN 1991-1-4/NA. */
export const VB0: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 22.5, 2: 25, 3: 27.5, 4: 30, 5: 36 };

/** Parametr drsnosti z0 a minimální výška zmin podle kategorie terénu (ČSN EN 1991-1-4, tab. 4.1). */
export const TEREN: Record<Teren, { z0: number; zmin: number; popis: string }> = {
  '0': { z0: 0.003, zmin: 1, popis: 'Moře, pobřeží' },
  I: { z0: 0.01, zmin: 1, popis: 'Jezera, rovina bez překážek' },
  II: { z0: 0.05, zmin: 2, popis: 'Nízká vegetace, ojedinělé překážky' },
  III: { z0: 0.3, zmin: 5, popis: 'Vesnice, předměstí, les' },
  IV: { z0: 1.0, zmin: 10, popis: 'Města, min. 15 % plochy zastavěno budovami nad 15 m' },
};

/** Součinitel vnějšího tlaku cpe,10 pro svislé stěny: zóna A (okraj) a B (plocha). */
export const CPE_OKRAJ = -1.2;
export const CPE_PLOCHA = -0.8;
export const GAMMA_Q = 1.5;
const RHO = 1.25;

/** Maximální dynamický tlak qp(z) v kN/m². */
export function dynamickyTlak(z: number, vb: number, teren: Teren): number {
  const { z0, zmin } = TEREN[teren];
  const ze = Math.max(z, zmin);
  const kr = 0.19 * Math.pow(z0 / 0.05, 0.07);
  const ln = Math.log(ze / z0);
  const cr = kr * ln;
  const vm = cr * vb; // co(z) = 1
  const iv = 1 / ln; // kI = 1, co = 1
  return ((1 + 7 * iv) * 0.5 * RHO * vm * vm) / 1000;
}

/**
 * Návrhové sání větru na fasádu. Uvažuje celou výšku budovy (z = h), což je na
 * straně bezpečnosti. Šířka okrajové zóny A = e/5, e = min(b; 2h), b = delší
 * půdorysný rozměr.
 */
export function navrhoveSani(
  vyska: number,
  delka: number,
  sirka: number,
  oblast: 1 | 2 | 3 | 4 | 5,
  teren: Teren,
): VysledekVetru {
  const vb = VB0[oblast];
  const qp = dynamickyTlak(vyska, vb, teren);
  const b = Math.max(delka, sirka);
  const e = Math.min(b, 2 * vyska);
  return {
    vb,
    qp,
    wEdPlocha: GAMMA_Q * qp * Math.abs(CPE_PLOCHA),
    wEdOkraj: GAMMA_Q * qp * Math.abs(CPE_OKRAJ),
    sirkaOkraje: e / 5,
  };
}
