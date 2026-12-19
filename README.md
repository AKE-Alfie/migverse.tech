# migverse.tech

Personal site of Miguel Ramirez (Miggy): https://migverse.tech/

A single static page with a real-time WebGL2 background, plain HTML, CSS and JavaScript, no framework.

Design inspired by [0xfitz.dev](https://0xfitz.dev). All code, shaders and artwork here are original; no code, images or content from that site are used.

## Layout

- `src/content.py`: all site copy (hero, numbers, timeline, work and skills panels).
- `tools/build.py`: generates `site/index.html` from `content.py`.
- `site/`: the deployable site.
  - `assets/field.js`: the WebGL2 background (dithered night sky, planet horizon, particles, pointer effects).
  - `assets/app.js`: views, browser history, expanding rows, mobile paging.
  - `assets/style.css`: styles and responsive layouts.
- `tools/make-photo.py`: crops and exports the profile photo (WebP, JPEG, 64px thumbnail).
- `tools/assets.js`: renders the favicon and the Open Graph image from a local preview.

## Workflow

- Edit copy: change `src/content.py`, then run `python3 tools/build.py`.
- Preview: `cd site && python3 -m http.server 8765`, then open http://localhost:8765/.
- Swap the photo: `python3 tools/make-photo.py PHOTO`, then refresh the favicon and OG image with `node tools/assets.js` (needs the preview server running).
- Deploy: push to `main`. GitHub Actions publishes `site/` to GitHub Pages on the custom domain in `site/CNAME`.

## Credits

- Fonts: Geist and Geist Mono (SIL OFL 1.1, `site/assets/fonts/OFL-LICENSE.txt`).
- Icons: Lucide (ISC).
- Design inspiration: 0xfitz.dev.
