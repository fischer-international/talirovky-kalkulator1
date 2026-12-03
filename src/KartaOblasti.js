import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { oblastObce, RIMSKE, vyssiOblastVOkoli } from './data/obce';
import { VB0 } from './engine/vitr';
/** Barvy oblastí podle legendy mapy ČSN EN 1991-1-4. */
const BARVA = {
    1: { bg: '#ffffff', text: '#2b2b2b' },
    2: { bg: '#fbd386', text: '#2b2b2b' },
    3: { bg: '#faaa06', text: '#2b2b2b' },
    4: { bg: '#f479b2', text: '#2b2b2b' },
    5: { bg: '#f40305', text: '#ffffff' },
};
const ms = (o) => VB0[o].toLocaleString('cs-CZ', { maximumFractionDigits: 1 });
/** Výrazná karta s větrnou oblastí; ruční výběr se otevře odkazem. */
export function KartaOblasti({ v, setOblast }) {
    const [rucne, setRucne] = useState(false);
    useEffect(() => setRucne(false), [v.obec?.kod]);
    const podleObce = v.obec ? oblastObce(v.obec.kod) : undefined;
    const vyssi = v.obec ? vyssiOblastVOkoli(v.obec.kod) : undefined;
    const o = v.vetrnaOblast;
    const zmeneno = podleObce !== undefined && podleObce !== o;
    const vyber = (_jsx("select", { value: o, onChange: (e) => setOblast(Number(e.target.value)), children: [1, 2, 3, 4, 5].map((x) => (_jsxs("option", { value: x, children: [RIMSKE[x - 1], " \u2013 ", ms(x), " m/s"] }, x))) }));
    if (!podleObce) {
        return (_jsxs("div", { className: "pole", children: [_jsx("span", { className: "label", children: "V\u011Btrn\u00E1 oblast" }), vyber, _jsx("small", { children: "Vyberte m\u00EDsto stavby a oblast se dopln\u00ED sama, nebo ji zvolte ru\u010Dn\u011B." }), o === 5 && _jsx(Upozorneni5, {})] }));
    }
    return (_jsxs("div", { className: "karta-oblasti", style: { background: BARVA[o].bg, color: BARVA[o].text }, children: [_jsxs("div", { className: "ko-hlava", children: [_jsxs("div", { children: [_jsxs("div", { className: "ko-nadpis", children: ["V\u011Btrn\u00E1 oblast ", RIMSKE[o - 1]] }), _jsxs("div", { className: "ko-rychlost", children: [ms(o), " m/s"] })] }), _jsx("button", { type: "button", className: "ko-zmenit", onClick: () => setRucne(!rucne), children: rucne ? 'Hotovo' : 'Změnit ručně' })] }), _jsx("div", { className: "ko-zdroj", children: zmeneno ? (_jsxs(_Fragment, { children: ["Zvoleno ru\u010Dn\u011B. Podle mapy m\u00E1 obec ", v.obec.nazev, " oblast ", RIMSKE[podleObce - 1], ".", ' ', _jsx("button", { type: "button", className: "ko-odkaz", onClick: () => setOblast(podleObce), children: "Vr\u00E1tit" })] })) : (_jsxs(_Fragment, { children: ["Podle mapy \u010CSN EN 1991-1-4 pro obec ", v.obec.nazev, " (okres ", v.obec.okres, ")"] })) }), rucne && _jsx("div", { className: "ko-vyber", children: vyber }), vyssi && vyssi > o && (_jsxs("div", { className: "ko-pozor", children: ["Do 3 km od obce za\u010D\u00EDn\u00E1 oblast ", RIMSKE[vyssi - 1], ". U budovy na kopci, na okraji obce nebo v exponovan\u00E9 poloze zvolte vy\u0161\u0161\u00ED oblast."] })), o === 5 && _jsx(Upozorneni5, {})] }));
}
const Upozorneni5 = () => (_jsx("div", { className: "ko-pozor", children: "Oblast V: charakteristickou hodnotu rychlosti v\u011Btru ur\u010D\u00ED p\u0159\u00EDslu\u0161n\u00E1 pobo\u010Dka \u010CHM\u00DA. V\u00FDpo\u010Det zat\u00EDm po\u010D\u00EDt\u00E1 s 36 m/s." }));
