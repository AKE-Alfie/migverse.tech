# migverse.tech — Miguel Ramirez (Miggy)

A static, from-scratch rebuild of the layout, look and interactions of 0xfitz.dev, with Miguel's own content.
0xfitz.dev is an Astro build whose source isn't public and has no license, so none of its code, images
or personal content is reused. All HTML/CSS/JS/shader code and artwork here is original.
Fonts: Geist / Geist Mono (SIL OFL, site/assets/fonts/OFL-LICENSE.txt). Icons: Lucide (ISC).

- Edit copy:   src/content.py   then   python3 tools/build.py   (writes site/index.html)
- Swap photo:  run tools/make-photo.py on the new photo, then refresh og/favicon with tools/assets.js (local server on 8765).
- Preview:     cd site && python3 -m http.server 8765
- Deploy:      upload the contents of site/ (no build step on the host). Relative paths, works at any root.
- Screenshots: cd tools && node shoot.js http://localhost:8765/ ../shots/new   (needs a local server)

## TODO (needs Miguel)
- EMAIL in src/content.py is a placeholder (hello@migverse.tech). Create the mailbox or change it.
- Photo: currently /workspace/jobs/Miguel_Ramirez_headshot.jpg. Run make-photo.py on the photo Miguel sent.
- Miggy's social icons: add GitHub / CurseForge / Discord / X links to ALIAS["icons"] if he wants them shown.
- The Miggy coin avatar is site/img/miggy-coin.webp (+ .png fallback; -64/-128 sizes for the brand and Back button). Source: /workspace/migverse-assets/miggy-coin-runed.png, exported by tools/coin (gitignored).
- The portrait is shown in black and white, as on the original. To show it in colour, drop the grayscale filter on .face img in style.css.
