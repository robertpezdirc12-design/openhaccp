# ADR 0002: Ustvarjanje PDF z pdfkit namesto Typst

Datum: 24. 10. 2026. Status: sprejeto.

## Kontekst

Deliverable A za vsak PDF (račune, potrdila in pisma) izbere orodje Typst CLI. To v sliko doda izvorno binarno datoteko in pisave ter predlogovni jezik, ki se ga morajo sodelavci naučiti.

## Odločitev

PDF ustvarjamo v procesu s knjižnico `pdfkit` (vzdrževani čisti JavaScript), kodo EPC QR pa rišemo z `lean-qr` (brez odvisnosti). Vdelamo datoteke TTF pisave Source Sans 3 iz paketa `source-sans` (SIL OFL), da so imena z znaki Latin Extended pravilno prikazana. Postavitev sledi DIN 5008, oblika B (polje naslova pri 45 mm).

`pdf-lib` smo zavrnili, ker od leta 2022 ni nove izdaje; `qrcode` pa zato, ker je od zadnje izdaje minilo več kot 90 dni.

## Posledice

Dokumenti so koda (`src/server/invoices/pdf.ts`). Če postanejo predloge za številne vrste dokumentov nepregledne, ponovno preverimo Typst za pisma. Izdani dokumenti se shranijo enkrat, zato menjava izrisovalnika obstoječih PDF ne spremeni.
