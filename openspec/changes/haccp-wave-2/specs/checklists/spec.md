## ADDED Requirements

### Requirement: Prosti kontrolni seznami
Sistem MORA (SHALL) dovoliti predloge kategorije kontrolni seznam z največ 60 polji in vrstama polj razdelek (naslov brez vrednosti) ter opomba (besedilo do 1000 znakov, neobvezna slika, brez vrednosti). Razdelki in opombe se NE SMEJO pojaviti med vrednostmi vnosa; predloga MORA imeti vsaj eno polje z vrednostjo. Kontrolni seznami uporabljajo enake urnike, omejitve, odstopanja in verigo zgoščenih vrednosti kot druge predloge.

#### Scenario: Kontrolni seznam ob zapiranju
- **WHEN** vodja kuhinje ustvari seznam »Zapiranje« z razdelkoma »Kuhinja« in »Jedilnica« ter 18 točkami da/ne
- **THEN** vnos pokaže točke pod razdelkoma, zapis pa vsebuje samo 18 odgovorov

### Requirement: Odgovor »ne velja«
Sistem MORA (SHALL) za polja, pri katerih predloga to dovoljuje, sprejeti odgovor »ne velja« z razlogom od 3 do 200 znakov; taka polja MORAJO veljati za odgovorjena, NE SMEJO povzročiti odstopanja in se MORAJO z razlogom pojaviti v evidenci, PDF vnosa in PDF za pregled. Brez razloga MORA odgovor zavrniti.

#### Scenario: Danes ni cvrtja
- **WHEN** nekdo pri »Cvrtnik očiščen« izbere »ne velja« z razlogom »Cvrtnik danes ni bil uporabljen«
- **THEN** je vnos v redu in PDF pokaže »ne velja – Cvrtnik danes ni bil uporabljen«

### Requirement: PDF posameznega vnosa
Sistem MORA (SHALL) za vsak vnos ob pravici branja `checks` ponuditi PDF A4 z organizacijo, lokacijo, predlogo in različico, pravno podlago, časom meritve in shranitve, izvajalcem (začetnicami po anonimizaciji), vsemi polji po vrsti z razdelki, omejitvami in oceno, odgovorom »ne velja« z razlogom, opombo, takojšnjim ukrepom, predogledi fotografij, podpisom, pomanjkljivostmi, oznakami (pozno vneseno, popravljeno, brez povezave, senzor, čas naprave) ter zaporedno številko in zgoščeno vrednostjo vnosa.

#### Scenario: Ogled kot PDF
- **WHEN** lastnik odpre PDF ogleda s 3. decembra
- **THEN** vsebuje vse točke z odgovori, tri pomanjkljivosti ter zaporedno številko in zgoščeno vrednost vnosa

#### Scenario: Druga organizacija
- **WHEN** druga organizacija zahteva PDF tega vnosa
- **THEN** sistem odgovori s 404
