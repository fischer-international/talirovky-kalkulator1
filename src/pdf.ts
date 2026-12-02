/**
 * Protokol návrhu kotvení jako PDF (A4). Načítá se až po kliknutí (dynamický import),
 * aby knihovna a písma nezdržovala start aplikace.
 */
import { jsPDF } from 'jspdf';
import pismoRegular from './assets/pisma/LiberationSans-Regular.ttf?inline';
import pismoBold from './assets/pisma/LiberationSans-Bold.ttf?inline';
import logo from './assets/logo-fischer.png?inline';
import type { Doporuceni } from './engine/typy';

export interface Protokol {
  zadani: [string, string][];
  vitr: [string, string][];
  doporuceni: Doporuceni[];
  /** Kotvy, pro které chybí únosnost (nebyly posouzeny). */
  neposouzene: string[];
  pravni: string;
  /** Obrázek doporučené kotvy (JPEG data URL). */
  obrazek?: { data: string; w: number; h: number };
}

const CERVENA: [number, number, number] = [228, 6, 21];
const SEDA: [number, number, number] = [110, 110, 110];
const TMAVA: [number, number, number] = [43, 43, 43];

const kc = (x?: number) =>
  x === undefined ? '–' : x.toLocaleString('cs-CZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' Kč';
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
  doc.addImage(logo, 'PNG', P - 42, 12, 42, (42 * 136) / 480);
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

  const [hlavni, ...alternativy] = p.doporuceni;
  nadpis('Doporučená kotva');
  if (!hlavni) {
    odstavec('Pro zadané vstupy nevyhovuje žádná kotva s doplněnými údaji.', 10, 'bold', CERVENA);
  } else {
    misto(30);
    pismo(13, 'bold');
    doc.text(hlavni.varianta.nazev, L, y);
    pismo(9.5, 'normal', SEDA);
    doc.text(`obj. č. ${hlavni.varianta.cislo}`, P, y, { align: 'right' });
    y += 5;
    odstavec(hlavni.rodina.popis, 9, 'normal', SEDA);
    y += 2;
    if (p.obrazek) {
      const sirka = 80;
      const vyska = Math.min(45, (sirka * p.obrazek.h) / p.obrazek.w);
      const w2 = (vyska * p.obrazek.w) / p.obrazek.h;
      misto(vyska + 3);
      doc.addImage(p.obrazek.data, 'JPEG', L + (SIRKA - w2) / 2, y, w2, vyska);
      y += vyska + 3;
    }

    // Rámeček s počty a cenami
    const boxy: [string, string][] = [
      ['Plocha', `${hlavni.nPlocha} ks/m²`],
      ['Okraj', `${hlavni.nOkraj} ks/m²`],
      ['Cena plocha', `${kc(hlavni.cenaM2Plocha)}/m²`],
      ['Cena okraj', `${kc(hlavni.cenaM2Okraj)}/m²`],
    ];
    misto(16);
    const w = SIRKA / 4;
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

    const d = hlavni;
    const zdroj = d.nrkZdroj === 'zkouska' ? 'výtažná zkouška' : d.nrkZdroj === 'rucne' ? 'zadáno ručně' : d.rodina.eta;
    odstavec(
      `NRk ${num(d.nrk)} kN (${zdroj}) → NRd ${num(d.nrd)} kN; rozhoduje ${
        d.rozhoduje === 'kotva' ? 'únosnost kotvy' : 'protlačení izolantu'
      } (${num(d.rd)} kN/ks). Talíř Ø ${d.rodina.prumerTalire} mm, délka ${d.varianta.delka} mm.` +
        (d.polozka?.cenaBezDph != null ? ` Cena ${kc(d.polozka.cenaBezDph)}/ks, balení ${d.polozka.baleni} ks.` : ''),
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
  }

  if (alternativy.length > 0) {
    nadpis('Alternativy');
    const sl = [L, L + 82, L + 106, L + 124, L + 142];
    pismo(8.5, 'bold', SEDA);
    misto(6);
    ['Kotva', 'Obj. č.', 'Plocha', 'Okraj', 'Cena plocha/m²'].forEach((t, i) => doc.text(t, sl[i], y));
    y += 4.5;
    for (const a of alternativy) {
      pismo(9, 'normal');
      const nazev: string[] = doc.splitTextToSize(a.varianta.nazev, 80);
      misto(nazev.length * 4 + 1);
      doc.text(nazev, sl[0], y);
      doc.text(String(a.varianta.cislo), sl[1], y);
      doc.text(`${a.nPlocha} ks/m²`, sl[2], y);
      doc.text(`${a.nOkraj} ks/m²`, sl[3], y);
      doc.text(kc(a.cenaM2Plocha), sl[4], y);
      y += nazev.length * 4 + 1;
      doc.setDrawColor(225, 225, 225);
      doc.setLineWidth(0.2);
      doc.line(L, y - 3, P, y - 3);
    }
  }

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
