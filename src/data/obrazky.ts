/** Obrázky kotev: soubor src/assets/kotvy/<id rodiny>.jpg (nebo .png). */
const soubory = import.meta.glob('../assets/kotvy/*.{jpg,png}', { eager: true, import: 'default' }) as Record<string, string>;

export const OBRAZKY: Record<string, string> = Object.fromEntries(
  Object.entries(soubory).map(([cesta, url]) => [cesta.replace(/^.*\//, '').replace(/\.(jpg|png)$/, ''), url]),
);

/** Obrázek pro rodinu kotev; varianta s jiným talířem (např. -dt110) použije obrázek základní řady. */
export function obrazekKotvy(id: string): string | undefined {
  return OBRAZKY[id] ?? OBRAZKY[id.replace(/-dt\d+$/, '')];
}
