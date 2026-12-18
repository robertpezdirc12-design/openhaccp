## ADDED Requirements

### Requirement: Svetla in temna predstavitev
Sistem MORA (SHALL) aplikacijo, prijavne strani in pristajalno stran prikazovati svetlo in temno. Brez izbire MORA veljati nastavitev naprave. V nastavitvah MORA vsaka oseba za posamezno napravo izbrati sistemsko, svetlo ali temno temo; izbira MORA veljati pred prvim izrisom. Besedilo MORA v obeh temah imeti kontrast vsaj 4,5 : 1, robovi kontrol pa vsaj 3 : 1. Tisk, PDF in shranjeni podpisi MORAJO ostati temni na svetlem.

#### Scenario: Naprava ima nastavljeno temno temo
- **WHEN** nekdo brez lastne izbire odpre aplikacijo na napravi s temno temo
- **THEN** je prikazana temno, vrstica brskalnika pa ima temno barvo letve

#### Scenario: Izbira na napravi
- **WHEN** nekdo v nastavitvah izbere svetlo temo in stran znova naloži
- **THEN** aplikacija na tej napravi ostane svetla, tudi če je naprava nastavljena temno

#### Scenario: Podpis pri temni temi
- **WHEN** se nekdo podpiše v temni temi
- **THEN** je shranjeni podpis temen in berljiv v PDF
