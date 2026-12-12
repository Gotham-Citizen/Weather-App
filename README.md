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
- Plain CSS in `styles/`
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
npm run dev        # start the dev server
npm run typecheck  # check the types with tsc
npm run build      # typecheck, then production build
npm run lint       # run ESLint
npm run preview    # serve the production build
```

The dev server prints a local URL, usually http://localhost:5173/.

To check the production build, run `npm run build` then `npm run preview`. The site opens at
http://localhost:4173/Weather-App/; the `/Weather-App/` path matches GitHub Pages.

## Project structure

```
src/
  App.tsx                  app shell, data fetching, unit and language state
  main.tsx                 entry point
  types.ts                 weather, locale and settings types
  components/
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
styles/                    app and base CSS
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
