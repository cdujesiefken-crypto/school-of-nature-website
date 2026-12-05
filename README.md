# school-of-nature.com

Website der School of Nature (Marke der Pure Blue GmbH) – statisch gebaut mit [Astro](https://astro.build), ausgeliefert über **Cloudflare Workers** (Static Assets + Worker für das Kontaktformular).

## Inhalte pflegen

Jede URL ist eine YAML-Datei in `src/content/pages/`. Felder:

| Feld | Bedeutung |
|---|---|
| `path` | URL der Seite (bleibt stabil – nicht ändern, sonst Redirect in `public/_redirects` anlegen) |
| `title` | SEO-Title (30–65 Zeichen) |
| `description` | Meta-Description (110–160 Zeichen) |
| `summary` | Kurzbeschreibung für `llms.txt` |
| `group`, `order` | Gruppe/Reihenfolge in `llms.txt` |
| `image` | Vorschaubild (Name aus `images.config.json`) |
| `jsonld` | zusätzliche strukturierte Daten (Service, BlogPosting …) |
| `blocks` | Seiteninhalt: `hero`, `text`, `cards`, `steps`, `quote`, `team`, `facts`, `faq`, `cta`, `contact`, `gallery`, `posts`, `prose` |

Texte in `body`, `intro`, `a` usw. sind Markdown.

Globale Daten (Firma, Personen, Navigation, Footer, Farben, llms.txt-Einleitung): `src/site.json`.

## Automatisch erzeugt

- `/sitemap.xml` (mit Bildern), `/robots.txt` (KI-Crawler ausdrücklich erlaubt)
- `/llms.txt` und `/llms-full.txt` (Übersicht bzw. Volltext für ChatGPT, Claude, Perplexity & Co.)
- JSON-LD je Seite: Organization/ProfessionalService, WebSite, Person, WebPage, BreadcrumbList, FAQPage, Service, BlogPosting
- Canonical, Open Graph, Twitter Cards, hreflang

## Bilder

Originale liegen in `_source/images/`. Neues Bild: Eintrag in `images.config.json` (Datei, SEO-Dateiname, Alt-Text), dann `npm run images`. Erzeugt WebP in mehreren Breiten + 1200×630-Social-Bild.

## Befehle

```bash
npm install
npm run dev       # lokale Vorschau (ohne Formular-Worker)
npm run build     # Build + Qualitätsprüfung (Links, H1, Title, Description, Alt-Texte, Redirects)
npm run preview   # Vorschau im Cloudflare-Runtime inkl. Formular
npm run deploy    # Build + Deploy zu Cloudflare
```

## Deployment (Cloudflare Workers Builds)

Cloudflare Dashboard → Workers & Pages → Create → Import a repository → dieses Repo.
Build command: `npm run build` · Deploy command: `npx wrangler deploy`.
Die Domains `www.school-of-nature.com` und `school-of-nature.com` sind in `wrangler.jsonc` als Custom Domains eingetragen; der Worker leitet die Apex-Domain per 301 auf `www` um.

## Kontaktformular / Mailversand

`POST /api/contact` (in `worker/index.js`) – Honeypot + Zeitsperre gegen Spam, keine Datenspeicherung. Versand über **eine** der beiden Varianten:

- **A – Cloudflare Email Routing** (voreingestellt): In der Zone *Email → Email Routing* aktivieren und `welcome@school-of-nature.com` als Zieladresse verifizieren. ⚠️ Email Routing setzt eigene MX-Records – nur nutzen, wenn das Postfach *nicht* bei einem anderen Mailanbieter liegt.
- **B – Resend** (wenn Postfach bei anderem Anbieter): Domain bei resend.com verifizieren, dann `npx wrangler secret put RESEND_API_KEY` und den `send_email`-Block in `wrangler.jsonc` entfernen.

## Struktur

```
_source/          Original-Crawl der Wix-Seite (HTML, Texte, Bilder, SEO-Daten) – Archiv
src/content/pages Inhalte (YAML)
src/site.json     Globale Konfiguration
src/components    Blöcke, Bild, Formular
src/lib           Seitenlogik, JSON-LD, Markdown-Export
worker/index.js   Cloudflare Worker (Formular, Domain-Redirect)
public/_redirects 301-Weiterleitungen alter Wix-URLs
public/_headers   Security- und Cache-Header
```
