/*
 * The hub: live numbers from the trackers on this site, plus links to the lists that still live in Notion.
 * Every tracker is served from ayverlibes.github.io, so the hub can read what they saved in this browser.
 */
(function () {
  'use strict';

  // Lists that live in Notion. Paste a link here to make it the default on every device,
  // or use "Edit links" on the page (saved in this browser only).
  var LISTS = [
    { id: 'aesthetic', name: 'My aesthetic', about: 'Looks, palettes and references', url: '' },
    { id: 'movies', name: 'Movie list', about: 'To watch and watched', url: '' },
    { id: 'reading', name: 'Reading list', about: 'Books and long reads', url: '' },
    { id: 'cooking', name: 'Cooking list', about: 'Recipes to make and keep', url: '' },
  ];

  var $ = function (id) {
    return document.getElementById(id);
  };
  var fmt = function (n) {
    return Math.round(n).toLocaleString();
  };
  function iso(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function parseDate(s) {
    var p = s.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }
  function shift(s, days) {
    var d = parseDate(s);
    d.setDate(d.getDate() + days);
    return iso(d);
  }
  function read(key) {
    try {
      return JSON.parse(localStorage.getItem(key) || 'null');
    } catch (e) {
      return null;
    }
  }
  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* private mode */
    }
  }

  var now = new Date();
  var today = iso(now);

  /* ---------- header ---------- */

  var h = now.getHours();
  $('greeting').textContent = h < 5 ? 'Good night.' : h < 12 ? 'Good morning.' : h < 18 ? 'Good afternoon.' : 'Good evening.';
  $('today').textContent = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  /* ---------- Nourish: calories left (same rule as the app) ---------- */

  function nourish() {
    var d = read('nourish:data:v1');
    if (!d || !d.settings) return;
    var s = d.settings;
    var eaten = (d.entries || [])
      .filter(function (e) {
        return !e.deleted && e.date === today;
      })
      .reduce(function (t, e) {
        return t + ((e.nutrients && e.nutrients.kcal) || 0);
      }, 0);
    var health = d.health || [];
    var day = health.find(function (x) {
      return x.date === today;
    });

    // full-day resting: best of the past week, else today's pace, else the profile estimate
    var week = {};
    for (var i = 1; i <= 7; i++) week[shift(today, -i)] = true;
    var past = health
      .filter(function (x) {
        return week[x.date] && x.resting != null;
      })
      .map(function (x) {
        return x.resting;
      });
    var resting = past.length ? Math.max.apply(null, past) : undefined;
    if (resting == null && day && day.resting != null) {
      var t = new Date(day.updatedAt);
      var hours = t.getHours() + t.getMinutes() / 60;
      if (iso(t) === today && hours >= 3) resting = (day.resting * 24) / hours;
    }
    var p = s.profile || {};
    if (resting == null && p.weightKg && p.heightCm && p.age && p.sex) {
      resting = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161);
    }
    if (day && day.resting != null && (resting == null || day.resting > resting)) resting = day.resting;
    var active = (day && day.active) || 0;

    var budget;
    if (s.budget !== 'goal' && resting != null) budget = Math.round(resting) + active - Math.max(0, s.deficit || 0);
    else budget = ((s.targets && s.targets.kcal) || 2000) + active;
    var left = budget - eaten;

    var big = $('n-big');
    big.textContent = fmt(Math.abs(left));
    big.classList.toggle('big--over', left < 0);
    $('n-caption').textContent = left < 0 ? 'calories over today' : 'calories left today';
    var burned = day ? (day.resting || 0) + active : null;
    $('n-meta').textContent = eaten
      ? fmt(eaten) + ' eaten' + (burned ? ' · ' + fmt(burned) + ' burned so far' : '')
      : 'Nothing logged yet today · ' + fmt(budget) + ' budget';
  }

  /* ---------- Flight Log: published logbook + changes made on this device ---------- */

  function parseCsv(text) {
    var lines = text.trim().split(/\r?\n/);
    var head = lines.shift().split(',');
    return lines.map(function (line) {
      var cells = line.split(',');
      var row = {};
      head.forEach(function (k, i) {
        row[k.trim()] = (cells[i] || '').trim();
      });
      return row;
    });
  }
  function rowKey(r) {
    return (r.DATE + '|' + r.AIRLINE + r.FLIGHT + '|' + r.ORIGIN + '-' + r.DESTINATION).toUpperCase();
  }

  function flights() {
    var base = '/my-flight-log/';
    Promise.all([
      fetch(base + 'MyFlightLog.csv').then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.text();
      }),
      fetch(base + 'airports.json')
        .then(function (r) {
          return r.ok ? r.json() : {};
        })
        .catch(function () {
          return {};
        }),
    ])
      .then(function (res) {
        var local = read('my-flight-log:imported:v1') || {};
        var deleted = {};
        (local.deleted || []).forEach(function (k) {
          deleted[k] = true;
        });
        var rows = parseCsv(res[0])
          .filter(function (r) {
            return r.DATE && !deleted[rowKey(r)];
          })
          .concat(local.rows || []);
        var airports = Object.assign({}, res[1], local.airports || {});

        var flown = rows.filter(function (r) {
          return r.DATE <= today;
        });
        var miles = flown.reduce(function (t, r) {
          return t + (parseInt(r.DISTANCE, 10) || 0);
        }, 0);
        var countries = {};
        flown.forEach(function (r) {
          [r.ORIGIN, r.DESTINATION].forEach(function (c) {
            if (airports[c] && airports[c].country) countries[airports[c].country] = true;
          });
        });

        $('f-big').textContent = fmt(flown.length);
        $('f-meta').textContent = fmt(miles) + ' mi · ' + Object.keys(countries).length + ' countries';

        var upcoming = rows
          .filter(function (r) {
            return r.DATE > today;
          })
          .sort(function (a, b) {
            return a.DATE < b.DATE ? -1 : 1;
          })[0];
        if (upcoming) {
          var days = Math.round((parseDate(upcoming.DATE) - parseDate(today)) / 864e5);
          var when = days === 1 ? 'tomorrow' : 'in ' + days + ' days';
          var el = $('f-next');
          el.innerHTML = '';
          var route = document.createElement('b');
          route.textContent = upcoming.ORIGIN + ' → ' + upcoming.DESTINATION;
          el.appendChild(document.createTextNode('Next '));
          el.appendChild(route);
          el.appendChild(
            document.createTextNode(' · ' + parseDate(upcoming.DATE).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' · ' + when)
          );
          el.hidden = false;
        }
      })
      .catch(function () {
        $('f-meta').textContent = 'Couldn’t load the logbook right now';
      });
  }

  /* ---------- Notion lists ---------- */

  var editing = false;
  var saved = read('hub:links') || {};

  function linkFor(l) {
    return saved[l.id] || l.url;
  }

  function renderLists() {
    var ul = $('lists');
    ul.innerHTML = '';
    LISTS.forEach(function (l) {
      var li = document.createElement('li');
      var url = linkFor(l);
      if (editing) {
        li.className = 'list list--edit';
        var label = document.createElement('label');
        label.innerHTML = '<span class="list__name"></span>';
        label.firstChild.textContent = l.name;
        var input = document.createElement('input');
        input.type = 'url';
        input.placeholder = 'https://www.notion.so/…';
        input.value = url;
        input.addEventListener('change', function () {
          var v = input.value.trim();
          if (v && !/^https:\/\//i.test(v)) v = 'https://' + v;
          if (v) saved[l.id] = v;
          else delete saved[l.id];
          write('hub:links', saved);
        });
        label.appendChild(input);
        li.appendChild(label);
      } else {
        var a = document.createElement(url ? 'a' : 'button');
        a.className = 'list' + (url ? '' : ' list--empty');
        if (url) {
          a.href = url;
          a.target = '_blank';
          a.rel = 'noopener';
        } else {
          a.type = 'button';
          a.addEventListener('click', function () {
            toggleEdit(true);
          });
        }
        var text = document.createElement('span');
        text.className = 'list__text';
        var name = document.createElement('span');
        name.className = 'list__name';
        name.textContent = l.name;
        var about = document.createElement('span');
        about.className = 'list__about';
        about.textContent = l.about;
        text.appendChild(name);
        text.appendChild(about);
        var go = document.createElement('span');
        go.className = 'list__go';
        go.textContent = url ? 'Notion ↗' : 'Add link';
        a.appendChild(text);
        a.appendChild(go);
        li.appendChild(a);
      }
      ul.appendChild(li);
    });
  }

  function toggleEdit(on) {
    editing = on;
    $('edit-links').textContent = on ? 'Done' : 'Edit links';
    $('links-note').hidden = !on;
    renderLists();
    if (on) {
      var first = document.querySelector('.list--edit input');
      if (first) first.focus();
    }
  }

  $('edit-links').addEventListener('click', function () {
    toggleEdit(!editing);
  });

  nourish();
  flights();
  renderLists();

  // numbers change while the hub sits open in another tab
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') nourish();
  });
})();
