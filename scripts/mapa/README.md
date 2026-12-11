# Větrné oblasti z mapy

Mapa: `data/mapa-vetrnych-oblasti-csn-en-1991-1-4.png` (ČSN EN 1991-1-4:2007, ČHMÚ 2006) není v repozitáři. Před spuštěním skriptů ji vložte do složky `data/` (nenahrávat).

1. `body.py` najde tečky měst v mapě (pomocné body), `fit2.py` k nim přidá ručně odečtené body a spočítá
   kvadratickou transformaci zeměpisné souřadnice → pixel (medián chyby ≈ 1 px ≈ 0,3 km; kontrola:
   průsečík 49° s. š. / 14° v. d. sedí na síť mapy).
2. `odecti.py` u každé obce odečte barvu oblasti v okruhu ~1–3 km. Text, řeky a tečky se ignorují.
   Ve smíšeném okolí se bere vyšší oblast, která má aspoň 25 % (na straně bezpečnosti). U měst, kde
   zástavba zakrývá barvu, se čte mezikruží kolem města. `hranice` = do ~3 km je vyšší oblast.

Spouštět z kořene repozitáře: `python3 -I scripts/mapa/fit2.py && python3 -I scripts/mapa/odecti.py`,
pak výsledek převést do `src/data/vetrne-oblasti.json` (viz konec odecti.py).
