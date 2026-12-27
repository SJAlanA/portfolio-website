# S J Alan Anbu Kulandainathan — Portfolio

A one-page portfolio for technical program management and engineering roles: experience, selected projects, leadership, education and contact. A 3D car comes apart to show the parts of the work.

**Live:** https://sjalana.github.io/portfolio-website/

## Run it

```bash
npm install
npm run dev       # local development
npm run build     # production build into dist/
npm run preview   # serve the production build at /portfolio-website/
```

Plain HTML, CSS and JS on [Vite](https://vite.dev). The only runtime dependency is [three.js](https://threejs.org), loaded after the page for the 3D car.

- `index.html`: all content. Links from the previous site (`#ch1` to `#ch4`, `#title`) still land on the matching section.
- `src/site.css`: all styles, including print, phone and reduced motion.
- `src/page.js`: scrolling, navigation, project graphics and the contact form (Web3Forms).
- `src/car.js`, `src/ecu.js`: the car and its computer, modelled in code. `src/scene.js` poses them, `src/studio.js` lights them.
- `src/scrollcraft.css`, `src/scrollcraft.js`: the scroll engine.
- `public/assets/`: photos, screenshots, fonts, and still images of the car for when 3D can't run.
- `scripts/resume-image.swift`: run `npm run resume` after replacing the résumé PDF. It redraws the image the on-page viewer shows (macOS only).
- `public/`: résumé, icons and the 1200 × 630 social preview (`og-image.jpg`).

## Deployment

`.github/workflows/deploy.yml` builds and deploys to GitHub Pages on every push to **either** `main` **or** `new-portfolio`. Today only `new-portfolio` exists, so that is what deploys. If a `main` branch is ever created and pushed, it will publish over the same site. Choose one production branch and remove the other from the workflow's `branches` list.
