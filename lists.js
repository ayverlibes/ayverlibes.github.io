/*
 * List pages (movies, reading, aesthetic). Each page sets <body data-list="…"> and this script renders
 * data/<list>.json into it. To change a list, edit its JSON file.
 */
(function () {
  'use strict';

  var root = document.getElementById('list');
  var kind = document.body.getAttribute('data-list');

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function add(parent) {
    for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]);
    return parent;
  }
  function link(url, cls, text) {
    var a = el('a', cls, text);
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener';
    return a;
  }
  function stat(value, label, accent) {
    return add(el('div', 'stat'), el('span', 'stat__value' + (accent ? ' stat__value--accent' : ''), value), el('span', 'stat__label', label));
  }
  function section(title, extra) {
    var s = el('section', 'block');
    var head = add(el('div', 'block__head'), el('h2', 'section-title', title));
    if (extra) head.appendChild(el('span', 'block__extra', extra));
    s.appendChild(head);
    return s;
  }
  function host(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch (e) {
      return '';
    }
  }

  /* ---------- movies ---------- */

  function movies(d) {
    var watched = d.watched.reduce(function (t, y) {
      return t + y.titles.length;
    }, 0);
    var years = d.watched.map(function (y) {
      return y.year;
    });
    add(
      root,
      add(
        el('div', 'stats'),
        stat(String(watched), 'watched since ' + Math.min.apply(null, years)),
        stat(String(d.wantToWatch.length), 'want to watch'),
        stat(String(d.watched[0].titles.length), 'watched in ' + d.watched[0].year)
      )
    );

    if (d.upNext.length) {
      var up = section('Up next');
      d.upNext.forEach(function (t) {
        up.appendChild(el('p', 'feature', t));
      });
      root.appendChild(up);
    }

    var want = section('Want to watch', d.wantToWatch.length + ' films');
    var ol = el('ol', 'rows rows--numbered');
    d.wantToWatch.forEach(function (t) {
      ol.appendChild(add(el('li', 'row'), el('span', 'row__name', t)));
    });
    root.appendChild(add(want, ol));

    var w = section('Watched');
    d.watched.forEach(function (y) {
      var group = add(el('div', 'year'), add(el('div', 'year__side'), el('span', 'year__num', String(y.year)), el('span', 'year__count', y.titles.length + ' films')));
      var ul = el('ul', 'rows');
      y.titles.forEach(function (t) {
        ul.appendChild(add(el('li', 'row'), el('span', 'row__name', t)));
      });
      w.appendChild(add(group, ul));
    });
    root.appendChild(w);
  }

  /* ---------- reading ---------- */

  function dots(score) {
    var s = el('span', 'dots');
    s.setAttribute('aria-label', score + ' out of 5');
    for (var i = 1; i <= 5; i++) s.appendChild(el('i', i <= score ? 'on' : ''));
    return s;
  }

  function reading(d) {
    var by = function (st) {
      return d.books.filter(function (b) {
        return b.status === st;
      });
    };
    var finished = by('Finished');
    var scored = finished.filter(function (b) {
      return b.score;
    });
    var avg = scored.length
      ? scored.reduce(function (t, b) {
          return t + b.score;
        }, 0) / scored.length
      : 0;
    add(
      root,
      add(el('div', 'stats'), stat(String(finished.length), 'finished'), stat(String(by('Reading').length), 'reading now', true), stat(avg ? avg.toFixed(1) : '—', 'average score /5'))
    );

    var now = by('Reading');
    if (now.length) {
      var cur = section('Reading now');
      now.forEach(function (b) {
        var f = add(el('div', 'feature-book'), el('p', 'feature', b.name), el('p', 'feature__meta', b.author + ' · ' + b.year));
        if (b.notion) f.appendChild(link(b.notion, 'open', 'Notes in Notion ↗'));
        cur.appendChild(f);
      });
      root.appendChild(cur);
    }

    var order = { Reading: 0, 'Ready to start': 1, Finished: 2 };
    var all = section('Books', d.books.length + ' books');
    var ul = el('ul', 'rows');
    d.books
      .slice()
      .sort(function (a, b) {
        return order[a.status] - order[b.status] || (b.score || 0) - (a.score || 0);
      })
      .forEach(function (b) {
        var main = add(el('span', 'row__main'), el('span', 'row__name', b.name), el('span', 'row__meta', b.author + ' · ' + b.year + (b.type ? ' · ' + b.type : '')));
        var side = add(el('span', 'row__side'), b.score ? dots(b.score) : null, el('span', 'status status--' + b.status.toLowerCase().replace(/\s+/g, '-'), b.status));
        var li = el('li', 'row row--book');
        if (b.notion) {
          var a = link(b.notion, 'row__link');
          add(a, main, side);
          li.appendChild(a);
        } else add(li, main, side);
        ul.appendChild(li);
      });
    root.appendChild(add(all, ul));

    if (d.explore && d.explore.length) {
      var ex = section('To explore');
      var eul = el('ul', 'rows');
      d.explore.forEach(function (x) {
        eul.appendChild(add(el('li', 'row'), add(link(x.url, 'row__link'), add(el('span', 'row__main'), el('span', 'row__name', x.name), el('span', 'row__meta', host(x.url))), el('span', 'row__go', '↗'))));
      });
      root.appendChild(add(ex, eul));
    }
  }

  /* ---------- aesthetic ---------- */

  function aesthetic(d) {
    var count = d.groups.reduce(function (t, g) {
      return t + g.items.length;
    }, 0);
    add(root, add(el('div', 'stats'), stat(String(count), 'pieces'), stat(String(d.groups.length), 'categories')));

    var board = el('div', 'board');
    d.groups.forEach(function (g) {
      var s = add(el('section', 'group'), add(el('div', 'group__head'), el('h2', 'group__name', g.name), el('span', 'group__count', String(g.items.length))));
      var ul = el('ul', 'rows');
      g.items.forEach(function (i) {
        var main = add(el('span', 'row__main'), el('span', 'row__name', i.name), i.url ? el('span', 'row__meta', host(i.url)) : el('span', 'row__meta row__meta--muted', 'no link yet'));
        var li = el('li', 'row');
        if (i.url) add(li, add(link(i.url, 'row__link'), main, el('span', 'row__go', '↗')));
        else add(li, main);
        ul.appendChild(li);
      });
      board.appendChild(add(s, ul));
    });
    root.appendChild(board);
  }

  var render = { movies: movies, reading: reading, aesthetic: aesthetic }[kind];
  fetch('../data/' + kind + '.json')
    .then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    })
    .then(render)
    .catch(function () {
      root.appendChild(el('p', 'note', 'Couldn’t load this list right now.'));
    });
})();
