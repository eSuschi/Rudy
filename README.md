# Rudy: symulator kota

Gra w przeglądarce. Jesteś rudym kotem i robisz, co chcesz: polujesz, wspinasz się, psocisz, śpisz.

- Technologia: three.js (grafika), Rapier (fizyka), czyste moduły JavaScript bez etapu budowania.
- Uruchomienie lokalne: `node tools/serve.mjs 8123`, potem `http://localhost:8123`.
- Plan gry, decyzje i stan prac: [docs/PROJEKT.md](docs/PROJEKT.md).
- Testy w prawdziwej przeglądarce: `node tools/run.mjs tools/scenariusze/<plik>.mjs` (wymaga Chrome i `puppeteer-core`).

Biblioteki w `vendor/` są dołączone do repozytorium, więc strona działa jako zwykłe pliki statyczne (np. na Vercel).
