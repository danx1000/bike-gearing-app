# Eleventy setup for BikesExplained

Eleventy 3.1.7 (stable, October 2026). Requires Node.js 18 or newer; this repo pins Node 24.21.0 with `.node-version`.

## How the repo is organized after setup

| Folder | What goes there | Edited by hand? |
| --- | --- | --- |
| `content/` | Content pages as templates (`.njk` or `.md`), shared layout, macros, data files | Yes |
| `public/` | Files copied to the site unchanged: the gearing calculator, `assets/`, `_headers`, `_redirects`, favicon, privacy and terms pages | Yes |
| `_site/` | The finished site that Cloudflare deploys. Rebuilt every time | Never (not committed) |

Rule of thumb: **content pages go in `content/`, everything else stays in `public/`.**

## One-time setup

1. Open `C:\GitHub\bike-gearing-app` in VS Code and open a terminal (**Terminal > New Terminal**).
2. Install Eleventy, pinned to an exact version:
   `npm install --save-dev --save-exact @11ty/eleventy@3.1.7`
3. Open `package.json` and add two lines inside `"scripts"`, keeping your existing `"test"` line:
   `"build": "eleventy",`
   `"start": "eleventy --serve",`
4. Copy `eleventy.config.mjs`, `.node-version`, `content/`, and `docs/` from this package into the repo root.
5. Delete the four page folders from build 1 that now live in `content/`: `public\bikes`, `public\accessories`, `public\choose`, `public\design`. Keep `public\assets`.
6. Add `_site/` on its own line in `.gitignore` (create the file at the repo root if it doesn't exist).

## Daily use

- **Preview while you edit:** `npm start`, then open http://localhost:8080. Pages reload when you save. Press Ctrl+C in the terminal to stop.
- **Build once:** `npm run build` writes the site to `_site/`.
- **Add a page:** create `content/<section>/<page>/index.njk` (example below). The folder path becomes the URL.
- **Change the menu or footer:** edit `content/_data/site.json`. Every page updates.
- **Change the accessories list:** edit `content/_data/accessories.json`.

Local preview limits: the dev server doesn't apply `_headers` or `_redirects`, so security headers aren't tested locally and refreshing a `/choose/result/...` URL returns 404. Both work once deployed.

## Page template

```
---
layout: "layouts/base.njk"
title: "Mountain bikes"
description: "One sentence for search results."
section: "/bikes/"
reviewed: 2026-10-30
crumbs: [{"url": "/", "label": "Home"}, {"url": "/bikes/", "label": "Types of Bikes"}, {"label": "Mountain bikes"}]
---
{% import "macros.njk" as ui %}
<header>
  <h1>Mountain bikes</h1>
  <p class="lede">One or two sentences that summarize the page.</p>
  {{ ui.meta(reviewed) }}
</header>
{{ ui.photo("mountain bike on a trail", "Draft alt text goes here", "wide") }}
<h2>What it’s for</h2>
<p>Text with a <span class="term" data-term="hardtail">glossary term</span>.</p>
{{ ui.varies("Rules differ by state.") }}
```

Front matter fields: `section` highlights the menu item; `reviewed` prints "Last reviewed"; `crumbs` builds the breadcrumb; optional `extraJs`, `extraCss` (lists of paths), and `noindex: true`.

Macros in `content/_includes/macros.njk`: `ui.meta(reviewed)`, `ui.photo(subject, detail, shape)`, `ui.varies(text)`, `ui.evidence("established" | "mixed" | "early" | "view")`.

Markdown also works: name the file `index.md`, use the same front matter and import line, and write the body in Markdown.

## Cloudflare Pages settings

In the Cloudflare dashboard, open **Workers & Pages**, select the project, then **Settings** and the build section (labeled **Build** or **Builds & deployments**, depending on the dashboard version).

| Setting | Before | After |
| --- | --- | --- |
| Build command | (empty) | `npm run build` |
| Build output directory | `public` | `_site` |
| Root directory | (empty) | (empty) |

These settings apply to every branch, so follow the deployment order in the setup message: push to `preview`, change settings, retry the preview deployment, check it, then merge to `main` promptly.
