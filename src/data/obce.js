import oblasti from './vetrne-oblasti.json';
const naObec = ([kod, nazev, okres, psc, lat, lon]) => ({ kod, nazev, okres, psc, lat, lon });
let cache;
/** Načte seznam obcí (asi 370 kB) až při prvním použití. */
export function nactiObce() {
    cache ??= fetch('./obce.json')
        .then((r) => {
        if (!r.ok)
            throw new Error(`HTTP ${r.status}`);
        return r.json();
    })
        .then((rows) => rows.map(naObec))
        .catch((e) => {
        cache = undefined;
        throw e;
    });
    return cache;
}
/** Malá písmena bez diakritiky a mezer navíc. */
export const normalizuj = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
/** Hledá podle začátku PSČ, nebo podle názvu (nejdřív shoda začátku, pak kdekoli). */
export function hledej(obce, dotaz, max = 8) {
    const q = normalizuj(dotaz);
    if (!q)
        return [];
    const cislice = q.replace(/\s/g, '');
    if (/^\d+$/.test(cislice))
        return obce.filter((o) => o.psc.startsWith(cislice)).slice(0, max);
    const zacatek = [];
    const uvnitr = [];
    for (const o of obce) {
        const n = normalizuj(o.nazev);
        if (n.startsWith(q))
            zacatek.push(o);
        else if (n.includes(q))
            uvnitr.push(o);
    }
    return [...zacatek, ...uvnitr].slice(0, max);
}
/** Nejbližší obec k zadaným souřadnicím (vzdálenost v km). */
export function nejblizsi(obce, lat, lon) {
    const kx = Math.cos((lat * Math.PI) / 180) * 111.32;
    let best;
    for (const o of obce) {
        const km = Math.hypot((o.lon - lon) * kx, (o.lat - lat) * 110.57);
        if (!best || km < best.km)
            best = { obec: o, km };
    }
    return best;
}
const platna = (x) => (x && x >= 1 && x <= 5 ? x : undefined);
/** Větrná oblast obce podle mapy ČSN EN 1991-1-4. */
export const oblastObce = (kod) => platna(oblasti.obce[String(kod)]);
/** Vyšší oblast, která začíná do ~3 km od obce (pokud nějaká). */
export const vyssiOblastVOkoli = (kod) => platna((oblasti.hranice ?? {})[String(kod)]);
export const RIMSKE = ['I', 'II', 'III', 'IV', 'V'];
