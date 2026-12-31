# Nitro Geolocation documentation

Edit the [foreground 3.x and background 1.x guides](./docs/v3/). The
[2.x](./docs/v2/) and [1.x](./docs/v1/) directories hold earlier versions.

## Run locally

Run these commands from the repository root.

```bash
yarn install
yarn workspace docs dev
```

## Check the production site

Build the site and verify the versioned routes and installation commands.

```bash
yarn workspace docs build
yarn workspace docs check:versions
yarn workspace docs preview
```

The [foreground package version](../packages/react-native-nitro-geolocation/package.json)
selects the default documentation. For stable 3.x builds, Cloudflare Pages
redirects `/v3/` to [the site root](https://react-native-nitro-geolocation.pages.dev/).
After a release, check the [upgrade guide](https://react-native-nitro-geolocation.pages.dev/guide/upgrade-from-v2)
and the [2.x archive](https://react-native-nitro-geolocation.pages.dev/v2/).
