## 1. Razširitvene točke

- [x] 1.1 Strežniški register `src/server/extensions.ts` (vtičniki, opravila, urni klici, migracije, konfiguracija, omejitve); uporabljajo ga `app.ts`, `index.ts`, `migrate.ts` in delavec opravil; vitest
- [x] 1.2 `src/server/limits.ts` z `assertCanAdd` (lokacije, viri meritev, nalaganje) in `writeGuard` (ena razširitvena točka v `app.ts`); vitest
- [x] 1.3 `src/web/extensions.ts` z mesti za poti, navigacijo, pasice in besedila, povezanimi v `App.tsx`, `nav.ts`, `Shell.tsx` in katalog besedil
- [x] 1.4 `HOSTED_SIGNUP_URL` na pristajalni strani (cena, FAQ, JSON-LD); brez vrednosti izhod nespremenjen; vitest
- [x] 1.5 `GET /source`, `GIT_SHA`, stopnja Dockerfile, povezava v nogi pristajalne strani in aplikacije; vitest in gradnja Docker
- [x] 1.6 `docs/operations.md`, `.env.example` in tri datoteke Compose
