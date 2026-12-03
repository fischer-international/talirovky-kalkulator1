/** Součinitel pro charakteristickou hodnotu odolnosti proti protažení z průměru zkoušek. */
export const KK = 0.8;
/** γMb – spolupůsobení hmoždinky s deskou izolantu (tab. 2). */
export const GAMMA_MB = {
    eps: { povrchova: 1.2, zapustna: 1.2 },
    'mw-deska': { povrchova: 1.2, zapustna: 1.5 },
    'mw-lamela': { povrchova: 1.2, zapustna: 1.3 },
};
/** γMc – montáž hmoždinky podle podkladu (tab. 3): [a = šroubovací, b = zatloukací]. */
export const GAMMA_MC = {
    beton: [1.2, 1.8],
    mz: [1.8, 2.5],
    ks: [1.8, 2.5],
    vbl: [1.8, 2.5],
    hlz: [1.5, 2.2],
    ksl: [1.3, 2.0],
    hbl: [1.3, 2.0],
    lac: [2.0, 2.5],
    aac: [1.5, 2.0],
    drevo: [1.5, 2.5],
};
export const gammaMc = (materialId, sroubovaci) => (GAMMA_MC[materialId] ?? [2.0, 2.5])[sroubovaci ? 0 : 1];
/** Počet hmoždinek ve spárách podle obecných schémat (příloha C), desky 500 × 1000 mm. */
export const veSparach = (n) => (n >= 16 ? 6 : 4);
/** Směrné průměrné hodnoty Rpanel / Rjoint v kN, když výrobce hodnotu neudává (příloha H, tab. H.1). */
export const SMERNE = {
    eps: { panel: 0.25, joint: 0.18 },
    mw: { panel: 0.22, joint: 0.15 },
};
/** Převodní součinitel pro EPS s grafitem (šedý), příloha G. */
export const ETA_EPS_G = 0.9;
/** Redukce podle tloušťky MW desek s podélným vláknem (tab. G.1), povrchová montáž. */
export const psiTloustkaMw = (tl) => (tl >= 80 ? 1.0 : 0.9);
