import { SchemaKotev } from './SchemaKotev';
import { useEffect, useMemo, useState } from 'react';
import { MATERIALY, materialPodleId } from './data/materialy';
import { KOTVY, polozka } from './data/kotvy';
import { klicNrk, navrhni } from './engine/navrh';
import { VyberObce } from './VyberObce';
import { KartaOblasti } from './KartaOblasti';
import logo from './assets/logo-fischer.png';
import type { BarvaEps, Doporuceni, Izolant, Teren, Vstupy } from './engine/typy';
import type { Protokol } from './pdf';
import { obrazekKotvy } from './data/obrazky';
import { MW_ZKOUSENE, zkousenyIzolant } from './data/izolanty';

const IZOLANTY: Record<Izolant, string> = {
  eps: 'EPS 70F/100F',
  'mw-deska': 'Minerální vlna – desky',
  'mw-lamela': 'Minerální vlna – lamely',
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
  nMin: 6,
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

type Stahovani = { save: (r: { filename: string; data: Blob }) => Promise<unknown> };
type ClaudeOkno = { claude?: { use: (n: string) => Promise<unknown> } };

/** Ve vložené stránce Claude umí soubor nabídnout ke stažení jen schopnost „downloads“. */
const stahovani: Promise<Stahovani | null> = (() => {
  const c = (window as unknown as ClaudeOkno).claude;
  if (!VLOZENO || !c?.use) return Promise.resolve(null);
  return c.use('downloads').then((d) => (d as Stahovani | null) ?? null, () => null);
})();

/** Umí prohlížeč sdílet soubor PDF (Android, iOS, část desktopů)? */
function muzeSdilet(): boolean {
  try {
    return !!navigator.canShare?.({ files: [new File(['%PDF'], 'a.pdf', { type: 'application/pdf' })] });
  } catch {
    return false;
  }
}
const SDILENI = muzeSdilet() && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);

function protokol(v: Vstupy, r: ReturnType<typeof navrhni>): Protokol {
  const teren = TERENY.find((t) => t.id === v.teren);
  const zadani: [string, string][] = [];
  if (v.nazevAkce?.trim()) zadani.push(['Název akce', v.nazevAkce.trim()]);
  if (v.obec) zadani.push(['Místo stavby', `${v.obec.nazev}, okres ${v.obec.okres}, PSČ ${v.obec.psc}`]);
  zadani.push(
    ['Nosný podklad', materialPodleId(v.materialId)?.nazev ?? v.materialId],
    ['Izolant', `${zkousenyIzolant(v.mwTyp) && v.izolant !== 'eps' ? zkousenyIzolant(v.mwTyp)!.nazev : IZOLANTY[v.izolant]}${v.izolant === 'eps' ? (v.barvaEps === 'seda' ? ' šedý' : ' bílý') : ''}, ${v.tlIzolace} mm`],
    ['Lepidlo / stará omítka', `${v.tlLepidla} mm / ${v.tlOmitky} mm`],
    ['Montáž', v.montaz === 'povrchova' ? 'povrchová' : 'zápustná'],
    ['Budova (výška × délka × šířka)', `${num(v.vyska, 1)} × ${num(v.delka, 1)} × ${num(v.sirka, 1)} m`],
    ['Větrná oblast', `${['I', 'II', 'III', 'IV', 'V'][v.vetrnaOblast - 1]} (vb,0 = ${num(r.vitr.vb, 1)} m/s)`],
    ['Kategorie terénu', teren ? `${teren.id} – ${teren.nazev}` : v.teren],
    ['Minimální počet kotev', `${Math.max(6, v.nMin)} ks/m²`],
  );
  if (v.ocelovyTrn) zadani.push(['Trn', 'požadován ocelový']);
  return {
    zadani,
    vitr: [
      ['Maximální dynamický tlak qp', pa(r.vitr.qp)],
      ['Návrhové sání – plocha', pa(r.vitr.wEdPlocha)],
      ['Návrhové sání – okraj', pa(r.vitr.wEdOkraj)],
      ['Šířka okrajové oblasti', `${num(r.vitr.sirkaOkraje, 1)} m`],
      ['Upevňovaná tloušťka', `${r.tfixPotrebna} mm`],
    ],
    doporuceni: r.doporuceni,
    neposouzene: r.vyrazene.filter((x) => x.chybiNrk).map((x) => x.rodina.nazev),
    pravni: PRAVNI,
    obrazky: [],
  };
}

/** Obrázek jako JPEG data URL na bílém pozadí, s rozměry (pro vložení do PDF). */
function nactiObrazek(url: string): Promise<{ data: string; w: number; h: number }> {
  return new Promise((ok, chyba) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const g = c.getContext('2d');
      if (!g) return chyba(new Error('canvas'));
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0);
      ok({ data: c.toDataURL('image/jpeg', 0.9), w: c.width, h: c.height });
    };
    img.onerror = chyba;
    img.src = url;
  });
}

const PRAVNI =
  'Orientační návrh podle ČSN 73 2902, ČSN EN 1991-1-4 a údajů výrobce. Nenahrazuje projekt kotvení ani výtažné ' +
  'zkoušky.';

const KROKY = ['Podklad', 'Izolace', 'Budova', 'Výsledek'];
const KLIC = 'talirovky-vstupy-v1';
const normalizujNazev = (t: string) =>
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const num = (x: number, d = 2) => x.toLocaleString('cs-CZ', { maximumFractionDigits: d });
/** kN/m² → Pa, celé číslo s běžnou mezerou mezi tisíci (písmo v PDF nemá pevnou mezeru). */
const pa = (x: number) => Math.round(x * 1000).toLocaleString('cs-CZ').replace(/\s/g, ' ') + ' Pa';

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
  const [pdf, setPdf] = useState<{ zprava?: string; pracuje?: boolean }>({});
  const ulozPdf = async (zpusob: 'stahnout' | 'sdilet') => {
    setPdf((p) => ({ ...p, pracuje: true, zprava: undefined }));
    try {
      const { vytvorPdf } = await import('./pdf');
      const pr = protokol(v, vysledek);
      pr.obrazky = await Promise.all(
        vysledek.doporuceni.map((d) => {
          const url = obrazekKotvy(d.rodina.id);
          return url ? nactiObrazek(url).catch(() => undefined) : undefined;
        }),
      );
      const data = vytvorPdf(pr);
      const dnes = new Date().toISOString().slice(0, 10);
      const misto = v.obec ? '-' + normalizujNazev(v.obec.nazev) : '';
      const filename = `navrh-kotveni${misto}-${dnes}.pdf`;
      const soubor = new File([data], filename, { type: 'application/pdf' });
      const d = zpusob === 'stahnout' ? await stahovani : null;
      if (d) {
        await d.save({ filename, data });
      } else if (zpusob === 'sdilet' || (VLOZENO && muzeSdilet())) {
        // Systémová nabídka sdílení: v telefonu umí PDF uložit, poslat i vytisknout.
        await navigator.share({ files: [soubor], title: 'Návrh kotvení ETICS' });
      } else if (VLOZENO) {
        throw { code: 'host_unavailable' };
      } else {
        const url = URL.createObjectURL(data);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      }
      setPdf((p) => ({ ...p, pracuje: false }));
    } catch (e) {
      const kod = (e as { code?: string; name?: string })?.code ?? (e as { name?: string })?.name;
      setPdf((p) => ({
        ...p,
        pracuje: false,
        zprava: kod === 'declined' || kod === 'AbortError' ? undefined : kod === 'host_unavailable' || kod === 'NotAllowedError' ? 'Tady se soubor uložit nedá. Otevřete stránku v Chrome nebo Safari a zkuste to znovu.' : 'PDF se nepodařilo uložit.',
      }));
    }
  };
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
      { ...v, nrkZkouska: zkouska ? v.nrkZkouska : undefined },
      { kotvy: KOTVY, polozka },
    ),
    [v, zkouska],
  );

  return (
    <div className="app">
      <header>
        <div>
          <h1>Návrh talířových hmoždinek</h1>
          <p className="sub">ETICS s EPS nebo minerální vlnou</p>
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
              <div className="prepinac">
                <button className={v.izolant === 'eps' ? 'on' : ''} onClick={() => set('izolant', 'eps')}>EPS</button>
                <button
                  className={v.izolant !== 'eps' ? 'on' : ''}
                  onClick={() => v.izolant === 'eps' && set('izolant', 'mw-deska')}
                >
                  MW minerální vlna
                </button>
              </div>
            </Pole>
            <div className="podokno">
              {v.izolant === 'eps' ? (
                <Pole label="Druh EPS">
                  <select value={v.barvaEps} onChange={(e) => set('barvaEps', e.target.value as BarvaEps)}>
                    <option value="bila">EPS 70F/100F bílý</option>
                    <option value="seda">EPS 70F/100F šedý</option>
                  </select>
                </Pole>
              ) : (
                <Pole label="Druh minerální vlny">
                  <select
                    value={zkousenyIzolant(v.mwTyp) ? `typ:${v.mwTyp}` : v.izolant}
                    onChange={(e) => {
                      const x = e.target.value;
                      if (x.startsWith('typ:'))
                        setV((p) => ({ ...p, izolant: zkousenyIzolant(x.slice(4))?.druh ?? 'mw-deska', mwTyp: x.slice(4) }));
                      else setV((p) => ({ ...p, izolant: x as Izolant, mwTyp: undefined }));
                    }}
                  >
                    <option value="mw-deska">Minerální vlna – desky (typ neznám)</option>
                    <option value="mw-lamela">Minerální vlna – lamely (typ neznám)</option>
                    {MW_ZKOUSENE.map((m) => (
                      <option key={m.id} value={`typ:${m.id}`}>{m.nazev}</option>
                    ))}
                  </select>
                </Pole>
              )}
            </div>
            <Cislo label="Tloušťka izolantu" jednotka="mm" value={v.tlIzolace} onChange={(x) => set('tlIzolace', x)} />
            <Cislo label="Tloušťka lepicí hmoty" jednotka="mm" value={v.tlLepidla} onChange={(x) => set('tlLepidla', x)} />
            <Pole label="Způsob montáže">
              <div className="prepinac">
                <button className={v.montaz === 'povrchova' ? 'on' : ''} onClick={() => set('montaz', 'povrchova')}>Povrchová</button>
                <button className={v.montaz === 'zapustna' ? 'on' : ''} onClick={() => set('montaz', 'zapustna')}>Zápustná</button>
              </div>
            </Pole>
          </section>
        )}

        {krok === 2 && (
          <section>
            <Pole label="Název akce">
              <input
                type="text"
                className="text"
                value={v.nazevAkce ?? ''}
                maxLength={120}
                placeholder="např. Zateplení RD Novákovi"
                onChange={(e) => set('nazevAkce', e.target.value)}
              />
            </Pole>
            <VyberObce
              obec={v.obec}
              onVyber={(obec, oblast) => setV((p) => ({ ...p, obec, ...(oblast ? { vetrnaOblast: oblast } : {}) }))}
            />
            <div className="tri">
              <Cislo kompakt label="Výška" jednotka="m" krok={0.5} value={v.vyska} onChange={(x) => set('vyska', x)} />
              <Cislo kompakt label="Délka" jednotka="m" value={v.delka} onChange={(x) => set('delka', x)} />
              <Cislo kompakt label="Šířka" jednotka="m" value={v.sirka} onChange={(x) => set('sirka', x)} />
            </div>
            <KartaOblasti v={v} setOblast={(o) => set('vetrnaOblast', o)} />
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
            <Pole label="Minimální počet kotev">
              <select value={Math.max(6, v.nMin)} onChange={(e) => set('nMin', Number(e.target.value))}>
                {[6, 8, 10, 12, 14, 16].map((n) => (
                  <option key={n} value={n}>{n} ks/m²{n === 6 ? ' (minimum podle normy)' : ''}</option>
                ))}
              </select>
            </Pole>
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
          <button className="hlavni" onClick={() => setKrok(krok + 1)}>Další</button>
        ) : (
          <>
            {!VLOZENO && <button onClick={() => window.print()}>Tisk</button>}
            {SDILENI && (
              <button disabled={pdf.pracuje} onClick={() => ulozPdf('sdilet')}>Sdílet / tisk</button>
            )}
            <button className="hlavni" disabled={pdf.pracuje} onClick={() => ulozPdf('stahnout')}>
              {pdf.pracuje ? 'Připravuji PDF…' : 'Stáhnout PDF'}
            </button>
          </>
        )}
      </footer>
      {pdf.zprava && <p className="zprava-pdf">{pdf.zprava}</p>}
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
        {v.nazevAkce?.trim() && <div>Název akce: <b>{v.nazevAkce.trim()}</b></div>}
        {v.obec && <div>Místo stavby: <b>{v.obec.nazev}</b>, okres {v.obec.okres}</div>}
        <div><b>{materialPodleId(v.materialId)?.nazev}</b></div>
        <div>{zkousenyIzolant(v.mwTyp) && v.izolant !== 'eps' ? zkousenyIzolant(v.mwTyp)!.nazev : IZOLANTY[v.izolant]}{v.izolant === 'eps' ? (v.barvaEps === 'seda' ? ' šedý' : ' bílý') : ''} {v.tlIzolace} mm, lepidlo {v.tlLepidla} mm{v.tlOmitky ? `, omítka ${v.tlOmitky} mm` : ''}, {v.montaz === 'povrchova' ? 'povrchová' : 'zápustná'} montáž</div>
        <div>
          Sání větru: plocha <b>{pa(r.vitr.wEdPlocha)}</b>, okraj <b>{pa(r.vitr.wEdOkraj)}</b> (šířka okraje {num(r.vitr.sirkaOkraje, 1)} m)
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

      <p className="pravni">{PRAVNI}</p>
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
      {obrazekKotvy(d.rodina.id) && <img className="foto-kotvy" src={obrazekKotvy(d.rodina.id)} alt={d.rodina.nazev} />}
      <p className="popis">{d.rodina.popis}</p>
      <div className="mrizka">
        <Udaj n="Plocha" h={`${d.nPlocha} ks/m²`} />
        <Udaj n="Okraj" h={`${d.nOkraj} ks/m²`} />
      </div>
      <div className="schemata">
        <SchemaKotev n={d.nPlocha} popis="Plocha" ecotwist={d.rodina.id === 'termoz-sv-ii'} />
        <SchemaKotev n={d.nOkraj} popis="Okraj" ecotwist={d.rodina.id === 'termoz-sv-ii'} />
      </div>
      <p className="schema-legenda">
        Desky 500 × 1000 mm na vazbu, body = hmoždinky.
        {d.rodina.id === 'termoz-sv-ii' && ' Ecotwist podle kotevního plánu výrobce: jen v ploše desky, u okraje 100 mm od spár.'}
      </p>
      <p className="detail">
        NRk {num(d.nrk)} kN ({d.nrkZdroj === 'zkouska' ? 'zkouška' : d.nrkZdroj === 'rucne' ? 'zadáno ručně' : d.rodina.eta}), γMc {num(d.gammaMc, 1)} → NRd {num(d.nrd)} kN/ks.
        Protažení Rpanel {num(d.rpanel, 3)} / Rjoint {num(d.rjoint, 3)} kN ({d.zdrojProtazeni}), kk 0,8, γMb {num(d.gammaMb, 1)}.
        Rozhoduje {d.rozhoduje === 'kotva' ? 'únosnost kotvy' : d.rozhoduje === 'izolant' ? 'protažení izolantem' : 'minimální počet kotev'}. Talíř Ø {d.rodina.prumerTalire} mm.
        {d.polozka && ` Balení ${d.polozka.baleni} ks.`}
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
