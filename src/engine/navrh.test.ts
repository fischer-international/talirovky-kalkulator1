import { describe, expect, it } from 'vitest';
import { dynamickyTlak, navrhoveSani } from './vitr';
import { navrhni, odolnostProtazeni, sudyPocet, vyberVariantu } from './navrh';
import { KOTVY, polozka } from '../data/kotvy';
import type { Vstupy } from './typy';

const katalog = { kotvy: KOTVY, polozka };
const zaklad: Vstupy = {
  materialId: 'beton',
  izolant: 'eps',
  tlIzolace: 160,
  tlLepidla: 10,
  tlOmitky: 0,
  montaz: 'povrchova',
  barvaEps: 'bila',
  vyska: 10,
  delka: 20,
  sirka: 12,
  vetrnaOblast: 2,
  teren: 'III',
  ocelovyTrn: false,
  nMin: 6,
};
const rodina = (id: string) => KOTVY.find((k) => k.id === id)!;

describe('vítr', () => {
  it('qp pro oblast II, terén III, 10 m odpovídá tabulkové hodnotě ≈ 0,67 kN/m²', () => {
    expect(dynamickyTlak(10, 25, 'III')).toBeCloseTo(0.668, 2);
  });
  it('pod zmin se použije zmin', () => {
    expect(dynamickyTlak(2, 25, 'IV')).toBeCloseTo(dynamickyTlak(10, 25, 'IV'), 6);
  });
  it('okrajová zóna je e/5', () => {
    expect(navrhoveSani(10, 20, 12, 2, 'III').sirkaOkraje).toBe(4);
    expect(navrhoveSani(30, 20, 12, 2, 'III').sirkaOkraje).toBe(4);
    expect(navrhoveSani(5, 40, 12, 2, 'III').sirkaOkraje).toBe(2);
  });
});

describe('výběr délky', () => {
  it('TermoFix PN: 160 + 10 mm → 8/195 (tfix 170)', () => {
    expect(vyberVariantu(rodina('termofix-pn'), zaklad).varianta?.nazev).toBe('TermoFix PN 8/195');
  });
  it('FIF-CN II: 160 + 10 mm → 8/160/210 (tfix 170)', () => {
    expect(vyberVariantu(rodina('fif-cn'), zaklad).varianta?.nazev).toBe('FIF-CN II 8/160/210');
  });
  it('FIF-PN v pórobetonu má o 20 mm kratší tfix', () => {
    const v = vyberVariantu(rodina('fif-pn'), { ...zaklad, materialId: 'aac', tlIzolace: 150, tlLepidla: 10 });
    expect(v.varianta?.nazev).toBe('FIF-PN 8/180/230');
  });
  it('TermoZ CS II: délka 95 nejde zapustit', () => {
    const v = vyberVariantu(rodina('termoz-cs-ii'), { ...zaklad, montaz: 'zapustna', tlIzolace: 50, tlLepidla: 10 });
    expect(v.varianta?.nazev).toBe('TermoZ CS II 8/115');
  });
  it('SV II vybírá podle nenosných vrstev', () => {
    expect(vyberVariantu(rodina('termoz-sv-ii'), { ...zaklad, tlLepidla: 10, tlOmitky: 15 }).varianta?.cislo).toBe(530354);
    expect(vyberVariantu(rodina('termoz-sv-ii'), { ...zaklad, tlIzolace: 80 }).duvod).toMatch(/mimo rozsah/);
  });
  it('příliš tlustá izolace nemá variantu', () => {
    expect(vyberVariantu(rodina('termofix-pn'), { ...zaklad, tlIzolace: 300 }).duvod).toMatch(/žádná délka/);
  });
});

describe('návrh', () => {
  it('beton, EPS 160 se zkoušenými hodnotami: normové minimum 6 ks/m²', () => {
    const r = navrhni(zaklad, katalog);
    const cs = r.doporuceni.find((d) => d.rodina.id === 'termoz-cs-ii')!;
    expect(cs.nPlocha).toBe(6);
    expect(cs.nOkraj).toBe(6);
    expect(cs.gammaMb).toBe(1.2);
    expect(cs.gammaMc).toBe(1.2);
  });
  it('Frontrock S povrchově: zkoušené hodnoty stačí na normové minimum', () => {
    const r = navrhni({ ...zaklad, izolant: 'mw-deska', mwTyp: 'frontrock-s' }, katalog);
    const cs = r.doporuceni.find((d) => d.rodina.id === 'termoz-cs-ii')!;
    expect(cs.rpanel).toBeCloseTo(0.743);
    expect(cs.rjoint).toBeCloseTo(0.588);
    expect([cs.nPlocha, cs.nOkraj, cs.rozhoduje]).toEqual([6, 6, 'minimum']);
  });
  it('Frontrock zápustně: pod 100 mm směrné, DT 110 V vlastní hodnoty ze zkoušky', () => {
    const r = navrhni({ ...zaklad, izolant: 'mw-deska', mwTyp: 'frontrock-35', montaz: 'zapustna', tlIzolace: 80 }, katalog);
    const cs = r.doporuceni.find((d) => d.rodina.id === 'termoz-cs-ii')!;
    expect(cs.rpanel).toBeCloseTo(0.22);
    expect(cs.gammaMb).toBe(1.5);
    const r2 = navrhni({ ...zaklad, izolant: 'mw-deska', mwTyp: 'frontrock-35', montaz: 'zapustna' }, katalog);
    expect(r2.doporuceni.find((d) => d.rodina.id === 'termoz-cs-ii-dt110')!.rpanel).toBeCloseTo(0.75);
    expect(r2.doporuceni.find((d) => d.rodina.id === 'termoz-cs-ii')!.rpanel).toBeCloseTo(0.423);
  });
  it('EPS zápustně od 100 mm: zkoušené hodnoty EPS 70F, šedý × 0,9', () => {
    const z = { ...zaklad, montaz: 'zapustna' as const };
    const cs = navrhni(z, katalog).doporuceni.find((d) => d.rodina.id === 'termoz-cs-ii')!;
    expect([cs.rpanel, cs.rjoint]).toEqual([0.804, 0.697]);
    const sedy = navrhni({ ...z, barvaEps: 'seda' }, katalog).doporuceni.find((d) => d.rodina.id === 'termoz-cs-ii')!;
    expect(sedy.rpanel).toBeCloseTo(0.7236);
    const sv = navrhni(z, katalog).doporuceni.find((d) => d.rodina.id === 'termoz-sv-ii');
    if (sv) expect(sv.rpanel).toBeCloseTo(0.25); // talíř 66 mm → směrné
  });
  it('Knauf FKD jen zápustně, povrchově směrné hodnoty', () => {
    const z = { ...zaklad, izolant: 'mw-deska' as const, mwTyp: 'knauf-fkd' };
    expect(navrhni({ ...z, montaz: 'zapustna' }, katalog).doporuceni.find((d) => d.rodina.id === 'termoz-cs-ii')!.rpanel).toBeCloseTo(0.682);
    expect(navrhni(z, katalog).doporuceni.find((d) => d.rodina.id === 'termoz-cs-ii')!.rpanel).toBeCloseTo(0.22);
  });
  it('Frontrock MAX E: zkoušené hodnoty jen pro DT 110 V', () => {
    const r = navrhni({ ...zaklad, izolant: 'mw-deska', mwTyp: 'frontrock-max-e', montaz: 'zapustna' }, katalog);
    expect(r.doporuceni.find((d) => d.rodina.id === 'termoz-cs-ii-dt110')!.rpanel).toBeCloseTo(0.845);
    expect(r.doporuceni.find((d) => d.rodina.id === 'termoz-cs-ii')!.rpanel).toBeCloseTo(0.22);
  });
  it('EPS povrchově: zkoušené hodnoty EPS 70F pro talíř 60 mm, šedý × 0,9', () => {
    const cs = navrhni({ ...zaklad, barvaEps: 'seda' }, katalog).doporuceni.find((d) => d.rodina.id === 'termoz-cs-ii')!;
    expect(cs.rpanel).toBeCloseTo(0.816 * 0.9);
    expect(cs.rjoint).toBeCloseTo(0.695 * 0.9);
  });
  it('kotvy bez NRk se vyřadí s důvodem', () => {
    const r = navrhni(zaklad, katalog);
    expect(r.vyrazene.find((x) => x.rodina.id === 'termofix-pn')?.duvod).toMatch(/NRk/);
  });
  it('výtažná zkouška přepíše NRk a zpřístupní kotvu', () => {
    const r = navrhni({ ...zaklad, nrkZkouska: 0.6 }, katalog);
    const pn = r.doporuceni.find((d) => d.rodina.id === 'termofix-pn')!;
    expect(pn.nrkZdroj).toBe('zkouska');
    expect(pn.nrd).toBeCloseTo(0.6 / 1.8); // zatloukací v betonu γMc 1,8
  });
  it('požadavek na ocelový trn vyřadí plastové trny', () => {
    const r = navrhni({ ...zaklad, ocelovyTrn: true, nrkZkouska: 0.6 }, katalog);
    expect(r.doporuceni.some((d) => d.rodina.trn === 'plast')).toBe(false);
  });
  it('vysoká budova v oblasti V potřebuje víc kotev v okraji', () => {
    const r = navrhni({ ...zaklad, vyska: 40, vetrnaOblast: 5, teren: 'II', izolant: 'mw-deska', mwTyp: 'frontrock-s' }, katalog);
    const cs = r.doporuceni.find((d) => d.rodina.id === 'termoz-cs-ii')!;
    expect(cs.nOkraj).toBeGreaterThan(cs.nPlocha);
  });
  it('zápustná montáž CS II přidá zátku a přípravek', () => {
    const r = navrhni({ ...zaklad, montaz: 'zapustna', barvaEps: 'seda' }, katalog);
    const cs = r.doporuceni.find((d) => d.rodina.id === 'termoz-cs-ii')!;
    expect(cs.prislusenstvi.map((p) => p.polozka.cislo)).toEqual([643691, 532618]);
  });
  it('dřevo nabídne jen Termoz 6H (po doplnění únosnosti)', () => {
    const r = navrhni({ ...zaklad, materialId: 'drevo', nrkZkouska: 1 }, katalog);
    expect(r.doporuceni.map((d) => d.rodina.id)).toEqual(['termoz-6h']);
  });
});

describe('ručně zadaná únosnost', () => {
  it('kotva bez NRk je označena jako doplnitelná', () => {
    const r = navrhni(zaklad, katalog);
    expect(r.vyrazene.find((x) => x.rodina.id === 'fif-cn')?.chybiNrk).toBe(true);
    expect(r.vyrazene.find((x) => x.rodina.id === 'termoz-6h')?.chybiNrk).toBeUndefined();
  });
  it('ručně zadané NRk / FRk zahrne kotvu do výpočtu jen pro daný podklad', () => {
    const v = { ...zaklad, nrkRucne: { 'fif-cn:beton': 0.9 } };
    const fif = navrhni(v, katalog).doporuceni.find((d) => d.rodina.id === 'fif-cn')!;
    expect(fif.nrkZdroj).toBe('rucne');
    expect(fif.nrd).toBeCloseTo(0.9 / 1.8);
    expect(navrhni({ ...v, materialId: 'hlz' }, katalog).doporuceni.some((d) => d.rodina.id === 'fif-cn')).toBe(false);
  });
});

describe('počet kotev', () => {
  it('zaokrouhluje nahoru na sudé číslo, nejméně 6', () => {
    expect([0.5, 3, 6, 6.01, 7, 8, 9.2, 13, 15.5].map((n) => sudyPocet(n))).toEqual([6, 6, 6, 8, 8, 8, 10, 14, 16]);
  });
  it('minimum pod 6 nejde nastavit, liché se zvedne na sudé', () => {
    expect(sudyPocet(2, 4)).toBe(6);
    expect(sudyPocet(2, 9)).toBe(10);
  });
  it('výsledky jsou vždy sudé a aspoň 6, nad 16 ks/m² se kotva vyřadí', () => {
    const r = navrhni({ ...zaklad, vyska: 60, vetrnaOblast: 5, teren: 'II', materialId: 'hlz', nMin: 4 }, katalog);
    for (const d of r.doporuceni) {
      expect(d.nPlocha % 2).toBe(0);
      expect(d.nOkraj % 2).toBe(0);
      expect(d.nPlocha).toBeGreaterThanOrEqual(6);
      expect(d.nOkraj).toBeLessThanOrEqual(16);
    }
    expect(r.vyrazene.some((x) => /víc než 16/.test(x.duvod))).toBe(true);
  });
});

describe('protokoly 060-042108 a 060-036632', () => {
  const dt = { id: 'termoz-cs-ii-dt110', prumerTalire: 110 };
  const sv = { id: 'termoz-sv-ii', prumerTalire: 66 };
  const mw = (mwTyp: string) => ({ izolant: 'mw-deska' as const, montaz: 'zapustna' as const, tlIzolace: 100, mwTyp });
  it('DT 110 V v Knauf FKD S a Isover TF Profi', () => {
    expect(odolnostProtazeni(dt, mw('knauf-fkd-s'))).toMatchObject({ panel: 0.874, joint: 0.745 });
    expect(odolnostProtazeni(dt, mw('isover-tf-profi'))).toMatchObject({ panel: 0.785, joint: 0.701 });
  });
  it('SV II v EPS platí od 120 mm, šedý × 0,9, pod 120 mm směrné', () => {
    const e = { izolant: 'eps' as const, montaz: 'zapustna' as const, barvaEps: 'bila' as const, tlIzolace: 120 };
    expect(odolnostProtazeni(sv, e)).toMatchObject({ panel: 0.536, joint: 0.483 });
    expect(odolnostProtazeni(sv, { ...e, barvaEps: 'seda' }).panel).toBeCloseTo(0.536 * 0.9);
    expect(odolnostProtazeni(sv, { ...e, tlIzolace: 100 }).panel).toBe(0.25);
  });
});

describe('DT 110 V bez vlastního protokolu', () => {
  const dt = { id: 'termoz-cs-ii-dt110', prumerTalire: 110 };
  const v = { izolant: 'mw-deska' as const, montaz: 'zapustna' as const, tlIzolace: 200, mwTyp: 'knauf-fkd' };
  it('bere hodnoty talíře Ø 60, takže nevyjde hůř než CS II', () => {
    expect(odolnostProtazeni(dt, v)).toMatchObject({ panel: 0.682, joint: 0.603 });
    const r = navrhni({ ...zaklad, izolant: 'mw-deska', mwTyp: 'knauf-fkd', montaz: 'zapustna', tlIzolace: 200 }, katalog);
    const n = (id: string) => r.doporuceni.find((d) => d.rodina.id === id)?.nOkraj;
    expect(n('termoz-cs-ii-dt110')!).toBeLessThanOrEqual(n('termoz-cs-ii')!);
  });
  it('vlastní protokol má přednost', () => {
    expect(odolnostProtazeni(dt, { ...v, mwTyp: 'knauf-fkd-s' })).toMatchObject({ panel: 0.874 });
  });
});

describe('kotevní schéma', () => {
  it('hustota hmoždinek odpovídá ks/m² (střed výřezu, 1 m² = 2 desky)', async () => {
    const { kotevniSchema } = await import('./schema');
    for (const n of [6, 8, 10, 12, 14, 16]) {
      const s = kotevniSchema(n);
      // okno 1000 × 1000 mm uprostřed, body na hranici počítáme z poloviny
      const v = [...s.vSpare, ...s.vPloše].filter((b) => b.x >= 500 && b.x < 1500 && b.y >= 250 && b.y < 1250);
      expect(v.length).toBe(n);
    }
  });
});

describe('ecotwist', () => {
  it('kotevní plán výrobce: jen v ploše, hustota sedí', async () => {
    const { kotevniSchema } = await import('./schema');
    for (const n of [6, 8, 10, 12]) {
      const s = kotevniSchema(n, true);
      expect(s.vSpare).toHaveLength(0);
      const v = s.vPloše.filter((b) => b.x >= 500 && b.x < 1500 && b.y >= 250 && b.y < 1250);
      expect(v.length).toBe(n);
    }
  });
});

describe('ecotwist nad 12 ks/m²', () => {
  it('se vyřadí, ostatní kotvy jdou do 16', () => {
    const r = navrhni({ ...zaklad, izolant: 'eps', montaz: 'zapustna', vyska: 60, vetrnaOblast: 5, teren: 'II' }, katalog);
    const sv = r.doporuceni.find((d) => d.rodina.id === 'termoz-sv-ii');
    if (sv) expect(sv.nOkraj).toBeLessThanOrEqual(12);
    for (const d of r.doporuceni) expect(d.nOkraj).toBeLessThanOrEqual(16);
  });
});
