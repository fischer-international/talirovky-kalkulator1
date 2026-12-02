import { useEffect, useMemo, useState } from 'react';
import { MATERIALY, materialPodleId } from './data/materialy';
import { KOTVY, polozka } from './data/kotvy';
import { klicNrk, navrhni } from './engine/navrh';
import { VB0 } from './engine/vitr';
import { VyberObce } from './VyberObce';
import logo from './assets/logo-fischer.png';
import type { Doporuceni, Izolant, Teren, Vstupy } from './engine/typy';

/** Výchozí návrhová odolnost proti protlačení talíře (kN/kotvu). Odhad, upravit podle ETA systému ETICS. */
const RD_IZOLACE: Record<Izolant, number> = { eps: 0.4, 'mw-deska': 0.3, 'mw-lamela': 0.2 };
const IZOLANTY: Record<Izolant, string> = {
  eps: 'EPS (polystyren)',
  'mw-deska': 'Minerální vata – desky',
  'mw-lamela': 'Minerální vata – lamely',
};

const VYCHOZI: Vstupy = {
  materialId: 'hlz',
  izolant: 'eps',
  tlIzolace: 160,
  tlLepidla: 10,
  tlOmitky: 0,
  montaz: 'povrchova',
  barvaEps: 'bila',
  vyska: 10,
  delka: 15,
  sirka: 10,
  vetrnaOblast: 2,
  teren: 'III',
  ocelovyTrn: false,
  rdIzolace: RD_IZOLACE.eps,
  nMin: 4,
};

/** Stránka běží vložená v jiné stránce (náhled), kde tisk nefunguje. */
const VLOZENO = (() => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
})();

/** Zjednodušené kategorie terénu podle ČSN EN 1991-1-4. */
const TERENY: { id: Teren; nazev: string; popis: string }[] = [
  { id: 'IV', nazev: 'Město', popis: 'souvislá zástavba, okolní budovy nad 15 m' },
  { id: 'III', nazev: 'Vesnice, předměstí', popis: 'rodinné domy, stromy, les' },
  { id: 'II', nazev: 'Volná krajina', popis: 'pole a louky, ojedinělé stromy a budovy' },
];

const KROKY = ['Podklad', 'Izolace', 'Budova', 'Výsledek'];
const KLIC = 'talirovky-vstupy-v1';
const kc = (x?: number) =>
  x === undefined ? '–' : x.toLocaleString('cs-CZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' Kč';
const num = (x: number, d = 2) => x.toLocaleString('cs-CZ', { maximumFractionDigits: d });

function nacti(): Vstupy {
  try {
    const s = localStorage.getItem(KLIC);
    return s ? { ...VYCHOZI, ...JSON.parse(s) } : VYCHOZI;
  } catch {
    return VYCHOZI;
  }
}

export default function App() {
  const [v, setV] = useState<Vstupy>(nacti);
  const [krok, setKrok] = useState(() => Math.min(3, Number(new URLSearchParams(location.hash.slice(1)).get('krok')) || 0));
  const [zkouska, setZkouska] = useState(v.nrkZkouska !== undefined);
  const set = <K extends keyof Vstupy>(k: K, x: Vstupy[K]) => setV((p) => ({ ...p, [k]: x }));

  useEffect(() => {
    try {
      localStorage.setItem(KLIC, JSON.stringify(v));
    } catch {
      /* úložiště nemusí být k dispozici */
    }
  }, [v]);
  const vysledek = useMemo(
    () => navrhni(
      { ...v, rdIzolace: RD_IZOLACE[v.izolant], nrkZkouska: zkouska ? v.nrkZkouska : undefined },
      { kotvy: KOTVY, polozka },
    ),
    [v, zkouska],
  );

  return (
    <div className="app">
      <header>
        <div>
          <h1>Návrh talířových hmoždinek</h1>
          <p className="sub">ETICS s EPS nebo minerální vatou</p>
        </div>
        <img className="logo" src={logo} alt="fischer innovative solutions" />
      </header>

      <nav className="kroky">
        {KROKY.map((k, i) => (
          <button key={k} className={i === krok ? 'aktivni' : ''} onClick={() => setKrok(i)}>
            <span>{i + 1}</span> {k}
          </button>
        ))}
      </nav>

      <main>
        {krok === 0 && (
          <section>
            <Pole label="Materiál nosného podkladu">
              <select value={v.materialId} onChange={(e) => set('materialId', e.target.value)}>
                {MATERIALY.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.kategorie === 'drevo' ? '' : `${m.kategorie} – `}
                    {m.nazev}
                  </option>
                ))}
              </select>
            </Pole>
            <Cislo label="Stará omítka a jiné nenosné vrstvy" jednotka="mm" value={v.tlOmitky} onChange={(x) => set('tlOmitky', x)} />
            <label className="check">
              <input type="checkbox" checked={zkouska} onChange={(e) => setZkouska(e.target.checked)} />
              Mám výsledek výtažné zkoušky na stavbě
            </label>
            {zkouska && (
              <Cislo
                label="Charakteristická únosnost NRk ze zkoušky"
                jednotka="kN"
                krok={0.05}
                value={v.nrkZkouska ?? 0.5}
                onChange={(x) => set('nrkZkouska', x)}
              />
            )}
          </section>
        )}

        {krok === 1 && (
          <section>
            <Pole label="Typ izolantu">
              <select
                value={v.izolant}
                onChange={(e) => {
                  const iz = e.target.value as Izolant;
                  set('izolant', iz);
                }}
              >
                {Object.entries(IZOLANTY).map(([k, n]) => (
                  <option key={k} value={k}>{n}</option>
                ))}
              </select>
            </Pole>
            <Cislo label="Tloušťka izolantu" jednotka="mm" value={v.tlIzolace} onChange={(x) => set('tlIzolace', x)} />
            <Cislo label="Tloušťka lepicí hmoty" jednotka="mm" value={v.tlLepidla} onChange={(x) => set('tlLepidla', x)} />
            <Pole label="Způsob montáže">
              <div className="prepinac">
                <button className={v.montaz === 'povrchova' ? 'on' : ''} onClick={() => set('montaz', 'povrchova')}>Povrchová</button>
                <button className={v.montaz === 'zapustna' ? 'on' : ''} onClick={() => set('montaz', 'zapustna')}>Zápustná</button>
              </div>
            </Pole>
            {v.montaz === 'zapustna' && v.izolant === 'eps' && (
              <Pole label="Barva EPS (kvůli zátkám)">
                <div className="prepinac">
                  <button className={v.barvaEps === 'bila' ? 'on' : ''} onClick={() => set('barvaEps', 'bila')}>Bílý</button>
                  <button className={v.barvaEps === 'seda' ? 'on' : ''} onClick={() => set('barvaEps', 'seda')}>Šedý</button>
                </div>
              </Pole>
            )}
          </section>
        )}

        {krok === 2 && (
          <section>
            <VyberObce
              obec={v.obec}
              onVyber={(obec, oblast) => setV((p) => ({ ...p, obec, ...(oblast ? { vetrnaOblast: oblast } : {}) }))}
            />
            <div className="tri">
              <Cislo kompakt label="Výška" jednotka="m" krok={0.5} value={v.vyska} onChange={(x) => set('vyska', x)} />
              <Cislo kompakt label="Délka" jednotka="m" value={v.delka} onChange={(x) => set('delka', x)} />
              <Cislo kompakt label="Šířka" jednotka="m" value={v.sirka} onChange={(x) => set('sirka', x)} />
            </div>
            <Pole label="Větrná oblast">
              <select value={v.vetrnaOblast} onChange={(e) => set('vetrnaOblast', Number(e.target.value) as Vstupy['vetrnaOblast'])}>
                {([1, 2, 3, 4, 5] as const).map((o) => (
                  <option key={o} value={o}>
                    {['I', 'II', 'III', 'IV', 'V'][o - 1]} – {num(VB0[o], 1)} m/s
                  </option>
                ))}
              </select>
              {v.vetrnaOblast === 5 && (
                <small className="pozor">
                  Oblast V: charakteristickou hodnotu rychlosti větru určí příslušná pobočka ČHMÚ. Výpočet počítá s 36 m/s.
                </small>
              )}
            </Pole>
            <Pole label="Okolí budovy">
              <div className="teren">
                {TERENY.map((t) => (
                  <button key={t.id} type="button" className={v.teren === t.id ? 'on' : ''} onClick={() => set('teren', t.id)}>
                    <b>{t.nazev}</b>
                    <span>{t.popis}</span>
                  </button>
                ))}
              </div>
            </Pole>
            <label className="check">
              <input type="checkbox" checked={v.ocelovyTrn} onChange={(e) => set('ocelovyTrn', e.target.checked)} />
              Požárně nebezpečný prostor nebo požadavek na kovový trn
            </label>
            <Cislo label="Minimální počet kotev" jednotka="ks/m²" value={v.nMin} onChange={(x) => set('nMin', x)} />
          </section>
        )}

        {krok === 3 && (
          <Vysledek
            v={v}
            r={vysledek}
            setNrk={(id, x) =>
              setV((p) => {
                const nrkRucne = { ...p.nrkRucne };
                const k = klicNrk(id, p.materialId);
                if (x && x > 0) nrkRucne[k] = x;
                else delete nrkRucne[k];
                return { ...p, nrkRucne };
              })
            }
          />
        )}
      </main>

      <footer className="ovladani">
        <button disabled={krok === 0} onClick={() => setKrok(krok - 1)}>Zpět</button>
        {krok < 3 ? (
          <button className="hlavni" onClick={() => setKrok(krok + 1)}>Dál</button>
        ) : (
          VLOZENO ? null : <button className="hlavni" onClick={() => window.print()}>Uložit PDF</button>
        )}
      </footer>
    </div>
  );
}

type SetNrk = (idKotvy: string, x: number | undefined) => void;

function Vysledek({ v, r, setNrk }: { v: Vstupy; r: ReturnType<typeof navrhni>; setNrk: SetNrk }) {
  const [hlavni, ...alternativy] = r.doporuceni;
  const bezNrk = r.vyrazene.filter((x) => x.chybiNrk);
  const ostatni = r.vyrazene.filter((x) => !x.chybiNrk);
  return (
    <section className="vysledek">
      <div className="souhrn">
        {v.obec && <div>Místo stavby: <b>{v.obec.nazev}</b>, okres {v.obec.okres}</div>}
        <div><b>{materialPodleId(v.materialId)?.nazev}</b></div>
        <div>{IZOLANTY[v.izolant]} {v.tlIzolace} mm, lepidlo {v.tlLepidla} mm{v.tlOmitky ? `, omítka ${v.tlOmitky} mm` : ''}, {v.montaz === 'povrchova' ? 'povrchová' : 'zápustná'} montáž</div>
        <div>
          Sání větru: plocha <b>{num(r.vitr.wEdPlocha)} kN/m²</b>, okraj <b>{num(r.vitr.wEdOkraj)} kN/m²</b> (šířka okraje {num(r.vitr.sirkaOkraje, 1)} m)
        </div>
      </div>

      {hlavni ? (
        <>
          <h2>Doporučená kotva</h2>
          <Karta d={hlavni} hlavni setNrk={setNrk} />
          {alternativy.length > 0 && <h2>Alternativy</h2>}
          {alternativy.map((d) => <Karta key={d.rodina.id} d={d} setNrk={setNrk} />)}
        </>
      ) : (
        <div className="prazdne">Pro zadané vstupy nevyhovuje žádná kotva s doplněnými údaji. Důvody jsou níže.</div>
      )}

      {bezNrk.length > 0 && (
        <div className="bez-nrk">
          <h2>Kotvy bez únosnosti pro tento podklad</h2>
          <p>
            Zadejte charakteristickou únosnost NRk (z ETA) nebo FRk (z výtažné zkoušky). Kotva se pak zahrne do
            výpočtu.
          </p>
          {bezNrk.map((x) => (
            <PoleNrk key={x.rodina.id} nazev={x.rodina.nazev} eta={x.rodina.eta} onChange={(n) => setNrk(x.rodina.id, n)} />
          ))}
        </div>
      )}

      {ostatni.length > 0 && (
        <details>
          <summary>Nevyhovující kotvy ({ostatni.length})</summary>
          <ul>
            {ostatni.map((x) => (
              <li key={x.rodina.id}><b>{x.rodina.nazev}</b>: {x.duvod}</li>
            ))}
          </ul>
        </details>
      )}

      <p className="pravni">
        Orientační návrh podle ČSN 73 2902, ČSN EN 1991-1-4 a údajů výrobce. Nenahrazuje projekt kotvení ani výtažné
        zkoušky. Ceny jsou doporučené ceny bez DPH z ceníku 11/2026.
      </p>
    </section>
  );
}

function Karta({ d, hlavni, setNrk }: { d: Doporuceni; hlavni?: boolean; setNrk: SetNrk }) {
  return (
    <article className={hlavni ? 'karta hlavni' : 'karta'}>
      <div className="hlava">
        <h3>{d.varianta.nazev}</h3>
        <span className="cislo">obj. č. {d.varianta.cislo}</span>
      </div>
      <p className="popis">{d.rodina.popis}</p>
      <div className="mrizka">
        <Udaj n="Plocha" h={`${d.nPlocha} ks/m²`} />
        <Udaj n="Okraj" h={`${d.nOkraj} ks/m²`} />
        <Udaj n="Cena plocha" h={kc(d.cenaM2Plocha) + '/m²'} />
        <Udaj n="Cena okraj" h={kc(d.cenaM2Okraj) + '/m²'} />
      </div>
      <p className="detail">
        NRk {num(d.nrk)} kN ({d.nrkZdroj === 'zkouska' ? 'zkouška' : d.nrkZdroj === 'rucne' ? 'zadáno ručně' : d.rodina.eta}) → NRd {num(d.nrd)} kN; rozhoduje{' '}
        {d.rozhoduje === 'kotva' ? 'únosnost kotvy' : 'protlačení izolantu'} ({num(d.rd)} kN/ks). Talíř Ø {d.rodina.prumerTalire} mm.
        {d.polozka?.cenaBezDph != null && ` Cena ${kc(d.polozka.cenaBezDph)}/ks, balení ${d.polozka.baleni} ks.`}
      </p>
      {d.prislusenstvi.length > 0 && (
        <ul className="pris">
          {d.prislusenstvi.map((p) => (
            <li key={p.polozka.cislo}>
              + {p.polozka.nazev} ({p.polozka.cislo}) {p.mnozstvi === 'kotva' ? '– 1 ks na kotvu' : '– nástroj'}
              {p.poznamka && <em> · {p.poznamka}</em>}
            </li>
          ))}
        </ul>
      )}
      {d.nrkZdroj === 'rucne' && (
        <PoleNrk nazev="Ručně zadaná únosnost" hodnota={d.nrk} onChange={(n) => setNrk(d.rodina.id, n)} />
      )}
      {d.upozorneni.map((u) => <p key={u} className="varovani">{u}</p>)}
    </article>
  );
}

/** Políčko pro NRk / FRk; hodnotu potvrdí až opuštění pole nebo Enter, aby se karty nepřeskupovaly při psaní. */
function PoleNrk(p: { nazev: string; eta?: string; hodnota?: number; onChange: (x: number | undefined) => void }) {
  const [text, setText] = useState(p.hodnota ? String(p.hodnota).replace('.', ',') : '');
  const potvrd = () => {
    const x = Number(text.replace(',', '.'));
    p.onChange(text.trim() === '' || !(x > 0) ? undefined : x);
  };
  return (
    <label className="pole-nrk">
      <span>
        <b>{p.nazev}</b>
        {p.eta && <small> {p.eta}</small>}
      </span>
      <span className="vstup">
        <input
          type="text"
          inputMode="decimal"
          placeholder="NRk / FRk"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={potvrd}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        />
        <span>kN</span>
      </span>
    </label>
  );
}

const Udaj = ({ n, h }: { n: string; h: string }) => (
  <div className="udaj"><span>{n}</span><b>{h}</b></div>
);

function Pole({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="pole">
      <span className="label">{label}</span>
      {children}
    </div>
  );
}

function Cislo(p: {
  label: string;
  jednotka: string;
  value: number;
  onChange: (x: number) => void;
  krok?: number;
  napoveda?: string;
  /** Jednotka v popisku místo vedle pole (pro řádek více polí). */
  kompakt?: boolean;
}) {
  return (
    <label className="pole">
      <span className="label">
        {p.label}
        {p.kompakt && ` (${p.jednotka})`}
      </span>
      <span className="vstup">
        <input
          type="number"
          inputMode="decimal"
          step={p.krok ?? 1}
          min={0}
          value={Number.isFinite(p.value) ? p.value : ''}
          onChange={(e) => p.onChange(e.target.value === '' ? 0 : Number(e.target.value))}
        />
        {!p.kompakt && <span>{p.jednotka}</span>}
      </span>
      {p.napoveda && <small>{p.napoveda}</small>}
    </label>
  );
}
