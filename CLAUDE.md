# Game Hub (Dippydoco.github.io)

The launcher page served at `https://dippydoco.github.io/`. It lists the games; each game is its own GitHub repo,
served by GitHub Pages at `/<RepoName>/` (Megamon at `/Megamon/`, the tower defence game at `/TowerDefense/`).

## Rules

- Commit with NO "Co-Authored-By" line or any AI signature.
- Only push when asked.
- No build step: plain HTML, CSS and JS. Keep it small.
- No paid services. Never enable Firebase Identity Platform.

## How it fits together

- `js/games.js`: the list of games (name, line, link, picture, colour, live or coming soon, changelog file). Adding a game = adding an entry.
- `js/hub.js`: draws the cards.
- `js/updates.js`: the update tracker. Reads each game's changelog (`changelog` in games.js; the same file the game
  shows in its own "What's new") to show "Updated … ago" on its card and the 6 most recent updates under the cards.
  It updates by itself whenever a game ships a changelog entry; nothing to change here.
- `js/account.js`: shows who's signed in. All the games share one web address and the Firebase project
  `megamon-2164e`, so one sign-in works everywhere. The hub only reads it; signing in happens inside the games.
- Fonts in `assets/fonts` are copies of Megamon's (credits in the page footer).
- Every game shares the browser's storage on this address (localStorage, IndexedDB), so each game prefixes its
  own keys. The hub stores nothing.
