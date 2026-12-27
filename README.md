# Life Choices — 2027

A small, local-first website for choosing things to do and learn in 2027.
150 ideas across ten categories, illustrated cards, touch/mouse swiping,
clear yes/no buttons, keyboard controls, undo, and a saved collection.

## Online version

https://samuferracin.github.io/life-choices/

## Run locally

From a terminal:

```sh
cd life-choices
python3 -m http.server 2027 --bind 127.0.0.1
```

Open **http://localhost:2027** in your browser. Stop the server with **Ctrl+C**.
If that port is already in use, choose another number. Use a consistent address
and port to keep seeing the same saved choices.

No packages, installation, build step, account, or external service is required.
Python 3 is needed only to serve the files. Opening `index.html` directly is
not supported because browsers restrict local module and Markdown requests.

## Use it

- Swipe or drag a card **right** to save it, or **left** to pass.
- Use **Yes, let’s** and **Not for me** for the same actions.
- Use the **left/right arrow keys** while exploring. The category selector
  retains its normal keyboard behavior.
- Use the round undo button or **Ctrl/Command+Z** to undo the last decision.
- Filter by category without losing choices in other categories.
- Open **My 2027** to see saved ideas. Removing an idea returns it to the deck.
- **Export my list** downloads a Markdown checklist with each idea’s first step.
- **Start over** asks before clearing your choices. Export first to keep a copy.

Choices are saved in this browser’s local storage for this address and port.
They are not synced between devices or browsers. Clearing browser data clears
them. If storage is blocked, the page explains that choices are temporary;
export still works. The site sends no data to an external service and uses no
remote fonts, images, analytics, or CDN scripts. All illustrations are local SVG.

## Edit the ideas

**`ideas.md` is the live source of truth.** Edit it, save it, and refresh the
browser. There is no separate generated list to update. Example:

```md
### Learn to surf
- ID: learn-to-surf
- Category: Adventure
- Time: A few weekends
- Cost: Lessons + gear

Trade the shore for a surfboard. Find your balance and enjoy being a beginner.

> Start small: Book a beginner lesson with a qualified instructor.
```

Keep all metadata fields, the description, and the first-step line. Each
`###` heading begins one idea. Use plain text, one description paragraph,
and a unique lowercase ID with hyphens. **Keep existing IDs stable** so saved
choices still match after editing titles or descriptions. You can add or remove
complete idea blocks; the interface calculates the total automatically.
Choices for removed IDs are discarded on the next load.

Available categories: Adventure, Movement, Make, Food, Mind, Technology,
Nature, Culture, Connection, Everyday. Change `CATEGORIES` in `ideas.mjs` and
add an illustration in `art.mjs` if you want an additional category.
The time and cost labels are loose planning hints, not prices or commitments.

## Check it

With an existing Node.js installation, run the dependency-free tests:

```sh
node --test tests/ideas.test.mjs
```

They check the original 150-idea collection, required surfing and pickleball
ideas, editable Markdown parsing, invalid records, safe state restoration,
filters, completion/reset, exports, and local illustrations. If you deliberately
change the collection size or categories, adjust the collection assertions.

For a quick browser check, try both buttons, mouse dragging or touch swiping,
arrow keys, undo, filtering, reload persistence, saved-item removal, export,
and cancelling/confirming reset. Check narrow and wide windows and use Tab
to reach the controls. The layout supports mobile, desktop, and reduced motion.

## Files

- `index.html` — page structure and dialogs
- `styles.css` — responsive layout and visual design
- `app.mjs` — interaction, gestures, local storage, and export
- `ideas.mjs` — Markdown parser and collection functions
- `ideas.md` — editable activity and learning collection
- `art.mjs` — original category illustrations
- `tests/ideas.test.mjs` — Node.js tests, no third-party dependencies

GitHub Pages serves these static files from the `main` branch. There is no build
step. Choices stay in each visitor’s browser and are not committed to this
repository. The `.nojekyll` file ensures the Markdown source is served as-is.
