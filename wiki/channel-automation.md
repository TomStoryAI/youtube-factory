---
type: Research
title: "Kanal-Automatisierung: YouTube, Instagram & TikTok"
description: Was sich bei Kanal-/Konto-Anlage automatisieren lässt und was nicht; Human-in-the-loop-Architektur, Limits und Policies (Stand 2026-12-19).
status: draft
---

# Kanal-Automatisierung: YouTube, Instagram & TikTok

**Research Report für Wissens-Walter und weitere Test-Channels**
Stand: 2026-12-19 · Read-only-Recherche (keine Konten erstellt, nichts gepostet, nichts in `pumper-papst` geändert)

> **Kurz und ehrlich:** Vollautomatisch neue Kanäle/Profile anlegen ist auf allen drei Plattformen **nicht erlaubt und praktisch nicht sicher machbar**. Der ToS-konforme Weg ist **Human-in-the-loop**: Der Mensch legt jedes Konto/jeden Kanal **einmal** von Hand an und loggt sich einmal in ein dafür vorgesehenes Chrome-Profil ein. Alles danach (Profil ausfüllen, Branding, Uploads, Wiederholung) lässt sich mit der bestehenden CDP-Automation erledigen. Details, Grenzen und eine konkrete Architektur unten.

---

## Regel: Der Name muss frei sein

Vorgabe des Menschen vom 2026-12-23, nachdem Render Bots als @renderbots3d angelegt
wurde (noch am selben Tag in Clanker Studio, @clankerstudio, umbenannt):

- **Zuerst prüfen, dann vorschlagen.** Nur Namen nennen, deren Handle exakt so frei ist.
- **Nichts anhängen.** Keine Zahlen, kein „3d“, kein „lab“, nur um einen vergebenen Namen zu retten.
- **Vergeben heißt stoppen.** Auch mitten in der Anlage: nicht ausweichen, sondern dem Menschen drei
  andere freie Namen zeigen und auf die Antwort warten.
- **Befehl:** `npm run channel:handle -- name1 name2 name3`. Er tippt die Handles in das Formular von
  YouTube und bricht dann ab; es wird nichts angelegt.
- **Eine fehlende Seite beweist nichts.** `youtube.com/@renderbots` zeigte 404, das Formular lehnte
  den Handle trotzdem ab.
- Instagram und TikTok im Anmeldeformular mitprüfen, bevor der Name feststeht.

## 1. Executive Summary – geht das automatisch?

| Plattform | Konto/Kanal vollautomatisch anlegen? | Offizielle API für Konto-/Kanal-Erstellung? | Halbautomatisch (UI-Automation via CDP) | Was zwingend ein Mensch tun muss | Ban-Risiko bei Automatisierung |
|---|---|---|---|---|---|
| **YouTube** | **Nein** (kein API-Weg; UI/WebView-Flow; Captcha-/Telefon-Gates) | **Nein.** Data API `channels` hat nur `list` und `update`; offizieller „Create channel“-Flow ist ein WebView (`youtube.com/create_channel`) | **Teilweise ja:** Brand-Channel-Wizard im Browser ansteuern (Name/Handle/Avatar) – aber fragil und gegen die Bot-Erkennung | Kanal anlegen + „Create channel“ bestätigen, reCAPTCHA/„Confirm you're not a robot“, Telefon-Verifizierung (SMS), Advanced-Features-Check | Hoch für das **gesamte Google-Konto** (alle Brand-Channels hängen daran) |
| **Instagram** | **Nein** (ToS verbietet es explizit) | **Nein.** Graph/Content-Publishing-API setzt existierende Professional-Accounts voraus | **Nein für Signup.** Nur danach (Profil-Befüllung, Upload) | Konto anlegen (E-Mail/Telefon + Code), Captcha/Risiko-Checks, 2FA, Erst-Login im Channel-Profil | Sehr hoch („automated way“ = ToS §4.2; sofortige Sperren möglich) |
| **TikTok** | **Nein** (Captcha + SMS + ToS) | **Nein.** Content Posting API nur für existierende Accounts; un-auditiert nur privat; Audit schließt eigene Upload-Tools aus | **Nein für Signup.** Danach Upload via TikTok Studio Web (funktioniert bereits) | Konto anlegen (`tiktok.com/signup`, E-Mail + Code, ggf. Telefon), Captcha, Erst-Login (QR) im Channel-Profil | Sehr hoch („strictly prohibit automation tools, scripts“) |

**Konsequenz für das Studio:**
- **YouTube ist der einfachste Kanal für „viele Test-Channels“:** Ein Google-Konto kann bis zu **100 Channels** verwalten (offiziell), jeder zusätzliche Channel ist ein **Brand Account**. Kein neues Google-Konto nötig. Engpass ist die **Telefon-Verifizierung: 1 Nummer = max. 2 Channels pro Jahr**.
- **Instagram und TikTok brauchen je Channel ein eigenes Konto** mit eigener E-Mail (TikTok: 1 E-Mail = 1 Konto, 1 Telefonnummer = 1 Konto) und damit je Channel einen **eigenen Chrome-Profilordner**.
- **Nicht automatisieren:** Konto-Erstellung, Captcha-Lösen, SMS-Aktivierungsdienste, gekaufte Konten, Anti-Detect-Browser/Fingerprint-Spoofing. Das ist ToS-Verstoß und gefährdet die bestehenden Kanäle (Pumper Papst, Tom Story) mit.

---

## 2. YouTube

### 2.1 Offizielle Fakten (verifiziert)

| Thema | Fakt | Quelle |
|---|---|---|
| API | Die YouTube Data API v3 hat auf `channels` nur `list` und `update` – **kein `insert`/`create`**. | <https://developers.google.com/youtube/v3/docs/channels> |
| „Create channel“-Flow | Google beschreibt für Apps nur einen **WebView-Flow**: bei `youtubeSignupRequired` `https://m.youtube.com/create_channel?chromeless=1&next=/channel_creation_done` laden, auf `channel_creation_done` warten. Kein API-Methodenaufruf. | <https://developers.google.com/youtube/create-channel> |
| Channels pro Google-Konto | „You can manage up to 100 channels from one Google Account.“ Auf YouTube ist immer nur ein Channel gleichzeitig aktiv. | <https://support.google.com/youtube/answer/3046356> |
| Brand Account | Jeder weitere Channel = eigener **Brand Account** (mehrere Owner/Manager möglich). Ein Brand Account kann nur **einen** Channel haben. Anlage über YouTube-Einstellungen → „Add or manage channel(s)“ → „Create a channel“ → Avatar, Name, Handle. | <https://support.google.com/youtube/answer/1646861> |
| Telefon-Verifizierung | Eine Telefonnummer kann mit **max. 2 Channels pro Jahr** verknüpft werden. Verifizierung schaltet „intermediate features“ frei: Videos > 15 Min., **Custom Thumbnails**, Live-Streams, Copyright-Einspruch. | <https://support.google.com/youtube/answer/171664> · <https://support.google.com/youtube/answer/9891124> |
| Advanced Features | Brauchen Telefon-Verifizierung **plus** Channel-History **oder** ID-/Video-Verifizierung. „If you've already verified 2 channels with 1 phone number, you must verify a different phone number.“ Advanced Features sind u. a. Voraussetzung für die YPP-Bewerbung. | <https://support.google.com/youtube/answer/9891124> |
| YPP (aktuell) | 1.000 Abos + 4.000 qualifizierte Watch-Hours/12 Monate **oder** 10 Mio. qualifizierte Shorts-Views/90 Tage; dazu: 2FA, Advanced Features, AdSense for YouTube, Land, keine Strikes. Prüfung ~1 Monat. | <https://support.google.com/youtube/answer/72851> |
| YPP ab 01.02.2027 | Für **neue** Bewerber: 1.000 Abos + **8.000** Watch-Hours/365 Tage **oder 20 Mio.** Shorts-Views/90 Tage. Expanded YPP (Fan Funding/Shopping: 500 Abos + 3.000 h bzw. 3 Mio. Shorts-Views) bleibt laut Berichterstattung unverändert. Bestehende Partner sind nicht betroffen. | <https://ppc.land/new-youtube-creators-face-8-000-hour-bar-for-ad-revenue-from-february-2027/> (Zeitkritisch – vor Umsetzung offizielle Hilfe prüfen) |
| AdSense | Ein AdSense-for-YouTube-Konto kann für **mehrere Channels** Einnahmen empfangen („If you have multiple YouTube channels, you can use the same AdSense for YouTube account…“); jeder Channel muss aber selbst YPP-Mitglied werden. Nur ein AdSense-Konto pro Zahlungsempfänger. | <https://support.google.com/youtube/answer/9914702> |

### 2.2 Kann die bestehende CDP-Automation den „Create Channel“-Flow fahren?

**Technisch teilweise ja, praktisch nicht empfehlenswert:**

- Der Flow liegt komplett im Web (`youtube.com/channel_switcher`, `studio.youtube.com`, `accounts.google.com`). Mit Playwright über CDP (wie `tools/youtube-upload/upload.mjs`) ließen sich Klicks auf „Create a channel“, das Eintragen von Name/Handle und das Hochladen von Avatar/Banner grundsätzlich scripten.
- **Friction Points:**
  - **Google-Account-Chooser / Brand-Account-Auswahl** (mehrere Identitäten im selben Browser) – Machbarkeit hängt von der Session ab.
  - **Bot-Erkennung:** reCAPTCHA, „Confirm you're not a robot“, inzwischen teils **QR-Code-Verifizierung** statt klassischem Captcha; Google zeigt das besonders bei neuem Konto, neuem Gerät/Netz, schnellen Wiederholungen oder VPN/Proxy.
  - **Telefon-Verifizierung** (SMS/Anruf): 1 Nummer = 2 Channels/Jahr. Bei mehreren Channels schnell „This phone number has been used too many times“.
  - **Rate-Limits / „unusual traffic“** bei mehreren Channel-Anlagen kurz hintereinander.
  - **Widgets/Shadow-DOM** ändern sich; Selektoren brechen schnell.
  - **Kontorisiko:** Automatisierte Anlage läuft gegen die Bot-Erkennung; eine Sperre trifft das **gesamte Google-Konto** und damit alle Brand-Channels (Pumper Papst, Tom Story, Wissens-Walter …).
- **Empfehlung:** Die 2–3 Minuten Channel-Anlage macht der Mensch (inkl. Captcha/Telefon/Confirm). Automatisiert wird danach: Profil-/Branding-Felder, Upload-Defaults, erste Uploads.

### 2.3 Gibt es offizielle/inoffizielle Brand-Account-APIs?

- **Offiziell: nein.** Kein `channels.insert`, keine Brand-Account-API. `onBehalfOfContentOwner` ist nur für YouTube-Content-Partner (MCNs) und nicht für normale Entwickler.
- **Inoffiziell:** keine stabile, dokumentierte Route (die Community nennt nur den WebView-/Web-Flow). Interne `youtubei`-Endpunkte sind undokumentiert, wechseln und sind kein Fundament für einen Produktions-Workflow.
- **Brand-Account + OAuth:** Für API-Zugriffe auf einen Brand Account muss der OAuth-Flow den Brand Account im Account-Chooser auswählen; Rolle/Permissions-Modell kann den API-Zugriff einschränken. Für unser Setup irrelevant, weil Uploads ohnehin über Studio Web laufen.

### 2.4 Uploads (bekannter Stand)

- `videos.insert` über die Data API bleibt durch das Audit-Thema blockiert (un-auditierte Projekte → Uploads privat). Der bestehende Weg über **YouTube Studio Web mit `channelId` in der URL** funktioniert.
- Wichtig für Multi-Channel: `tools/youtube-upload/upload.mjs` liest `channelId` bereits aus `upload.json` (`meta.channelId`) oder `content/promo/config.json` (`ownChannelId`) und prüft nach dem Laden der Studio-URL, ob der Redirect zum richtigen Channel führt. Für Wissens-Walter reicht also theoretisch ein neuer Brand-Channel + eine neue `channelId` – **kein neues Google-Konto, kein neues Chrome-Profil**.
- 2FA auf dem Google-Konto ist für YPP Pflicht und sollte ohnehin aktiv sein.

### 2.5 ToS-Lage

- **YouTube ToS** („Permissions and Restrictions“): Zugriff „using any automated means (such as robots, botnets or scrapers)“ ist untersagt, außer (a) öffentliche Suchmaschinen laut robots.txt, (b) vorherige schriftliche Erlaubnis von YouTube, (c) gesetzlich erlaubt. Außerdem: Sicherheitsfunktionen nicht umgehen; keinen anderen Channel nutzen, um Einschränkungen zu umgehen. Ein expliziter Satz „keine automatische Kanal-Erstellung“ steht nicht darin, die Klauseln decken es aber im Kern ab. (Deutsche Fassung Stand 05.01.2022; die englische Fassung wird von Trackern mit 15.12.2023 geführt – Kernklausel unverändert.) Quelle: <https://www.youtube.com/t/terms>
- **Google ToS** (gültig ab 30.07.2026): „Don't abuse our services“ – u. a. verboten: „creating fake accounts or content“, „spamming, hacking, or bypassing our systems or protective measures“, „using automated means to access content … in violation of the machine-readable instructions“. Quelle: <https://policies.google.com/terms>
- **Gmail-Programmrichtlinien:** untersagen Missbrauch/Circumvention („Creating or using multiple accounts … intended to engage in a behavior that was previously prohibited“) und automatisiertes Gmail-Interface zu Täuschungszwecken. Ältere Fassungen/Suchergebnisse nennen zusätzlich explizit „not allowed to create Gmail accounts by automated means“ – die aktuelle Seite (Stand Abruf) enthält den Satz nicht mehr wörtlich. Quelle: <https://support.google.com/mail/answer/16734397>
- **Fazit:** Konto-/Kanal-Erstellung per Skript ist gegen die ToS und wird von Google technisch (Captcha/Telefon) geblockt. Menschliche Anlage + UI-Automation für die Pflege ist der tragfähige Weg.

---

## 3. Instagram

### 3.1 Erstellungs-Flow und Grenzen

- **Anlage:** In der App oder im Web mit **E-Mail oder Telefonnummer + Bestätigungscode**; danach Username/Passwort. In der App: Profil → „Add account“ → „Create new account“; im Web: Signup-Seite. Ein Profil kann später auf Creator/Business umgestellt werden (nötig für die Graph-API).
- **Offizielle Limits (Help Center, Seiten sind JS-gerendert; Zahlen aus Help-Center-Snippets/Meta-Policy-Reports):**
  - **Bis zu 10 Accounts gleichzeitig eingeloggt** („you can have up to 10 accounts logged in at one time“) – Help Center „Add and switch between multiple Instagram accounts“: <https://help.instagram.com/1682672155283228> · <https://help.instagram.com/1696686240613595>. Die oft zitierten „5 Accounts“ sind veraltet (5 gilt nur noch für die E-Mail-Verknüpfung).
  - **Eine E-Mail-Adresse kann mit bis zu 5 Instagram-Accounts verknüpft sein** (Help Center „What to do if your login info is already used on another Instagram account“: <https://help.instagram.com/820908501364727>). Beim Signup mit derselben E-Mail ist aber praktisch Schluss – für neue Accounts ist eine **frische E-Mail** der sichere Weg.
  - **Meta Accounts Center:** bis zu **25 Accounts** (1 Facebook + bis zu 24 Instagram bzw. 25 Instagram) pro Accounts Center: <https://www.meta.com/en-gb/help/quest/553151146004188/>.
- **Kein offiziell dokumentiertes Limit für die Gesamtzahl der Accounts**, aber starke Risiko-Erkennung.
- **Risiko-Trigger (inoffiziell, aus Practitioner-Berichten – Zahlen sind nicht von Meta bestätigt):** mehrere Signups pro Gerät/IP in kurzer Zeit → „Too many accounts created from this device“, Cooldown 24–72 h; VoIP-/Wegwerfnummern und Disposable-E-Mail-Domains werden häufiger abgelehnt; neue Accounts werden teils sofort gesperrt; identische Profildaten über mehrere Accounts sind auffällig.

### 3.2 APIs

- **Keine API zur Konto-Erstellung.** Die Instagram Platform API arbeitet ausschließlich auf **existierenden Professional Accounts (Business/Creator)**; Personal Accounts werden nicht unterstützt.
- **Drei Login-Setups (Meta-Doku):**
  1. **Instagram Login** („Business Login for Instagram“): Login mit Instagram-Zugangsdaten, **keine** Facebook-Page nötig, Host `graph.instagram.com`, Scopes `instagram_business_basic` + `instagram_business_content_publish`, Token ~60 Tage.
  2. **Facebook Login**: setzt eine verknüpfte Facebook-Page voraus.
  3. **Unified Login** (von Meta für neue Integrationen empfohlen): Login mit Instagram- oder Facebook-Daten, keine Page nötig.
- **Content Publishing** (Container `POST /{ig-user-id}/media` → `media_publish`) funktioniert auf allen drei Wegen. **Advanced Access** (App Review + Business Verification) braucht man, wenn man Accounts bedient, die man nicht selbst besitzt/verwaltet; für eigene Accounts mit App-Rolle reicht Standard Access.
- **„Instagram Login for Business“** ändert nichts an der Konto-Erstellung – es ist nur der Login-/Publishing-Pfad für bestehende Professional Accounts (und nimmt die Facebook-Page-Pflicht).
- Quelle: <https://developers.facebook.com/docs/instagram-platform/overview>
- Praxis-Hinweis: Der bestehende Web-Composer-Weg (`tools/instagram-upload`) bleibt einfacher als die API (kein App Review, kein Token-Refresh, kein 60-Tage-Token). Die API ist höchstens eine spätere Option für Zuverlässigkeit/Metriken.

### 3.3 ToS

- **Instagram Terms of Use §4.2** (Effective Date 01.01.2025):
  > „You can't attempt to create accounts or access or collect information in unauthorized ways. This includes **creating accounts or accessing or collecting information in an automated way without our express permission**, regardless of whether such automated access or collection is undertaken while logged-in to an Instagram account.“
  Quelle: <https://help.instagram.com/581066165581870> (JS-gerendert; Wortlaut auch in Meta-ToS-Reports an NY/CA Attorney General, z. B. <https://oag.ca.gov/sites/default/files/Meta%20California%20AB%20587%20Terms%20of%20Service%20Report%20-%20Q1_Q2%202025.pdf>)
- **Konto-Erstellung per Skript ist damit ausdrücklich ToS-widrig.** Meta sperrt Konten und „associated accounts“; ein Verstoß kann die ganze Kette treffen.
- Mehrere eigene Konten zu besitzen ist erlaubt – solange sie nicht automatisiert erstellt/benutzt werden, nicht täuschen und nicht zur Umgehung von Sperren dienen.

### 3.4 Bestehendes Tool & Multi-Account

- `tools/instagram-upload/upload.mjs` kennt: `IG_CDP_PORT` (Default 9222), `IG_CDP_PROFILE` (Default `%TEMP%\gemini-cdp-profile`), `IG_ACCOUNT` (Default `pumperpapst`), `CHROME_PATH`; History: `content/instagram/history.jsonl`; prüft nach `goto(instagram.com/<ACCOUNT>/)`, dass kein `/accounts/login`-Redirect kommt, und dass der Composer die Reel-Links auf dem Profil findet.
- **Option A (empfohlen): ein eigenes Chrome-Profil pro Instagram-Account.** Einmal manuell einloggen (inkl. 2FA, „diesem Gerät vertrauen“), Session bleibt in Cookies/Profil erhalten. Tool läuft mit `IG_CDP_PROFILE=<channel-profil>` und eigenem Port.
- **Option B: mehrere Accounts in einem Browser („Switch accounts“, bis zu 10).** Funktionieren würde es nur, wenn der **aktive** Account vor dem Upload korrekt umgeschaltet ist. Der Composer postet immer als aktiver Account; `goto(instagram.com/<ACCOUNT>/)` allein beweist nicht, dass der aktive Account stimmt → Gefahr, dass ein Reel im falschen Kanal landet. Account-Switcher-Automation ist fragil. **Nicht empfehlen.**
- Kein automatisiertes Login/Passwort-Eingeben durch Skripte (Risiko „suspicious login“/Checkpoint); Login ist ein einmaliger Mensch-Schritt pro Profil.

---

## 4. TikTok

### 4.1 Erstellungs-Flow und Grenzen

- **Signup:** `tiktok.com/signup` → „Use phone or email“ → E-Mail-Tab → Geburtsdatum, E-Mail, Passwort → **6-stelliger E-Mail-Code** (Telefon-Route: SMS-Code/Anruf) → Username (max. 24 Zeichen, nicht nur Ziffern, kein Punkt am Ende).
- **Captcha:** TikTok kann jederzeit ein Puzzle-/Slider-Captcha einblenden (`/captcha/get`, `/captcha/verify`; Web-SDK, Geräte-/Browser-Fingerprint, Risiko-Signale). Region/Zeitzone/Sprache/IP sollten konsistent sein (inoffiziell: inkonsistente Umgebung → Captcha-Loop).
- **E-Mail/Telefon:** **1 E-Mail = 1 Konto, 1 Telefonnummer = 1 Konto** (TikTok Help Center FAQ, u. a. id `7581820709597583928`). Nach Löschung bleiben E-Mail/Telefon **30 Tage** gesperrt. Es gibt **kein offizielles Limit** für die Gesamtzahl eigener Konten; der In-App-Account-Switcher fasst laut Drittquellen 3–5 Accounts (nicht offiziell dokumentiert).
- Bei E-Mail-Signup kann TikTok **nachträglich** eine Telefonnummer verlangen (Security-Check/2FA) – einplanen.
- **Inoffiziell:** mehrere Signups pro IP/Gerät schnell hintereinander → Captcha/Block; frische E-Mail nötig; „warm-up“ (ein paar Tage normale Nutzung) wird empfohlen.

### 4.2 APIs (Content Posting API)

- Es gibt **keine** API zum Erstellen von Konten. Die **Content Posting API** funktioniert nur mit **existierenden** TikTok-Accounts über OAuth.
- **Un-auditierte Clients:** Uploads nur **privat** (`SELF_ONLY`), Account muss auf privat stehen, max. **5 User pro 24 h**, Fehler `unaudited_client_can_only_post_to_private_accounts` / `reached_active_user_cap`.
- **Audit nötig**, um öffentlich zu posten. Die „Intended Use“-Regeln schließen **explizit aus**: „A utility tool to help upload contents to the account(s) you or your team manages“ sowie reine interne/private Test-Apps. Ein Studio-Uploader für die eigenen Channels würde das Audit also sehr wahrscheinlich **nicht** bestehen.
- Zusätzlich: ~**15 Posts/Tag/Creator** (geteilt über alle API-Clients), Rate-Limits, `PULL_FROM_URL` erfordert Domain-Verifikation.
- Quelle: <https://developers.tiktok.com/doc/content-sharing-guidelines>
- **Fazit:** Die offizielle API ist für unsere eigenen Test-Channels kein gangbarer Weg. Der bestehende Weg über **TikTok Studio Web via CDP** (`tools/tiktok-upload/upload.mjs`) ist richtig und bleibt.

### 4.3 ToS / Community Guidelines

- **TikTok ToS:** Regionale Fassungen unterscheiden sich. Nicht-US-Fassung (Stand 01.12.2025): „You may not … use automated scripts to collect information from or otherwise interact with the Services“, außerdem kein Umgehen von Zugriffsbeschränkungen und keine „false identity“. US-Fassung (Stand 15.07.2026): Verbot, Daten mit „any automated system or software, including automated ‚bots‘“ zu extrahieren, sowie „inauthentic commercial behaviors, such as by operating spam or impersonation accounts“. Quellen: <https://hub.transparency.berkmancenter.org/policy_index/TikTok/Terms%20of%20Service> · <https://tostracker.app/document/tiktok/version/17/exhibit>
- **TikTok Community Guidelines (Integrity & Authenticity):** Mehrere Accounts sind erlaubt („for fan content or creative expression“), aber nicht zum Täuschen/Regelbrechen. „We strictly prohibit automation tools, scripts, or other tricks designed to bypass our systems.“ Bei Sperre/Beschränkung darf kein neuer Account zur Umgehung angelegt werden; TikTok kann **alle verbundenen Accounts** sperren. Quelle: <https://www.tiktok.com/community-guidelines/en/integrity-authenticity>
- **Fazit:** Kontoanlage per Automatisierung = ToS-Verstoß; der einmalige manuelle Login + automatisierte Uploads über die Web-Oberfläche ist der pragmatische, bereits funktionierende Weg.

### 4.4 Bestehendes Tool & Multi-Account

- `tools/tiktok-upload/upload.mjs` kennt: `TT_CDP_PORT` (Default 9222), `TT_CDP_PROFILE` (Default `%TEMP%\gemini-cdp-profile`), `TT_ACCOUNT` oder `content/tiktok/config.json` (`{ "account": "pumperpapst" }`), `CHROME_PATH`; `--login` öffnet `https://www.tiktok.com/login`, bevorzugt den **QR-Code-Tab** (Scan mit der TikTok-App), wartet bis zu 10 Minuten und prüft die Anmeldung über die Upload-Seite; History: `content/tiktok/history.jsonl`.
- **Multi-Account:** ein eigenes Chrome-Profil pro TikTok-Konto (eigener `--user-data-dir`, eigener Port), Login einmal per `--login`. Der Web-Login ist nicht für Account-Switching gebaut; ein Profil = ein TikTok-Account.
- Wenn das Konto per Google/Apple/Facebook angelegt wurde, ist der QR-Login mit der App am robustesten (kein Passwort-Handling im Skript).

---

## 5. Cross-Platform-Architektur für das Studio

### 5.1 Chrome-Profil-Architektur (empfohlen)

**Grundregeln (technisch):**
1. **Ein `--user-data-dir` pro Channel** (bzw. pro Social-Account), **eigener CDP-Port** pro Profil. Chrome kann pro Profilordner nur **einen** Browser-Prozess laufen lassen (`SingletonLock`/`SingletonSocket`; ein zweiter Prozess auf demselben Profil verweigert den Start). Zwei Profile gleichzeitig = zwei Chrome-Prozesse mit verschiedenen Ports.
2. **Chrome 136+** ignoriert `--remote-debugging-port` bei **Default-Profilordnern**; nur nicht-Default-`--user-data-dir` funktioniert. Unsere bestehenden `%TEMP%\gemini-cdp-profile`-Profile sind bereits nicht-Default → passt. (Quelle: <https://developer.chrome.com/blog/remote-debugging-port>)
3. **Profil nie im laufenden Betrieb kopieren** – geklonte Profile verlieren die Google-Session (bereits in `tools/gemini-cdp/README.md` dokumentiert). Profilordner auf der Platte liegen lassen, Chrome nur bei Bedarf starten; Cookies/Sessions persistieren auf Disk.
4. **Port-Kollisionen vermeiden:**
   - `tools/gemini-cdp/cdp.mjs` scannt fest **9222–9229** (`PORT_START = 9222`, `PORT_SPAN = 8`) und startet bei Bedarf Chrome mit `GEMINI_CDP_PROFILE`. Neue Channel-Profile sollten deshalb **außerhalb 9222–9229** laufen (z. B. `9230`, `9231`, …) oder es wird nur ein einziges Profil im Gemini-Bereich betrieben.
   - `ensureChrome()` in allen drei Upload-Tools prüft nur `http://127.0.0.1:<PORT>/json/version`; ist der Port erreichbar, wird **blind** verbunden – ohne zu prüfen, ob dort das richtige Profil/der richtige Account läuft. Ein falsch belegter Port würde also zur falschen Channel-Session führen. → feste Port-zu-Channel-Zuordnung + Startskript, das das richtige Profil startet.
5. **Ressourcen:** ein Chrome-Prozess ~300–600 MB RAM, ein Profilordner nach etwas Nutzung ~150–500 MB (Cache). Für 5+ Channels nur die gerade benötigte Chrome-Instanz starten (nicht alle dauerhaft), Cache gelegentlich leeren. Disk-/RAM-Budget: 10 Profile = ~3–5 GB Disk, 1–2 aktive Chromes = ~1 GB RAM.
6. **YouTube anders behandeln als IG/TikTok:** Für YouTube braucht man **kein** neues Profil – alle Brand-Channels hängen am selben Google-Konto (eingeloggt im bestehenden Profil auf 9222). Der Upload-Tool wählt den Channel über die `channelId` in der Studio-URL. Ein eigenes Profil pro YouTube-Channel würde bedeuten, das Owner-Google-Konto in jedem Profil erneut einzuloggen (unnötig, mehr 2FA-/Sicherheitsprompts, kein Mehrwert). **Empfehlung:** YouTube = ein Google-Profil, viele `channelId`s; Instagram/TikTok = je Account ein eigenes Profil.

**Vorschlag Mapping:**

| Channel | Chrome-Profilordner | CDP-Port | YouTube | Instagram | TikTok |
|---|---|---|---|---|---|
| `pumper-papst` (bestehend) | `%TEMP%\gemini-cdp-profile` | 9222 | Brand-Channel `UCDYuYD2jEMrWHX7BQssVc0w` (Google `owner@example.com`) | `@pumperpapst` | `@pumperpapst` |
| `wissens-walter` (neu) | `<repo>\.chrome-profiles\wissens-walter` | 9230 | neuer Brand-Channel auf demselben Google-Konto (nur `channelId` nötig; Upload über Port 9222/Profil oben) | `@wissenswalter` (neu, im Profil 9230) | `@wissenswalter` (neu, im Profil 9230) |
| Test-Channel 2 | `<repo>\.chrome-profiles\<slug>` | 9231 | Brand-Channel auf demselben Google-Konto | neues Konto im Profil 9231 | neues Konto im Profil 9231 |
| Test-Channel 3 | … | 9232 | … | … | … |

> Alternative: Wenn ein Channel auch für YouTube ein eigenes Profil bekommen soll (z. B. anderer Google-Login oder volle Isolation), dann `youtube.profileDir`/`youtube.cdpPort` in der Channel-Config separat setzen. Standard = bestehendes Google-Profil.

**Wichtig für Wissens-Walter:** Instagram + TikTok teilen sich in diesem Vorschlag **einen** Profilordner (9230), weil es dieselbe „Marke“ ist und beide Sessions unabhängig sind (Instagram-Cookies und TikTok-Cookies stören sich nicht). Falls maximale Isolation gewünscht ist: pro Plattform ein eigener Profilordner (`…\wissens-walter-ig`, `…\wissens-walter-tt`) auf getrennten Ports. Aufwand minimal, Empfehlung: **ein Profil pro Channel** genügt.

### 5.2 Was automatisiert wird – und was nicht

| Schritt | Automatisierbar? | Heute vorhanden? | Hinweis |
|---|---|---|---|
| Google-Konto / Brand-Channel anlegen | **Nein** (Mensch, einmalig) | – | UI+Captcha+Telefon; 2 Channels/Jahr/Nummer |
| Instagram-Konto anlegen | **Nein** (Mensch, einmalig) | – | ToS §4.2; frische E-Mail |
| TikTok-Konto anlegen | **Nein** (Mensch, einmalig) | – | ToS/Community Guidelines; 1 E-Mail = 1 Konto |
| Captcha / SMS-Code / 2FA | **Nein** | – | Niemals Captcha-Solving-Dienste |
| Erst-Login ins Channel-Chrome-Profil | **Nein** (Mensch, einmalig) | TikTok `--login` (QR) vorhanden; IG manuell | Sessions bleiben gespeichert |
| Profilfelder befüllen (Avatar, Banner, Bio, Beschreibung, Links) | **Ja** (UI-Automation) | Nein → neuer Code | Avatar/Banner vorher mit Gemini/Sharp generieren (vorhandene Tools) |
| Handle-Verfügbarkeit prüfen | Teilweise (UI/API) | Nein | YouTube-Handle via Studio; IG/TikTok via Signup-UI |
| Video-Uploads (YouTube Studio, IG Composer, TikTok Studio) | **Ja** | **Ja** (`tools/*-upload`) | braucht Channel-Konfig statt Hardcodes |
| Duplicate-Schutz / History | Ja | Ja, aber global pro Plattform | für Multi-Channel pro Channel trennen |
| YPP-Bewerbung / AdSense / Review | Nein (Mensch) | – | Voraussetzungen: 2FA, Advanced Features, Schwellen |
| Account-Switching in einem Browser | Fragil | – | nicht empfohlen |

### 5.3 E-Mail-/Telefon-Infrastruktur

| Option | Bewertung |
|---|---|
| **Eigene Domain + separate Aliase/Mailboxen** (z. B. `ww@studio-domain.de`, Catch-all/Junk-Regeln) | **ToS-sauber, empfohlen** für Instagram/TikTok. Echte, einmalige Adressen pro Konto; keine geteilte E-Mail. Für YouTube nicht nötig (Brand-Channels laufen über das bestehende Google-Konto). |
| **Separate Gmail-Konten** | Geht, aber jedes neue Google-Konto braucht Telefon-Verifizierung und ist ToS-Risiko, wenn automatisiert/gehäuft. Für YouTube unnötig (100 Channels pro Konto). |
| **Gmail `+`-Alias** (`name+brand@gmail.com`) | Wird von IG/TikTok teils akzeptiert (Drittquellen), aber Plattformen normalisieren/erkennen Aliase zunehmend; Instagram kann Aliase ablehnen. Nicht als Standard; Test wert, aber Fallback einplanen. |
| **Google Workspace** (eigene Domain) | ToS-sauber, ~6–7 €/User/Monat (Preis prüfen), jeder User = eigenes Google-Konto, Admin legt manuell an. Für die Studio-Größe eher Overkill; für professionelle Marken-Mails/Impressum sauber. Kein Automatisierungs-Trick. |
| **SMS-Activation / VoIP-Nummern** | **Nicht verwenden.** Google blockt viele VoIP-Bereiche; TikTok/Instagram flaggen Wegwerfnummern; ToS-Verstoß; Konten werden oft nach Tagen gesperrt. |
| **Gekaufte Konten / Anti-Detect-Browser / Fingerprint-Spoofing** | **Nicht verwenden.** ToS-Verstoß, Sperr- und Monetarisierungsverlust, keine Kontrolle über Wiederherstellung/E-Mail. |
| **Echte Telefonnummern** | Für Google-Verifizierung: die eigene Nummer des Inhabers (+ ggf. Familien-/Zweitnummern mit Einverständnis). **Budget: 2 Channels/Jahr pro Nummer** – für 5 neue Channels in 12 Monaten also 3 Nummern. Vorher prüfen, ob die bestehende Nummer nicht schon durch Pumper Papst/Tom Story belegt ist. |

### 5.4 Risiken

- **Kaskaden-Sperren:** Google-Konto-Sperre → alle Brand-Channels (Pumper Papst, Tom Story, Wissens-Walter …) betroffen. TikTok/Instagram sperren „associated accounts“. Deshalb: Hauptkonten niemals für Automatisierungsexperimente riskieren; Channel-Anlage manuell.
- **Detection:** IP/Device-Fingerprint, Signup-Geschwindigkeit, neue Profile ohne Historie, inkonsistente Region/Zeitzone/Sprache. Neue Konten brauchen Warm-up (normale Nutzung, nicht sofort mehrere Uploads am Tag 1).
- **Content-Politik (wichtig für „viele Test-Channels“):**
  - YouTube hat im Juli 2025 die „repetitious content“-Guideline in **„inauthentic content“** umbenannt und mass-produced/templated AI-Content als nicht monetarisierbar klargestellt (Beispiele: Erzählvideos mit oberflächlichen Unterschieden, Slideshows mit gleicher Narration, generische KI-Formate ohne eigene Einsicht). Kanäle, die komplett darauf basieren, riskieren YPP-Verlust. Quelle: <https://support.google.com/youtube/thread/356734251>
  - TikTok/Instagram/Meta haben analoge Spam-/Unoriginal-/Repost-Regeln. **Dasselbe Video identisch auf viele frische Channels zu kippen ist genau das Muster, das als Spam/inauthentisch geflaggt wird.**
  - Empfehlung: pro Channel eigenständige Formate/Verpackung (Hook, Schnitt, Stimme, Grafiken), nicht nur Titel austauschen; AI-Kennzeichnung beibehalten (Tools setzen sie bereits).
- **Monetarisierung:** Jeder Channel muss YPP separat erfüllen (Schwellen oben; 2FA, Advanced Features, AdSense). Ein AdSense-Konto kann mehrere Channels auszahlen, aber nur ein Konto pro Zahlungsempfänger. Ab 01.02.2027 höhere Schwellen für neue Bewerber (zeitkritisch).
- **Alter/Monetarisierung:** Mindestalter für Google-Konto/AdSense (18 für AdSense), YPP-Land, keine Strikes.
- **Fragilität:** UI-Automation bricht bei DOM-Änderungen; Captchas dürfen nicht umgangen werden; Scripts nie als „Bot-Bypass“ auslegen.
- **Rechtliches/Transparenz:** Werbung muss als solche gekennzeichnet werden (DSA/ UWG bei kommerziellen Inhalten); AI-Inhalte kennzeichnen (Plattform + ggf. EU AI Act Transparenz); keine Persönlichkeitsrechts-/Impressums-Themen unterschätzen. Kein Rechtsrat – bei Monetarisierung prüfen.

---

## 6. Empfehlung: Können / Mensch einmalig / Nicht automatisieren

| ✅ Automatisieren (heute / bald) | 👤 Einmal pro Channel vom Menschen | 🚫 Nicht automatisieren |
|---|---|---|
| Video-Produktion, Schnitt, Captions, Voice (bestehende Pipeline) | Google-Konto/Brand-Channel anlegen (YouTube Studio, Name/Handle/Avatar, Captcha, Telefon) | Konto-/Kanal-Erstellung per Skript (IG/TikTok/Google) |
| Uploads + Metadaten + AI-Label (YouTube Studio, IG Composer, TikTok Studio) | Telegramm/Telefon-Verifizierung (SMS-Code) | Captcha-Lösen, SMS-Activation, gekaufte Konten |
| Profil befüllen: Avatar, Banner, Bio, Beschreibung, Links (neue Skripte) | Instagram-Account anlegen (E-Mail + Code) + Profil auf Creator/Business umstellen | Account-Switcher-Automation in einem Browser |
| Thumbnails/Banner/Avatare generieren (Gemini-CDP, sharp) | TikTok-Account anlegen (E-Mail + Code, ggf. Telefon) | Automatisiertes Passwort-Login / 2FA-Umgehung |
| Duplicate-Schutz/History, Reports, Status-Checks | Erst-Login in das Channel-Chrome-Profil (IG/TikTok, inkl. 2FA) | Bulk-Signups, IP/Device-Spoofing, Anti-Detect-Browser |
| Monitoring (Views, oEmbed-Verifikation, Dashboard) | 2FA auf Google aktivieren; YPP-Bewerbung + AdSense verknüpfen | Gleiches Video massenhaft auf viele Channels |

---

## 7. Minimale Implementierungs-Skizze (nur Design – nicht umgesetzt)

Ziel: bestehende `tools/*-upload`-Konventionen beibehalten, aber pro Channel konfigurierbar machen. Keine Änderung an `pumper-papst` nötig, bis das Design steht.

### 7.1 Ordnerstruktur (Vorschlag)

```text
<repo>\
├─ .chrome-profiles\                       # NEU: Channel-Sessions (nicht im Repo, nicht in TEMP)
│  ├─ wissens-walter\                      #   Chrome --user-data-dir (IG + TikTok)
│  └─ <test-channel-2>\
├─ wissens-walter\
│  ├─ channel.json                         # NEU: zentrale Channel-Config (siehe unten)
│  ├─ content\
│  │  ├─ instagram\{history.jsonl, config.json}
│  │  └─ tiktok\{history.jsonl, config.json}
│  ├─ episodes\...
│  ├─ docs\  research\channel-automation.md
│  └─ tools\                               # gemeinsame Tools (Kopie/Shared) – siehe 7.3
└─ pumper-papst\ (unverändert)
```

### 7.2 `channel.json` (Beispiel Wissens-Walter)

```json
{
  "slug": "wissens-walter",
  "name": "Wissens-Walter",
  "cdpPort": 9230,
  "profileDir": ".chrome-profiles/wissens-walter",
  "youtube": {
    "channelId": "UC_NEUE_WISSENS_WALTER_ID",
    "handle": "@wissenswalter",
    "useSharedGoogleProfile": true,
    "cdpPort": 9222,
    "profileDir": "%TEMP%\\gemini-cdp-profile"
  },
  "instagram": { "account": "wissenswalter" },
  "tiktok": { "account": "wissenswalter" }
}
```

- `useSharedGoogleProfile: true` → YouTube-Uploads laufen über das bestehende Google-Profil (Port 9222), nur die `channelId` ist neu. Kein neues Google-Konto.
- Instagram/TikTok nutzen `profileDir`/`cdpPort` des Channels (9230).
- Pro Channel können `instagram`/`tiktok` optional eigene `profileDir`/`cdpPort` überschreiben (z. B. getrennte Profile je Plattform).

### 7.3 Env-Variablen-Namensschema (kompatibel zu bestehenden Tools)

Bestehend: `YT_CDP_PORT` / `IG_CDP_PORT` / `TT_CDP_PORT`, `YT_CDP_PROFILE` / `IG_CDP_PROFILE` / `TT_CDP_PROFILE`, `IG_ACCOUNT`, `TT_ACCOUNT`, `CHROME_PATH`.

Vorschlag:
- Generisch: `CHANNEL=<slug>` (Default `pumper-papst`) und `CHANNEL_CONFIG=<pfad zu channel.json>`.
- Channel-weite Overrides: `WW_CDP_PORT` (z. B. 9230), `WW_CDP_PROFILE` (z. B. `<repo>\.chrome-profiles\wissens-walter`) – Präfix = Kürzel des Channel-Slugs (WW, PP, …).
- Plattform-Overrides bleiben und haben Vorrang: `YT_CDP_PORT`, `IG_CDP_PORT`, `TT_CDP_PORT`, `*_CDP_PROFILE`, `IG_ACCOUNT`, `TT_ACCOUNT`.
- Auflösungsreihenfolge (neuer Helper `tools/channel-config.mjs`): CLI `--channel <slug>` → `process.env.CHANNEL` → Default `pumper-papst`; dann `channel.json` laden; dann Env-Overrides anwenden. Für `pumper-papst` zunächst Fallback auf das heutige Verhalten (Default 9222/`%TEMP%\gemini-cdp-profile`), damit nichts Bestehendes bricht.

### 7.4 Was an den bestehenden Tools zu ändern wäre (grob)

| Datei | Änderung | Aufwand |
|---|---|---|
| neu `tools/channel-config.mjs` | Config/Env-Auflösung, Pfade (`ROOT`, `content/`, `history.jsonl`), Port/Profil pro Plattform | 2–4 h |
| `tools/youtube-upload/upload.mjs` | `channelId` aus `channel.json` (Fallback `upload.json` → `content/promo/config.json`); `ROOT`/Episode-Pfad aus Config; optional Channel-Check über `/channel/<id>` | 1–2 h |
| `tools/instagram-upload/upload.mjs` | `ACCOUNT`, `HISTORY`, `ROOT` aus Config; optional Pre-Flight: prüfen, dass der aktive Account im DOM wirklich `ACCOUNT` ist (nicht nur URL) | 2–3 h |
| `tools/tiktok-upload/upload.mjs` | `HISTORY`, `CONFIG`, `ROOT` aus Config; `--login` nutzt Channel-Profil/Port | 1–2 h |
| neu `tools/channel/launch.mjs` | Chrome mit `profileDir` + `cdpPort` starten, warten bis `/json/version`, optional Login-URL öffnen (`--site instagram\|tiktok`) | 1–2 h |
| neu `tools/channel/check.mjs` | pro Channel: CDP erreichbar? Profil korrekt? Eingeloggt (IG/TikTok/YouTube)? | 2–3 h |
| neu `tools/channel/fill-profile.mjs` (optional) | Avatar/Banner/Bio/Name auf YT/IG/TikTok setzen (UI-Automation, idempotent) | 0,5–1 Tag je Plattform, fragil |
| Doku/READMEs | Setup-Checkliste, Port-Tabelle, Fehlerfälle | 1–2 h |

> **Wichtig:** `ensureChrome()` sollte nicht mehr nur den Port pingen, sondern sicherstellen, dass der laufende Chrome das erwartete Profil nutzt (z. B. fester Port-Mapping-Check + `/json/version`-`Browser`/Startzeit oder Marker-Datei). Sonst kann ein belegter Port die falsche Channel-Session liefern.

### 7.5 Port-Belegung (Vorschlag)

| Port | Verwendung |
|---|---|
| 9222 | `pumper-papst` / Google-Profil (Gemini + YouTube + IG + TikTok heute) |
| 9223–9229 | **frei lassen** (Gemini-CDP-Scanbereich) |
| 9230 | `wissens-walter` Chrome-Profil (Instagram + TikTok) |
| 9231+ | weitere Test-Channels (je Channel ein Profil/Port) |
| 9300+ | optional, falls mehr als 8 neue Channels |
| 9333 | Gemini mit eigenem Profil, falls getrennt betrieben werden soll |

---

## 8. One-time Human Setup Checkliste pro neuem Channel

### 8.1 YouTube (Brand-Channel auf bestehendem Google-Konto)

- [ ] Im bestehenden Chrome (Profil `%TEMP%\gemini-cdp-profile`, Port 9222) als `owner@example.com` eingeloggt sein.
- [ ] `https://www.youtube.com/channel_switcher` (oder Studio → Profil → Einstellungen → „Add or manage channel(s)“) öffnen → **Create a channel**.
- [ ] Name **Wissens-Walter**, Handle (z. B. `@wissenswalter`, vorher mit `npm run channel:handle` geprüft), Avatar wählen → **Create channel**.
- [ ] Falls abgefragt: „Confirm you're not a robot“/Telefon-Verifizierung (SMS-Code) **selbst** abschließen. Nummern-Budget beachten: **max. 2 Channels/Jahr pro Nummer**.
- [ ] Channel-ID aus der Studio-URL (`studio.youtube.com/channel/UC…`) kopieren → in `channel.json` (`youtube.channelId`).
- [ ] Studio → **Anpassung**: Beschreibung, Banner, Links, Avatar (kann später automatisiert werden; einmalig manuell oder per Skript).
- [ ] Studio → Einstellungen → **Kanal → Feature-Berechtigung** prüfen: Telefon-Verifizierung (Intermediate: Custom Thumbnails, >15 Min., Live); Advanced Features (Channel-History oder ID/Video) für höhere Limits/Links/YPP.
- [ ] Google-Konto: **2FA aktiv**, AdSense for YouTube vorhanden/verknüpft (bestehendes AdSense-Konto für alle Channels nutzbar).
- [ ] Optional 2–3 Videos als Channel-History (Warm-up) veröffentlichen.
- [ ] Test: `node tools/youtube-upload/upload.mjs <episode> --dry-run` bzw. Upload mit `channelId`.

### 8.2 Instagram (neues Konto + eigenes Chrome-Profil)

- [ ] **Konto manuell anlegen** (App oder Web): frische E-Mail (z. B. `ww@…` eigene Domain), Bestätigungscode, Username (z. B. `wissenswalter`), Passwort, Profilname; 2FA aktivieren.
- [ ] Profil ausfüllen: Avatar, Bio, Link; optional auf **Creator/Business** umstellen (Settings → Account type) – Voraussetzung, falls später Graph-API/Insights genutzt werden sollen.
- [ ] Channel-Chrome starten (einmalig):
  ```powershell
  & "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe" `
    --remote-debugging-port=9230 `
    --user-data-dir="<repo>\.chrome-profiles\wissens-walter" `
    --no-first-run --no-default-browser-check about:blank
  ```
- [ ] In diesem Fenster `https://www.instagram.com/` öffnen und **manuell einloggen** (inkl. 2FA/„remember this device“).
- [ ] Prüfen: `https://www.instagram.com/wissenswalter/` lädt ohne `/accounts/login`-Redirect; Composer sichtbar.
- [ ] `channel.json` → `instagram.account = "wissenswalter"`; Test: `IG_ACCOUNT=wissenswalter IG_CDP_PORT=9230 IG_CDP_PROFILE=… node tools/instagram-upload/upload.mjs 001 --dry-run`.
- [ ] Hinweis: Kein „Add account“-Switching für Automatisierung nutzen; ein Profil = ein IG-Account.

### 8.3 TikTok (neues Konto + eigenes Chrome-Profil)

- [ ] **Konto manuell anlegen**: `https://www.tiktok.com/signup` → „Use phone or email“ → E-Mail, Geburtsdatum, Passwort → 6-stelligen Code eingeben → Username (z. B. `wissenswalter`). Falls Telefonnummer verlangt wird: echte Nummer (keine VoIP/Disposable).
- [ ] Profil ausfüllen: Avatar, Name, Bio; optional Business-Konto.
- [ ] Im Channel-Chrome (Port 9230, Profil oben; falls schon offen, weiterverwenden) einmalig anmelden:
  ```powershell
  node tools/tiktok-upload/upload.mjs --login
  ```
  (mit `TT_CDP_PORT=9230`, `TT_CDP_PROFILE=…`; QR-Code mit der TikTok-App scannen oder E-Mail/Passwort eingeben; 10-Minuten-Fenster).
- [ ] Prüfen: TikTok Studio Upload-Seite lädt, Handle wird erkannt; `channel.json` → `tiktok.account = "wissenswalter"`.
- [ ] 2–3 Tage Warm-up (normale Nutzung, erstes Video), dann Upload-Test `--dry-run`.

### 8.4 Hausaufgaben vorher (einmalig, für alle Channels)

- [ ] E-Mail-Infrastruktur festlegen (eigene Domain-Aliase oder separate Postfächer; mindestens 1 Adresse pro IG/TikTok-Konto).
- [ ] Telefonnummern-Budget klären (2 Channels/Jahr/Nummer; prüfen, ob die bestehende Nummer schon belegt ist).
- [ ] 2FA/Passwort-Manager für alle Konten; Recovery-E-Mails hinterlegen.
- [ ] `<repo>\.chrome-profiles\`-Ordner anlegen und aus Backups/Sync ausnehmen (enthält Session-Cookies!).
- [ ] Content-Plan pro Channel (eigenständiges Format, nicht 1:1-Duplikate), damit „inauthentic/spam“-Regeln nicht greifen.

---

## 9. Was heute mit bestehendem Code geht vs. neuer Code (Aufwand)

| Fähigkeit | Status | Aufwand |
|---|---|---|
| YouTube-Upload in neuen Brand-Channel (gleiches Google-Profil) | **Fast fertig** – `channelId` in `upload.json` wird bereits unterstützt; nur neue ID eintragen | 15 Min. (Konfig) |
| YouTube-Upload mit Channel-Config statt `content/promo/config.json` | Neuer Code | 1–2 h |
| Instagram/TikTok-Upload in neues Konto mit eigenem Profil/Port | **Heute schon per Env-Variablen** (`IG_CDP_PORT`, `IG_CDP_PROFILE`, `IG_ACCOUNT`, `TT_CDP_PORT`, `TT_CDP_PROFILE`, `TT_ACCOUNT`) – aber History/Konfig-Pfade sind noch repo-root-gebunden → für mehrere Channels im selben Repo trennen | 1–3 h Refactor |
| Eigenes Channel-Profil starten (Launcher) | Neuer Code (klein) | 1–2 h |
| Login-Status-/Profil-Check pro Channel | Neuer Code | 2–3 h |
| Profil-Befüllung (Avatar/Banner/Bio/Beschreibung/Links) per UI-Automation | Neuer Code | 0,5–1 Tag je Plattform, fragil |
| Automatische Kanal-/Konto-Anlage | **Nicht umsetzen** (ToS + Captcha + Ban-Risiko) | – |
| Brand-Channel-Wizard automatisieren (halb-automatisch) | Möglich, nicht empfohlen; Mensch macht das in 2–3 Min. | 0,5 Tag + Wartung, hohes Risiko |
| API-Uploads (YouTube `videos.insert`, IG Graph, TikTok Content Posting) | Blockiert/unpassend (Audit, Page/Professional, Intended Use) | – |
| Monitoring/Reporting (Views, oEmbed, Dashboard) | Teilweise vorhanden (`promo:stats`, `dashboard`, `episode:success`) | Erweiterung optional |

---

## 10. Offene Fragen / Risiken / zeitkritische Punkte

1. **Zeitkritisch:** YPP-Schwellen für neue Bewerber verdoppeln sich am **01.02.2027** (8.000 Watch-Hours bzw. 20 Mio. Shorts-Views; Expanded YPP unverändert). Wer bis dahin die alten Schwellen erfüllt, wäre im Vorteil – bitte offizielle Hilfe kurz vor Umsetzung gegenprüfen.
2. **Telefon-Budget:** Ist die Nummer des Inhabers bereits für Pumper Papst und/oder Tom Story verwendet? 2 Channels/Jahr/Nummer → für 5 neue Channels 3 Nummern nötig. Klären, welche echten Nummern (mit Einverständnis) verfügbar sind.
3. **Instagram-Help-Center-Zahlen** (10 eingeloggte Accounts, 5 Accounts/E-Mail, 25 im Accounts Center) sind aus Help-Center-Snippets/Meta-Reports, weil die Seiten JS-gerendert sind. Vor Bau von Features kurz im eingeloggten Browser verifizieren.
4. **TikTok-Account-Switcher-Limit** (3–5) ist nicht offiziell – für uns irrelevant, da ein Profil pro Konto.
5. **Gmail-„+“-Aliase** bei IG/TikTok: unklar/zeitvariabel, ob als eigenständige E-Mail akzeptiert; nicht als Basis planen.
6. **Brand Account + Google Workspace:** Falls später Workspace-Konten für Marken genutzt werden, Zusammenspiel Brand Account/Workspace-Rechte prüfen (Brand Accounts sind für YouTube-Channels gedacht; Workspace-Admin kann vieles einschränken).
7. **Content-Policy-Risiko:** Mehrere Test-Channels mit gleichem/ähnlichem KI-Content können als „inauthentic content“ (YouTube) bzw. Spam/Unoriginal (TikTok/Instagram) gewertet werden – das gefährdet Monetarisierung unabhängig von der Technik. Pro Channel eigene Verpackung/Format testen.
8. **Automatisierungs-Fragilität:** UI-Selektoren (Studio/Composer/TikTok Studio) ändern sich; Upload-Tools sind bereits vorhanden und gepflegt – Profil-Befüllung per UI wäre der fragilste neue Teil.
9. **Rechtliches:** Werbekennzeichnung, AI-Kennzeichnung (Tools setzen sie), Impressum/Datenschutz bei kommerzieller Nutzung; keine Rechtsberatung.
10. **Annahme:** `upload.mjs` (YouTube) nutzt weiter das Google-Profil auf 9222; Wissens-Walter braucht dafür nur einen neuen Brand-Channel + `channelId`. Falls der Brand-Channel nicht auf dem Konto `owner@example.com` liegt, schlägt der Redirect-Check im Tool fehl (gewollt).

---

## 11. Quellen (Abruf 2026-12-19)

**YouTube / Google**
- YouTube Data API – `channels` Resource (nur `list`, `update`): <https://developers.google.com/youtube/v3/docs/channels>
- Google for Developers – Create a YouTube channel (WebView-Flow): <https://developers.google.com/youtube/create-channel>
- YouTube Help – Switch between channels (100 Channels pro Google-Konto): <https://support.google.com/youtube/answer/3046356>
- YouTube Help – Create a channel / Brand Account: <https://support.google.com/youtube/answer/1646861>
- YouTube Help – Verify your YouTube account (2 Channels/Jahr pro Nummer): <https://support.google.com/youtube/answer/171664>
- YouTube Help – Intermediate & advanced features: <https://support.google.com/youtube/answer/9891124>
- YouTube Help – YPP eligibility: <https://support.google.com/youtube/answer/72851>
- YouTube Help – AdSense for YouTube (mehrere Channels, ein Konto): <https://support.google.com/youtube/answer/9914702>
- YouTube Blog / TeamYouTube – Inauthentic content policy (Juli 2025): <https://support.google.com/youtube/thread/356734251>
- YouTube Terms of Service: <https://www.youtube.com/t/terms>
- Google Terms of Service (gültig ab 30.07.2026): <https://policies.google.com/terms>
- Gmail Program Policies / Abuse: <https://support.google.com/mail/answer/16734397>
- Chrome for Developers – Remote debugging switch changes (Chrome 136): <https://developer.chrome.com/blog/remote-debugging-port>
- PPC Land – YPP-Schwellen ab 01.02.2027: <https://ppc.land/new-youtube-creators-face-8-000-hour-bar-for-ad-revenue-from-february-2027/>

**Instagram / Meta**
- Meta for Developers – Instagram Platform Overview (Login-Pfade, Professional Account, Publishing): <https://developers.facebook.com/docs/instagram-platform/overview>
- Instagram Help – Add and switch between multiple Instagram accounts (bis 10 eingeloggt): <https://help.instagram.com/1682672155283228> · <https://help.instagram.com/1696686240613595>
- Instagram Help – Login info already used (bis 5 Accounts pro E-Mail): <https://help.instagram.com/820908501364727>
- Meta Help – Accounts Center (bis 25 Accounts): <https://www.meta.com/en-gb/help/quest/553151146004188/>
- Instagram Terms of Use (§4.2, Effective 01.01.2025): <https://help.instagram.com/581066165581870>
- Meta ToS Report California AG (Wortlaut §4.2): <https://oag.ca.gov/sites/default/files/Meta%20California%20AB%20587%20Terms%20of%20Service%20Report%20-%20Q1_Q2%202025.pdf>

**TikTok**
- TikTok for Developers – Content Sharing Guidelines (Audit, un-auditierte Limits, Intended Use): <https://developers.tiktok.com/doc/content-sharing-guidelines>
- TikTok Community Guidelines – Integrity & Authenticity: <https://www.tiktok.com/community-guidelines/en/integrity-authenticity>
- TikTok ToS (Transparency-Hub/Berkman, US-Fassung 15.07.2026): <https://hub.transparency.berkmancenter.org/policy_index/TikTok/Terms%20of%20Service>
- TikTok ToS (TOS Tracker/Exhibit, Nicht-US-Fassung 01.12.2025): <https://tostracker.app/document/tiktok/version/17/exhibit>
- TikTok Support FAQ – E-Mail/Telefon pro Konto (id 7581820709597583928): <https://www.tiktok.com/support/faq_detail?id=7581820709597583928>

**Lokale Referenzen (Code, unverändert gelesen)**
- `<repo>\pumper-papst\tools\youtube-upload\upload.mjs` (+ README)
- `<repo>\pumper-papst\tools\instagram-upload\upload.mjs` (+ README)
- `<repo>\pumper-papst\tools\tiktok-upload\upload.mjs` (+ README)
- `<repo>\pumper-papst\tools\gemini-cdp\cdp.mjs` (+ README)

> Hinweis: Plattformbedingungen, Limits und UI-Flows ändern sich schnell. Vor der Umsetzung die verlinkten Hilfe-Seiten erneut prüfen; Angaben ohne Gewähr. Drittquellen (Cooldowns, Switcher-Limits, Detection-Verhalten) sind als inoffiziell markiert.
