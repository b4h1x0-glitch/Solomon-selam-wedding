# Fikerab & Fenan — The Union Showcase

An elegant, single-page wedding showcase & RSVP site.

- **Event:** 25 June 2026 — Adwa Victory Memorial Hall, Addis Ababa
- **Stack:** Static HTML, CSS, and vanilla JavaScript (no build step)

## Features

- Cinematic hero, event timeline, and an asymmetric bento photo gallery
- Scroll-reveal animations and image hover effects (respects `prefers-reduced-motion`)
- Fully responsive (desktop / tablet / mobile)
- Working RSVP form:
  - Client-side validation (name, email, contribution amount)
  - Saves submissions to the browser's `localStorage` (key: `ff_rsvps`)
  - Generates a personalized digital invitation pass on submit

## Project structure

```
.
├── index.html        # Markup
├── style.css         # Design system + layout + animations
├── script.js         # Form validation, RSVP storage, pass generation, reveal animations
└── assets/           # Images (replace with the couple's real photos)
    ├── hero.jpg
    ├── gallery-vertical.jpg
    ├── gallery-horizontal.jpg
    ├── gallery-square.jpg
    └── gallery-panorama.jpg
```

## Running locally

It's a static site — just open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Notes

- The images in `assets/` are stock placeholders. Swap them with the couple's
  actual photos (keep the same filenames, or update the `src` paths in `index.html`).
- RSVP data is stored client-side in `localStorage`. To collect submissions
  centrally, connect the form to a backend or a form service (e.g. Formspree).
