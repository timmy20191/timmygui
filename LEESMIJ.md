# Timmy GUI – zo zet je je eigen website en apps online

Alles in deze map is van jou. Je hebt alleen gratis accounts nodig, plus tegoed voor de AI.

**Wat er in de map zit**

| Map | Wat het is |
|---|---|
| `web/` | De website (ook de Android-app) |
| `supabase/` | De database en de server (accounts, chats, limiet, AI) |
| `desktop/` | De Windows-app |
| `.github/` | Bouwt de Windows-app automatisch voor je |

Trek er ongeveer een uur voor uit. Doe de stappen op een computer, niet op je telefoon.

---

## Stap 1 – Zet de code op GitHub

1. Maak een gratis account op **github.com**.
2. Klik rechtsboven op **+** › **New repository**. Noem hem `timmygui` en kies **Public**. Klik op **Create repository**.
3. Klik op **uploading an existing file** en sleep **alles uit deze map** erin, ook de map `.github`. Is die map verborgen? Zet dan in Windows Verkenner **Beeld › Verborgen items** aan.
4. Klik op **Commit changes**.

## Stap 2 – Maak de database (Supabase)

1. Maak een gratis account op **supabase.com** en klik op **New project**. Kies een naam (`timmygui`), een sterk databasewachtwoord en de regio **West EU**.
2. Ga links naar **SQL Editor** › **New query**. Plak de hele inhoud van `supabase/migrations/001_timmy.sql` en klik op **Run**.
3. Ga naar **Project Settings › API** en kopieer twee dingen: de **Project URL** en de **anon public key**.

## Stap 3 – Vul `web/config.js` in

Open op GitHub het bestand `web/config.js`, klik op het potloodje en vul in:

- `supabaseUrl`: de Project URL uit stap 2
- `supabaseAnonKey`: de anon public key uit stap 2

`siteUrl` en `windowsDownload` vul je later in. Klik op **Commit changes**.

> De anon key mag openbaar zijn. Deel nooit de **service_role**-sleutel of je AI-sleutel.

## Stap 4 – Regel de AI (Anthropic)

1. Maak een account op **console.anthropic.com**.
2. Ga naar **Billing** en zet er tegoed op, bijvoorbeeld $5.
3. **Stel een maximum in** bij **Limits** (Monthly spend limit), bijvoorbeeld $10. Dan betaal je nooit meer dan dat.
4. Ga naar **API Keys** › **Create Key** en kopieer de sleutel.

## Stap 5 – Zet de server online (Supabase Edge Function)

1. Ga in Supabase links naar **Edge Functions** › **Deploy a new function** › **Via Editor**.
2. Noem hem precies `timmy`. Plak de hele inhoud van `supabase/functions/timmy/index.ts` en klik op **Deploy**.
3. Ga naar **Edge Functions › Secrets** en voeg toe:
   - `ANTHROPIC_API_KEY` = je sleutel uit stap 4
   - `FREE_DAILY_BUDGET` = `0.10` (hoeveel AI-kosten in dollars één gratis gebruiker per dag mag maken; dat is hun 100%)
   - `OWNER_EMAILS` = het e-mailadres van jouw eigen account. Dan ben jij **Eigenaar**: geen limiet, alle modellen, en je kunt Black-sleutels maken in de app (Instellingen › Abonnementen). Bevestig dat e-mailadres wel eerst.

## Stap 6 – Zet de website online (GitHub Pages, gratis)

1. Ga op GitHub naar je repo `timmygui` › **Settings** › **Pages**.
2. Zet **Source** op **GitHub Actions**.
3. Ga naar het tabblad **Actions**, kies **Website (GitHub Pages)** en klik op **Run workflow**. Na een minuut staat je site op **https://timmy20191.github.io/timmygui** (timmy20191 = je GitHub-naam).
4. Vervang overal `timmy20191` door je GitHub-naam: in `web/config.js` (`siteUrl`), `web/robots.txt`, `web/sitemap.xml` en `desktop/config.json`.
5. Elke keer dat je iets in de map `web` verandert, zet GitHub de site vanzelf opnieuw online.

Later een eigen domein (bijv. timmygui.com)? Dat kan dan bij Settings › Pages › Custom domain. Nu niet nodig.

## Stap 7 – Laat inloggen werken

**In Supabase, bij Authentication › URL Configuration:**

- **Site URL**: je adres, bijv. `https://timmy20191.github.io/timmygui`
- **Redirect URLs**, voeg er drie toe:
  - `https://timmy20191.github.io/timmygui`
  - `https://timmy20191.github.io/timmygui/**`
  - `timmygui://auth` (voor de Windows-app)

**Inloggen met Google (Gmail):**

1. Ga naar **console.cloud.google.com** en maak een nieuw project: `Timmy GUI`.
2. Ga naar **APIs & Services › OAuth consent screen**. Kies **External**, vul de appnaam `Timmy GUI` en je e-mailadres in en sla op. Klik daarna op **Publish app**, anders kan alleen jij inloggen.
3. Ga naar **Credentials › Create credentials › OAuth client ID** en kies **Web application**.
4. Zet bij **Authorized redirect URIs**: `https://JOUW-PROJECT.supabase.co/auth/v1/callback`. Gebruik je eigen Project URL met `/auth/v1/callback` erachter.
5. Kopieer de **Client ID** en het **Client secret**. Plak ze in Supabase bij **Authentication › Sign In / Providers › Google** en zet Google aan.

**Inloggen met GitHub (optioneel):**

1. Ga op GitHub naar **Settings › Developer settings › OAuth Apps › New OAuth App**.
2. Homepage URL: je website. Callback URL: dezelfde `…supabase.co/auth/v1/callback`.
3. Plak de Client ID en het secret in Supabase bij **Providers › GitHub**.

Gebruik je GitHub niet, zet dan `github: false` in `web/config.js`.

## Stap 8 – De apps

**Windows-app:**

1. Controleer dat in `desktop/config.json` jouw website-adres staat.
2. Ga op GitHub naar **Releases › Draft a new release**. Typ bij **tag** `v1.0.0` en klik op **Publish release**.
3. Na ongeveer 10 minuten staat er een `Timmy-GUI-Setup-1.0.0.exe` bij de release. Je kunt het volgen bij **Actions**.
4. Zet in `web/config.js` bij `windowsDownload`: `https://github.com/timmy20191/timmygui/releases/latest`.

Bij de eerste installatie zegt Windows misschien **"Windows heeft uw pc beschermd"**. Klik op **Meer info › Toch uitvoeren**. Dat komt doordat de app (nog) niet betaald ondertekend is. In de app ga je naar **Instellingen › Roblox Studio › Plugin installeren**, en daarna herstart je Roblox Studio.

**Android-app:**

- Gratis: open je website in Chrome op een Android-telefoon, tik op **⋮ › App installeren**. Dat is ook wat de knop "Android-app" uitlegt.
- Een echt .apk-bestand: ga naar **pwabuilder.com**, vul je website-adres in en kies **Package for stores › Android**. Zet het .apk bij je GitHub-release en vul de link in bij `androidApk` in `web/config.js`.

## Stap 9 – Vindbaar in Google

1. Ga naar **search.google.com/search-console** › **Property toevoegen** › **URL-voorvoegsel** en vul je adres in.
2. Kies **HTML-tag**. Plak die tag in `web/index.html`, direct onder de regel met `<title>`. Klik daarna op **Verifiëren**.
3. Ga naar **Sitemaps** en vul `sitemap.xml` in.

Na een paar dagen tot weken verschijnt je site als mensen "Timmy GUI" zoeken.

---

## Wat het kost

- **GitHub, Vercel, Supabase en Google:** gratis
- **AI:** per bericht. Je betaalt nooit meer dan het maximum uit stap 4. Meer gebruikers betekent meer berichten. Zet `FREE_DAILY_BUDGET` lager als het te duur wordt.

## Iets aanpassen

Wijzig je iets in `web/`, dan zet Vercel het automatisch online. Wijzig je iets in `desktop/`, maak dan een nieuwe release met een hoger nummer (`v1.0.1`).


## Extra – Abonnementen en uitnodigingssleutels

- Iedereen heeft elke dag **100%**. Hoe groter de vraag, hoe meer procent hij kost. **Gratis** = $0,10 per dag aan AI, **Pro** = 2,5×, **Super** = 6× (met Timmy Ultra), **Black** = 20× (alleen op uitnodiging). Eigenaar = geen limiet. De bedragen staan bovenin `supabase/functions/timmy/index.ts`.
- Modellen: **Timmy Flash** (snel), **Timmy Core** (normaal) en **Timmy Ultra** (slimst, alleen Super en Black).
- Betalen werkt nog niet. Iemand Pro of Super geven: Supabase › SQL Editor:
  `update public.profiles set plan = 'pro' where id = (select id from auth.users where email = 'iemand@gmail.com');`
- **Black-sleutel maken**: als Eigenaar in de app bij Instellingen › Abonnementen › **Maak sleutel**. Of in Supabase › SQL Editor › `select public.make_invite_key('voor Sam');` Je krijgt een sleutel als `TG-1A2B3C4D-5E6F7A8B`. Geef die aan iemand; die vult hem in bij Instellingen › Abonnementen. Elke sleutel werkt maar één keer.
