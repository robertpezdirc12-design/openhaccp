## ADDED Requirements

### Requirement: Ponudba z naročilom prek HOSTED_SIGNUP_URL
Brez `HOSTED_SIGNUP_URL` MORA (SHALL) pristajalna stran nespremenjeno prikazovati »Naročilo še ni na voljo« in izkaz interesa prek `CONTACT_URL`. Z `HOSTED_SIGNUP_URL` MORA cenovni blok pokazati neto in bruto ceno ter vrstico »samo za podjetja«, brez navedb, da naročanje še ni na voljo oziroma da sta cena in obseg načrtovana in nezavezujoča; prikazati MORA »14 dni brezplačnega preizkusa brez plačilnih podatkov. Nato 12 € na lokacijo na mesec, mesečna odpoved.« in povezavo za preizkus (angleško »Start the 14-day trial«) na `HOSTED_SIGNUP_URL` z `lang` in `src=landing`. Odgovor FAQ in JSON-LD MORATA slediti isti nastavitvi.

#### Scenario: Ni nastavljeno
- **WHEN** je `HOSTED_SIGNUP_URL` prazen
- **THEN** je stran bajtno enaka kot pred to spremembo

#### Scenario: Nastavljeno
- **WHEN** je nastavljen `HOSTED_SIGNUP_URL=https://start.example.org/registrieren` in obiskovalec odpre angleško stran
- **THEN** »Start the 14-day trial« vodi na `https://start.example.org/registrieren?lang=en&src=landing`
