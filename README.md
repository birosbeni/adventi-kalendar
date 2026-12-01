# Adventi Kalendár 🎄

Közös adventi naptár 3 barátnőnek: mindenki kisorsol valakit, és az ő naptárába rak minden napra egy
üzenetet és/vagy képet, a sajátját pedig minden nap kinyithatja.

- **Frontend:** sima HTML/CSS/JS (`index.html`, `style.css`, `app.js`, `api.js`), GitHub Pages-en hostolva.
- **Backend:** Supabase (ingyenes), csak PIN-nel védett függvényeken keresztül érhető el (`supabase.sql`).
  A napok zárolását a szerver ellenőrzi (Budapest idő szerint), így előre belesni sem lehet.

## Beállítás

1. https://supabase.com → ingyenes fiók → **New project** (régió: Frankfurt/EU).
2. A projektben **SQL Editor** → másold be a `supabase.sql` teljes tartalmát → **Run**.
3. **Project Settings → API**: másold ki a *Project URL*-t és a *publishable* (vagy `anon`) kulcsot,
   és írd be a `config.js`-be.
4. Push a GitHubra → Pages bekapcsolva a `main` ágon.

## Kipróbálás helyben (demó mód)

Ha a `config.js` üres, az oldal demó módban fut (minden a böngészőben tárolódik), és a dátum is
állítható, így ki lehet próbálni a december 1–24 közötti napokat:

```bash
python3 -m http.server 8765
```

Majd: http://localhost:8765/?date=2026-12-05

## Tudnivalók

- A Supabase ingyenes projektek 7 nap inaktivitás után szüneteltetődnek – adventben napi használat mellett ez nem gond,
  de ha előtte sokáig senki nem nyúl hozzá, a Supabase felületén egy kattintással újraindítható.
- Jövőre: `supabase.sql`-ben a `_advent_year()` értékét kell átírni.

## Második, független naptár (`ketten/`)

A `ketten/` mappa ugyanazt a kódot használja, de saját `ketten/config.js`-sel és saját Supabase projekttel,
így semmilyen adatuk nem közös. Link: https://birosbeni.github.io/adventi-kalendar/ketten/
Beállítás: új Supabase projekt → SQL Editorban előbb `supabase.sql`, utána `ketten/extra.sql` → URL + publishable key a `ketten/config.js`-be.
Extrák (csak itt, `EXTRAS: true`): válasz/reakció a kinyitott napra, zene (Spotify/YouTube) a napokhoz, „Emlékeink” emlékkönyv nyomtatással.

## Családi naptárak (apa/ és anya/)

Egyirányú naptárak: **Kata tölti**, a család (apa + tesó, ill. anya + tesó) együtt nézi.
Nincs PIN: mindenki a **saját személyes linkjével** lép be (`/apa/#1.kulcs` = Kata, `/apa/#2.kulcs` = család).
A kulcs a link `#` utáni részében van, ezt a böngésző nem küldi el a szervernek; az adatbázisban csak hash-elve tárolódik.
Mindkettő a kétszemélyes Supabase projektet használja, saját táblákkal (`fam_*`), így a többi naptárt nem érinti.

1. A kétszemélyes projekt SQL Editorában futtasd le a `family.sql`-t (a `supabase.sql` után).
2. Utána futtasd le a kulcsokat beállító SQL-t (a helyi, GitHubra fel nem töltött `linkek-PRIVAT.md`-ben van, a linkekkel együtt).
3. A háttérben animált figurák kinézete (haj, kabát, sapka, szakáll, szemüveg) az `apa/config.js` és `anya/config.js` `figures` listájában állítható.

Új link (ha egy kiszivárogna) – a régi azonnal érvényét veszti:

```sql
update public.fam_calendars set viewer_pin_hash = extensions.crypt('ÚJ-HOSSZÚ-VÉLETLEN-KULCS', extensions.gen_salt('bf')) where cal = 'apa';
-- link: https://birosbeni.github.io/adventi-kalendar/apa/#2.ÚJ-HOSSZÚ-VÉLETLEN-KULCS   (Katáé: editor_pin_hash és #1.)
```

Reset (csak az egyik családi naptár tartalma, pl. `apa`; a linkek maradnak):

```sql
delete from public.fam_gifts where cal = 'apa';
delete from public.fam_opens where cal = 'apa';
```
