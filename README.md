# Raed Alnen’s Portfolio

[Visit the portfolio](https://raed-alnen.com/)

A Next.js portfolio for Raed Alnen, a frontend developer in the UAE building responsive interfaces and interactive web experiences. The homepage features the Cell.core particle scene and selected work from Home Designer, Little City, and Level UAE.

## Selected work

| Project | Portfolio preview | Live site |
| --- | --- | --- |
| Home Designer | Furnished room with orbit controls and a reusable project detail page | [Open Home Designer](https://home-designer.raed-alnen.com/) |
| Little City | Orbit preview of the original miniature city and a project detail page | [Open Little City](https://little-city.raed-alnen.com/) |
| Level UAE | Swipeable screenshots of the homepage, BIM Solutions, and Projects pages | [Open Level UAE](https://level-uae.raed-alnen.com/) |

The pages render project information and links as HTML. Interactive project scenes load when activated. The Cell.core hero pauses when offscreen or while a project scene is open, and previews use local stills when WebGL is unavailable. The hero also uses its still when reduced motion is enabled.

## Run locally

Use Node.js 20.9 or later and npm.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000/). To build and run the production version locally:

```sh
npm run build
npm start
```

## Browser checks

The smoke test uses Playwright and an installed copy of Microsoft Edge. Start the site first, then run:

```sh
npm run test:preview
```

The test defaults to `http://127.0.0.1:3117`. Set `PORTFOLIO_URL` to your server URL or start the server with `npm start -- --port 3117`. The test exercises responsive layouts, project links, WebGL controls and fallback, touch gestures, and reduced motion.

## Project structure

- `app/` contains the Next.js routes and site styles.
- `src/` contains project data, interactive previews, and the Cell.core renderer.
- `public/previews/` contains local scene assets, screenshots, and the accompanying asset notices.
- `public/fonts/` contains DM Sans and Manrope with their Open Font Licenses.

Vercel deploys the `main` branch. The production domain is [raed-alnen.com](https://raed-alnen.com/), which redirects to `www.raed-alnen.com`.
