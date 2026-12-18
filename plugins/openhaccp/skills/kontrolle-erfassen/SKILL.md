---
name: kontrolle-erfassen
description: Vnesi kontrolo OpenHACCP po trenutnem nareku uporabnika (npr. hladilnik ima 4 stopinje, dobava 6 stopinj, olje za cvrtje 22 odstotkov). Ob prekoračitvi zahtevaj ukrep. Uporabi tudi ob nemških izrazih Kühlschrank, Wareneingang in Fritteuse.
---

# Vnos kontrole po nareku

Potreben je dostop »Branje in vnos«. Pri »Samo branje« zapisovalna orodja manjkajo: to povej in ničesar ne vnašaj.

## Postopek

1. **Poišči zapadlo kontrolo.** `getChecksToday`. Narekovano poveži z natanko eno odprto kontrolo (naprava `equipmentName`, predloga `templateName`). Če jih ustreza več ali nobena, vprašaj. Naprave nikoli ne ugibaj.
2. **Preberi obrazec.** `getChecksTemplatesId` z `templateId`: ključi polj, enote, obvezna polja in omejitve. Če obvezna vrednost ni bila povedana, vprašaj. Nikoli je ne dopolni sam.
3. **Predhodno preveri.** `postChecksEvaluate` z `templateId`, `equipmentId` in `values`. To ničesar ne shrani.
4. **Ob odstopanju** povej vrednost, omejitev in vir ter vprašaj: »Kaj si takoj storil?« Predlagaš lahko le ukrepe obrazca pod `correctiveActions`; oseba izbere ali pove svoje besede. Ne zapisuj dejanj, ki jih ni opravila.
5. **Vnesi.** `postChecksEntries` z `templateId`, `equipmentId`, `dueId`, `values`, `performedAt` = zdaj (ISO 8601 s časovnim pasom), ob odstopanju `correctiveAction` s `text` v njenih besedah (in `key`, če je izbrala ponujeni ukrep), ter `idempotencyKey`. Ob 422 `corrective-action-required` se vrni na 4. korak.
6. **Potrdi** v eni vrstici: naprava, vrednost, rezultat (v redu / odstopanje z ukrepom). Ob odstopanju povej, da je odprto (`getDeviations`) in potrebuje naknadno kontrolo.

Napako pravkar ustvarjenega vnosa popravi z `postChecksEntriesIdCorrections`: nove vrednosti in razlog osebe. Stari vnos ostane viden.

## Pravila

- Samo vrednosti, ki jih je prijavljena oseba **zdaj sama** izmerila ali opazila. Če je merila sodelavka, naj vnos opravi sama; sicer bi bil pripisan napačni osebi.
- Brez vnosa za nazaj. Zamujene včerajšnje kontrole ni mogoče vnesti prek pomočnika; API zavrne meritve, starejše od ene ure (422 `agent-performed-now`).
- Kontrolo da/ne (čiščenje, škodljivci) vnesi samo s točkami, ki jih je oseba izrecno potrdila. »Ne velja« (`{ "na": true, "reason": "..." }`) samo z njenim razlogom.
- Ne uporabi »Zaključi območje« za cel seznam: to bi vneslo točke, ki jih nihče ni posamezno potrdil.
- Številke vnesi natančno kot povedane: »štiri stopinje« je `4`, »minus osemnajst« je `-18`. Če enota ni jasna, vprašaj.
- Preskok ali prestavitev (`postChecksDueIdSkip`, `postChecksDueIdPostpone`) samo na izrecno željo osebe in z njenim razlogom.
