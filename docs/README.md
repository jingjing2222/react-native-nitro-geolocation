# Rspress website

## Setup

Install the dependencies:

```bash
npm install
```

## Get started

Start the dev server:

```bash
npm run dev
```

Build the website for production:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```


## Versioned sources

Edit the foreground 3.x and background 1.x guides in `docs/v3/`. The `v1/` and
`v2/` trees are historical snapshots. The package manifest selects the default
route. While 2.x is stable, the new guides live at `/v3/`. After the 3.x release,
`/v3/` redirects to the default version and `/v2/` serves the archived pages.
Run `yarn workspace docs build` followed by `yarn workspace docs check:versions`.
