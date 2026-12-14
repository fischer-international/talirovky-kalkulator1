/**
 * Protokol návrhu kotvení jako PDF (A4). Načítá se až po kliknutí (dynamický import),
 * aby knihovna a písma nezdržovala start aplikace.
 */
import { jsPDF } from 'jspdf';
import pismoRegular from './assets/pisma/LiberationSans-Regular.ttf?inline';
import pismoBold from './assets/pisma/LiberationSans-Bold.ttf?inline';
import logo from './assets/logo-fischer.png?inline';
import type { Doporuceni } from './engine/typy';
import { ECOTWIST_MAX, kotevniSchema, SCHEMA_SIRKA, SCHEMA_VYSKA } from './engine/schema';

export interface Protokol {
  zadani: [string, string][];
  vitr: [string, string][];
  doporuceni: Doporuceni[];
  /** Kotvy, pro které chybí únosnost (nebyly posouzeny). */
  neposouzene: string[];
  pravni: string;
  /** Obrázky kotev ve stejném pořadí jako doporuceni (JPEG data URL). */
  obrazky: (Obrazek | undefined)[];
}

export interface Obrazek {
  data: string;
  w: number;
  h: number;
}

const CERVENA: [number, number, number] = [228, 6, 21];
const SEDA: [number, number, number] = [110, 110, 110];
const TMAVA: [number, number, number] = [43, 43, 43];

const num = (x: number, d = 2) => x.toLocaleString('cs-CZ', { maximumFractionDigits: d });
const base64 = (dataUrl: string) => dataUrl.slice(dataUrl.indexOf(',') + 1);

export function vytvorPdf(p: Protokol, datum = new Date()): Blob {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  doc.addFileToVFS('LS-R.ttf', base64(pismoRegular));
  doc.addFileToVFS('LS-B.ttf', base64(pismoBold));
  doc.addFont('LS-R.ttf', 'LS', 'normal');
  doc.addFont('LS-B.ttf', 'LS', 'bold');
  doc.setProperties({ title: 'Návrh talířových hmoždinek', creator: 'Kalkulátor talířových hmoždinek' });

  const L = 18;
  const P = 192;
  const SIRKA = P - L;
  const DOLE = 278;
  let y = 0;

  const pismo = (vel: number, rez: 'normal' | 'bold' = 'normal', barva = TMAVA) => {
    doc.setFont('LS', rez);
    doc.setFontSize(vel);
    doc.setTextColor(...barva);
  };
  const misto = (h: number) => {
    if (y + h > DOLE) {
      doc.addPage();
      y = 20;
    }
  };
  const nadpis = (t: string) => {
    misto(14);
    y += 4;
    pismo(12, 'bold', CERVENA);
    doc.text(t, L, y);
    y += 1.5;
    doc.setDrawColor(...CERVENA);
    doc.setLineWidth(0.4);
    doc.line(L, y, P, y);
    y += 5;
  };
  const odstavec = (t: string, vel = 9.5, rez: 'normal' | 'bold' = 'normal', barva = TMAVA, odsazeni = 0) => {
    pismo(vel, rez, barva);
    const radky: string[] = doc.splitTextToSize(t, SIRKA - odsazeni);
    const vyska = vel * 0.42;
    for (const r of radky) {
      misto(vyska);
      doc.text(r, L + odsazeni, y);
      y += vyska;
    }
  };
  const tabulka = (radky: [string, string][]) => {
    const sloupec = 62;
    for (const [k, h] of radky) {
      pismo(9.5, 'bold');
      const hodnoty: string[] = doc.splitTextToSize(h, SIRKA - sloupec);
      misto(hodnoty.length * 4.4);
      pismo(9.5, 'normal', SEDA);
      doc.text(k, L, y);
      pismo(9.5, 'bold');
      doc.text(hodnoty, L + sloupec, y);
      y += hodnoty.length * 4.4;
    }
  };

  // Hlavička
  doc.addImage(logo, 'PNG', P - 50, 13, 50, (50 * 121) / 768);
  pismo(18, 'bold');
  doc.text('Návrh talířových hmoždinek', L, 20);
  pismo(9.5, 'normal', SEDA);
  doc.text(
    `Kotvení ETICS · vytvořeno ${datum.toLocaleDateString('cs-CZ')} ${datum.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' })}`,
    L,
    26,
  );
  doc.setDrawColor(...CERVENA);
  doc.setLineWidth(1);
  doc.line(L, 30, P, 30);
  y = 34;

  nadpis('Zadání');
  tabulka(p.zadani);

  nadpis('Zatížení větrem (ČSN EN 1991-1-4)');
  tabulka(p.vitr);

  const kotva = (d: Doporuceni, obr?: Obrazek, vyskaMax = 45) => {
    misto(30);
    pismo(13, 'bold');
    doc.text(d.varianta.nazev, L, y);
    pismo(9.5, 'normal', SEDA);
    doc.text(`obj. č. ${d.varianta.cislo}`, P, y, { align: 'right' });
    y += 5;
    odstavec(d.rodina.popis, 9, 'normal', SEDA);
    y += 2;
    if (obr) {
      const sirka = 80;
      const vyska = Math.min(vyskaMax, (sirka * obr.h) / obr.w);
      const w2 = (vyska * obr.w) / obr.h;
      misto(vyska + 3);
      doc.addImage(obr.data, 'JPEG', L + (SIRKA - w2) / 2, y, w2, vyska);
      y += vyska + 3;
    }

    // Rámeček s počty kotev
    const boxy: [string, string][] = [
      ['Plocha', `${d.nPlocha} ks/m²`],
      ['Okraj', `${d.nOkraj} ks/m²`],
    ];
    misto(16);
    const w = SIRKA / 2;
    boxy.forEach(([n, h], i) => {
      const x = L + i * w;
      doc.setFillColor(i < 2 ? 253 : 245, i < 2 ? 236 : 245, i < 2 ? 237 : 245);
      doc.rect(x + 0.5, y, w - 1, 14, 'F');
      pismo(8, 'normal', SEDA);
      doc.text(n, x + 3, y + 5);
      pismo(i < 2 ? 13 : 10.5, 'bold', i < 2 ? CERVENA : TMAVA);
      doc.text(h, x + 3, y + 11);
    });
    y += 19;

    {
      const eco = d.rodina.id === 'termoz-sv-ii';
      // Kotevní schémata pro plochu a okraj vedle sebe
      const sw = 62;
      const sh = (sw * SCHEMA_VYSKA) / SCHEMA_SIRKA;
      misto(sh + 12);
      [
        ['Plocha', d.nPlocha],
        ['Okraj', d.nOkraj],
      ].forEach(([popis, n], i) => {
        const x0 = L + i * (SIRKA / 2) + (SIRKA / 2 - sw) / 2;
        const k = sw / SCHEMA_SIRKA;
        if (eco && (n as number) > ECOTWIST_MAX) {
          pismo(8, 'normal', SEDA);
          doc.text(`${popis}: ${n} ks/m², plán výrobce jen do ${ECOTWIST_MAX} ks/m²`, x0 + sw / 2, y + sh / 2, { align: 'center' });
          return;
        }
        const s = kotevniSchema(n as number, eco);
        doc.setFillColor(250, 250, 250);
        doc.setDrawColor(190, 190, 190);
        doc.setLineWidth(0.2);
        doc.rect(x0, y, sw, sh, 'FD');
        doc.setDrawColor(140, 140, 140);
        doc.setLineWidth(0.3);
        for (const [a, b, c, e] of s.spary) doc.line(x0 + a * k, y + b * k, x0 + c * k, y + e * k);
        doc.setFillColor(...CERVENA);
        for (const b of [...s.vPloše, ...s.vSpare]) doc.circle(x0 + b.x * k, y + b.y * k, 0.9, 'F');
        pismo(8, 'normal', SEDA);
        doc.text(`${popis}: ${n} ks/m²`, x0 + sw / 2, y + sh + 4, { align: 'center' });
      });
      y += sh + 8.5;
      pismo(7.5, 'normal', SEDA);
      const leg = doc.splitTextToSize(
        'Desky 500 × 1000 mm na vazbu, body = hmoždinky.' +
          (eco ? ' Ecotwist podle kotevního plánu výrobce: jen v ploše desky, u okraje 100 mm od spár.' : ''),
        SIRKA,
      );
      doc.text(leg, L, y + 1);
      y += 2 + leg.length * 3.2;
    }

    const zdroj = d.nrkZdroj === 'zkouska' ? 'výtažná zkouška' : d.nrkZdroj === 'rucne' ? 'zadáno ručně' : d.rodina.eta;
    odstavec(
      `NRk ${num(d.nrk)} kN (${zdroj}), γMc ${num(d.gammaMc, 1)} → NRd ${num(d.nrd)} kN/ks. ` +
        `Protažení Rpanel ${num(d.rpanel, 3)} / Rjoint ${num(d.rjoint, 3)} kN (${d.zdrojProtazeni}), kk 0,8, γMb ${num(d.gammaMb, 1)}. ` +
        `Rozhoduje ${d.rozhoduje === 'kotva' ? 'únosnost kotvy' : d.rozhoduje === 'izolant' ? 'protažení izolantem' : 'minimální počet kotev'}. Talíř Ø ${d.rodina.prumerTalire} mm, délka ${d.varianta.delka} mm.` +
        (d.polozka ? ` Balení ${d.polozka.baleni} ks.` : ''),
    );
    if (d.prislusenstvi.length > 0) {
      y += 2;
      odstavec('Příslušenství', 9.5, 'bold');
      for (const x of d.prislusenstvi) {
        odstavec(
          `• ${x.polozka.nazev} (obj. č. ${x.polozka.cislo}) – ${x.mnozstvi === 'kotva' ? '1 ks na kotvu' : 'nástroj'}${
            x.poznamka ? ` · ${x.poznamka}` : ''
          }`,
          9,
          'normal',
          TMAVA,
          3,
        );
      }
    }
    for (const u of d.upozorneni) {
      y += 1;
      odstavec(`! ${u}`, 9, 'normal', CERVENA);
    }
  };

  const [hlavni, ...alternativy] = p.doporuceni;
  nadpis('Doporučená kotva');
  if (!hlavni) {
    odstavec('Pro zadané vstupy nevyhovuje žádná kotva s doplněnými údaji.', 10, 'bold', CERVENA);
  } else {
    kotva(hlavni, p.obrazky[0]);
  }
  alternativy.forEach((d, i) => {
    misto(90);
    nadpis(alternativy.length > 1 ? `Alternativa ${i + 1}` : 'Alternativa');
    kotva(d, p.obrazky[i + 1], 32);
  });

  if (p.neposouzene.length > 0) {
    nadpis('Neposouzené kotvy');
    odstavec(`Pro tento podklad chybí únosnost NRk, kotvy nebyly posouzeny: ${p.neposouzene.join(', ')}.`, 9, 'normal', SEDA);
  }

  y += 4;
  odstavec(p.pravni, 8.5, 'normal', SEDA);

  // Patička na každé stránce
  const stran = doc.getNumberOfPages();
  for (let i = 1; i <= stran; i++) {
    doc.setPage(i);
    pismo(8, 'normal', SEDA);
    doc.text('Návrh talířových hmoždinek – orientační výpočet', L, 289);
    doc.text(`Strana ${i} z ${stran}`, P, 289, { align: 'right' });
  }
  return doc.output('blob');
}
