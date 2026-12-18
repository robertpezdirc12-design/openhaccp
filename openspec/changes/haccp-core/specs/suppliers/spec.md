## ADDED Requirements

### Requirement: Seznam dobaviteljev
Sistem MORA (SHALL) voditi dobavitelje z imenom, naslovom, kontaktno osebo, telefonom, e-pošto, dobavljenimi proizvodi, neobvezno identifikacijsko oznako in opombo (sledljivost en korak nazaj po členu 18 Uredbe (ES) št. 178/2002). Uporabniki s pravico pisanja `suppliers` MORAJO dobavitelje lahko ustvarjati, spreminjati in arhivirati; imena MORAJO biti med nearhiviranimi dobavitelji enolična. Spremembe se MORAJO beležiti kot `supplier.created|updated|archived`.

#### Scenario: Ustvarjanje dobavitelja
- **WHEN** vodja kuhinje ustvari »Frischdienst Nord« s proizvodi »mlečni izdelki, jajca«
- **THEN** je dobavitelj na seznamu in revizijski dnevnik vsebuje `supplier.created`

### Requirement: Dobavitelji pri prejemu blaga
Sistem MORA (SHALL) v izbirnih poljih z virom dobaviteljev ponuditi nearhivirane dobavitelje tudi osebam brez pravice `suppliers`; arhivirani se NE SMEJO več pojaviti v izbiri, ostanejo pa v starih vnosih s takratnim imenom. Pri dobavitelju MORA biti prikazan seznam njegovih prejemov blaga.

#### Scenario: Arhivirani dobavitelj
- **WHEN** je dobavitelj arhiviran
- **THEN** manjka v izbiri pri prejemu blaga, njegovi prejšnji prejemi pa še vedno kažejo njegovo ime
