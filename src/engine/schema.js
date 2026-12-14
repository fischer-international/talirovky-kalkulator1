/**
 * Kotevní schéma pro desky 500 × 1000 mm kladené na vazbu (posun o 500 mm).
 * Rozmístění podle obecných pravidel ČSN 73 2902, příloha C: v T-spárách 4 ks/m²
 * (od 16 ks/m² další 2 ks/m² uprostřed svislých spár), zbytek rovnoměrně v ploše desky.
 * Souřadnice v mm; výřez 2000 × 1500 mm (tři řady desek).
 */
import { veSparach } from './norma';
export const SCHEMA_SIRKA = 2000;
export const SCHEMA_VYSKA = 1500;
const DESKA_X = 1000;
const DESKA_Y = 500;
/** Hmoždinky v ploše jedné desky (lokální souřadnice 0–1000 × 0–500). */
function plocha(n) {
    const radek = (k) => Array.from({ length: k }, (_, i) => ({ x: ((i + 0.5) * DESKA_X) / k, y: 250 }));
    switch (n) {
        case 0:
            return [];
        case 1:
            return [{ x: 500, y: 250 }];
        case 5:
            return [
                { x: 250, y: 125 },
                { x: 750, y: 125 },
                { x: 500, y: 250 },
                { x: 250, y: 375 },
                { x: 750, y: 375 },
            ];
        default:
            return radek(n);
    }
}
/**
 * Termoz SV II ecotwist: kotevní plán výrobce (technický list), všechny hmoždinky v ploše desky,
 * u okraje desky 100 mm od spár. Plán je pro 4–12 ks/m².
 */
export const ECOTWIST_MAX = 12;
function ecotwist(n) {
    const rohy = [
        { x: 100, y: 100 },
        { x: 900, y: 100 },
        { x: 100, y: 400 },
        { x: 900, y: 400 },
    ];
    switch (n) {
        case 4:
            return [{ x: 200, y: 250 }, { x: 800, y: 250 }];
        case 6:
            return [{ x: 200, y: 250 }, { x: 500, y: 250 }, { x: 800, y: 250 }];
        case 8:
            return rohy;
        case 10:
            return [...rohy, { x: 500, y: 250 }];
        default:
            return [...rohy, { x: 250, y: 250 }, { x: 750, y: 250 }];
    }
}
/** Schéma pro sudý počet 6–16 ks/m² (ecotwist 4–12 ks/m²). */
export function kotevniSchema(nM2, ecotwistPlan = false) {
    const n = Math.min(ecotwistPlan ? ECOTWIST_MAX : 16, Math.max(ecotwistPlan ? 4 : 6, nM2 + (nM2 % 2)));
    const naDesku = ecotwistPlan ? 0 : (n - veSparach(n)) / 2;
    const stredSvislych = !ecotwistPlan && veSparach(n) > 4;
    const spary = [];
    const vSpare = [];
    const vPloše = [];
    const uvnitr = (b) => b.x > 0 && b.x < SCHEMA_SIRKA && b.y > 0 && b.y < SCHEMA_VYSKA;
    for (let r = 0; r * DESKA_Y < SCHEMA_VYSKA; r++) {
        const y0 = r * DESKA_Y;
        if (r > 0)
            spary.push([0, y0, SCHEMA_SIRKA, y0]);
        const posun = r % 2 ? -DESKA_X / 2 : 0;
        for (let x0 = posun; x0 < SCHEMA_SIRKA; x0 += DESKA_X) {
            if (x0 > 0) {
                spary.push([x0, y0, x0, y0 + DESKA_Y]);
                // T-spáry: konce svislé spáry na vodorovných
                if (!ecotwistPlan)
                    for (const b of [{ x: x0, y: y0 }, { x: x0, y: y0 + DESKA_Y }])
                        if (uvnitr(b))
                            vSpare.push(b);
                if (stredSvislych)
                    vSpare.push({ x: x0, y: y0 + DESKA_Y / 2 });
            }
            for (const b of ecotwistPlan ? ecotwist(n) : plocha(naDesku)) {
                const g = { x: x0 + b.x, y: y0 + b.y };
                if (g.x > 0 && g.x < SCHEMA_SIRKA)
                    vPloše.push(g);
            }
        }
    }
    return { spary, vSpare, vPloše };
}
