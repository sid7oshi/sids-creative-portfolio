# Blueprint

| Step | What | Depends on | Done when |
|---|---|---|---|
| 1 | Study references, old site, CV and Pastiche notes | | Direction fits in one word: *open* |
| 2 | Films to loops, posters, stills (`scripts/media.py`) | 1 | Every loop is under 350 KB |
| 3 | Photo cut-out | 1 | Clean edges on oxblood |
| 4 | 3D computer (`scripts/blender/computer.py`) | 1 | 40 frames, no part hides another |
| 5 | Layout, tokens, type | 1 | Contrast passes on every surface |
| 6 | Home, Work, Experiments, Contact | 2 to 5 | Works by scroll, touch and keyboard |
| 7 | Tests, speed, search | 6 | `npm test` is green |
| 8 | Deploy | 7 | The live address passes the same checks |

## Why it is built this way

- **CSS 3D, not WebGL.** Every film in the corridor is a real link: it can be tabbed to, opened in a new tab and read by a search engine. It also needs no 3D library.
- **Clips are painted to a canvas.** Chrome drops the whole page to about 30 fps while a 24 fps `<video>` is on screen. Painting the frames instead brought the corridor from 30 to 120 fps on a 120 Hz screen.
- **The computer is a sequence of images.** It looks the same on every device, and loads the first, last and middle frames first so scrolling works before the rest arrive.
- **The CSS minifier is off.** It folds `translate` into `transform`, which breaks elements that animate one and are positioned with the other.
- **The form writes an email.** No server, no third party holding visitors' messages.

## Version 2

- A showreel at the top of Work.
- The computer in real-time 3D that people can take apart by hand.
- Case studies for the three strongest films.
