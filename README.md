<p align="center">
  <img src="web/icon.svg" width="96" height="96" alt="Timmy GUI logo">
</p>

<h1 align="center">Timmy GUI</h1>

<p align="center"><b>Design Roblox GUIs just by talking.</b></p>

<p align="center">
  <a href="https://timmy20191.github.io/timmygui">Website</a> ·
  <a href="../../releases/latest">Download for Windows</a> ·
  <a href="#android">Android</a> ·
  <a href="#set-it-up-yourself">Set it up yourself</a>
</p>

---

Timmy GUI is your own AI designer for Roblox. Tell Timmy what you need in any language, like a shop, an inventory, a main menu or a money tracker. He first shows you three ideas, each with a real preview. Pick the one you like, and Timmy builds the full GUI in the style of the biggest Roblox games: bold fonts, gradients, clear buttons, and a layout that looks great on phone, tablet and PC.

Not quite right? Just say so, or give it a thumbs down, and Timmy makes a new version. He remembers what you like, so every GUI fits your taste better. With the Windows app and the Studio plugin, your GUI lands in Roblox Studio in one click, as real instances you can keep editing. Prefer to paste it yourself? Copy the Luau code, animations included.

<p align="center">
  <img src="docs/screenshot-pc.png" width="72%" alt="Timmy GUI on PC">
  &nbsp;
  <img src="docs/screenshot-phone.png" width="22%" alt="Timmy GUI on a phone">
</p>

> Timmy GUI is for users aged 18 and over.

## Contents

- [Features](#features)
- [How it works](#how-it-works)
- [Project structure](#project-structure)
- [Set it up yourself](#set-it-up-yourself)
- [Using the apps](#using-the-apps)
- [Configuration](#configuration)
- [Costs](#costs)
- [Security and privacy](#security-and-privacy)
- [Troubleshooting](#troubleshooting)
- [Updating](#updating)
- [License](#license)

## Features

**Designing with Timmy**
- Chat with Timmy in any language. He replies in the language you write in, and switches when you do.
- Three ideas with a real preview before Timmy builds anything.
- Live preview on phone (844×390), tablet (1180×820) and PC (1920×1080).
- Thumbs up or down under every GUI. Thumbs down offers quick fixes: other colours, other layout, other font, bigger, or completely different.
- Timmy learns your taste. Corrections and likes are saved as short "lessons" and used in every new design.
- Version history per chat. Flip back to any earlier version.
- Styles: automatic, cartoon simulator, clean and modern, neon sci-fi, fantasy, horror, pastel.
- Models: Fast, Normal and Smart.

**Code and Roblox Studio**
- Luau `LocalScript` generated from every GUI: `UICorner`, `UIStroke`, `UIGradient`, `UITextSizeConstraint`, list and grid layouts, hover and press animations, and an open/close animation.
- GitHub-style code view with line numbers, syntax colours and a copy button. Code themes: GitHub Dark, GitHub Light, One Dark, Monokai.
- One click to Roblox Studio from the Windows app. The GUI arrives in `StarterGui` as real, editable instances. Undo works with Ctrl+Z.

**Files, images and voice**
- Attach images and text files (`.lua`, `.json`, `.rbxmx`, `.txt` and more). Send a screenshot of a GUI and Timmy recreates it.
- Built-in image editor: rotate, flip, crop, draw, brightness, contrast, saturation, undo.
- Voice input where the browser supports it.

**Accounts and app**
- Sign up with email and password, or continue with Google (Gmail) or GitHub.
- Sign-up requires date of birth (18+), accepting the terms of use and confirming you are 18 or older.
- Forgot password via email.
- Chats, versions and lessons are synced across all your devices.
- Daily message limit per plan, enforced on the server.
- Settings: theme (system, light, dark), background, accent colour, chat font and size, code theme, profile photo, language.
- UI in English, Dutch, German, French, Spanish and Russian, picked automatically from your device.
- Separate layouts for desktop and phone, like the Claude and ChatGPT apps.

## How it works

```
 Browser / Windows app / Android app
            │
            │  web/index.html  (the whole app: chat, preview, Luau generator, settings)
            │
            ├──► Supabase Auth ─────── email, Google, GitHub sign-in
            ├──► Supabase Database ─── profiles, chats, usage (row-level security)
            └──► Edge Function "timmy" ─► Anthropic API (Claude)
                      │
                      └── checks the daily limit, then streams Timmy's answer back

 Windows app ──► local bridge on 127.0.0.1:34999 ◄── Roblox Studio plugin (polls every second)
```

1. You type a message. The app builds the instructions for Timmy: your message, the conversation so far, the GUI on screen, your style and the lessons he has learned.
2. The app sends it to the `timmy` edge function. The function checks who you are, counts the message against your daily limit and forwards it to the AI.
3. Timmy answers with JSON: a short reply, optional ideas with previews, an optional lesson, and optionally a full GUI "spec": a tree of Roblox UI nodes.
4. The app renders the spec as a live preview and turns it into Luau code. Nothing about the GUI needs the server after that.
5. In the Windows app, **Send to Studio** puts the spec on a small local server. The Studio plugin picks it up and builds the GUI in `StarterGui`.

## Project structure

```
timmygui/
├── web/                       The website (also the Android app)
│   ├── index.html             The complete app
│   ├── config.js              Your settings: Supabase URL and key, site URL, limits, download links
│   ├── manifest.webmanifest   Makes the site installable as an app
│   ├── sw.js                  Service worker (installable, opens fast)
│   ├── icon.svg, icon-*.png   Logo and app icons
│   ├── robots.txt, sitemap.xml  For Google
├── supabase/
│   ├── migrations/001_timmy.sql      Tables, security rules, 18+ check, daily limit
│   └── functions/timmy/index.ts      Server: AI, daily limit, delete account
├── desktop/                   The Windows app (Electron)
│   ├── main.js                Window, Studio bridge, plugin installer, sign-in links
│   ├── preload.js             What the website may use from the app
│   ├── config.json            Which website the app opens
│   └── package.json           App name, icon and installer settings
├── .github/workflows/windows-app.yml   Builds the Windows installer automatically
├── docs/                      Screenshots for this README
├── LEESMIJ.md                 Setup guide in Dutch
└── LICENSE
```

**Built with:** plain HTML, CSS and JavaScript (no build step), [Supabase](https://supabase.com) (auth, Postgres, edge functions), the [Anthropic API](https://docs.anthropic.com), [Electron](https://www.electronjs.org) and [electron-builder](https://www.electron.build), hosted on GitHub Pages.

## Set it up yourself

You need free accounts at GitHub, Supabase and Google Cloud, plus some credit at Anthropic for the AI. Plan for about an hour, on a computer.

### 1. Put the code on GitHub

1. Create an account at [github.com](https://github.com).
2. Click **+** › **New repository**. Name it `timmygui`, choose **Public** and click **Create repository**.
3. Click **uploading an existing file** and drag in everything from this folder, including the `.github` folder. On Windows, turn on **View › Hidden items** if you can't see it.
4. Click **Commit changes**.

### 2. Create the database (Supabase)

1. Create an account at [supabase.com](https://supabase.com) and click **New project**. Pick a name, a strong database password and the region closest to you.
2. Open **SQL Editor** › **New query**, paste all of `supabase/migrations/001_timmy.sql` and click **Run**.
3. Open **Project Settings › API** and copy the **Project URL** and the **anon public key**.

### 3. Fill in `web/config.js`

On GitHub, open `web/config.js`, click the pencil and fill in `supabaseUrl` and `supabaseAnonKey`. Click **Commit changes**. You'll fill in `siteUrl` and `windowsDownload` later.

> The anon key is meant to be public. Never share the **service_role** key or your AI key.

### 4. Set up the AI (Anthropic)

1. Create an account at [console.anthropic.com](https://console.anthropic.com).
2. Add credit under **Billing**.
3. **Set a monthly spend limit** under **Limits**, so you never pay more than you want.
4. Create a key under **API Keys** and copy it.

### 5. Deploy the server (Supabase Edge Function)

1. In Supabase, go to **Edge Functions** › **Deploy a new function** › **Via Editor**.
2. Name it exactly `timmy`, paste all of `supabase/functions/timmy/index.ts` and click **Deploy**.
3. Under **Edge Functions › Secrets**, add:

| Secret | Value |
|---|---|
| `ANTHROPIC_API_KEY` | your key from step 4 |
| `FREE_DAILY_BUDGET` | daily AI spend in dollars that equals 100% for a free user, e.g. `0.10` |
| `OWNER_EMAILS` | your email(s); owner has no limit |

`SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are provided automatically.

### 6. Put the website online (GitHub Pages)

1. On GitHub, open your `timmygui` repo › **Settings** › **Pages** and set **Source** to **GitHub Actions**.
2. Go to **Actions** › **Website (GitHub Pages)** › **Run workflow**. About a minute later the site is live at `https://timmy20191.github.io/timmygui`.
3. Replace `timmy20191` with your GitHub username in `web/config.js` (`siteUrl`), `web/robots.txt`, `web/sitemap.xml` and `desktop/config.json`.
4. Every change inside `web/` is published again automatically. A custom domain can be added later under Settings › Pages.

### Plans, models and invite keys

- Plans: everyone gets **100% per day**; bigger questions use more. **Free** ($0.10/day of AI), **Pro** 2.5×, **Super** 6× (includes Timmy Ultra), **Black** 20× (invite only).
- Models: **Timmy Flash** (fast), **Timmy Core** (default), **Timmy Ultra** (smartest; Super and Black only, enforced on the server).
- Set the `OWNER_EMAILS` secret to your own email to become **Owner**: no limit, all models, and a **Create key** button in Settings › Plans.
- Or create a Black invite key in the Supabase SQL Editor: `select public.make_invite_key('for Sam');`. Each key works once and is stored only as a hash.

### 7. Turn on sign-in

**Supabase › Authentication › URL Configuration**
- **Site URL:** your address, e.g. `https://timmy20191.github.io/timmygui`
- **Redirect URLs:** add `https://timmy20191.github.io/timmygui`, `https://timmy20191.github.io/timmygui/**` and `timmygui://auth` (for the Windows app)

**Google (Gmail)**
1. In [Google Cloud Console](https://console.cloud.google.com), create a project called `Timmy GUI`.
2. **APIs & Services › OAuth consent screen**: choose **External**, enter the app name and your email, save. Click **Publish app**, otherwise only you can sign in.
3. **Credentials › Create credentials › OAuth client ID** › **Web application**.
4. Under **Authorized redirect URIs**, add `https://YOUR-PROJECT.supabase.co/auth/v1/callback`.
5. Paste the **Client ID** and **Client secret** in Supabase under **Authentication › Sign In / Providers › Google** and enable it.

**GitHub (optional)**
1. On GitHub: **Settings › Developer settings › OAuth Apps › New OAuth App**. Homepage URL: your site. Callback URL: the same `…supabase.co/auth/v1/callback`.
2. Paste the Client ID and secret in Supabase under **Providers › GitHub**.
3. Not using GitHub sign-in? Set `github: false` in `web/config.js`.

### 8. Build the Windows app

1. Check that `desktop/config.json` contains your website address.
2. On GitHub, go to **Releases › Draft a new release**, type the tag `v1.0.0` and click **Publish release**.
3. After about ten minutes, `Timmy-GUI-Setup-1.0.0.exe` is attached to the release. Follow along under **Actions**.
4. Set `windowsDownload` in `web/config.js` to `https://github.com/YOUR-NAME/timmygui/releases/latest`.

You can also run the build without a release: **Actions › Windows-app bouwen › Run workflow**. The installer then appears as a download at the bottom of the run.

### 9. Get found on Google

1. Go to [Google Search Console](https://search.google.com/search-console) › **Add property** › **URL prefix** and enter your address.
2. Choose **HTML tag**, paste the tag in `web/index.html` directly below the `<title>` line and click **Verify**.
3. Under **Sitemaps**, submit `sitemap.xml`.

It usually takes a few days to a few weeks before your site shows up for "Timmy GUI".

## Using the apps

### Windows

1. Download `Timmy-GUI-Setup-x.x.x.exe` from [Releases](../../releases/latest) and run it.
2. Windows may say **"Windows protected your PC"**. Click **More info › Run anyway**. This appears because the app isn't signed with a paid certificate.
3. Sign in. Google and GitHub sign-in open in your browser and bring you back to the app automatically.
4. Go to **Settings › Roblox Studio › Install plugin**, then restart Roblox Studio.
5. The first time, Studio asks whether the plugin may make HTTP requests to `localhost`. Click **Allow**.
6. When the dot turns green, every new GUI can go straight to Studio. Use **To Studio** in the GUI panel, or turn on automatic sending in settings.

The plugin adds a **Timmy GUI** button to Studio's toolbar to switch the connection on or off. Messages appear in Studio's Output window.

### Android

- **Free:** open the website in Chrome on your phone, tap **⋮ › Install app**. Timmy GUI then appears among your apps.
- **As an .apk file:** go to [pwabuilder.com](https://www.pwabuilder.com), enter your website address and choose **Package for stores › Android**. Attach the .apk to a GitHub release and put its link in `androidApk` in `web/config.js`.

### Without an app

Open the website, design your GUI, open the **Code** tab and copy the Luau. In Studio, add a `LocalScript` under **StarterPlayer › StarterPlayerScripts**, paste the code and press **Play**.

## Configuration

**`web/config.js`**

| Setting | What it does |
|---|---|
| `supabaseUrl` | Your Supabase Project URL |
| `supabaseAnonKey` | Your Supabase anon public key |
| `siteUrl` | Your website address. Used for email and sign-in links |
| `windowsDownload` | Link behind the "Windows app" button |
| `androidApk` | Optional link to an Android .apk |
| `github` | `false` hides the GitHub sign-in button |

**Edge function secrets:** `ANTHROPIC_API_KEY`, `FREE_DAILY_BUDGET` and `OWNER_EMAILS`. Usage is shown as a daily percentage: every request costs what it really costs (input and output tokens), so bigger questions use more. Plan budgets (Pro 2.5×, Super 6×, Black 20× of Free) and the model mapping are set at the top of `supabase/functions/timmy/index.ts`.

**`desktop/config.json`:** `appUrl` is the website the Windows app opens.

**Changing someone's plan:** in Supabase, open **Table Editor › profiles** and change `plan` to `free`, `plus` or `pro`. Users can't change this themselves.

## Costs

| Part | Cost |
|---|---|
| GitHub, GitHub Pages, Supabase, Google sign-in | Free on their free plans |
| Custom domain (optional) | About €10–15 a year |
| AI (Anthropic) | Paid per message, so more users means more messages |

Keep costs under control with the monthly spend limit at Anthropic, a lower `FREE_DAILY_BUDGET`, and **Timmy Flash**, which is the cheapest.

## Security and privacy

- **Row-level security:** every user can only read and change their own profile, chats and usage.
- **Plans:** users can't change their own `plan` column.
- **18+:** the database refuses birth dates under 18, both at sign-up and when finishing a Google or GitHub profile.
- **Daily limit:** counted on the server, so it can't be bypassed from the browser.
- **Secrets:** the AI key and the service role key only live in Supabase secrets. They are never in the website code.
- **Account deletion:** users can delete their account in **Settings › Account**. This removes their profile, chats and usage.
- **Windows app:** it only loads your own website. Other links open in your browser. The Studio bridge only listens on `127.0.0.1` and `::1`, so other computers can't reach it.
- **Terms of use:** built into the app and accepted at sign-up. Have them checked before you rely on them legally.

## Troubleshooting

| Problem | Fix |
|---|---|
| "This website isn't connected to the database yet" | Fill in `supabaseUrl` and `supabaseAnonKey` in `web/config.js` |
| Google sign-in shows an error | Check the redirect URI in Google Cloud and the Redirect URLs in Supabase (step 7). Make sure the consent screen is published |
| No confirmation email arrives | Check spam. Supabase's built-in email is limited to a few emails per hour; for more, add your own SMTP under **Authentication › Emails** |
| Timmy doesn't answer | Check that the function is called exactly `timmy`, that `ANTHROPIC_API_KEY` is set and that you have credit. See **Edge Functions › timmy › Logs** |
| "You've used your messages for today" | The daily limit was reached. It resets at midnight (UTC) |
| Studio doesn't connect | Restart Studio after installing the plugin, click **Allow** for HTTP, make sure the Windows app is open and the **Timmy GUI** toolbar button is on |
| "Port 34999 is already in use" | The app is open twice. Close all copies and open it once |
| The Windows build fails on GitHub | Open **Actions**, click the failed run and read the red step |

## Updating

- **Website:** change anything in `web/` on GitHub. GitHub Pages puts it online automatically within a minute.
- **Server:** paste the new `index.ts` in the Supabase editor and click **Deploy**.
- **Database:** run new SQL in the SQL Editor.
- **Windows app:** change `desktop/`, raise `version` in `desktop/package.json` and publish a new release (`v1.0.1`). Most changes are in the website, and the app picks those up automatically without a new release.

## License

Copyright © 2026 timmygui20191. All rights reserved. See [LICENSE](LICENSE).

Roblox and Roblox Studio are trademarks of Roblox Corporation. Timmy GUI is not affiliated with or endorsed by Roblox.
