"""Převede seznam obcí (CSV) na public/obce.json.

Zdroj: github.com/33bcdd/souradnice-mest (stav k 1. 1. 2018, „bez záruky, volně k použití“).
Výstup: pole [kód obce, název, okres, PSČ, šířka, délka].
Použití: python3 -I scripts/import_obce.py data/obce-souradnice-2018.csv public/obce.json
"""
import csv
import json
import sys


MALA = {"nad", "pod", "u", "v", "ve", "na", "při", "and"}


def jmeno(n: str) -> str:
    """Některé (hlavně větší) obce jsou ve zdroji VELKÝMI písmeny: převede je na běžný zápis."""
    if not n.isupper():
        return n
    slova = n.lower().split(" ")
    out = []
    for i, w in enumerate(slova):
        if i > 0 and w in MALA:
            out.append(w)
        else:
            out.append("-".join(c[:1].upper() + c[1:] for c in w.split("-")))
    return " ".join(out)


def main(src: str, dst: str) -> None:
    rows = []
    with open(src, encoding="utf-8") as f:
        for r in csv.DictReader(f):
            rows.append([int(r["Kód obce"]), jmeno(r["Obec"]), r["Okres"], r["PSČ"].replace(" ", ""),
                         round(float(r["Latitude"]), 4), round(float(r["Longitude"]), 4)])
    rows.sort(key=lambda x: x[1])
    with open(dst, "w", encoding="utf-8") as f:
        json.dump(rows, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{len(rows)} obcí -> {dst}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
