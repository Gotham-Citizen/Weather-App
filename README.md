# Weather App

A small weather dashboard built with React and Vite. It shows current conditions, a rain nowcast, an hourly chart and a 10-day forecast for any city. The interface is available in English, Spanish and Simplified Chinese.

[![Demo](./media/demo.gif)](./media/demo.mp4)

## ▶️ Live Demo

<a href="https://gotham-citizen.github.io/Weather-App/">
  <img src="./media/demo.png" alt="Weather App Gif" width="600">
</a>

Click the image above or [here](https://gotham-citizen.github.io/Weather-App/) to try it!

## Features

- **Current conditions:** temperature, feel, humidity, wind, air quality, sunrise, sunset and the moon phase.
- **Rain nowcast:** rain for the next two hours in 15-minute bars. Each bar shows its amount on hover.
  The bar height uses one shared scale (see `rainBarHeight` in `src/lib/weather.ts`): a square root curve
  lifts small amounts so drizzle is visible, the top of the scale is clamped between 1 mm and 3 mm per
  slot, and any rain keeps a visible floor.
- **Hourly forecast:** a 24-hour chart of temperature and precipitation chance with a shared grid.
- **10-day forecast:** a compact list, plus a detail page with rain, wind, humidity, sunrise and sunset.
- **Units:** Celsius with mm, or Fahrenheit with inches. Small amounts keep enough decimals to read
  correctly (0.03 mm and 0.001 in).
- **Languages:** English, Spanish and Simplified Chinese. The browser language picks the text;
  there is no language button.
- **Hidden demo:** add `?nowcast=demo` to the URL to show sample rain bars that cover the four bar styles.
- **Test a language:** add `?lang=en` (English), `?lang=es` (Spanish) or `?lang=zh` (Chinese) to the
  URL, for example `?lang=es&nowcast=demo`. Without it, the browser language is used.

## Tech stack

- React 19 with Vite 8
- TypeScript in strict mode, checked by `tsc` in `npm run build`
- Plain CSS in `styles/` with tokens for spacing (8pt scale, 4px half-step), colors, radii,
  max widths, breakpoints and z-index, mobile-first breakpoints and one grid gutter
- Vitest, Testing Library and axe-core for the tests
- ESLint with the React hooks plugin and the TypeScript rules

## Data sources

- [Open-Meteo forecast API](https://open-meteo.com/) for weather
- [Open-Meteo air quality API](https://open-meteo.com/en/docs/air-quality-api) for AQI
- [Open-Meteo geocoding API](https://open-meteo.com/en/docs/geocoding-api) for city search
- [BigDataCloud](https://www.bigdatacloud.com/) for reverse geocoding of the browser location

No API key is needed.

## Getting started

```bash
npm install
npm run dev            # start the dev server
npm run typecheck      # check the types with tsc
npm run build          # typecheck, then production build
npm run lint           # run ESLint
npm test               # run the tests once
npm run test:coverage  # run the tests and print a coverage table
npm run test:coverage:html  # run the tests and write an HTML coverage report
npm run preview        # serve the production build
```

The dev server prints a local URL, usually http://localhost:5173/.

To check the production build, run `npm run build` then `npm run preview`. The site opens at
http://localhost:4173/Weather-App/; the `/Weather-App/` path matches GitHub Pages.

## Testing and CI

- Each component and helper has a `*.test.tsx` or `*.test.ts` file next to it.
- `src/App.a11y.test.tsx` runs axe-core on the first page, the dashboard, the daily detail view,
  the error state and the loading state. The dashboard and detail view are also checked in Spanish
  (`?lang=es`) and Chinese (`?lang=zh`).
  It checks page structure, labels and landmarks. It also checks theme color contrast with axe's
  color math, without layout: the text, muted, accent, on-accent, AQI and error tokens against the
  glass card over every weather background.
- `src/cssTokens.test.ts` checks that every `var(--*)` token used in `styles/App.css` and the
  components is defined in `styles/index.css`, including the `--weather-bg-*` tokens used in `App.tsx`.
- `npm test` runs the test suite once. `npm run test:coverage` also prints the coverage table.
- GitHub Actions runs `npm audit --audit-level=high` (fails on high or critical vulnerabilities),
  lint, typecheck, `npm run test:coverage` and build on every pull request (`.github/workflows/ci.yml`).
  A push to `master` runs the same checks, then deploys to GitHub Pages (`.github/workflows/deploy.yml`).

## Accessibility and security

- A "Skip to main content" link, one `<header>` landmark, one `<main>` landmark, and a heading
  order from `h1` to `h2`.
- The daily title and the day cards are real `<button>` elements, so the keyboard works.
  The icon buttons have text labels for screen readers. The search input has a visually hidden
  `<label>` linked to it with `for` and `id`, so the field keeps a name when the placeholder is gone.
- Loading and error messages use live regions (`role="status"` and `role="alert"`).
  The error message sits on a dark glass surface (border, rounded corners, padding), so the text
  stays readable on every weather background.
- The hourly chart is hidden from screen readers (`aria-hidden`). A visually hidden table gives the
  same data as text: one row per hour, with an "Hour" column header, then the temperature and the
  precipitation chance columns. The hour rows also give the day when the hour is after midnight.
- Error text has its own color for each theme: `#ff9b9b` is the root value, used by the dark theme
  and by the early render before the weather theme is set; the light theme overrides it with
  `#5c0a0a`. Both values pass 4.5:1 against the error surface on every weather background.
  A theme test in `src/App.a11y.test.tsx` checks both.
- Focus has a visible outline, animations and smooth scroll respect `prefers-reduced-motion`,
  and the AQI badge uses text color with readable contrast.
- `index.html` sets a Content-Security-Policy for the API hosts, a `no-referrer` policy and
  `X-Content-Type-Options`. The app stores no tokens or personal data in the browser.
- GitHub Pages does not send custom HTTP headers. Browsers ignore `X-Content-Type-Options`
  in a meta tag, so no-sniff needs a real response header from the host.

## Project structure

```
src/
  App.tsx                  app shell, data fetching, unit and language state
  App.test.tsx             app tests
  App.a11y.test.tsx        axe accessibility tests (structure, labels, landmarks)
  cssTokens.test.ts        checks that used CSS variables exist in styles/index.css
  main.tsx                 entry point
  types.ts                 weather, locale and settings types
  components/              each component has a .tsx file and a .test.tsx file
    search/                city search and locate button
    weather/               current conditions card
    nowcast/               rain nowcast bars
    hourly/                hourly chart
    daily/                 10-day list and detail page
  lib/
    weather.ts             weather codes, time and rain helpers, shared bar scale
  utils/
    i18n.ts                locale registry, browser language detection, {placeholder} helper
    locales/
      en/translation.ts    English text
      es/translation.ts    Spanish text
      zh/translation.ts    Simplified Chinese text
  test/                    test fixtures, test setup and the Node type stub for file reads
styles/                    base CSS and tokens (index.css), app and page styles (App.css)
.github/workflows/         CI checks and GitHub Pages deploy
```

## Add or change a language

1. Copy `src/utils/locales/en/translation.ts` to `src/utils/locales/<code>/translation.ts`.
2. Translate every value. Keep the keys, and keep every `{name}` placeholder.
3. Import the file in `src/utils/i18n.ts` and add it to `locales` and to the `Language` type.

The language is picked from `locales` by the browser language in `detectLanguage`. A `?lang=<code>`
URL parameter overrides it; an unknown code falls back to the browser language.

## Notes

- `README.ZH.md` is the Chinese version of this file.
- The app has no backend, no account and no database. Everything runs in the browser.

## License

MIT
