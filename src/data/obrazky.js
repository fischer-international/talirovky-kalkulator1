/** Obrázky kotev: soubor src/assets/kotvy/<id rodiny>.jpg (nebo .png). */
const soubory = import.meta.glob('../assets/kotvy/*.{jpg,png}', { eager: true, import: 'default' });
export const OBRAZKY = Object.fromEntries(Object.entries(soubory).map(([cesta, url]) => [cesta.replace(/^.*\//, '').replace(/\.(jpg|png)$/, ''), url]));
/** Obrázek pro rodinu kotev; varianta s jiným talířem (např. -dt110) použije obrázek základní řady. */
export function obrazekKotvy(id) {
    return OBRAZKY[id] ?? OBRAZKY[id.replace(/-dt\d+$/, '')];
}
