import { defineConfig } from 'vite'

// Plain static site: one HTML page, one stylesheet, one small script, images.
// Relative `base`: works at sjalan.dev and at the GitHub Pages project path.
export default defineConfig({
  base: './',
})
