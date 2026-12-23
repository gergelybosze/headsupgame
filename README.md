# Heads Up

Böngészőben futó, statikus Heads Up (fejtalálós) játék – build nélkül.

- Beépített kategóriák több témában, például színészek, földrajzi helyek és dalcímek.
- Frissítéskor a régi nevű színészlisták, köztük az elírt „Színéesz (Külföldi)” is, eltűnnek. Az aktuális színészkategóriák és szerkesztéseik megmaradnak.
- A magyar és külföldi filmek, valamint a magyar és külföldi sorozatok külön kategóriákban vannak, egyenként 80 címmel.
- A földrajzi helyek külön magyar és külföldi kategóriában szerepelnek. A magyar alaplistában 80 hely van, köztük várak, fürdők, műemlékek és természeti látnivalók. A régi kategóriához kézzel hozzáadott, nem besorolható helyek a régi listában megmaradnak.
- Időzítő: 0,5 / 1 / 1,5 / 2 perc
- Mobilon (Android, iPhone) giroszkópos vezérlés: előre döntés (kijelző lefelé) = helyes, hátra döntés (kijelző felfelé) = passz. Kikapcsolt döntésvezérlésnél a képernyő jobb oldala = helyes, bal oldala = passz.
- Kategóriák és szavak szerkesztése, új kategória, törlés (localStorage-ban tárolva)
- Asztali gépen gombok és nyilak (jobb = helyes, bal = passz)
- A passz és a beállítások kikapcsolásának alapértelmezett hangja a Whoosh; a Beállításokban Puki hangra váltható.
- Bekapcsolt hangnál a játék végét jelző hang az idő lejártakor és a „Játék befejezése” gomb megnyomásakor is megszólal.
- A „Játék befejezése” gomb megnyomásakor a megválaszolatlan kártya nem számít bele az összesítésbe.
- A játék végi táblázat az aktuális és az előző három eredményt mutatja; az eredmények a böngészőben maradnak.
- A „Focisták (Aktuális)” kategória tíz játékosának kártyáján a felirat fölött portré is látható. A képek forrásai és licencei a főoldal alján találhatók.
- A „Formula 1 (2026)” kategóriában a [hivatalos 2026-os pilótasorrend](https://www.formula1.com/en/results/2026/drivers) első tíz helyezettjének kártyáján is van portré.

## Futtatás

https://gergelybosze.github.io/headsupgame

A mozgásérzékelőhöz telefonon HTTPS kell (pl. GitHub Pages vagy tunnel); iPhone-on indításkor engedélyt kér.

A JavaScript vagy a CSS frissítésekor az `index.html`-ben a megfelelő hivatkozás `v` paraméterét is frissíteni kell, hogy a böngésző ne a gyorsítótárazott régi fájlt használja.

Verzió: 0.1.0-S-2612231105
