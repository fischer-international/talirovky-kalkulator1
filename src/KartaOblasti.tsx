import { useEffect, useState } from 'react';
import { oblastObce, RIMSKE, vyssiOblastVOkoli } from './data/obce';
import { VB0 } from './engine/vitr';
import type { Vstupy } from './engine/typy';

type Oblast = Vstupy['vetrnaOblast'];
/** Barvy oblastí podle legendy mapy ČSN EN 1991-1-4. */
const BARVA: Record<Oblast, { bg: string; text: string }> = {
  1: { bg: '#ffffff', text: '#2b2b2b' },
  2: { bg: '#fbd386', text: '#2b2b2b' },
  3: { bg: '#faaa06', text: '#2b2b2b' },
  4: { bg: '#f479b2', text: '#2b2b2b' },
  5: { bg: '#f40305', text: '#ffffff' },
};
const ms = (o: Oblast) => VB0[o].toLocaleString('cs-CZ', { maximumFractionDigits: 1 });

/** Výrazná karta s větrnou oblastí; ruční výběr se otevře odkazem. */
export function KartaOblasti({ v, setOblast }: { v: Vstupy; setOblast: (o: Oblast) => void }) {
  const [rucne, setRucne] = useState(false);
  useEffect(() => setRucne(false), [v.obec?.kod]);
  const podleObce = v.obec ? oblastObce(v.obec.kod) : undefined;
  const vyssi = v.obec ? vyssiOblastVOkoli(v.obec.kod) : undefined;
  const o = v.vetrnaOblast;
  const zmeneno = podleObce !== undefined && podleObce !== o;
  const vyber = (
    <select value={o} onChange={(e) => setOblast(Number(e.target.value) as Oblast)}>
      {([1, 2, 3, 4, 5] as const).map((x) => (
        <option key={x} value={x}>
          {RIMSKE[x - 1]} – {ms(x)} m/s
        </option>
      ))}
    </select>
  );

  if (!podleObce) {
    return (
      <div className="pole">
        <span className="label">Větrná oblast</span>
        {vyber}
        <small>Vyberte místo stavby a oblast se doplní sama, nebo ji zvolte ručně.</small>
        {o === 5 && <Upozorneni5 />}
      </div>
    );
  }

  return (
    <div className="karta-oblasti" style={{ background: BARVA[o].bg, color: BARVA[o].text }}>
      <div className="ko-hlava">
        <div>
          <div className="ko-nadpis">Větrná oblast {RIMSKE[o - 1]}</div>
          <div className="ko-rychlost">{ms(o)} m/s</div>
        </div>
        <button type="button" className="ko-zmenit" onClick={() => setRucne(!rucne)}>
          {rucne ? 'Hotovo' : 'Změnit ručně'}
        </button>
      </div>
      <div className="ko-zdroj">
        {zmeneno ? (
          <>
            Zvoleno ručně. Podle mapy má obec {v.obec!.nazev} oblast {RIMSKE[podleObce - 1]}.{' '}
            <button type="button" className="ko-odkaz" onClick={() => setOblast(podleObce)}>Vrátit</button>
          </>
        ) : (
          <>Podle mapy ČSN EN 1991-1-4 pro obec {v.obec!.nazev} (okres {v.obec!.okres})</>
        )}
      </div>
      {rucne && <div className="ko-vyber">{vyber}</div>}
      {vyssi && vyssi > o && (
        <div className="ko-pozor">
          Do 3 km od obce začíná oblast {RIMSKE[vyssi - 1]}. U budovy na kopci, na okraji obce nebo v exponované poloze
          zvolte vyšší oblast.
        </div>
      )}
      {o === 5 && <Upozorneni5 />}
    </div>
  );
}

const Upozorneni5 = () => (
  <div className="ko-pozor">
    Oblast V: charakteristickou hodnotu rychlosti větru určí příslušná pobočka ČHMÚ. Výpočet zatím počítá s 36 m/s.
  </div>
);
