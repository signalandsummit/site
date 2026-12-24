# Signal & Summit

The site behind signalandsummit.com. Built with Eleventy, hosted free on Cloudflare (Workers static assets), edited with Pages CMS.

## One-time setup

### 1. Put the files on GitHub

1. Sign in to GitHub as **signalandsummit**, click **+** → **New repository**.
2. Name it `site`. Private is fine. Leave "Add a README" unchecked. Create it.
3. On the empty repository page click **uploading an existing file**.
4. Unzip the download and drag **the contents** of the folder (not the zip itself) into the page.
   - **Important:** two files start with a dot (`.pages.yml` and `.node-version`) and are hidden by default.
     On a Mac press **Cmd + Shift + .** in Finder to show them. On Windows turn on **View → Hidden items**.
     `.pages.yml` is the one that matters: without it the editor has nothing to show.
   - If GitHub stops you at 100 files, upload in two batches (the `src` folder in one, everything else in the other).
5. Click **Commit changes**.

### 2. Connect the existing Cloudflare Worker to GitHub

Your live site is a Worker named `signalandsummit` that already owns signalandsummit.com, so there is no domain move: connect it to the repository and it keeps its address. The `wrangler.jsonc` file in this folder already has the matching name.

1. Cloudflare dashboard → **Workers & Pages** → **signalandsummit** → **Settings** → **Builds** → **Connect**.
2. Pick GitHub, then the `site` repository, and let Cloudflare install its GitHub app if asked.
3. **Build command:** `npm run build`. **Deploy command:** leave the default `npx wrangler deploy`.
4. The `.node-version` file already selects Node 22, so no environment variable is needed.
5. Push a commit (or press **Retry build**). When it finishes, open signalandsummit.com and click through the pages.

### 3. (Skipped)

Nothing to move. If a build fails, the old site stays live until a build succeeds.

### 4. Connect Pages CMS

1. Go to https://app.pagescms.org and sign in with GitHub.
2. Authorize it for the `site` repository.
3. Open the repository. You should see **Field Notes**, **Scuba pages**, **About page** and **Topics menu**.

## Writing a Field Note

1. In Pages CMS open **Field Notes** → **Add an entry**.
2. Fill in the title, date and teaser, add 3 to 5 photos (the first one is the big one and also the thumbnail on the list), then write the entry.
3. **Save.** The site rebuilds and updates in about a minute.

Photos can be straight from your phone or camera (JPG or PNG). The build resizes them, so there is nothing to shrink first.

## Editing the Scuba pages

Open **Scuba pages** in Pages CMS. Each page has a title, an **order** number and its content. The order number sets where it appears in the Scuba menu bar (1 is first). A new page appears in the menu by itself.

The Scuba header photo is `src/assets/scuba-hero.jpg`. To change it, replace that file on GitHub with another photo of the same name.

## Adding another topic to the Topics menu

1. Make a folder under `src` for it (for example `src/cycling`) with a `cycling.json` file next to the pages, copied from `src/scuba/scuba.json`, then change `tags`, `headerImage` and the layout as needed. This part is easiest to ask Claude to do.
2. Add the topic to **Topics menu** in Pages CMS.

## The Lab

`src/_data/lab.json` lists every Lab entry. A section (terrain, prints, worlds) gets its menu link and page once it has at least one entry. Full-screen interactive pieces live in `apps/lab/<section>/<name>/index.html` and are copied to the site unchanged.

## How it's laid out

```
src/
  index.njk          Field Notes list (the home page)
  about.md           About page
  posts/             one .md file per Field Note
  scuba/             one .md file per Scuba page
  images/            photos you upload through Pages CMS
  assets/            site art: header photos, logo, favicon
  css/styles.css     all the styling
  _data/             site name, links and the Topics menu
  _includes/         the page templates (header, menu, footer)
.pages.yml           what Pages CMS can edit
eleventy.config.js   build settings
```

## Previewing on your own computer (optional)

Needs Node 22 or newer. Run `npm install`, then `npm start` and open http://localhost:8080.
