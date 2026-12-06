/* ============ games.js — the games on the hub ============
 * One entry per game, in the order they appear. To add a game, add an entry here.
 *
 *   id      short name, used in the page (no spaces)
 *   name    shown on its card
 *   tag     one line under the name
 *   url     where Play goes (a folder of this site: each game is its own GitHub repo, served at /<RepoName>/)
 *   art     picture for the card (optional; a gradient is drawn without one)
 *   colour  the card's accent colour
 *   status  'live' (Play button) or 'soon' (greyed out, "Coming soon")
 *   changelog  the game's changelog file (G.CHANGELOG = [{ at, title, new/chg/fix }...], newest first): the hub
 *              reads it to show when the game was last updated and its recent updates (js/updates.js)
 */
window.GAMES = [
  {
    id: 'megamon',
    name: 'Megamon',
    tag: 'Survive the hordes with your Pokémon partner.',
    url: '/Megamon/',
    art: '/Megamon/assets/og-image.jpg',
    colour: '#ffd23f',
    status: 'live',
    changelog: '/Megamon/js/data/changelog.js'
  },
  {
    id: 'td',
    name: 'Tower Defense',
    tag: 'Defend the routes with your Pokémon towers. Early version.',
    url: '/TowerDefense/',
    art: null,
    colour: '#5fe0b0',
    status: 'live',
    changelog: '/TowerDefense/js/data/changelog.js'
  }
];
