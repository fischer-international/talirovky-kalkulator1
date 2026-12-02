"""Převede ceník (xlsx) na src/data/cenik.json.

Použití: python3 -I scripts/import_cenik.py data/cenik-talirovky-11-2026.xlsx src/data/cenik.json
Každý řádek s objednacím číslem se uloží i se skupinou (nadpis nad ním).
"""
import json
import sys

import openpyxl


def main(src: str, dst: str) -> None:
    ws = openpyxl.load_workbook(src, data_only=True).active
    items = []
    group = None
    subgroup = None
    for row in ws.iter_rows(values_only=True):
        a, b, pack, price, price_vat, ean = (list(row) + [None] * 6)[:6]
        if a is None and b is None:
            continue
        if isinstance(a, (int, float)) and b:
            items.append({
                "cislo": int(a),
                "nazev": " ".join(str(b).split()),
                "baleni": int(pack) if pack else None,
                "cenaBezDph": round(float(price), 2) if price is not None else None,
                "cenaSDph": round(float(price_vat), 2) if price_vat is not None else None,
                "ean": str(ean) if ean else None,
                "skupina": group,
                "popis": subgroup,
            })
        elif isinstance(a, str) and b is None:
            text = " ".join(a.split())
            if text.upper() == "OBJEDNACÍ ČÍSLO":
                continue
            # Krátký nadpis = skupina, dlouhý = popis
            if len(text) < 40 and group != text and not text.startswith("Montážní přípravek pro"):
                group, subgroup = text, None
            else:
                subgroup = text
    with open(dst, "w", encoding="utf-8") as f:
        json.dump(items, f, ensure_ascii=False, indent=1)
    print(f"{len(items)} položek -> {dst}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
