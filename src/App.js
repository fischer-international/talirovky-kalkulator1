import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { SchemaKotev } from './SchemaKotev';
import { useEffect, useMemo, useState } from 'react';
import { MATERIALY, materialPodleId } from './data/materialy';
import { KOTVY, polozka } from './data/kotvy';
import { klicNrk, navrhni } from './engine/navrh';
import { VyberObce } from './VyberObce';
import { KartaOblasti } from './KartaOblasti';
import logo from './assets/logo-fischer.png';
import { obrazekKotvy } from './data/obrazky';
import { MW_ZKOUSENE, zkousenyIzolant } from './data/izolanty';
const IZOLANTY = {
    eps: 'EPS 70F/100F',
    'mw-deska': 'Minerální vlna – desky',
    'mw-lamela': 'Minerální vlna – lamely',
};
const VYCHOZI = {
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
    }
    catch {
        return true;
    }
})();
/** Zjednodušené kategorie terénu podle ČSN EN 1991-1-4. */
const TERENY = [
    { id: 'IV', nazev: 'Město', popis: 'souvislá zástavba, okolní budovy nad 15 m' },
    { id: 'III', nazev: 'Vesnice, předměstí', popis: 'rodinné domy, stromy, les' },
    { id: 'II', nazev: 'Volná krajina', popis: 'pole a louky, ojedinělé stromy a budovy' },
];
/** Ve vložené stránce Claude umí soubor nabídnout ke stažení jen schopnost „downloads“. */
const stahovani = (() => {
    const c = window.claude;
    if (!VLOZENO || !c?.use)
        return Promise.resolve(null);
    return c.use('downloads').then((d) => d ?? null, () => null);
})();
/** Umí prohlížeč sdílet soubor PDF (Android, iOS, část desktopů)? */
function muzeSdilet() {
    try {
        return !!navigator.canShare?.({ files: [new File(['%PDF'], 'a.pdf', { type: 'application/pdf' })] });
    }
    catch {
        return false;
    }
}
const SDILENI = muzeSdilet() && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
function protokol(v, r) {
    const teren = TERENY.find((t) => t.id === v.teren);
    const zadani = [];
    if (v.nazevAkce?.trim())
        zadani.push(['Název akce', v.nazevAkce.trim()]);
    if (v.obec)
        zadani.push(['Místo stavby', `${v.obec.nazev}, okres ${v.obec.okres}, PSČ ${v.obec.psc}`]);
    zadani.push(['Nosný podklad', materialPodleId(v.materialId)?.nazev ?? v.materialId], ['Izolant', `${zkousenyIzolant(v.mwTyp) && v.izolant !== 'eps' ? zkousenyIzolant(v.mwTyp).nazev : IZOLANTY[v.izolant]}${v.izolant === 'eps' ? (v.barvaEps === 'seda' ? ' šedý' : ' bílý') : ''}, ${v.tlIzolace} mm`], ['Lepidlo / stará omítka', `${v.tlLepidla} mm / ${v.tlOmitky} mm`], ['Montáž', v.montaz === 'povrchova' ? 'povrchová' : 'zápustná'], ['Budova (výška × délka × šířka)', `${num(v.vyska, 1)} × ${num(v.delka, 1)} × ${num(v.sirka, 1)} m`], ['Větrná oblast', `${['I', 'II', 'III', 'IV', 'V'][v.vetrnaOblast - 1]} (vb,0 = ${num(r.vitr.vb, 1)} m/s)`], ['Kategorie terénu', teren ? `${teren.id} – ${teren.nazev}` : v.teren], ['Minimální počet kotev', `${Math.max(6, v.nMin)} ks/m²`]);
    if (v.ocelovyTrn)
        zadani.push(['Trn', 'požadován ocelový']);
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
function nactiObrazek(url) {
    return new Promise((ok, chyba) => {
        const img = new Image();
        img.onload = () => {
            const c = document.createElement('canvas');
            c.width = img.naturalWidth;
            c.height = img.naturalHeight;
            const g = c.getContext('2d');
            if (!g)
                return chyba(new Error('canvas'));
            g.fillStyle = '#fff';
            g.fillRect(0, 0, c.width, c.height);
            g.drawImage(img, 0, 0);
            ok({ data: c.toDataURL('image/jpeg', 0.9), w: c.width, h: c.height });
        };
        img.onerror = chyba;
        img.src = url;
    });
}
const PRAVNI = 'Orientační návrh podle ČSN 73 2902, ČSN EN 1991-1-4 a údajů výrobce. Nenahrazuje projekt kotvení ani výtažné ' +
    'zkoušky.';
const KROKY = ['Podklad', 'Izolace', 'Budova', 'Výsledek'];
const KLIC = 'talirovky-vstupy-v1';
const normalizujNazev = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const num = (x, d = 2) => x.toLocaleString('cs-CZ', { maximumFractionDigits: d });
/** kN/m² → Pa, celé číslo s běžnou mezerou mezi tisíci (písmo v PDF nemá pevnou mezeru). */
const pa = (x) => Math.round(x * 1000).toLocaleString('cs-CZ').replace(/\s/g, ' ') + ' Pa';
function nacti() {
    try {
        const s = localStorage.getItem(KLIC);
        return s ? { ...VYCHOZI, ...JSON.parse(s) } : VYCHOZI;
    }
    catch {
        return VYCHOZI;
    }
}
export default function App() {
    const [v, setV] = useState(nacti);
    const [krok, setKrok] = useState(() => Math.min(3, Number(new URLSearchParams(location.hash.slice(1)).get('krok')) || 0));
    const [zkouska, setZkouska] = useState(v.nrkZkouska !== undefined);
    const [pdf, setPdf] = useState({});
    const ulozPdf = async (zpusob) => {
        setPdf((p) => ({ ...p, pracuje: true, zprava: undefined }));
        try {
            const { vytvorPdf } = await import('./pdf');
            const pr = protokol(v, vysledek);
            pr.obrazky = await Promise.all(vysledek.doporuceni.map((d) => {
                const url = obrazekKotvy(d.rodina.id);
                return url ? nactiObrazek(url).catch(() => undefined) : undefined;
            }));
            const data = vytvorPdf(pr);
            const dnes = new Date().toISOString().slice(0, 10);
            const misto = v.obec ? '-' + normalizujNazev(v.obec.nazev) : '';
            const filename = `navrh-kotveni${misto}-${dnes}.pdf`;
            const soubor = new File([data], filename, { type: 'application/pdf' });
            const d = zpusob === 'stahnout' ? await stahovani : null;
            if (d) {
                await d.save({ filename, data });
            }
            else if (zpusob === 'sdilet' || (VLOZENO && muzeSdilet())) {
                // Systémová nabídka sdílení: v telefonu umí PDF uložit, poslat i vytisknout.
                await navigator.share({ files: [soubor], title: 'Návrh kotvení ETICS' });
            }
            else if (VLOZENO) {
                throw { code: 'host_unavailable' };
            }
            else {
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
        }
        catch (e) {
            const kod = e?.code ?? e?.name;
            setPdf((p) => ({
                ...p,
                pracuje: false,
                zprava: kod === 'declined' || kod === 'AbortError' ? undefined : kod === 'host_unavailable' || kod === 'NotAllowedError' ? 'Tady se soubor uložit nedá. Otevřete stránku v Chrome nebo Safari a zkuste to znovu.' : 'PDF se nepodařilo uložit.',
            }));
        }
    };
    const set = (k, x) => setV((p) => ({ ...p, [k]: x }));
    useEffect(() => {
        try {
            localStorage.setItem(KLIC, JSON.stringify(v));
        }
        catch {
            /* úložiště nemusí být k dispozici */
        }
    }, [v]);
    const vysledek = useMemo(() => navrhni({ ...v, nrkZkouska: zkouska ? v.nrkZkouska : undefined }, { kotvy: KOTVY, polozka }), [v, zkouska]);
    return (_jsxs("div", { className: "app", children: [_jsxs("header", { children: [_jsxs("div", { children: [_jsx("h1", { children: "N\u00E1vrh tal\u00ED\u0159ov\u00FDch hmo\u017Edinek" }), _jsx("p", { className: "sub", children: "ETICS s EPS nebo miner\u00E1ln\u00ED vlnou" })] }), _jsx("img", { className: "logo", src: logo, alt: "fischer innovative solutions" })] }), _jsx("nav", { className: "kroky", children: KROKY.map((k, i) => (_jsxs("button", { className: i === krok ? 'aktivni' : '', onClick: () => setKrok(i), children: [_jsx("span", { children: i + 1 }), " ", k] }, k))) }), _jsxs("main", { children: [krok === 0 && (_jsxs("section", { children: [_jsx(Pole, { label: "Materi\u00E1l nosn\u00E9ho podkladu", children: _jsx("select", { value: v.materialId, onChange: (e) => set('materialId', e.target.value), children: MATERIALY.map((m) => (_jsxs("option", { value: m.id, children: [m.kategorie === 'drevo' ? '' : `${m.kategorie} – `, m.nazev] }, m.id))) }) }), _jsx(Cislo, { label: "Star\u00E1 om\u00EDtka a jin\u00E9 nenosn\u00E9 vrstvy", jednotka: "mm", value: v.tlOmitky, onChange: (x) => set('tlOmitky', x) }), _jsxs("label", { className: "check", children: [_jsx("input", { type: "checkbox", checked: zkouska, onChange: (e) => setZkouska(e.target.checked) }), "M\u00E1m v\u00FDsledek v\u00FDta\u017En\u00E9 zkou\u0161ky na stavb\u011B"] }), zkouska && (_jsx(Cislo, { label: "Charakteristick\u00E1 \u00FAnosnost NRk ze zkou\u0161ky", jednotka: "kN", krok: 0.05, value: v.nrkZkouska ?? 0.5, onChange: (x) => set('nrkZkouska', x) }))] })), krok === 1 && (_jsxs("section", { children: [_jsx(Pole, { label: "Typ izolantu", children: _jsxs("div", { className: "prepinac", children: [_jsx("button", { className: v.izolant === 'eps' ? 'on' : '', onClick: () => set('izolant', 'eps'), children: "EPS" }), _jsx("button", { className: v.izolant !== 'eps' ? 'on' : '', onClick: () => v.izolant === 'eps' && set('izolant', 'mw-deska'), children: "MW miner\u00E1ln\u00ED vlna" })] }) }), _jsx("div", { className: "podokno", children: v.izolant === 'eps' ? (_jsx(Pole, { label: "Druh EPS", children: _jsxs("select", { value: v.barvaEps, onChange: (e) => set('barvaEps', e.target.value), children: [_jsx("option", { value: "bila", children: "EPS 70F/100F b\u00EDl\u00FD" }), _jsx("option", { value: "seda", children: "EPS 70F/100F \u0161ed\u00FD" })] }) })) : (_jsx(Pole, { label: "Druh miner\u00E1ln\u00ED vlny", children: _jsxs("select", { value: zkousenyIzolant(v.mwTyp) ? `typ:${v.mwTyp}` : v.izolant, onChange: (e) => {
                                            const x = e.target.value;
                                            if (x.startsWith('typ:'))
                                                setV((p) => ({ ...p, izolant: zkousenyIzolant(x.slice(4))?.druh ?? 'mw-deska', mwTyp: x.slice(4) }));
                                            else
                                                setV((p) => ({ ...p, izolant: x, mwTyp: undefined }));
                                        }, children: [_jsx("option", { value: "mw-deska", children: "Miner\u00E1ln\u00ED vlna \u2013 desky (typ nezn\u00E1m)" }), _jsx("option", { value: "mw-lamela", children: "Miner\u00E1ln\u00ED vlna \u2013 lamely (typ nezn\u00E1m)" }), MW_ZKOUSENE.map((m) => (_jsx("option", { value: `typ:${m.id}`, children: m.nazev }, m.id)))] }) })) }), _jsx(Cislo, { label: "Tlou\u0161\u0165ka izolantu", jednotka: "mm", value: v.tlIzolace, onChange: (x) => set('tlIzolace', x) }), _jsx(Cislo, { label: "Tlou\u0161\u0165ka lepic\u00ED hmoty", jednotka: "mm", value: v.tlLepidla, onChange: (x) => set('tlLepidla', x) }), _jsx(Pole, { label: "Zp\u016Fsob mont\u00E1\u017Ee", children: _jsxs("div", { className: "prepinac", children: [_jsx("button", { className: v.montaz === 'povrchova' ? 'on' : '', onClick: () => set('montaz', 'povrchova'), children: "Povrchov\u00E1" }), _jsx("button", { className: v.montaz === 'zapustna' ? 'on' : '', onClick: () => set('montaz', 'zapustna'), children: "Z\u00E1pustn\u00E1" })] }) })] })), krok === 2 && (_jsxs("section", { children: [_jsx(Pole, { label: "N\u00E1zev akce", children: _jsx("input", { type: "text", className: "text", value: v.nazevAkce ?? '', maxLength: 120, placeholder: "nap\u0159. Zateplen\u00ED RD Nov\u00E1kovi", onChange: (e) => set('nazevAkce', e.target.value) }) }), _jsx(VyberObce, { obec: v.obec, onVyber: (obec, oblast) => setV((p) => ({ ...p, obec, ...(oblast ? { vetrnaOblast: oblast } : {}) })) }), _jsxs("div", { className: "tri", children: [_jsx(Cislo, { kompakt: true, label: "V\u00FD\u0161ka", jednotka: "m", krok: 0.5, value: v.vyska, onChange: (x) => set('vyska', x) }), _jsx(Cislo, { kompakt: true, label: "D\u00E9lka", jednotka: "m", value: v.delka, onChange: (x) => set('delka', x) }), _jsx(Cislo, { kompakt: true, label: "\u0160\u00ED\u0159ka", jednotka: "m", value: v.sirka, onChange: (x) => set('sirka', x) })] }), _jsx(KartaOblasti, { v: v, setOblast: (o) => set('vetrnaOblast', o) }), _jsx(Pole, { label: "Okol\u00ED budovy", children: _jsx("div", { className: "teren", children: TERENY.map((t) => (_jsxs("button", { type: "button", className: v.teren === t.id ? 'on' : '', onClick: () => set('teren', t.id), children: [_jsx("b", { children: t.nazev }), _jsx("span", { children: t.popis })] }, t.id))) }) }), _jsxs("label", { className: "check", children: [_jsx("input", { type: "checkbox", checked: v.ocelovyTrn, onChange: (e) => set('ocelovyTrn', e.target.checked) }), "Po\u017E\u00E1rn\u011B nebezpe\u010Dn\u00FD prostor nebo po\u017Eadavek na kovov\u00FD trn"] }), _jsx(Pole, { label: "Minim\u00E1ln\u00ED po\u010Det kotev", children: _jsx("select", { value: Math.max(6, v.nMin), onChange: (e) => set('nMin', Number(e.target.value)), children: [6, 8, 10, 12, 14, 16].map((n) => (_jsxs("option", { value: n, children: [n, " ks/m\u00B2", n === 6 ? ' (minimum podle normy)' : ''] }, n))) }) })] })), krok === 3 && (_jsx(Vysledek, { v: v, r: vysledek, setNrk: (id, x) => setV((p) => {
                            const nrkRucne = { ...p.nrkRucne };
                            const k = klicNrk(id, p.materialId);
                            if (x && x > 0)
                                nrkRucne[k] = x;
                            else
                                delete nrkRucne[k];
                            return { ...p, nrkRucne };
                        }) }))] }), _jsxs("footer", { className: "ovladani", children: [_jsx("button", { disabled: krok === 0, onClick: () => setKrok(krok - 1), children: "Zp\u011Bt" }), krok < 3 ? (_jsx("button", { className: "hlavni", onClick: () => setKrok(krok + 1), children: "Dal\u0161\u00ED" })) : (_jsxs(_Fragment, { children: [!VLOZENO && _jsx("button", { onClick: () => window.print(), children: "Tisk" }), SDILENI && (_jsx("button", { disabled: pdf.pracuje, onClick: () => ulozPdf('sdilet'), children: "Sd\u00EDlet / tisk" })), _jsx("button", { className: "hlavni", disabled: pdf.pracuje, onClick: () => ulozPdf('stahnout'), children: pdf.pracuje ? 'Připravuji PDF…' : 'Stáhnout PDF' })] }))] }), pdf.zprava && _jsx("p", { className: "zprava-pdf", children: pdf.zprava })] }));
}
function Vysledek({ v, r, setNrk }) {
    const [hlavni, ...alternativy] = r.doporuceni;
    const bezNrk = r.vyrazene.filter((x) => x.chybiNrk);
    const ostatni = r.vyrazene.filter((x) => !x.chybiNrk);
    return (_jsxs("section", { className: "vysledek", children: [_jsxs("div", { className: "souhrn", children: [v.nazevAkce?.trim() && _jsxs("div", { children: ["N\u00E1zev akce: ", _jsx("b", { children: v.nazevAkce.trim() })] }), v.obec && _jsxs("div", { children: ["M\u00EDsto stavby: ", _jsx("b", { children: v.obec.nazev }), ", okres ", v.obec.okres] }), _jsx("div", { children: _jsx("b", { children: materialPodleId(v.materialId)?.nazev }) }), _jsxs("div", { children: [zkousenyIzolant(v.mwTyp) && v.izolant !== 'eps' ? zkousenyIzolant(v.mwTyp).nazev : IZOLANTY[v.izolant], v.izolant === 'eps' ? (v.barvaEps === 'seda' ? ' šedý' : ' bílý') : '', " ", v.tlIzolace, " mm, lepidlo ", v.tlLepidla, " mm", v.tlOmitky ? `, omítka ${v.tlOmitky} mm` : '', ", ", v.montaz === 'povrchova' ? 'povrchová' : 'zápustná', " mont\u00E1\u017E"] }), _jsxs("div", { children: ["S\u00E1n\u00ED v\u011Btru: plocha ", _jsx("b", { children: pa(r.vitr.wEdPlocha) }), ", okraj ", _jsx("b", { children: pa(r.vitr.wEdOkraj) }), " (\u0161\u00ED\u0159ka okraje ", num(r.vitr.sirkaOkraje, 1), " m)"] })] }), hlavni ? (_jsxs(_Fragment, { children: [_jsx("h2", { children: "Doporu\u010Den\u00E1 kotva" }), _jsx(Karta, { d: hlavni, hlavni: true, setNrk: setNrk }), alternativy.length > 0 && _jsx("h2", { children: "Alternativy" }), alternativy.map((d) => _jsx(Karta, { d: d, setNrk: setNrk }, d.rodina.id))] })) : (_jsx("div", { className: "prazdne", children: "Pro zadan\u00E9 vstupy nevyhovuje \u017E\u00E1dn\u00E1 kotva s dopln\u011Bn\u00FDmi \u00FAdaji. D\u016Fvody jsou n\u00ED\u017Ee." })), bezNrk.length > 0 && (_jsxs("div", { className: "bez-nrk", children: [_jsx("h2", { children: "Kotvy bez \u00FAnosnosti pro tento podklad" }), _jsx("p", { children: "Zadejte charakteristickou \u00FAnosnost NRk (z ETA) nebo FRk (z v\u00FDta\u017En\u00E9 zkou\u0161ky). Kotva se pak zahrne do v\u00FDpo\u010Dtu." }), bezNrk.map((x) => (_jsx(PoleNrk, { nazev: x.rodina.nazev, eta: x.rodina.eta, onChange: (n) => setNrk(x.rodina.id, n) }, x.rodina.id)))] })), ostatni.length > 0 && (_jsxs("details", { children: [_jsxs("summary", { children: ["Nevyhovuj\u00EDc\u00ED kotvy (", ostatni.length, ")"] }), _jsx("ul", { children: ostatni.map((x) => (_jsxs("li", { children: [_jsx("b", { children: x.rodina.nazev }), ": ", x.duvod] }, x.rodina.id))) })] })), _jsx("p", { className: "pravni", children: PRAVNI })] }));
}
function Karta({ d, hlavni, setNrk }) {
    return (_jsxs("article", { className: hlavni ? 'karta hlavni' : 'karta', children: [_jsxs("div", { className: "hlava", children: [_jsx("h3", { children: d.varianta.nazev }), _jsxs("span", { className: "cislo", children: ["obj. \u010D. ", d.varianta.cislo] })] }), obrazekKotvy(d.rodina.id) && _jsx("img", { className: "foto-kotvy", src: obrazekKotvy(d.rodina.id), alt: d.rodina.nazev }), _jsx("p", { className: "popis", children: d.rodina.popis }), _jsxs("div", { className: "mrizka", children: [_jsx(Udaj, { n: "Plocha", h: `${d.nPlocha} ks/m²` }), _jsx(Udaj, { n: "Okraj", h: `${d.nOkraj} ks/m²` })] }), _jsxs("div", { className: "schemata", children: [_jsx(SchemaKotev, { n: d.nPlocha, popis: "Plocha", ecotwist: d.rodina.id === 'termoz-sv-ii' }), _jsx(SchemaKotev, { n: d.nOkraj, popis: "Okraj", ecotwist: d.rodina.id === 'termoz-sv-ii' })] }), _jsxs("p", { className: "schema-legenda", children: ["Desky 500 \u00D7 1000 mm na vazbu, body = hmo\u017Edinky.", d.rodina.id === 'termoz-sv-ii' && ' Ecotwist podle kotevního plánu výrobce: jen v ploše desky, u okraje 100 mm od spár.'] }), _jsxs("p", { className: "detail", children: ["NRk ", num(d.nrk), " kN (", d.nrkZdroj === 'zkouska' ? 'zkouška' : d.nrkZdroj === 'rucne' ? 'zadáno ručně' : d.rodina.eta, "), \u03B3Mc ", num(d.gammaMc, 1), " \u2192 NRd ", num(d.nrd), " kN/ks. Prota\u017Een\u00ED Rpanel ", num(d.rpanel, 3), " / Rjoint ", num(d.rjoint, 3), " kN (", d.zdrojProtazeni, "), kk 0,8, \u03B3Mb ", num(d.gammaMb, 1), ". Rozhoduje ", d.rozhoduje === 'kotva' ? 'únosnost kotvy' : d.rozhoduje === 'izolant' ? 'protažení izolantem' : 'minimální počet kotev', ". Tal\u00ED\u0159 \u00D8 ", d.rodina.prumerTalire, " mm.", d.polozka && ` Balení ${d.polozka.baleni} ks.`] }), d.prislusenstvi.length > 0 && (_jsx("ul", { className: "pris", children: d.prislusenstvi.map((p) => (_jsxs("li", { children: ["+ ", p.polozka.nazev, " (", p.polozka.cislo, ") ", p.mnozstvi === 'kotva' ? '– 1 ks na kotvu' : '– nástroj', p.poznamka && _jsxs("em", { children: [" \u00B7 ", p.poznamka] })] }, p.polozka.cislo))) })), d.nrkZdroj === 'rucne' && (_jsx(PoleNrk, { nazev: "Ru\u010Dn\u011B zadan\u00E1 \u00FAnosnost", hodnota: d.nrk, onChange: (n) => setNrk(d.rodina.id, n) })), d.upozorneni.map((u) => _jsx("p", { className: "varovani", children: u }, u))] }));
}
/** Políčko pro NRk / FRk; hodnotu potvrdí až opuštění pole nebo Enter, aby se karty nepřeskupovaly při psaní. */
function PoleNrk(p) {
    const [text, setText] = useState(p.hodnota ? String(p.hodnota).replace('.', ',') : '');
    const potvrd = () => {
        const x = Number(text.replace(',', '.'));
        p.onChange(text.trim() === '' || !(x > 0) ? undefined : x);
    };
    return (_jsxs("label", { className: "pole-nrk", children: [_jsxs("span", { children: [_jsx("b", { children: p.nazev }), p.eta && _jsxs("small", { children: [" ", p.eta] })] }), _jsxs("span", { className: "vstup", children: [_jsx("input", { type: "text", inputMode: "decimal", placeholder: "NRk / FRk", value: text, onChange: (e) => setText(e.target.value), onBlur: potvrd, onKeyDown: (e) => e.key === 'Enter' && e.target.blur() }), _jsx("span", { children: "kN" })] })] }));
}
const Udaj = ({ n, h }) => (_jsxs("div", { className: "udaj", children: [_jsx("span", { children: n }), _jsx("b", { children: h })] }));
function Pole({ label, children }) {
    return (_jsxs("div", { className: "pole", children: [_jsx("span", { className: "label", children: label }), children] }));
}
function Cislo(p) {
    return (_jsxs("label", { className: "pole", children: [_jsxs("span", { className: "label", children: [p.label, p.kompakt && ` (${p.jednotka})`] }), _jsxs("span", { className: "vstup", children: [_jsx("input", { type: "number", inputMode: "decimal", step: p.krok ?? 1, min: 0, value: Number.isFinite(p.value) ? p.value : '', onChange: (e) => p.onChange(e.target.value === '' ? 0 : Number(e.target.value)) }), !p.kompakt && _jsx("span", { children: p.jednotka })] }), p.napoveda && _jsx("small", { children: p.napoveda })] }));
}
