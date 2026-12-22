# RUDY — symulator kota (tytuł roboczy)

Dokument projektowy. Źródło prawdy dla całej pracy nad grą. Aktualizowany przy każdej zmianie decyzji (sekcja 12: dziennik).

## 1. Wizja

Wesoła piaskownica w przeglądarce. Jesteś rudym kotem w fikcyjnym mieście pełnym ludzi i zwierząt. Nikt ci nie mówi, co masz robić: polujesz, śpisz, psocisz, wyjadasz ludziom z misek, wchodzisz do mieszkań i sklepów, uciekasz przed psami, bijesz się z innymi kotami.

Miara sukcesu: po 10 minutach gracz sam wymyśla sobie zajęcia i śmieje się z tego, co się stało. Końcowe „wow" to jakość ruchu i żywe miasto, a nie jeden efekt.

Punkty odniesienia (do nauki, nie do kopiowania): Little Kitty Big City (kot w mieście, humor), Untitled Goose Game (lista psot, reakcje ludzi), Stray (kamera i ruch kota), Catlateral Damage (zrzucanie rzeczy).

## 2. Filary (każda decyzja ma je wspierać)

1. **Ruch kota to czysta przyjemność.** Precyzyjny, szybki, przewidywalny. Kot ląduje tam, gdzie gracz chciał.
2. **Miasto reaguje.** Ludzie kochają, karmią, przeganiają. Psy gonią. Ptaki uciekają. Każda akcja ma odpowiedź.
3. **Zawsze jest co robić.** Polowanie, psoty, jedzenie, drzemki, zakamarki, kolekcje.
4. **Humor.** Sytuacje mają być śmieszne same z siebie (fizyka, reakcje), bez tekstu.

Antycele: żadnego karania za zabawę (kot nie umiera z głodu), żadnego grindu, żadnych ekranów ładowania przy wchodzeniu do budynków, żadnej wersji „okrojonej" na telefon.

## 3. Platformy i wymagania

- Główna platforma: komputer (klawiatura + mysz, później pad). Cel 60 kl./s w 1080p na zintegrowanej grafice przy jakości średniej.
- Telefon: ta sama gra, ta sama zawartość. Różni się tylko sterowanie (dotyk) i domyślna jakość grafiki.
- Przeglądarki: aktualny Chrome, Edge, Firefox, Safari.
- Uwaga produkcyjna: autor testuje z telefonu. Sterowanie na PC jest weryfikowane testami automatycznymi (symulowana klawiatura i mysz), a „czucie" na PC wymaga kiedyś testu na prawdziwym komputerze.

## 4. Rozgrywka

### 4.1 Kot — ruch
- Chód (analog), kłus (domyślnie), sprint, skradanie.
- Skok zwykły (krótkie wciśnięcie; wysokość zależna od czasu trzymania do progu).
- Skok ładowany: przytrzymanie = kot przysiada i kręci zadkiem, widać łuk lotu i miejsce lądowania; puszczenie = skok. To podstawowe narzędzie precyzji (parapety, murki, gałęzie).
- Wciąganie na krawędź: jeśli przednie łapy sięgają krawędzi, kot się podciąga.
- Chodzenie po wąskich powierzchniach (płot, poręcz) z asystą trzymania osi (etap 2).
- Upadek z wysokości: zawsze na cztery łapy, bez obrażeń (to kot), z amortyzacją w animacji.
- Parametry startowe: kłus 3,2 m/s, sprint 7,5 m/s, skradanie 0,9 m/s, skok 1,2 m, skok ładowany do 2,0 m w górę i ~4,5 m w dal. Stroimy testami.

### 4.2 Kot — akcje
- Łapa (pacnięcie): zrzuca i przesuwa przedmioty, atakuje.
- Skok łowiecki na oznaczony cel.
- Miauczenie: przyciąga kociarzy, płoszy ptaki, irytuje sąsiadów. Długie przytrzymanie = głośniejsze.
- Interakcja kontekstowa: jedz, pij, ocieraj się, drap, noś w pysku, otwórz (klapka, uchylone drzwi).
- Siad, leżenie, drzemka (drzemka przyspiesza czas i zapisuje grę), mycie się.

### 4.3 Oznaczanie celu
Jeden system dla zdobyczy, ludzi i przedmiotów.
- Miękkie podświetlenie: gra sama proponuje najlepszy cel przed kamerą.
- Twarde namierzenie: klawisz (Q), kolejny cel (Tab), na telefonie dotknięcie celu albo przycisk.
- Znacznik pokazuje: odległość, czujność ofiary, czy cel jest w zasięgu skoku (zmiana koloru).
- Głowa kota patrzy na cel. Opcjonalna asysta kamery.

### 4.4 Polowanie
- Zdobycz ma zmysły: wzrok (stożek), słuch (głośność kota zależy od prędkości; skradanie prawie bezgłośne). Pasek czujności rośnie, przy pełnym ucieka.
- Pętla: zauważ → skradaj się → namierz → skocz. Udany skok = złapanie. Potem: zjedz, noś w pysku, zanieś komuś jako „prezent".
- Zwierzyna: wróble, gołębie, myszy, motyle, ryby w stawie, szczury przy śmietnikach.

### 4.5 Ludzie
- Każdy ma nastawienie: kociarz, obojętny, wróg kotów. Plus zajęcie i plan dnia.
- Reakcje: wołanie i głaskanie, dokarmianie (miska), przeganianie miotłą, pogoń po kradzieży, robienie zdjęć.
- Kot może: ocierać się (lubią go bardziej), miauczeć pod drzwiami (wpuszczą), kraść jedzenie ze stołów i straganów, wskakiwać na kolana, zrzucać rzeczy z półek.
- Poziom zamieszania w okolicy (komediowy odpowiednik „gwiazdek"): przy dużym pojawia się hycel z siatką. Ucieczka i schowanie się go zeruje.

### 4.6 Inne zwierzęta
- Psy: gonią; duże są groźne, małe same uciekają. Pies na smyczy ciągnie właściciela.
- Koty: terytoria, pojedynki (prosta walka na łapy i syczenie), kumple.
- Gołębie stadne, kaczki, wiewiórki.

### 4.7 Co trzyma przy grze
- Kocia lista: lista psot i wyzwań odkrywana po kawałku („zrzuć 5 doniczek", „prześpij się w 3 mieszkaniach", „ukradnij rybę ze straganu").
- Miejsca do drzemki = punkty zapisu i szybkiej podróży.
- Kolekcje (błyskotki), czapki i obroże (kosmetyka).
- Potrzeby (głód, energia, zabawa) jako miękkie bonusy, nigdy kara.
- Cykl dnia i nocy zmienia miasto (nocą myszy i koty, rano targ).

## 5. Świat

- Fikcyjne miasto środkowoeuropejskie: bloki, kamienice, rynek z targiem, park ze stawem, zaułki ze śmietnikami, sklep rybny, knajpa z ogródkiem.
- Start: jedna dzielnica ok. 250 × 250 m, gęsta, z 6–10 dostępnymi wnętrzami. Rozszerzanie o kolejne dzielnice dopiero, gdy pierwsza bawi.
- Wnętrza bez ekranów ładowania: drzwi, uchylone okna, klapki dla kota, piwnice, klatki schodowe.
- Budowa z klocków opisanych danymi (moduły budynków, rekwizyty), najpierw szare bryły.

## 6. Grafika, animacja, dźwięk

- Kolejność: bryły → rozgrywka → dopiero grafika. Kot jest rudy od pierwszego dnia.
- Styl docelowy: stylizowany, ciepły, lekko kreskówkowy. Powody: pasuje do humoru, ukrywa różnice między darmowymi zasobami, jest szybki.
- Animacja kota, podejście hybrydowe:
  1. Warstwa proceduralna (stopy stawiane na ziemi przez IK, wyginanie kręgosłupa w zakręcie, głowa śledząca cel, ogon na sprężynach, uszy, oddech, amortyzacja lądowania). Daje responsywność i działa z każdym modelem.
  2. Pozy i sekwencje dla akcji specjalnych (mycie, przeciąganie, sen, siad).
- Zasoby: wyłącznie darmowe (CC0) plus tworzone w kodzie. Paczka dla ChatGPT (tekstury, UI, koncepty, karta postaci kota) powstaje w etapie 7, z opisem stylu, paletą, listą plików i nazewnictwem.
- Dźwięk: na start synteza w przeglądarce (miauczenie), potem darmowe próbki.

## 7. Sterowanie

Klawiatura i mysz:
- WASD ruch (względem kamery), mysz obrót kamery, kółko zoom
- Spacja skok (przytrzymaj: skok ładowany), Shift sprint, C skradanie
- LPM łapa / skok na namierzony cel, Q namierz, Tab kolejny cel
- F miau, E interakcja, Esc pauza, H pomoc
- Strzałki obracają kamerę, +/- zoom (dostępność)
- Ctrl nieużywany celowo (Ctrl+W zamyka kartę)

Dotyk:
- Lewa strona: pływający joystick (wychylenie = prędkość)
- Prawa strona: przeciąganie obraca kamerę, szczypanie zoom
- Przyciski: Skok (przytrzymaj = ładowany), Łapa/Skok na cel, Sprint, Skradanie, Miau, Cel; dotknięcie zwierzęcia namierza je
- Ustawienia: rozmiar przycisków, czułość, kamera sama wraca za kota

Kamera: orbitalna, zza kota, kolizje ze ścianami (nie przenika), płynny zoom od zbliżenia do widoku z góry, ciaśniej we wnętrzach.

## 8. Technologia i architektura

- three.js (rendering), Rapier (fizyka, WebAssembly), czyste moduły ES bez etapu budowania. Biblioteki dołączone jako pliki gry (bez zależności od CDN).
- Symulacja ze stałym krokiem 60 Hz, rysowanie z interpolacją. Symulacja oddzielona od widoku.
- Warstwa wejścia: urządzenia (klawiatura, mysz, dotyk, pad) → akcje. Rozgrywka zna tylko akcje.
- Kot: kinematyczny kontroler postaci (kapsuła) + własna logika skoków. Rekwizyty: ciała dynamiczne.
- SI: maszyny stanów + ocena potrzeb; nawigacja po grafie chodników i siatce wnętrz; symulacja uproszczona z dala od gracza.
- Treść jako dane (poziom, rekwizyty, gatunki, ludzie).
- Budżety: do 300 wywołań rysowania (instancjonowanie), do 100 aktywnych postaci blisko gracza, do 300 obudzonych ciał fizycznych.

Układ plików:
```
index.html, css/style.css
src/main.js        start, stany (menu/gra/pauza), pętla
src/settings.js    ustawienia i zapis
src/input.js       akcje z klawiatury, myszy, dotyku
src/touch.js       joystick i przyciski
src/physics.js     świat Rapier, pomocnicze zapytania
src/level.js       plac testowy z brył
src/cat.js         kontroler ruchu kota
src/catrig.js      model z brył i animacja proceduralna
src/camera.js      kamera orbitalna
src/prey.js        zwierzyna
src/focus.js       oznaczanie celu
src/audio.js       dźwięk
src/ui.js          menu, ustawienia, HUD
vendor/            three.js, Rapier
tools/             serwer lokalny i testy w przeglądarce
```

## 9. Menu i ustawienia

- Menu główne: Graj, Ustawienia, Sterowanie. W tle scena gry z wolno krążącą kamerą.
- Pauza: Wróć do gry, Ustawienia, Sterowanie, Wyjdź do menu.
- Ustawienia: sterowanie (tryb auto/PC/dotyk, czułość, odwrócenie osi Y, kamera wraca za kota, asysta celu, rozmiar przycisków), grafika (jakość, cienie, skala rozdzielczości, licznik klatek), dźwięk (głośność), pełny ekran.

## 10. Etapy

| Etap | Zakres | Kryterium zaliczenia |
|---|---|---|
| 1. Fundament i ruch | silnik, menu, ustawienia, sterowanie PC+dotyk, kamera, kot z animacją proceduralną, plac testowy, namierzanie i skok na ptaki/myszy, łapa, miau | sterowanie kotem po placu sprawia frajdę bez żadnego celu |
| 2. Kot kompletny | wąskie powierzchnie, siad/sen/mycie, noszenie w pysku, drapanie, potrzeby, dopracowanie animacji | kot wygląda i rusza się jak kot w każdej sytuacji |
| 3. Zwierzyna i wrogowie | gatunki, zmysły, psy, inne koty, walka | polowanie i ucieczka dają emocje |
| 4. Ludzie | nastawienia, reakcje, miski, pogoń, plan dnia, nawigacja | jedno podwórko z ludźmi bawi przez 15 minut |
| 5. Miasto z brył | dzielnica, wnętrza, drzwi/okna/klapki, sklepy, park | da się zwiedzać bez ekranów ładowania, 60 kl./s |
| 6. Pętla zabawy | kocia lista, kolekcje, zamieszanie i hycel, zapis, dzień/noc | jest po co wracać |
| 7. Grafika i dźwięk | modele, tekstury (paczka dla ChatGPT), światło, efekty, dźwięki | wygląda jak gotowa gra |
| 8. Szlif i wydanie | wydajność, balans, samouczek, pad, zmiana klawiszy, publikacja | wersja 1.0 pod własnym adresem |

Zasada: po etapie 4 mały kawałek świata ma być w pełni grywalny i zabawny, zanim powstanie duże miasto.

## 11. Ryzyka

| Ryzyko | Odpowiedź |
|---|---|
| Ruch kota „drewniany" | robiony jako pierwszy, strojony testami i odczuciem gracza |
| Animacja bez animatora | warstwa proceduralna jako podstawa; ocena po etapie 2 |
| Tłum zabija wydajność | instancjonowanie, uproszczona symulacja z dala, pomiary w etapie 4 |
| Rozrost zakresu | pionowy wycinek przed dużym miastem; kocia lista priorytetów |
| Brak testów na PC u autora | testy automatyczne wejścia; prośba o test na komputerze przy okazji |
| Ograniczenia hostingu | gra to zwykłe pliki statyczne, można przenieść na Vercel |

## 12. Dziennik decyzji

- 2026-12-21: PC jako główna platforma, telefon z pełną zawartością. Ton wesoły. Kot rudy. Zasoby tylko darmowe, grafiki przez paczkę dla ChatGPT w etapie 7. Rapier + three.js bez etapu budowania. Skok ładowany z podglądem łuku jako główne narzędzie precyzji. Ctrl wyłączony ze sterowania.
- 2026-12-21 (etap 1, wersja 0.1): zbudowany fundament. Co ustalono w praktyce:
  - Kontroler Rapier zacinał się losowo co kilka metrów, gdy kot na ziemi był dociskany w dół. Na ziemi prędkość pionowa = 0, kontakt trzyma przyciąganie do podłoża. Test: 1320 kroków biegu, 0 zacięć.
  - Kontroler uznaje zahaczenie o krawędź za „stanie". Własna sonda pod środkiem kota; wiszenie na krawędzi kończy się wciągnięciem albo po 0,12 s zwykłym staniem.
  - Skok ładowany startuje tylko z postoju (w biegu Spacja skacze natychmiast, bez opóźnienia). Siła z chwili puszczenia = ta z podglądu. Po lądowaniu kot się nie ślizga. Błąd lądowania względem podglądu: ok. 4 cm.
  - Podgląd łuku liczy też wciągnięcie na krawędź (zielony pierścień) i uderzenie w ścianę (czerwony).
  - Zasięg wciągnięcia: krawędź do 0,55 m nad stopami. Realny zasięg: zwykły skok ok. 1,75 m, ładowany ok. 2,5 m.
  - Nogi: przy prędkości gry (3,2 m/s) kot galopuje, bo kłus przy tej długości nóg wyglądałby jak drobienie. Chód tylko przy małym wychyleniu joysticka i w skradaniu.
  - Zwierzyna po rozpoczęciu skoku kota już nie reaguje (decyzja zapada w chwili skoku: czujność > 0,72 = ucieka).
  - Pomiary: skok 1,23 m, skok w sprincie 5 m w dal, skok ładowany 1,9 m w górę i 5,5 m w dal.

- 2026-12-21 (wersja 0.2, po pierwszym teście autora):
  - Skok ładowany zastąpiony celowanym: kot ląduje tam, gdzie patrzy kamera (promień ze środka ekranu). Czas trzymania nie ma znaczenia. Zasięg do 6 m i ok. 2 m w górę. Celność na płaskim 5–11 cm. W trakcie celowania czułość kamery x0,55.
  - Wspinaczka: bryły oznaczone jako „do wspinaczki" (pnie, konary, drewniane płoty). Wejście przez skok na ścianę. Góra/dół/boki, Spacja odbija (z wychyleniem w górę: skok wyżej po ścianie). Konar nad głową = podciągnięcie na niego. Koniec ściany u góry = wejście na szczyt.
  - Łapanie w locie: ptak w locie i motyl są do złapania, gdy kot jest w powietrzu (0,42 m od klatki piersiowej). Celowany skok na siedzące zwierzę też łapie. Dodane motyle przy krzakach.
  - Siad po 3,5 s bezruchu.
  - Ekran tylko poziomo: w pionie plansza „Obróć telefon" i pauza.
  - Autor: hosting i repozytorium na razie nie. Modele 3D: szukamy darmowych wysokiej jakości (etap 7), ChatGPT tylko obrazy.

- 2026-12-21 (wersja 0.3, po drugim teście autora): „to nie gra dla małych dzieci, to symulator kota".
  - Celownik skoku przyciąga do zwierzęcia w pobliżu (1 m od punktu celowania albo blisko linii wzroku), a kot w locie naprowadza się na nie. Strefa chwytu 0,55 m. Test: 8/8 trafień przy celowaniu 0,5 m obok ptaka.
  - Sekwencja łowiecka wg opisów zachowania kotów: skok i chwyt łapami → ugryzienie w kark → potrząsanie → noszenie w pysku → zabawa (podrzucanie, pacanie) albo skubanie i jedzenie. Bez krwi: pióra i sierść.
  - Bezruch: siad → mycie (lizanie łapy, przecieranie pyszczka, druga łapa, bok) → „bochenek" → sen w kłębku. Kolejność mycia od głowy w dół, jak u prawdziwych kotów. Ruch budzi kota natychmiast.
  - Repozytorium: github.com/eSuschi/Rudy (gałąź main), Vercel podpięty do repo. Bez GitHub Actions.

- 2026-12-21 (wersja 0.4): autor: „miałeś ułożyć plan, a nie pytać co sesję". Od teraz praca idzie według kolejki poniżej, bez pytań o kolejność.
  - Szarpanina: część ofiar walczy (gołąb 70%, mysz 45%, wróbel 40%). Pasek ucieczki rośnie ok. 2,5 s; 2–3 dociśnięcia łapą kończą sprawę, inaczej ofiara ucieka (ptak odlatuje i przez chwilę da się go złapać w locie).
  - Resztki po jedzeniu (pióra, sierść, ogonek myszy) leżą 2,5 min.
  - Bezruch przyspieszony: siad 2,5 s, mycie od ok. 5 s, bochenek ok. 21 s, sen ok. 35 s.
  - Mieszkańcy (bryły): Pani Basia (kociara: głaszcze, sypie do miski przy domku), Pan Zenek (pilnuje kiełbasy na stoliku; kradzież, wejście na stół albo zrzucanie rzeczy = pogoń z miotłą), przechodzień. Burek na łańcuchu 8 m: budzi go hałas albo miau, goni, dopada = kot odlatuje i gubi zdobycz; można go pacnąć w nos; na płocie i drzewie kot jest bezpieczny.
  - Ludzie i pies mają kapsuły kinematyczne; kamera ich ignoruje. Nawigacja: prosto do celu + omijanie promieniem (wystarcza na placu; w mieście potrzebny graf chodników).

- 2026-12-21 (wersja 0.5, uwagi autora po 0.4):
  - Bieg: galop rotacyjny jak u kotów (tylna P, tylna L, lot wyciągnięty, przednia L, przednia P, lot zebrany). Mało podskoków i kiwania, za to kręgosłup mocno pracuje: grzbiet wygina się przy zebraniu, tułów wydłuża w locie. Łopatka i biodro przesuwają się za stopą, więc nogi nie prostują się na sztywno. Głowa trzyma poziom.
  - Jedzenie: kot przycupnięty, wszystkie łapy pod sobą, głowa w misce, żuje bokiem pyska (przechyla łeb), czasem unosi głowę. Zdobycz trzyma łapami i szarpie.
  - Pies: koty się psów nie boją. Gdy kot stoi przodem, robi koci grzbiet (ogon nastroszony, uszy po sobie, syk), a pies trzyma dystans i po kilku sekundach odpuszcza. Pacnięcie w nos: odskok; drugie: pies zmyka do budy na 40 s. Capnięcie tylko gdy kot ucieka albo stoi tyłem, i jest lekkie.
  - Zabawa łapą: trącenie, pacnięcie, podbicie w górę (na zmianę); działa też na jedzenie. W skradaniu łapa tylko delikatnie popycha przedmioty (zsuwanie rzeczy ze stołu po kociemu).

- 2026-12-21 (wersja 0.6): autor słusznie zwrócił uwagę, że kot poruszał się jak pies. Błąd: zwykły ruch (3,2 m/s) był galopem. Poprawka wg źródeł o chodzie kotów: zwykły ruch to chód, w którym nogi z jednej strony idą prawie razem (tylna, tuż po niej przednia), potem druga strona; ciało lekko przenosi się nad stronę podporową. Prędkość zwykłego ruchu 2,3 m/s. Galop (tylne razem, przednie razem, praca kręgosłupa) zostaje tylko w sprincie powyżej 3 m/s, bo tak koty biegają na pełnej prędkości.

- 2026-12-21 (wersja 0.7):
  - Inne koty korzystają z tego samego modelu i animacji co Rudy (paleta kolorów jako parametr), więc same siadają i myją się w bezruchu. Smoluch (czarny) pilnuje terenu przy śmietnikach: syk i koci grzbiet, potem pojedynek do 3 trafień. Zamach rywala trwa 0,38 s (czas na odskok), po trafieniu jest przez 0,8 s nietykalny, żeby nie dało się wygrać samym klikaniem. Wygrana: rywal ucieka na 45 s. Łatka (biało-szara) wita się i chodzi za Rudym.
  - Kot: drapanie pnia i płotu (E), picie z miski, asysta na wąskich powierzchniach (kot trzyma środek płotu 7 cm, stawia łapy w jednej linii, balansuje ogonem).
  - Potrzeby: głód, energia, zabawa. Tylko bonus: wszystkie ponad połowę = „w formie" (+8% prędkości). Zapis gry przy drzemce, przy pauzie i co 30 s; w menu „Kontynuuj" i „Nowa gra".
  - Wygląd: niebo z gradientem, słońce, chmury, 16 tys. źdźbeł trawy w jednym wywołaniu rysowania, stokrotki.
  - Do optymalizacji: każdy kot to ok. 60 osobnych brył (3 koty = duża część wywołań rysowania). Przy modelach docelowych zniknie; gdyby telefon zwalniał wcześniej, scalić bryły kota.

- 2026-12-21 (wersja 0.8, pomysły autora: syk z efektem, mniej i ładniejsze przyciski, statystyki pod jednym przyciskiem, lepsze głaskanie):
  - Zasada sterowania: żadnych nowych stałych przycisków. Nowe akcje wchodzą przez (a) kontekst (zielony przycisk pojawia się tylko, gdy jest co zrobić), (b) krótko/długo na tym samym przycisku, (c) gesty joysticka.
  - Dotyk: 4 stałe przyciski z ikonami (Skok, Łapa, Głos, Skradaj) + kontekstowy. Sprint = wychylenie joysticka poza pierścień (1,4 promienia). Namierzanie tylko dotknięciem zwierzęcia. Usunięte przyciski Bieg i Cel.
  - Głos: krótko = miau, przytrzymanie 0,34 s = syk (PC: F). Syk: ptaki i myszy w 6 m uciekają; Burek odpuszcza, gdy kot syczy przodem do niego; Smoluch przy ostrzeganiu w 45% spuszcza z tonu (inaczej atakuje od razu), w walce waha się 0,9 s; Łatka przestaje chodzić za kotem; Pani Basia zostawia kota w spokoju na 14 s; przechodzień się odsuwa; na Pana Zenka nie działa.
  - Karta kota (łapka w lewym górnym rogu, PC: I): potrzeby i statystyki. Na ekranie zostają tylko trzy cienkie paski.
  - Głaskanie: człowiek zatrzymuje się 0,75 m od kota, klęka obok (nie na nim), dłoń trafia na grzbiet i przesuwa się tam i z powrotem; kot wypycha grzbiet, mruży oczy, unosi łeb. Dymek liczony od rzeczywistej wysokości postaci.

- 2026-12-21 (wersja 0.9):
  - Drzwi domku są zamknięte. Miau w promieniu 2,4 m od drzwi: Pani Basia podchodzi (z tej strony, po której jest) i otwiera na 12 s; drzwi nie zamkną się, gdy ktoś stoi w progu. Okno zostaje drugą drogą.
  - Pani Basia ma rytm: co 70–110 s przechodzi między podwórkiem a domkiem (przez drzwi). W domku siada na brzegu łóżka; kot może wskoczyć na kolana (E / zielony przycisk), leży i mruczy do zeskoku, energia rośnie. Przez ścianę nie reaguje.
  - Kocia lista: 19 psot i wyczynów, zaliczenie daje zabawę i komunikat; tytuły: Kociak, Łobuz (4), Postrach podwórka (8), Król dachów (13), Legenda osiedla (18). Lista i tytuł w karcie kota, zapisywane.

- 2026-12-21 (wersja 0.10, walki i animacje):
  - Źródła o zachowaniu (ASPCA, Cornell, Edinburgh vet, Chewy/Zoetis): przed walką koty stoją sztywno i wbijają wzrok; grożący kot ustawia się bokiem, koci grzbiet, sierść nastroszona, uszy płasko, ogon bije na boki; odgłosy: syk, warczenie, zawodzenie; w zwarciu zapasy i kopanie tylnymi łapami.
  - Smoluch: stare (sztywno, na wprost) → circle (bokiem, nastroszony, obchodzi i zawodzi) → fight z ruchami: close, swat (zamach 0,38 s), box (staje na tylnych, dwa ciosy), hop (odskok), orbit. Kotłowanina raz na pojedynek, gdy suma punktów >= 2: oba koty turlają się w kłębku, gracz klepie Łapą (pasek, +0,085 za klepnięcie, −0,19/s), wygrany bierze punkt. Przegrany Smoluch ucieka i potem trzyma się skulony z daleka; gdy wygra, przegania Rudego.
  - Łatka: ogon do góry przy powitaniu, ocieranie łbem, ukłon do zabawy → ucieczka → czeka aż ją dogonisz (gonitwa), wywala się na grzbiet i kopie łapami po pacnięciu.
  - Nowe pozy w CatRig (cele ustawia sterowanie): puff, lash, cower, tailUp, bunt, box, bow, roll/spin/kick, flinch(). Bezczynność: ziewanie, losowy zestaw mycia + drapanie za uchem, po drzemce przeciąganie (przód, potem tył) i tarzanie na grzbiecie, potem znów bochenek i sen.
  - Zasoby: na GitHubie są biblioteki IK (three-ik, ossos z prototypem czworonoga) i threejs-procedural-animals; darmowego kota CC0 z bogatym zestawem animacji nie znalazłem (OpenGameArt ma tylko prosty chód, reszta płatna). Zostajemy przy animacji proceduralnej; do sprawdzenia ponownie w etapie grafiki.

- 2026-12-22 (wersja 0.11, zamieszanie i hycel; plik src/ruckus.js):
  - Zamieszanie 0..1 rośnie od psot: kradzież kiełbasy +0,4, pogoń z miotłą +0,22, bójka kotów +0,2, kotłowanina +0,15, pacnięcie psa +0,12, strącone rzeczy +0,04, łowy i syk przy ludziach, ujadający pies i siedzenie na stole (na sekundę). Samo opada 0,009/s (ok. 2 min z pełna). Czwarty, czerwony pasek w karcie kota, widoczny tylko gdy coś się dzieje.
  - Przy 1,0 Pan Zenek dzwoni; po 7 s hycel wchodzi z najdalszego punktu. Stany: search → chase (4,0 m/s, kot w sprincie 7,5) → swing (zamach 0,45 s, zasięg 1,7 m) → netted / recover. Traci kota z oczu po 2,5 s bez linii wzroku, szuka 9–14 s i odjeżdża. Kot wysoko (>1,5 m): czeka 11 s i odpuszcza. Po dwóch nieudanych siatkach albo 50 s też odpuszcza.
  - W siatce: pasek jak w kotłowaninie (+0,08 za klepnięcie, −0,14/s, start 0,35). Wyrwanie = odrzut i hycel na chwilę wyłączony. Przegrana = wywózka: ściemnienie, powrót na start, głód −0,3, energia −0,25.
  - Kocia lista: wezwij hycla, zgub hycla, wyrwij się z siatki.

- 2026-12-22 (wersja 0.12, dzielnica; plik src/city.js):
  - Miasto leży na wschód od podwórka (x 31..111, z -31..31). Wejście: furtka we wschodnim żywopłocie przy z=0. Ulica N-S (x 38..44) z autem, ulica W-E (z 3..9), na północ od niej sklep rybny, blok A z klatką, parking, blok B, garaże, śmietnik, kiosk, skwer; na południe park ze stawem, pomostem i placem zabaw.
  - Wydajność: wszystkie stałe bryły miasta to trzy siatki instancjonowane z kolorem na instancję (pudełka ok. 330, walce, korony). Całość dodała ok. 10 wywołań rysowania. Ludzie dalej niż 85 m nie są rysowani.
  - Schody na klatce: rysowane stopnie + niewidoczna pochylnia jako kolizja (autostep kota 0,22 m nie radził sobie z ciągiem stopni).
  - Sklep: 5 ryb (lada i skrzynki przy drzwiach), odnawiają się po 70 s. Kradzież: Henio goni 8 s ze ścierką, zamieszanie +0,4. Babcia Krysia na ławce: karmi gołębie (5 szt.), krzyczy za polowanie, na miauknięcie rzuca smakołyk (co 70 s). Czterech przechodniów na stałych trasach.
  - Auto jeździ N-S i znika pod wiaduktami; hamuje i trąbi, gdy kot jest na pasie do 9 m przed maską (kot nie ginie pod kołami, to wesoła gra).
  - Staw: wejście do wody = odrzut i „Brr, mokro". Pomost: co 4–9 s kręgi na wodzie przez 1,8 s; pacnięcie łapą w tym czasie daje rybę.
  - Rynna na rogu bloku A jest wspinalna i prowadzi na dach (11 m). Miska na półpiętrze odnawia się po 90 s.
  - Do zrobienia w dzielnicy: hycel i NPC nie mają wyszukiwania drogi (tylko omijanie przeszkód promieniem), więc w mieście mogą się klinować; drugi pies na smyczy; koty miejskie; wnętrze drugiego bloku; LOD symulacji przy większej liczbie mieszkańców.

- 2026-12-22 (wersja 0.13, poprawki tego, co jest):
  - src/nav.js: 62 punkty na chodnikach i placach, krawędzie tam, gdzie człowiek przejdzie prosto (3 promienie), Dijkstra + wygładzanie początku i końca trasy. Używają: hycel (szukanie, pogoń, odjazd), Henio (pogoń i powrót za ladę), Pan Zenek (pogoń i powrót). Hycel wchodzi teraz najbliższym wejściem, ale nie bliżej niż 16 m, także w mieście.
  - Wskok na kolana łukiem (0,42 s) zamiast teleportu. Ogon w siadzie owija się po ziemi wokół boku.
  - Zapis obejmuje wszystkie liczniki (sąsiedzi, koty, miasto, hycel, flagi wyczynów, droga, czas), nowa gra je zeruje.

- 2026-12-22 (wersja 0.14, przebudowa bijatyki po uwadze „to dalej słaba wersja"):
  - Cios łapą w CatRig: zamach przy policzku (28% czasu), szybki cios po łuku (24%), docisk, powrót; ciało idzie za łapą (wypad 6 cm, skręt barków, uniesienie przodu, łeb w dół), biały ślad pazurów. Wysoki cios w walce, niski przy trącaniu rzeczy. Trwa 0,3 s. Oceniane na klatkach z boku.
  - Pojedynek: 5 sił na kota, pasek u góry ekranu. Cios dochodzi 0,13 s po naciśnięciu (razem z łapą). Pierwszy trafiony cios zatrzymuje Smolucha na 0,6 s, drugi z rzędu go odrzuca. Smoluch czujny (guard) zbija cios i oddaje (riposta 0,3 s, łapa gracza zablokowana 0,6 s). Otwiera się: w trakcie zamachu (kontra), po chybieniu w unik (1,15 s), gdy jest trafiony. Unik = Skok w pojedynku (0,5 s nietykalności, odskok w tył). Zwody 20%. Kotłowanina raz, od 3 punktów łącznie, warta 2 siły. Kot sam trzyma się przodem do rywala.
  - Odczucie trafienia: zatrzymanie symulacji 3–5 klatek, wstrząs kamery, znak trzech pazurów, kłaki, dźwięk.
  - Odstęp w walce 0,85 m (wcześniej 0,62 i koty wchodziły w siebie). Terytorium Smolucha przeniesione w otwarty róg (-20,-17): przy koszach kamera wchodziła w kosze i nic nie było widać.
  - Symulacje (scenariusz v14): klepanie łapą bez myślenia przegrywa, gracz z unikami wygrywa w 11–15 s tracąc ok. 2 siły, bierny przegrywa w 17 s. Dwa pierwsze pojedynki są łagodniejsze (zbicie 55%, wolniejsza riposta).

- 2026-12-22 (wersja 0.15, przegląd jakości tego, co jest):
  - Nowy test na ślepo (tools/scenariusze/fuzz.mjs): losowe sterowanie, teleporty w 16 miejsc mapy, wymuszane wizyty hycla i pojedynki; co klatkę sprawdza: brak NaN, kot nie pod ziemią / poza mapą / za wysoko, żaden stan „zajęty" nie wisi ponad 14 s, NPC i przedmioty mają poprawne pozycje, przechodnie nie stoją w miejscu. 6 przebiegów po 14 000 klatek (ok. 23 min gry): zero naruszeń.
  - Test telefonu (tel.mjs, 844x390): znalezione i poprawione: pasek pojedynku nachodził na samouczek (samouczek chowa się w pojedynku i przy hyclu), długie komunikaty wchodziły pod przyciski dotykowe (zawijanie, węższe, komunikat u góry), karta kota nie miała widocznego zamknięcia bez przewijania (przyklejony nagłówek z przyciskiem ✕). Zapis → przeładowanie → Kontynuuj przywraca pozycję, liczniki i wyczyny.
  - Postacie dalej niż 75–85 m od kota nie są rysowane ani animowane (koty, ludzie, pies).
  - Samouczek: poprawiony opis miejsca Smolucha i zasad pojedynku. Stary scenariusz v03 dostosowany do nowego planu bezczynności.
  - Przejrzane na klatkach: chwyt i zabicie zdobyczy, niesienie, jedzenie, mycie, sen, głaskanie, drapanie, wspinaczka. Bez błędów logicznych; siad i tylne łapy wyglądają topornie, to zostaje do etapu modeli.
  - Zasada pracy: każda runda zaczyna się od fuzz + pełnego zestawu scenariuszy; poprawki tego, co jest, idą przed nowościami.

- 2026-12-22 (wersja 0.16, wygląd bohatera i przegląd):
  - Kot nie jest już sklejony z kul i walców. Nowy plik src/loft.js: klasa Loft (rura o eliptycznym przekroju rozpięta na dośrodkowej krzywej Catmulla-Roma, ramki przenoszone bez skręcania, wygładzanie pochylenia przekrojów na ostrych zgięciach). Tułów z szyją = 1 skóra (8 punktów kontrolnych: zad, biodra, środek, łopatki, pierś, szyja, głowa), każda noga = 1 skóra (staw, połowa uda, kolano, nadgarstek/pięta, łapa), ogon = 1 skóra. Liczone co klatkę, ok. 1500 wierzchołków na kota.
  - Futro to tekstury rysowane na canvasie z palety kota: pręgi tabby zwężające się w dół boków, ciemna linia grzbietu, jasny brzuch i pierś, obrączki na ogonie, skarpetki, „M” na czole. Wzory: tabby (Rudy), solid z białą plamką (Smoluch), patch (Łatka).
  - Błąd, który kosztował kilka podejść: ściany skóry były odwrócone tyłem (zła kolejność indeksów), więc widać było wnętrze dalszej ściany i „płetwy” przy nasadach nóg. Objawy leczyłem po kolei obejściami; przyczynę pokazał dopiero widok z góry (brzuch widoczny na grzbiecie). Wniosek: przy dziwnych artefaktach najpierw sprawdzić orientację ścian.
  - Wywołań rysowania: 580 → 431 (kot ma mniej osobnych siatek).
  - Pies: gładki tułów (Loft zbudowany raz), zaokrąglony pysk, oklapnięte uszy, brwi, łapy, obroża z blaszką. Ludzie: oczy, uszy, szyja, dłonie, buty.
  - Kamera: gdy za kotem jest ściana (mniej niż 0,85 m miejsca), unosi się i patrzy z góry zamiast wchodzić w kota i w ścianę; gdy jest bliżej niż 0,45 m, kot nie jest rysowany od środka.
  - Narzędzie: tools/wszystko.sh puszcza wszystkie scenariusze i podsumowuje błędy. Stan: 21 scenariuszy, 0 błędów, test na ślepo bez naruszeń.

### Kolejka prac (realizowana po kolei)
1. (zrobione w 0.7) Inne koty.
2. (zrobione w 0.7) Kot do końca.
3. (częściowo w 0.9: drzwi, kolana, rytm Pani Basi, kocia lista) Zostało: plan dnia pozostałych, więcej typów ludzi i tekstów.
4. (zrobione w 0.11) Zamieszanie i hycel.
5. Dzielnica z brył (etap 5): ulice, bloki z klatkami, sklep rybny, park ze stawem, graf chodników, symulacja uproszczona z dala.
6. Grafika i dźwięk (etap 7): dobór darmowych modeli CC0 w jednym stylu, paczka dla ChatGPT na tekstury i interfejs, prawdziwe próbki dźwięków.
7. Szlif i wydanie (etap 8).

## 13. Otwarte kwestie (do decyzji po testach gracza)

- Celowanie skoku na daleki dystans jest czułe (mały ruch kamery = duża zmiana odległości). Do oceny przez autora.
- Wspinaczka bez limitu (brak zmęczenia). Mury i tynk nie są do wspinaczki; do decyzji, co jeszcze (rynny, zasłony, siatki).
- Domyślny bieg to galop. Czy dodać przełącznik spaceru na klawiaturze (X)?
- Rekwizyty fizyczne nie są interpolowane między krokami (na ekranach 120 Hz mogą lekko drgać). Do zrobienia w etapie 2.
- Pad i zmiana przypisania klawiszy: etap 8, warstwa wejścia jest na to gotowa.
- Hosting docelowy: własny adres (Vercel) + repozytorium. Do ustalenia z autorem.

## 14. Testy

`node tools/run.mjs <scenariusz>` uruchamia grę w prawdziwym Chrome bez okna (`?test=1` zatrzymuje pętlę, kroki symulacji wykonuje skrypt przez `window.__rudy.advance(n)`).
Sprawdzone scenariusze: prędkości i brak zacięć, wysokości skoków, celność skoku ładowanego, schodki i wciąganie, rampa w górę/w dół, stroma pochylnia, wejście do domku i kolizja kamery, skradanie + namierzenie + skok na ptaka, pacnięcie kubków, pełna pętla z klawiaturą i myszą (ruch, skok, zoom, miau, cel, pauza, menu), dotyk na ekranie telefonu (joystick, skok, kamera, skok ładowany, namierzenie dotknięciem).
