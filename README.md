# Hub

Every personal tracker in one place: **https://ayverlibes.github.io/**

- **Live trackers** with today's numbers:
  - [Calorie Tracker](https://ayverlibes.github.io/nourish/): calories left today, eaten and burned ([repo](https://github.com/ayverlibes/nourish))
  - [Flight Log](https://ayverlibes.github.io/my-flight-log/): flights flown, miles, countries and the next flight ([repo](https://github.com/ayverlibes/my-flight-log))
- **Lists** on this site, each with a summary on the hub:
  - [Aesthetic](https://ayverlibes.github.io/aesthetic/) — everyday carry, accessories, jewelry, tech, home, office, fragrance (`data/aesthetic.json`)
  - [Movies](https://ayverlibes.github.io/movies/) — up next, want to watch, and watched by year (`data/movies.json`)
  - [Reading](https://ayverlibes.github.io/reading/) — reading now, books with status and score, links to notes in Notion (`data/reading.json`)
  - Cooking list — still in Notion: use **Edit Notion links** on the hub, or put the link in `LISTS` in `hub.js`.

  To update a list, edit its JSON file in `data/`. Product links are stored without tracking or order codes.

The trackers share this site's address (`ayverlibes.github.io`), so the hub reads what they saved in the same browser.
Calorie and flight data are not stored in this repository; the lists in `data/` are, and are public once the repository is.

No build step: GitHub Pages serves the files as they are. Styles are written in `hub.scss` and `lists.scss`; after editing,
recompile with `npx sass --no-source-map hub.scss hub.css` (and the same for `lists`).

To add a tracker, add a block to the "Live trackers" section in `index.html` (and its numbers in `hub.js`), or an entry to `LISTS`.
