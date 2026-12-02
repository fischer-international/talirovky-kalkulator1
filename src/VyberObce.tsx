import { useEffect, useState } from 'react';
import { hledej, nactiObce, nejblizsi, oblastObce, RIMSKE, vyssiOblastVOkoli, type Obec } from './data/obce';
import type { Vstupy } from './engine/typy';

type Vybrana = NonNullable<Vstupy['obec']>;

/** Vyhledání obce podle názvu nebo PSČ a podle polohy telefonu. */
export function VyberObce(p: {
  obec?: Vybrana;
  onVyber: (obec: Vybrana, oblast?: Vstupy['vetrnaOblast']) => void;
}) {
  const [obce, setObce] = useState<Obec[]>();
  const [chyba, setChyba] = useState('');
  const [dotaz, setDotaz] = useState('');
  const [otevreno, setOtevreno] = useState(false);
  const [hledamPolohu, setHledamPolohu] = useState(false);
  const [info, setInfo] = useState('');

  const nacti = () =>
    nactiObce()
      .then((o) => (setObce(o), o))
      .catch(() => {
        setChyba('Seznam obcí se nepodařilo načíst. Zkontrolujte připojení a zkuste to znovu.');
        return undefined;
      });

  useEffect(() => {
    nacti();
  }, []);

  const vyber = (o: Obec, poznamka = '') => {
    p.onVyber({ kod: o.kod, nazev: o.nazev, okres: o.okres, psc: o.psc }, oblastObce(o.kod));
    setDotaz('');
    setOtevreno(false);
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
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const seznam = obce ?? (await nacti());
        setHledamPolohu(false);
        if (!seznam) return;
        const n = nejblizsi(seznam, pos.coords.latitude, pos.coords.longitude);
        if (!n || n.km > 25) {
          setChyba('V okolí vaší polohy jsme nenašli žádnou obec v ČR.');
          return;
        }
        vyber(n.obec, `Podle polohy telefonu (střed obce je ${n.km.toLocaleString('cs-CZ', { maximumFractionDigits: 1 })} km od vás).`);
      },
      (e) => {
        setHledamPolohu(false);
        setChyba(
          e.code === e.PERMISSION_DENIED
            ? 'Přístup k poloze není povolený. Povolte ho v prohlížeči, nebo vyhledejte obec podle názvu či PSČ.'
            : 'Polohu se nepodařilo zjistit. Vyhledejte obec podle názvu nebo PSČ.',
        );
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 },
    );
  };

  const navrhy = obce && otevreno ? hledej(obce, dotaz) : [];
  const oblast = p.obec ? oblastObce(p.obec.kod) : undefined;
  const vyssi = p.obec ? vyssiOblastVOkoli(p.obec.kod) : undefined;

  return (
    <div className="pole obec">
      <span className="label">Místo stavby</span>
      <div className="obec-radek">
        <div className="hledani">
          <input
            type="search"
            placeholder={obce ? 'Obec nebo PSČ' : 'Načítám obce…'}
            value={dotaz}
            autoComplete="off"
            onChange={(e) => {
              setDotaz(e.target.value);
              setOtevreno(true);
            }}
            onFocus={() => setOtevreno(true)}
            onBlur={() => setTimeout(() => setOtevreno(false), 150)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && navrhy[0]) vyber(navrhy[0]);
              if (e.key === 'Escape') setOtevreno(false);
            }}
          />
          {navrhy.length > 0 && (
            <ul className="navrhy" role="listbox">
              {navrhy.map((o) => (
                <li key={o.kod} role="option" aria-selected={false} onMouseDown={(e) => e.preventDefault()} onClick={() => vyber(o)}>
                  <b>{o.nazev}</b> <span>{o.psc.replace(/(\d{3})(\d{2})/, '$1 $2')} · okres {o.okres}</span>
                </li>
              ))}
            </ul>
          )}
          {otevreno && obce && dotaz.trim().length > 1 && navrhy.length === 0 && (
            <ul className="navrhy"><li className="nic">Nic nenalezeno</li></ul>
          )}
        </div>
        <button type="button" className="poloha" onClick={poloha} disabled={hledamPolohu}>
          {hledamPolohu ? 'Hledám…' : 'Moje poloha'}
        </button>
      </div>
      {p.obec && (
        <div className="vybrana">
          <b>{p.obec.nazev}</b>, okres {p.obec.okres}
          <small>
            {oblast
              ? ` · větrná oblast ${RIMSKE[oblast - 1]} podle mapy ČSN EN 1991-1-4`
              : ' · větrnou oblast pro tuto obec neznáme, vyberte ji níže'}
          </small>
          {vyssi && (
            <small className="pozor">
              Do 3 km od obce začíná oblast {RIMSKE[vyssi - 1]}. U budovy na kopci, na okraji obce nebo v exponované poloze
              zvolte vyšší oblast.
            </small>
          )}
        </div>
      )}
      {info && <small>{info}</small>}
      {chyba && <small className="chyba">{chyba}</small>}
    </div>
  );
}
