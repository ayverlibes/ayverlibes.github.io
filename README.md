# Hub

Every personal tracker in one place: **https://ayverlibes.github.io/**

- **Live trackers** with today's numbers:
  - [Nourish](https://ayverlibes.github.io/nourish/): calories left today, eaten and burned ([repo](https://github.com/ayverlibes/nourish))
  - [Flight Log](https://ayverlibes.github.io/my-flight-log/): flights flown, miles, countries and the next flight ([repo](https://github.com/ayverlibes/my-flight-log))
- **In Notion**: My aesthetic, Movie list, Reading list, Cooking list. Use **Edit links** on the page to paste each
  Notion link (saved in that browser), or put the links in `LISTS` at the top of `hub.js` to make them the default everywhere.

The trackers share this site's address (`ayverlibes.github.io`), so the hub reads what they saved in the same browser.
Nothing personal is stored in this repository.

No build step: GitHub Pages serves `index.html`, `hub.css` and `hub.js` as they are. Styles are written in `hub.scss`;
after editing, recompile with `npx sass --no-source-map hub.scss hub.css`.

To add a tracker, add a block to the "Live trackers" section in `index.html` (and its numbers in `hub.js`), or an entry to `LISTS`.
