# S J Alan Anbu Kulandainathan — Portfolio

A one-page portfolio for technical program management and engineering roles: experience, selected projects, leadership, education and contact, with a numbered section list for navigation.

**Live:** https://sjalana.github.io/portfolio-website/

## Run it

```bash
npm install
npm run dev       # local development
npm run build     # production build into dist/
npm run preview   # serve the production build at /portfolio-website/
```

Plain HTML, CSS and JS on [Vite](https://vite.dev), with no runtime dependencies.

- `index.html`: all content. Old links (`#ch1` to `#ch4`, `#title`) still land on the matching section.
- `src/site.css`: all styles, including print.
- `src/main.js`: the mobile menu, the current-section marker, links into "More projects", print, and the contact form (Web3Forms).
- `src/assets/img/`: cropped photos in AVIF, WebP and JPEG at two widths each.
- `public/`: favicon, touch icon and the 1200 × 630 social preview (`og-image.jpg`).

## Deployment

`.github/workflows/deploy.yml` builds and deploys to GitHub Pages on every push to **either** `main` **or** `new-portfolio`. Today only `new-portfolio` exists, so that is what deploys. If a `main` branch is ever created and pushed, it will publish over the same site. Choose one production branch and remove the other from the workflow's `branches` list.
