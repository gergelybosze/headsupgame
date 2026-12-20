# Heads Up

Böngészőben futó, statikus Heads Up (fejtalálós) játék – build nélkül.

- 10 alap kategória (filmek, színészek, földrajzi helyek, dalcímek, stb.), kategóriánként ~40 szóval
- Időzítő: 0,5 / 1 / 1,5 / 2 perc
- Mobilon (Android, iPhone) giroszkópos vezérlés: előre döntés (kijelző lefelé) = helyes, hátra döntés (kijelző felfelé) = passz. Kikapcsolt döntésvezérlésnél a képernyő jobb oldala = helyes, bal oldala = passz.
- Kategóriák és szavak szerkesztése, új kategória, törlés (localStorage-ban tárolva)
- Asztali gépen gombok és nyilak (jobb = helyes, bal = passz)
- A passz és a beállítások kikapcsolásának alapértelmezett hangja a Whoosh; a Beállításokban Puki hangra váltható.
- Bekapcsolt hangnál a játék végét jelző hang az idő lejártakor és a „Játék befejezése” gomb megnyomásakor is megszólal.
- A „Játék befejezése” gomb megnyomásakor a megválaszolatlan kártya nem számít bele az összesítésbe.

## Futtatás

https://gergelybosze.github.io/headsupgame

A mozgásérzékelőhöz telefonon HTTPS kell (pl. GitHub Pages vagy tunnel); iPhone-on indításkor engedélyt kér.

A JavaScript vagy a CSS frissítésekor az `index.html`-ben a megfelelő hivatkozás `v` paraméterét is frissíteni kell, hogy a böngésző ne a gyorsítótárazott régi fájlt használja.

Verzió: 0.1.0-S-2612201159
