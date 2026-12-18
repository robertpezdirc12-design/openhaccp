## ADDED Requirements

### Requirement: Datum veljavnosti dokumentov
Sistem MORA (SHALL) za datoteko v dokumentni shrambi sprejeti datum veljavnosti do (za vse različice datoteke, `document.validity_updated`), ga na seznamu prikazati kot »poteče čez n dni« ali »poteklo« z besedilom in simbolom ter račune vrste `document_expiry` (privzeto pravica pisanja `documents`) po e-pošti opomniti 30 dni pred potekom in na dan poteka; dokumenti, ki potečejo, MORAJO biti v dnevnem poročilu.

#### Scenario: Poročilo izvajalca zatiranja škodljivcev
- **WHEN** lastnik shrani poročilo z »velja do 31. 3. 2027«
- **THEN** 1. 3. 2027 in 31. 3. 2027 prejme opomnik, seznam pa od 1. 4. 2027 kaže »poteklo«
