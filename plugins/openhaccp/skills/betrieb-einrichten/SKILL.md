---
name: betrieb-einrichten
description: Nastavi novi obrat OpenHACCP iz paketa predlog: vrsta obrata, naprave s profili omejitev, tedenski dnevi zaprtja in ekipa. Uporabi pri začetni nastavitvi ali dodajanju paketa za restavracijo, okrepčevalnico, vozilo s hrano, pekarno, mesnico, ponudnika prehrane ali kmetijsko trgovino; tudi pri nemški zahtevi Richte meinen Betrieb ein.
---

# Nastavitev obrata iz paketa predlog

Za lastnika z dovoljenjem »Branje in vnos«. Vsak korak zapisuje v obrat: predhodno pokaži, kaj boš ustvaril, in počakaj na jasen pristanek.

## Postopek

1. **Stanje.** `getOnboarding`: kateri koraki so že opravljeni (vrsta obrata, naprave, dnevi zaprtja, ekipa). Že opravljenega ne ponavljaj. `getPlanEquipment` in `getPlanTemplates` pokažeta obstoječe podatke.
2. **Vrsta in paket.** `getPacks`, nato `getPacksKey` za ustrezni paket. Pokaži predloge in njihove vire. Če vrsta obrata ni jasna, vprašaj.
3. **Naprave.** Vprašaj za dejansko obstoječe naprave (hladilniki, zamrzovalniki, hladilnica, naprave za vzdrževanje toplote, cvrtnik, pomivalni stroj …) z imeni, ki jih ekipa razume. Ne izmišljaj si naprav ali njihovega števila.
4. **Namesti.** Po potrditvi: `postPacksKeyInstall` z `key`, `body.businessType` in `body.equipment` (vsaka naprava ima `name`, `kind` in `limitProfileKey` samo, če oseba želi drugačno omejitev od privzete za vrsto). Dodajo se samo manjkajoče predloge.
5. **Dnevi zaprtja.** Vprašaj po stalnih dnevih: `postPlanClosedDays` z `kind: "weekly"` in `weekday` (1 = ponedeljek) ali `kind: "dates"` za dopust obrata.
6. **Ekipa.** Za vsakega navedenega zaposlenega uporabi `postStaff` z `firstName`, `lastName`, `kitchenRole`. Dokazila (poučitev IfSG, higiensko usposabljanje) vnesi z `postStaffPersonIdRecords` samo, če oseba navede datum z dokazila. Sicer ostanejo odprta in zapadla.
7. **Zaključek.** Povzemi ustvarjeno in povej, kaj mora oseba sama preveriti (glej pravila). `postOnboardingComplete` uporabi samo na izrecno željo.

## Pravila

- Omejitve in predloge so privzete vrednosti z viri, ne pravni nasvet. Jasno povej: oseba pred uporabo preveri vsako omejitev in jo prilagodi proizvodom, navodilom proizvajalca in postopkom. Ne nadomeščajo lastnega koncepta HACCP ali dogovora s pristojnim organom.
- Oseba spremeni omejitev v načrtu z razlogom (`postPlanLimitProfilesKeyVersions`, zakonski profili smejo biti le strožji). Ne predlagaj lastnih vrednosti.
- Račune zaposlenih (povabila, vloge, postaje) oseba nastavi v brskalniku.
- Ne izmišljaj si podatkov: imena, naprave, dneve in datume pove oseba.
