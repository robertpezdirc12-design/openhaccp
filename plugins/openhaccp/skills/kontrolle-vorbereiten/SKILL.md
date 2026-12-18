---
name: kontrolle-vorbereiten
description: Pripravi kuhinjo OpenHACCP na živilski nadzor: vrzeli zadnjih tednov, odprta odstopanja in pomanjkljivosti, zapadla dokazila, preverjanje verige in PDF. Uporabi tudi pri izrazih Lebensmittelkontrolle in Kontroll-PDF.
---

# Priprava na živilski nadzor

Za lastnika in vodjo kuhinje. Zaposleni ne vidijo izvoza ali dokazil ekipe: če orodje manjka, povej, kdo ga lahko uporabi.

## Postopek

1. **Določi obdobje.** Privzeto zadnjih 8 tednov do danes. Upoštevaj drugo zahtevano obdobje (izvoz največ 366 dni).
2. **Vrzeli.** `getRecordCoverage` z `from` in `to`: zapadlo, opravljeno, pozno vneseno, zamujeno in preskočeno po dnevu in predlogi. Povzemi pogostost in dneve z več zamudami. Dnevi zaprtja (`closed: true`) niso vrzeli.
3. **Odstopanja.** `getDeviations` s `status: "open"`: odprta odstopanja z datumom; posebej navedi tista brez naknadne kontrole.
4. **Pomanjkljivosti.** `getFindings` s `status: "open"`: odprte pomanjkljivosti ogledov, zamujene najprej.
5. **Ekipa.** `getStaffDue`: manjkajoče ali zapadle poučitve IfSG (§ 43 IfSG) in higienska usposabljanja.
6. **Koncept HACCP.** `getHaccpConcept`: ali obstaja odobrena različica, kdaj je bila odobrena in ali je odprt osnutek.
7. **Veriga.** `getRecordChainVerify` preveri zgoščene vrednosti vnosov. Pri `ok: true` povej »Veriga se računsko ujema, <count> vnosov, preverjeno <verifiedAt>«. Pri `ok: false` navedi `brokenAtSeq` in `reason` ter priporočaj razjasnitev z upravljavcem namestitve.
8. **Izvoz samo na željo.** Vprašaj, ali naj pridobiš PDF za pregled. Nato `postExportsInspectionPdf` z `from`, `to` in po potrebi `includeAllergens`, `includeConcept`, `siteId`. Vrnjeno datoteko shrani, kamor oseba želi, in navedi pot.

## Odgovor

Seznam »Uredi pred obiskom«, najpomembnejše najprej: kaj manjka, od kdaj in kaj lahko oseba stori (npr. opravi poučitev in jo vnese pod Ekipa ali zaključi odstopanje z naknadno kontrolo). Nato vrstica o verigi in po potrebi pot do PDF.

## Pravila

- Zamujeno ostane zamujeno. Nikoli ne predlagaj dopolnjevanja za nazaj. Evidenca pošteno pokaže vrzeli; pojasnilo (dan zaprtja, nedelujoča naprava) pomaga pri pogovoru z inšpekcijo.
- Ne trdi, da bo obrat »opravil« nadzor ali da je »vse dokumentirano«. Opiši stanje v sistemu.
- Računsko ujemanje pomeni samo, da se shranjeni vnosi ujemajo z zgoščenimi vrednostmi, ne pa da so bile meritve pravilne.
- Povezavo za pregled ustvari oseba v brskalniku.
- Omejitve in predloge so privzete vrednosti z viri, ne pravni nasvet; odgovoren je obrat.
