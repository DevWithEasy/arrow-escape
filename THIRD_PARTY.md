# Third-Party Notices

Arrow Escape ships **no media assets**: no images, no audio files, no fonts and
no video. Every sound is synthesised at runtime with the Web Audio API and every
visual is SVG, CSS or a system font. That means there is no asset licensing
chain to audit — see `AUDIO_LICENSE.md` for the full reasoning.

The remaining third-party material is build-time and runtime JavaScript.

## Runtime dependencies

| Package | Version | Licence | Use |
|---|---|---|---|
| [React](https://react.dev) | 19.x | MIT | UI rendering |
| [React DOM](https://react.dev) | 19.x | MIT | DOM renderer |
| [Workbox](https://developer.chrome.com/docs/workbox) (`workbox-window`, `workbox-build`) | 7.x | MIT | Service-worker precache and offline fallback, bundled by `vite-plugin-pwa` |

The Workbox runtime is emitted into `dist/sw.js` and `dist/workbox-*.js` as part
of the production build; it is not a separate download.

## Build and development dependencies

| Package | Version | Licence | Use |
|---|---|---|---|
| [Vite](https://vite.dev) | 8.x | MIT | Dev server and production bundler |
| [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react) | 6.x | MIT | JSX transform and Fast Refresh |
| [Tailwind CSS](https://tailwindcss.com) | 3.x | MIT | Utility classes compiled at build time |
| [PostCSS](https://postcss.org) | 8.x | MIT | CSS pipeline |
| [autoprefixer](https://github.com/postcss/autoprefixer) | 10.x | MIT | Vendor prefixing |
| [vite-plugin-pwa](https://vite-pwa-org.netlify.app) | 2.x | MIT | Manifest, service worker and precache |
| [jsdom](https://github.com/jsdom/jsdom) | 31.x | MIT | DOM-level verification in `scripts/verify-interactions.mjs` |
| [Playwright](https://playwright.dev) (`@playwright/test`) | 1.x | Apache-2.0 | Browser regression suite in `e2e/` |

`jsdom` and `playwright` are development-only; neither is bundled into the
shipped application.

## Fonts

No web font is downloaded. The type stack in `src/styles/tokens.css` is:

```
ui-rounded, system-ui, -apple-system, "Segoe UI", Roboto,
"Noto Sans Bengali", "Hind Siliguri", "Hind", "Nirmala UI", "Vrinda",
Helvetica, Arial, sans-serif
```

Every family in that list is a **system font already installed on the player's
device**. None is fetched, embedded or redistributed by this project, so no font
licence applies to the build. The Bengali families are listed explicitly so
that conjuncts render correctly on platforms where `system-ui` has no Bengali
glyphs.

## Icons

The app icon (`public/icons/icon.svg`, `icon-192.png`, `icon-512.png`) and the
store banner (`public/social/banner.svg`) are original artwork created for this
project and covered by the project's own ISC licence.

The UI glyphs in `src/components/Icons.jsx` are original inline SVG paths drawn
for this project. They are not copied from an icon library.

## Social preview image

`public/social/og-image.png` is generated artwork created for this project and
covered by the project's own ISC licence.

## Reporting a licence issue

If you believe any third-party material is included without appropriate
licensing, please open an issue — see `SUPPORT.md`. The project has no asset
pipeline, so such a report would most likely concern one of the packages listed
above.
