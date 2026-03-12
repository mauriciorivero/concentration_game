# Neural Focus — Vision Protocol

A cyberpunk-themed concentration game where players must visually track and click a single target among dozens of moving distractors.

## How to Play

1. Open `index.html` in a browser (no build step required).
2. Press **Start** to begin.
3. Find and click the **yellow circle** hidden among 30 moving shapes.
4. You have **3 minutes** — the fewer attempts, the better.

## Gameplay

- 31 figures bounce around a circular arena: 30 distractors (blue, purple, red, or green circles, squares, and triangles) and 1 target (a yellow circle).
- The target is always the fastest figure on screen, but its speed changes over time:
  - At ~45s elapsed: target slows down
  - At ~140s elapsed: target speeds up again
- The timer changes color as time runs low (yellow warning → magenta danger).

## Tech Stack

Pure vanilla HTML5, CSS3, and JavaScript — no frameworks, no bundler, no dependencies beyond Google Fonts and Material Icons (loaded via CDN).

- **Rendering:** Canvas 2D API
- **Physics:** Vector reflection for circular boundary collisions
- **Styling:** CSS custom properties, `clip-path`, `filter` glow effects, and `@keyframes` animations
