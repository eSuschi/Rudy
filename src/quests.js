// Kocia lista: psoty i wyczyny do odhaczenia. Nic nie trzeba, wszystko można.
export const RANKS = [[0, 'Kociak'], [5, 'Łobuz'], [11, 'Postrach podwórka'], [19, 'Król dachów'], [28, 'Legenda osiedla']];
export function makeQuests(g) {
  // g: { prey, hunt, npcs, cats, cat, flags, scratches() }
  return [
    ['first', 'Złap pierwszą zdobycz', () => g.prey.caught >= 1],
    ['air', 'Złap ptaka w locie', () => g.flags.inFlight],
    ['butter', 'Złap motyla', () => (g.prey.caughtBy['Motyl'] || 0) >= 1],
    ['eat3', 'Zjedz 3 zdobycze', () => g.hunt.eaten >= 3],
    ['sausage', 'Ukradnij kiełbasę Panu Zenkowi', () => g.npcs.stats.stolen >= 1],
    ['knock', 'Strąć łapą 8 rzeczy', () => g.flags.knocks >= 8],
    ['roof', 'Wejdź na dach bloku', () => g.flags.roof],
    ['tree', 'Wejdź na czubek dużego drzewa', () => g.flags.tree],
    ['fence', 'Przejdź 6 metrów po płocie', () => g.flags.beam >= 6],
    ['nose', 'Pacnij Burka w nos', () => g.npcs.stats.dogSlaps >= 1],
    ['hiss', 'Przesycz Burka', () => (g.npcs.stats.hissWins || 0) >= 1],
    ['rival', 'Pokonaj Smolucha', () => g.cats.stats.wins >= 1],
    ['clinch', 'Wygraj kotłowaninę', () => (g.cats.stats.clinchWins || 0) >= 1],
    ['tag', 'Pogoń się z Łatką 3 razy', () => (g.cats.stats.plays || 0) >= 3],
    ['pet', 'Daj się pogłaskać 3 razy', () => g.npcs.stats.pets >= 3],
    ['bowl', 'Zjedz z miski', () => g.npcs.stats.fed >= 1],
    ['door', 'Wymiaucz otwarcie drzwi i wejdź do domku', () => g.flags.door],
    ['lap', 'Połóż się na kolanach', () => (g.npcs.stats.laps || 0) >= 1],
    ['bed', 'Zdrzemnij się na łóżku', () => g.flags.bed],
    ['scratch', 'Podrap pazurami 3 razy', () => g.scratches() >= 3],
    ['hycel', 'Narób tyle zamieszania, żeby wezwali hycla', () => g.ruckus.stats.calls >= 1],
    ['escape', 'Zgub hycla', () => g.ruckus.stats.escapes >= 1],
    ['net', 'Wyrwij się z siatki', () => g.ruckus.stats.netEscapes >= 1],
    ['city', 'Wyjdź furtką do miasta', () => g.flags.city],
    ['fish', 'Ukradnij rybę ze sklepu Heńka', () => g.city.stats.fish >= 1],
    ['pond', 'Złów rybę łapą z pomostu', () => g.city.stats.pondFish >= 1],
    ['splash', 'Wpadnij do stawu', () => g.city.stats.splashes >= 1],
    ['stairs', 'Wyjedz miskę na klatce schodowej', () => g.city.stats.bowls >= 1],
    ['garage', 'Wejdź na dach garaży', () => g.flags.garage],
    ['pipe', 'Wejdź po rynnie na dach wieżowca', () => g.flags.cityRoof],
    ['broom', 'Ucieknij przed miotłą na drzewo albo płot', () => g.flags.broomEscape],
  ].map(([id, text, test]) => ({ id, text, test }));
}
export function rankOf(n) { let r = RANKS[0][1]; for (const [k, name] of RANKS) if (n >= k) r = name; return r; }
