## ADDED Requirements

### Requirement: Pristajalna stran po jeziku
Sistem MORA (SHALL) na `/` ponuditi statično stran HTML brez enostranske aplikacije, v nemščini ali angleščini glede na izbiro jezika zmožnosti `ui-language`, z lastno slogovno predlogo na osnovi oblikovnih žetonov. `/?lang=de` in `/?lang=en` MORATA preklopiti jezik in ohraniti izbiro. Stran MORA ponuditi pot »Odpri predstavitev« do prijave na `/app/anmelden`. Namestitev brez organizacije MORA `/` preusmeriti na začetno nastavitev pod `/app/`.

#### Scenario: Angleška domena
- **WHEN** obiskovalec brez prejšnje izbire odpre `/` na gostitelju iz `EN_HOSTS`
- **THEN** vidi angleško stran z `lang="en"`

#### Scenario: V predstavitev
- **WHEN** obiskovalec izbere »Odpri predstavitev«
- **THEN** pristane na prijavi pod `/app/anmelden` z obema predstavitvenima računoma

### Requirement: Ponudba gostovane različice
Pristajalna stran MORA (SHALL) prikazati gostovano različico z načrtovanimi cenami, izrecno označenimi kot načrtovanimi, s cenovno logiko, ki temelji na objavljenih cenah konkurentov. Zanimanje se SME sprejeti samo prek kontaktne povezave (`CONTACT_URL`): brez plačil, obrazcev za shranjevanje podatkov ali izmišljenih strank, številk oziroma ocen.

#### Scenario: Zanimanje
- **WHEN** obiskovalec želi uporabljati gostovano različico
- **THEN** ga kontaktna povezava vodi na naslov iz `CONTACT_URL`, stran pa ničesar ne shrani

### Requirement: Razdelek o dostopu MCP
Pristajalna stran MORA (SHALL) v razdelku pojasniti, da lahko pomočniki AI prek MCP delujejo s pravicami osebe, ki jih je povezala, in povezati na vtičnik Claude v repozitoriju.

#### Scenario: Pomočniki
- **WHEN** obiskovalec bere razdelek o dostopu MCP
- **THEN** najde naslov `/mcp` in opozorilo, da pomočnik nikoli ne sme več kot oseba, ki ga je povezala
