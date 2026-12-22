# Nikhil — Portfolio

Personal portfolio and interactive project case-studies.

![The portfolio's first screen: "I build tools that answer one question well", with six projects shown as six questions](docs/media/home.png)

![A short tour of the portfolio: six projects as six questions, then each project in turn](docs/media/demo.gif)

[Watch the full video (MP4)](docs/media/demo.mp4) · [Vertical version for phones](docs/media/demo-vertical.mp4)

## Tech Stack
- Vanilla HTML5, CSS and JavaScript, no build step
- A small design system under `assets/` (tokens, grid, buttons, nav, motion layer and real tool icons)

## Design
- Palette: near-black ground (#0f0f0f) with a pale-lime accent (#dafa9c) and flat raised panels (#181818); type: Host Grotesk with JetBrains Mono
- One section per screen, content on shared 12-column edges, sharp corners, flat backgrounds below the hero
- The hero shows a CogniOS window over a quiet particle field that rests after 4 seconds
  (it wakes under the pointer and stays off under `prefers-reduced-motion`)
- The hero's main button downloads `resume.pdf` from the site root; drop the PDF beside `index.html`

## Features
- Full-screen case-study dialogs for every project, with focus trapping and Escape to close
- Full-screen phone menu with focus trapping
- Contact form that posts to Formspree, with per-field errors and a status line

## Local Development
```bash
python3 -m http.server 8080
```
Open `http://localhost:8080` in your browser.

## Browser regression checks

The browser suites (`tests/browser_check.py`, `tests/design_check.py`) check responsive overflow,
section order, dialog and menu keyboard behaviour, reduced motion, and contact-form
validation/error/success states. Contact requests are intercepted; the suites send nothing real.

```bash
python3 -m venv /tmp/portfolio-test-env
/tmp/portfolio-test-env/bin/pip install playwright
/tmp/portfolio-test-env/bin/python -m playwright install chromium
# With the local server running on port 8080:
/tmp/portfolio-test-env/bin/python tests/browser_check.py
```

Set `PORTFOLIO_URL` to test another local server. Screenshots default to
`/tmp/portfolio-screenshots`; override with `PORTFOLIO_SCREENSHOTS`.
