# Návrh talířových hmoždinek

Webový kalkulátor pro orientační návrh kotvení ETICS s EPS nebo minerální vlnou.
Uživatel zadá podklad, izolaci a budovu; aplikace spočítá sání větru, vybere
délku kotvy a počet ks/m² pro plochu i okraj a doporučí kotvy z ceníku.

## Spuštění

```bash
npm install
npm run dev      # vývojový server
npm test         # testy výpočtu
npm run build    # statický web do dist/
```

## Data

| Soubor | Obsah |
| --- | --- |
| `src/data/cenik.json` | Objednací čísla a balení z ceníku (bez cen), převedené skriptem `npm run cenik` |
| `src/data/kotvy.ts` | Technické údaje kotev: ETA, hef, NRk podle podkladu, max. tloušťka souvrství |
| `src/data/materialy.ts` | Seznam podkladů a kategorie A–E |
| `data/obce-souradnice-2018.csv` | Obce s PSČ a GPS ([33bcdd/souradnice-mest](https://github.com/33bcdd/souradnice-mest), stav 1. 1. 2018, „volně k použití“) |
| `public/obce.json` | Obce převedené skriptem `npm run obce`, načítají se až při hledání |
| `src/data/vetrne-oblasti.json` | Větrná oblast podle kódu obce ČSÚ; zatím prázdné, doplní se po získání povolení |

Větrné oblasti: do `src/data/vetrne-oblasti.json` doplňte `"kód obce": oblast` (1–5). Po výběru obce se oblast nastaví sama, jinak ji uživatel vybere ručně.

Nový ceník: spusťte `npm run cenik -- cesta/k/ceniku.xlsx src/data/cenik.json` (ceny se nepřevádějí, xlsx do repozitáře nepatří). Nová kotva nebo oprava
hodnot: upravte `src/data/kotvy.ts`. Hodnota `null` u NRk znamená „chybí“;
kotva se pro daný podklad nedoporučí, dokud se nedoplní.

## Výpočet

- Sání větru podle ČSN EN 1991-1-4 (qp v celé výšce budovy, cpe,10 = −1,2 okraj, −0,8 plocha, γQ = 1,5, okraj e/5).
- Návrhová únosnost kotvy NRd = NRk / 2,0; rozhoduje menší z NRd a odolnosti izolantu proti protlačení.
- Počet ks/m² = ⌈wEd / Rd⌉, nejméně zadané minimum.
- Délka: nejkratší varianta, jejíž max. tloušťka souvrství pokryje izolant + lepidlo + starou omítku.

Orientační nástroj; nenahrazuje projekt kotvení ani výtažné zkoušky.

## Nasazení

Statický web (složka `dist/`), vhodný pro Cloudflare Pages nebo Vercel:
build command `npm run build`, output `dist`.
