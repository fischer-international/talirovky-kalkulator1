import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { hledej, nactiObce, nejblizsi, oblastObce } from './data/obce';
/** Vyhledání obce podle názvu nebo PSČ a podle polohy telefonu. */
export function VyberObce(p) {
    const [obce, setObce] = useState();
    const [chyba, setChyba] = useState('');
    const [dotaz, setDotaz] = useState('');
    const [otevreno, setOtevreno] = useState(false);
    const [pise, setPise] = useState(false);
    const [hledamPolohu, setHledamPolohu] = useState(false);
    const [info, setInfo] = useState('');
    const nacti = () => nactiObce()
        .then((o) => (setObce(o), o))
        .catch(() => {
        setChyba('Seznam obcí se nepodařilo načíst. Zkontrolujte připojení a zkuste to znovu.');
        return undefined;
    });
    useEffect(() => {
        nacti();
    }, []);
    const vyber = (o, poznamka = '') => {
        p.onVyber({ kod: o.kod, nazev: o.nazev, okres: o.okres, psc: o.psc }, oblastObce(o.kod));
        setDotaz('');
        setOtevreno(false);
        setPise(false);
        setInfo(poznamka);
    };
    const poloha = () => {
        setChyba('');
        setInfo('');
        if (!('geolocation' in navigator)) {
            setChyba('Tento prohlížeč polohu nepodporuje. Vyhledejte obec podle názvu nebo PSČ.');
            return;
        }
        setHledamPolohu(true);
        navigator.geolocation.getCurrentPosition(async (pos) => {
            const seznam = obce ?? (await nacti());
            setHledamPolohu(false);
            if (!seznam)
                return;
            const n = nejblizsi(seznam, pos.coords.latitude, pos.coords.longitude);
            if (!n || n.km > 25) {
                setChyba('V okolí vaší polohy jsme nenašli žádnou obec v ČR.');
                return;
            }
            vyber(n.obec, `Podle polohy telefonu (střed obce je ${n.km.toLocaleString('cs-CZ', { maximumFractionDigits: 1 })} km od vás).`);
        }, (e) => {
            setHledamPolohu(false);
            setChyba(e.code === e.PERMISSION_DENIED
                ? 'Přístup k poloze není povolený. Povolte ho v prohlížeči, nebo vyhledejte obec podle názvu či PSČ.'
                : 'Polohu se nepodařilo zjistit. Vyhledejte obec podle názvu nebo PSČ.');
        }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
    };
    const navrhy = obce && otevreno ? hledej(obce, dotaz) : [];
    const popisObce = p.obec?.nazev ?? '';
    return (_jsxs("div", { className: "pole obec", children: [_jsx("span", { className: "label", children: "M\u00EDsto stavby" }), _jsxs("div", { className: "obec-radek", children: [_jsxs("div", { className: "hledani", children: [_jsx("input", { type: "search", placeholder: obce ? 'Obec nebo PSČ' : 'Načítám obce…', className: p.obec && !pise ? 'vybrano' : '', value: pise ? dotaz : popisObce, autoComplete: "off", onChange: (e) => {
                                    setDotaz(e.target.value);
                                    setOtevreno(true);
                                }, onFocus: (e) => {
                                    setPise(true);
                                    setDotaz('');
                                    setOtevreno(true);
                                    e.target.select();
                                }, onBlur: () => setTimeout(() => {
                                    setOtevreno(false);
                                    setPise(false);
                                }, 150), onKeyDown: (e) => {
                                    if (e.key === 'Enter' && navrhy[0])
                                        vyber(navrhy[0]);
                                    if (e.key === 'Escape')
                                        setOtevreno(false);
                                } }), navrhy.length > 0 && (_jsx("ul", { className: "navrhy", role: "listbox", children: navrhy.map((o) => (_jsxs("li", { role: "option", "aria-selected": false, onMouseDown: (e) => e.preventDefault(), onClick: () => vyber(o), children: [_jsx("b", { children: o.nazev }), " ", _jsxs("span", { children: [o.psc.replace(/(\d{3})(\d{2})/, '$1 $2'), " \u00B7 okres ", o.okres] })] }, o.kod))) })), otevreno && obce && dotaz.trim().length > 1 && navrhy.length === 0 && (_jsx("ul", { className: "navrhy", children: _jsx("li", { className: "nic", children: "Nic nenalezeno" }) }))] }), _jsx("button", { type: "button", className: "poloha", onClick: poloha, disabled: hledamPolohu, children: hledamPolohu ? 'Hledám…' : 'Moje poloha' })] }), info && _jsx("small", { children: info }), chyba && _jsx("small", { className: "chyba", children: chyba })] }));
}
