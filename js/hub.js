/* ============ hub.js — draws the game cards from games.js ============ */
(() => {
  const list = document.getElementById('games');
  for (const g of window.GAMES) {
    const live = g.status === 'live';
    const card = document.createElement(live ? 'a' : 'div');
    card.className = 'card' + (live ? '' : ' soon');
    card.style.setProperty('--accent', g.colour || '#ffd23f');
    if (live) card.href = g.url;

    const art = document.createElement('div');
    art.className = 'art';
    if (g.art) art.style.backgroundImage = 'url("' + g.art + '")';
    else art.textContent = g.name;
    card.appendChild(art);

    const body = document.createElement('div');
    body.className = 'body';
    const h = document.createElement('h2'); h.textContent = g.name;
    const p = document.createElement('p'); p.textContent = g.tag;
    const b = document.createElement('span');
    b.className = 'btn'; b.textContent = live ? 'Play' : 'Coming soon';
    const upd = document.createElement('div');
    upd.className = 'updated'; upd.dataset.game = g.id; upd.textContent = g.changelog ? 'Checking for updates…' : '';
    body.append(h, p, upd, b);
    card.appendChild(body);
    list.appendChild(card);
  }
})();
