/* ============ updates.js — the update tracker ============
 * Reads each game's changelog (games.js `changelog`) to show, on its card, when it was last updated and what the
 * update was, and lists the most recent updates of all the games under the cards.
 * The changelogs are plain JS files that set G.CHANGELOG (the same file each game shows in its own "What's new"),
 * so the tracker updates by itself whenever a game ships a changelog entry. Times are shown in the viewer's time.
 */
(() => {
  const RECENT = 6;              // updates listed under the cards

  /** Runs a changelog file's code with its own G, and returns its entries. */
  async function load(g) {
    const r = await fetch(g.changelog, { cache: 'no-cache' });
    if (!r.ok) throw new Error(r.status);
    const G = {};
    new Function('G', await r.text())(G);
    return (G.CHANGELOG || []).filter(e => e.at || e.d);
  }

  const when = e => new Date(e.at || e.d + 'T12:00Z');
  function ago(d) {
    const s = (Date.now() - d) / 1000;
    if (s < 90) return 'just now';
    if (s < 3600) return Math.round(s / 60) + ' minutes ago';
    if (s < 86400 * 1.5) return Math.round(s / 3600) + (Math.round(s / 3600) === 1 ? ' hour ago' : ' hours ago');
    if (s < 86400 * 30) return Math.round(s / 86400) + ' days ago';
    return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  }
  const stamp = d => d.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  function el(tag, cls, text) { if (tag.includes('.')) [tag, cls] = tag.split('.'); const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  async function run() {
    const all = [];
    await Promise.all(window.GAMES.filter(g => g.changelog).map(async g => {
      const slot = document.querySelector(`.updated[data-game="${g.id}"]`);
      try {
        const list = await load(g);
        if (!list.length) { if (slot) slot.textContent = ''; return; }
        const last = list[0];
        if (slot) {
          slot.replaceChildren(last.v ? el('span.ver', null, 'v' + last.v + ' · ') : '', el('b', null, 'Updated ' + ago(when(last))), el('span', null, ' · ' + last.title));
          slot.title = stamp(when(last));
        }
        for (const e of list.slice(0, RECENT)) all.push({ g, e });
      } catch (err) {
        if (slot) slot.textContent = '';
      }
    }));
    const box = document.getElementById('recent');
    if (!box || !all.length) return;
    all.sort((a, b) => when(b.e) - when(a.e));
    const list = el('div', 'recent-list');
    for (const { g, e } of all.slice(0, RECENT)) {
      const item = el('details', 'recent-item');
      const sum = el('summary');
      const chip = el('span', 'game-chip', g.name);
      chip.style.setProperty('--accent', g.colour);
      sum.append(chip, el('span', 'recent-title', e.title), el('span', 'recent-when', ago(when(e))));
      sum.title = stamp(when(e));
      item.append(sum);
      const ul = el('ul');
      for (const [k, label] of [['new', 'New'], ['chg', 'Changed'], ['fix', 'Fixed']]) for (const line of e[k] || []) {
        const li = el('li'); li.append(el('b', null, label + ': '), document.createTextNode(line)); ul.append(li);
      }
      item.append(ul);
      list.append(item);
    }
    box.replaceChildren(el('h2', null, 'Recent updates'), list);
    box.hidden = false;
  }
  run();
})();
