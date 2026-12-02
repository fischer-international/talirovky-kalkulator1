import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { hledej, nejblizsi, normalizuj, type ObecRadek } from './obce';

const obce = (JSON.parse(readFileSync('public/obce.json', 'utf8')) as ObecRadek[]).map(
  ([kod, nazev, okres, psc, lat, lon]) => ({ kod, nazev, okres, psc, lat, lon }),
);

describe('obce', () => {
  it('seznam má přes 6 000 obcí', () => expect(obce.length).toBeGreaterThan(6000));
  it('hledá bez diakritiky, nejdřív podle začátku názvu', () => {
    expect(normalizuj('  Žďár  nad ')).toBe('zdar nad');
    expect(hledej(obce, 'brno')[0].nazev).toBe('Brno');
    expect(hledej(obce, 'zdar nad s').map((o) => o.nazev)).toContain('Žďár nad Sázavou');
  });
  it('hledá podle PSČ i s mezerou', () => {
    expect(hledej(obce, '602 00').length).toBeGreaterThan(0);
    expect(hledej(obce, '36235')[0].nazev).toBe('Abertamy');
  });
  it('najde nejbližší obec k souřadnicím', () => {
    expect(nejblizsi(obce, 50.0875, 14.4214)!.obec.nazev).toBe('Praha');
    expect(nejblizsi(obce, 49.1951, 16.6068)!.obec.nazev).toBe('Brno');
  });
});

import { oblastObce, vyssiOblastVOkoli } from './obce';
describe('větrné oblasti podle mapy', () => {
  const kod = (n: string, okres?: string) => obce.find((o) => o.nazev === n && (!okres || o.okres === okres))!.kod;
  it('kontrolní místa', () => {
    expect(oblastObce(kod('Praha'))).toBe(2);
    expect(oblastObce(kod('Olomouc'))).toBe(1);
    expect(oblastObce(kod('Hlinsko', 'Chrudim'))).toBe(4);
    expect(oblastObce(kod('Jeseník'))).toBe(3);
    expect(vyssiOblastVOkoli(kod('Jeseník'))).toBe(4);
    expect(oblastObce(kod('Boží Dar'))).toBe(5);
  });
  it('každá obec má oblast', () => {
    expect(obce.every((o) => oblastObce(o.kod))).toBe(true);
  });
});
