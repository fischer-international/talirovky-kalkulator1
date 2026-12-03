import cenik from './cenik.json';
export const CENIK = cenik;
export const polozka = (cislo) => CENIK.find((p) => p.cislo === cislo);
/** Vytvoří varianty z ceníku podle objednacích čísel; tfix spočítá z čísla v názvu. */
function varianty(cisla, tfix, delka) {
    return cisla.map((cislo) => {
        const p = polozka(cislo);
        if (!p)
            throw new Error(`Položka ${cislo} chybí v ceníku`);
        return { cislo, nazev: p.nazev, delka: delka(p.nazev), tfixMax: tfix(p.nazev) };
    });
}
/** "TermoFix PN 8/95" -> 95, "FIF-CN II 8/60/110" -> [60, 110] */
const cisla = (nazev) => (nazev.match(/8\/([\d/]+)/)?.[1] ?? '').split('/').map(Number);
const rozsah = (od, do_) => Array.from({ length: do_ - od + 1 }, (_, i) => od + i);
/*
 * Technické údaje: hodnoty jsou převzaté z ETA, prohlášení o vlastnostech,
 * technických listů a katalogu fischer 2026. Vše je označeno overeno: false,
 * dokud je neodsouhlasí uživatel. null = kotva je pro podklad určena, ale
 * hodnota NRk zatím chybí, a proto se kotva pro tento podklad nedoporučí.
 */
export const KOTVY = [
    {
        id: 'termofix-pn',
        nazev: 'TermoFix PN 8',
        popis: 'Zatloukací talířová hmoždinka s plastovým trnem, povrchová montáž',
        eta: 'ETA-23/0453',
        trn: 'plast',
        sroubovaci: false,
        izolanty: ['eps', 'mw-deska', 'mw-lamela'],
        montaze: ['povrchova'],
        prumerTalire: 60,
        hef: 25,
        nrk: { beton: null, mz: null, ks: null, vbl: null, hlz: null, ksl: null, hbl: null },
        zdroj: 'fischer.com: ETA-23/0453, kategorie A, B, C, hef min. 25 mm. NRk nenalezeno, doplnit z ETA.',
        overeno: false,
        chi: 0.0,
        varianty: varianty(rozsah(562502, 562508), (n) => ({ povrchova: cisla(n)[0] - 25 }), (n) => cisla(n)[0]),
    },
    {
        id: 'termofix-cn',
        nazev: 'TermoFix CN 8',
        popis: 'Zatloukací talířová hmoždinka s ocelovým trnem, povrchová montáž',
        eta: 'ETA-23/0453',
        trn: 'ocel',
        sroubovaci: false,
        izolanty: ['eps', 'mw-deska', 'mw-lamela'],
        montaze: ['povrchova'],
        prumerTalire: 60,
        hef: 25,
        nrk: { beton: null, mz: null, ks: null, vbl: null, hlz: null, ksl: null, hbl: null },
        zdroj: 'fischer.com: ETA-23/0453, kategorie A, B, C, hef min. 25 mm. NRk nenalezeno, doplnit z ETA.',
        overeno: false,
        varianty: varianty(rozsah(562509, 562516), (n) => ({ povrchova: cisla(n)[0] - 25 }), (n) => cisla(n)[0]),
    },
    {
        id: 'fif-pn',
        nazev: 'FIF-PN II 8',
        popis: 'Zatloukací talířová hmoždinka s plastovým trnem, povrchová montáž',
        eta: 'ETA-18/0253',
        trn: 'plast',
        sroubovaci: false,
        izolanty: ['eps', 'mw-deska', 'mw-lamela'],
        montaze: ['povrchova'],
        prumerTalire: 60,
        hef: 35,
        hefPodleMaterialu: { lac: 55, aac: 55 },
        // NRk = Nperm × γM (2,0) × γF (1,5) z technického listu fischer
        nrk: { beton: 0.45, mz: 0.45, ks: null, vbl: null, hlz: 0.39, ksl: null, hbl: null, lac: 0.3, aac: 0.3 },
        zdroj: 'Technický list FIF-PN 8 (ETA-18/0253): Nperm beton/Mz 0,15, HLz 0,13, LAC/AAC 0,10 kN; přepočteno ×3 na NRk. hef 35 mm (A–C), 55 mm (D, E).',
        overeno: false,
        chi: 0.0,
        varianty: varianty(rozsah(546803, 546809), (n) => ({ povrchova: cisla(n)[0] + 10 }), (n) => cisla(n)[1]),
    },
    {
        id: 'fif-cn',
        nazev: 'FIF-CN II 8',
        popis: 'Zatloukací talířová hmoždinka s plastokovovým trnem, povrchová montáž',
        eta: 'ETA-18/0393',
        trn: 'plastokov',
        sroubovaci: false,
        izolanty: ['eps', 'mw-deska', 'mw-lamela'],
        montaze: ['povrchova'],
        prumerTalire: 60,
        hef: 35,
        nrk: { beton: null, mz: null, ks: null, vbl: null, hlz: null, ksl: null, hbl: null, lac: null, aac: null },
        zdroj: 'fischer.com: ETA-18/0393, kategorie A–E, hef 35 mm. Tabulka NRk je v ETA jen jako obrázek, doplnit.',
        overeno: false,
        varianty: varianty(rozsah(546443, 546457), (n) => ({ povrchova: cisla(n)[0] + 10 }), (n) => cisla(n)[1]),
        poznamky: ['Lze kombinovat s přídavnými talíři DT 90, DT 110 a DT 140 (ETA-18/0393).'],
    },
    {
        id: 'fif-cs',
        nazev: 'FIF-CS 8',
        popis: 'Šroubovací talířová hmoždinka s ocelovým šroubem, povrchová montáž',
        eta: 'ETA-15/0006',
        trn: 'ocel',
        sroubovaci: true,
        izolanty: ['eps', 'mw-deska', 'mw-lamela'],
        montaze: ['povrchova'],
        prumerTalire: 60,
        hef: 35,
        nrk: { beton: 1.2, mz: 1.2, ks: null, vbl: null, hlz: 0.6, ksl: null, hbl: null, lac: 0.6, aac: 0.3 },
        zdroj: 'Technický list FIF-CS 8 (ETA-15/0006): Nperm beton/Mz 0,40, HLz 0,20, LAC 0,20, AAC 0,10 kN; přepočteno ×3 na NRk. hef 35 mm.',
        overeno: false,
        varianty: varianty(rozsah(534157, 534171), (n) => ({ povrchova: cisla(n)[0] + 10 }), (n) => cisla(n)[1]),
    },
    {
        id: 'termoz-cs-ii',
        nazev: 'TermoZ CS II 8',
        popis: 'Šroubovací talířová hmoždinka s ocelovým šroubem, povrchová i zápustná montáž',
        eta: 'ETA-14/0372',
        trn: 'ocel',
        sroubovaci: true,
        izolanty: ['eps', 'mw-deska', 'mw-lamela'],
        montaze: ['povrchova', 'zapustna'],
        prumerTalire: 60,
        hef: 25,
        hefPodleMaterialu: { aac: 45 },
        // Konzervativní hodnoty z ETA-14/0372, tab. C1.1 a C2.1 (nejnižší v dané skupině)
        nrk: { beton: 1.5, mz: 1.5, ks: 1.5, vbl: 1.2, hlz: 0.65, ksl: 1.5, hbl: 0.5, lac: 0.95, aac: 0.65 },
        zdroj: 'ETA-14/0372 / DoP 0298: NRk beton 1,5; Mz, KS 1,5; Vbl 1,2; HLz 0,65 (příklepem); KSL 1,5; Hbl 0,5; LAC 0,95; AAC 0,65 kN. hef 25 mm, v pórobetonu 45 mm.',
        overeno: false,
        chi: 0.002,
        varianty: [
            ...varianty([564146, 564147, ...rozsah(559107, 559113), ...rozsah(564148, 564153), ...rozsah(566425, 566428)], (n) => {
                const l = cisla(n)[0];
                return l === 95 ? { povrchova: 70 } : { povrchova: l - 25, zapustna: l - 25 };
            }, (n) => cisla(n)[0]),
        ],
        poznamky: [
            'Zápustná montáž jen s montážním přípravkem a zátkou; u délky 95 mm zápustná montáž není možná.',
        ],
    },
    {
        id: 'termoz-cs-ii-dt110',
        nazev: 'TermoZ CS II 8 DT 110 V',
        popis: 'Šroubovací hmoždinka s prostorově tvarovaným talířem 110 mm, zápustná montáž do MW',
        eta: 'ETA-14/0372',
        trn: 'ocel',
        sroubovaci: true,
        izolanty: ['mw-deska', 'mw-lamela'],
        montaze: ['zapustna'],
        prumerTalire: 110,
        hef: 25,
        hefPodleMaterialu: { aac: 45 },
        nrk: { beton: 1.5, mz: 1.5, ks: 1.5, vbl: 1.2, hlz: 0.65, ksl: 1.5, hbl: 0.5, lac: 0.95, aac: 0.65 },
        zdroj: 'ETA-14/0372 / DoP 0298 (stejné jako TermoZ CS II 8). Talíř 110 mm.',
        overeno: false,
        varianty: varianty([564155, ...rozsah(559411, 559417), ...rozsah(564156, 564161), ...rozsah(566429, 566432)], (n) => ({ zapustna: cisla(n)[0] - 25 }), (n) => cisla(n)[0]),
    },
    {
        id: 'termoz-sv-ii',
        nazev: 'Termoz SV II ecotwist',
        popis: 'Šroubovací hmoždinka pro zápustnou montáž do EPS, délka nezávislá na tloušťce izolantu',
        eta: 'ETA-12/0208',
        trn: 'ocel',
        sroubovaci: true,
        izolanty: ['eps'],
        montaze: ['zapustna'],
        prumerTalire: 66,
        hef: 35,
        rozsahIzolace: [100, 400],
        nrk: { beton: null, mz: null, ks: null, vbl: null, hlz: null, ksl: null, hbl: null, lac: null, aac: null },
        zdroj: 'fischer.com: ETA-12/0208, kategorie A–E, hef 35 mm, talíř 66 mm, izolant 100–400 mm. NRk nenalezeno, doplnit z ETA.',
        overeno: false,
        chi: 0.0,
        varianty: [
            { cislo: 530353, nazev: 'Termoz SV II ecotwist 0-10', delka: 0, tolerance: [0, 10] },
            { cislo: 530354, nazev: 'Termoz SV II ecotwist 10-30', delka: 0, tolerance: [10, 30] },
            { cislo: 530355, nazev: 'Termoz SV II ecotwist 30-60', delka: 0, tolerance: [30, 60] },
        ],
    },
    {
        id: 'termoz-6h',
        nazev: 'Termoz 6H',
        popis: 'Šroubovací kotva do dřeva a deskových materiálů, povrchová i zápustná montáž',
        eta: 'neuvedeno',
        trn: 'ocel',
        sroubovaci: true,
        izolanty: ['eps', 'mw-deska', 'mw-lamela'],
        montaze: ['povrchova', 'zapustna'],
        prumerTalire: 60,
        hef: 24,
        nrk: { drevo: null },
        zdroj: 'Katalog fischer 2026: dřevo min. 24 mm zašroubování, max. izolace ≈ délka − 30 mm (povrchově) a − 15 mm (zápustně). Únosnost doplnit.',
        overeno: false,
        varianty: varianty(rozsah(548477, 548490), (n) => {
            const l = Number(n.match(/6H (\d+)/)?.[1]);
            return { povrchova: l - 30, zapustna: l - 15 };
        }, (n) => Number(n.match(/6H (\d+)/)?.[1])),
    },
];
