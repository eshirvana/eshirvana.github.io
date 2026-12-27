/* RIDGELINE
   Reads the skills list from the page and draws it as a mountain range:
   one category = one ridge, one tool = one peak. The hour sets the light. */
(function () {
  'use strict';

  var root = document.documentElement;
  var $ = function (id) { return document.getElementById(id); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  root.classList.add('js');

  /* ── Data, straight from the DOM ─────────────────────────── */
  var ranges = Array.from(document.querySelectorAll('.range')).map(function (el, i) {
    var items = Array.from(el.querySelectorAll('li'));
    return {
      el: el, items: items, index: i,
      name: el.querySelector('h3').textContent.trim(),
      tools: items.map(function (li) { return li.textContent; }),
      peaks: makePeaks(items.length, i + 1)
    };
  });
  var N = ranges.length;

  /* ── Terrain ─────────────────────────────────────────────── */
  function rand(n) { var s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }

  function makePeaks(n, seed) {
    return Array.from({ length: n }, function (_, j) {
      return {
        x: (j + 0.5 + (rand(seed * 31 + j) - 0.5) * 0.34) / n,
        h: 0.62 + 0.38 * rand(seed * 17 + j * 3),
        w: 0.36 / n
      };
    });
  }

  function noise(x, seed) {
    var i = Math.floor(x), f = x - i;
    var a = rand(i + seed * 57), b = rand(i + 1 + seed * 57);
    return a + (b - a) * f - 0.5;
  }

  /* Height at t (0..1): a sharp-topped density curve plus rock texture */
  function height(r, t) {
    var y = 0;
    r.peaks.forEach(function (p) {
      y = Math.max(y, p.h * Math.exp(-Math.pow(Math.abs(t - p.x) / p.w, 1.15)));
    });
    var s = r.index + 1;
    return Math.max(0, y + (noise(t * 26, s) * 0.12 + noise(t * 70, s + 9) * 0.05) * (0.35 + y));
  }

  function outline(r, w, base, amp, step) {
    var pts = [], x;
    for (x = 0; x < w; x += step) pts.push([x, base - amp * height(r, x / w)]);
    pts.push([w, base - amp * height(r, 1)]);
    return pts;
  }

  function toPath(pts) {
    return 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L');
  }

  /* The side of each peak that faces away from the sun */
  function shadePath(r, pts, w, amp, sunX) {
    return r.peaks.map(function (p, j) {
      var from = p.x - 0.35 * p.w, to = p.x + 0.35 * p.w;
      var top = pts.filter(function (q) { return q[0] / w > from && q[0] / w < to; })
        .reduce(function (a, b) { return b[1] < a[1] ? b : a; }, [p.x * w, Infinity]);
      if (top[1] === Infinity) return '';
      var dir = top[0] < sunX ? -1 : 1;
      var end = top[0] + dir * p.w * w * 1.25;
      var side = pts.filter(function (q) {
        return dir > 0 ? q[0] > top[0] && q[0] < end : q[0] < top[0] && q[0] > end;
      });
      if (dir < 0) side.reverse();
      if (!side.length) return '';
      var d = p.w * w * dir, h = amp * p.h, k = 0.8 + 0.4 * rand(j + r.index * 5);
      return toPath([top].concat(side, [
        [side[side.length - 1][0], top[1] + h * 1.25],
        [top[0] + d * 0.42 * k, top[1] + h * 0.95],
        [top[0] + d * 0.5, top[1] + h * 0.66],
        [top[0] + d * 0.08, top[1] + h * 0.5],
        [top[0] + d * 0.2 * k, top[1] + h * 0.24]
      ])) + 'Z';
    }).join('');
  }

  /* ── Light: hour, sky top, sky at horizon, far ridge, near ridge, sun ── */
  var LIGHT = [
    [0,    '#0a1036', '#2c3a80', '#34448a', '#151c48', '#e8edff'],
    [4.5,  '#111a4c', '#4a4b93', '#4a4f95', '#191d4d', '#e8edff'],
    [6,    '#2b3b85', '#f0a08e', '#9a78a8', '#2a2558', '#ffd9a8'],
    [8,    '#2f66ae', '#ffd7ad', '#a7a9c8', '#23406f', '#fff0c4'],
    [12,   '#1767b4', '#b5e0f6', '#8dbcdb', '#124a70', '#fffbe6'],
    [16.5, '#2766ac', '#ffe2b4', '#a9b3c8', '#1f4168', '#fff0b8'],
    [19,   '#353a86', '#ff9a5c', '#d8708a', '#2b1a48', '#ffd27a'],
    [20.5, '#1c2160', '#c0608a', '#73509a', '#1f1746', '#ffb08a'],
    [22,   '#0d143f', '#35408a', '#3c4a92', '#171d4a', '#e8edff'],
    [24,   '#0a1036', '#2c3a80', '#34448a', '#151c48', '#e8edff']
  ];

  var ICON = {
    cup: '<path d="M4 9h12v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v2.5M12 3v2.5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    camera: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4 7 7 0 0 0 20 14.5z"/>'
  };

  /* Footer line: from this hour on, until the next one */
  var SIGNOFF = [
    [0,    "It's late. The pipeline will still be broken tomorrow.", 'moon'],
    [5.5,  'Good light, fresh coffee, stale data.', 'cup'],
    [11,   "Harsh light. Photographers rest, pipelines don't.", 'sun'],
    [16.5, "Golden hour. Please don't deploy anything.", 'camera'],
    [20.5, "It's late. The pipeline will still be broken tomorrow.", 'moon']
  ];

  function mix(a, b, t) {
    var out = '#';
    for (var i = 1; i < 7; i += 2) {
      var x = parseInt(a.substr(i, 2), 16), y = parseInt(b.substr(i, 2), 16);
      out += Math.round(x + (y - x) * t).toString(16).padStart(2, '0');
    }
    return out;
  }

  /* Black or white, whichever reads better on the colour */
  function inkOn(hex) {
    var lum = [0.2126, 0.7152, 0.0722].reduce(function (sum, k, i) {
      var v = parseInt(hex.substr(1 + i * 2, 2), 16) / 255;
      return sum + k * (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
    }, 0);
    return lum > 0.18 ? '#000008' : '#ffffff';
  }

  function lightAt(hour) {
    var i = 1;
    while (LIGHT[i][0] < hour) i++;
    var a = LIGHT[i - 1], b = LIGHT[i], t = (hour - a[0]) / (b[0] - a[0]);
    var c = a.slice(1).map(function (v, k) { return mix(v, b[k + 1], t); });
    return { top: c[0], horizon: c[1], far: c[2], near: c[3], sun: c[4] };
  }

  /* ── Scene ───────────────────────────────────────────────── */
  var scene = $('scene'), crest = $('crest'), intro = $('intro'), caption = $('caption');
  var captionText = caption.textContent;
  var geo = null, hour = 19;

  function pine(x, y, s) {
    var tiers = [0, 1, 2].map(function (k) {
      var w = s * (0.17 + k * 0.08), top = y - s + k * s * 0.24, bot = top + s * 0.42;
      return 'M' + x + ' ' + top + 'Q' + (x + w * 0.35) + ' ' + (bot - s * 0.1) + ' ' + (x + w) + ' ' + bot +
        'Q' + x + ' ' + (bot - s * 0.07) + ' ' + (x - w) + ' ' + bot +
        'Q' + (x - w * 0.35) + ' ' + (bot - s * 0.1) + ' ' + x + ' ' + top + 'Z';
    }).join('');
    return '<path d="' + tiers + 'M' + (x - s * 0.03) + ' ' + (y - s * 0.12) + 'h' + s * 0.06 + 'v' + s * 0.14 + 'h' + -s * 0.06 + 'z"/>';
  }

  /* Someone with a tripod, about 62 units tall, feet at 0,0 */
  var PHOTOGRAPHER =
    '<g fill="none" stroke="#14122e" stroke-linecap="round">' +
      '<path d="M27 -38L18 1M27 -38L28 2M27 -38L37 0" stroke-width="2"/>' +
      '<path d="M-3 -23L-5 0M4 -23L7 0" stroke-width="6"/></g>' +
    '<path d="M-9 -22Q-10 -47 0 -48Q9 -47 9 -22Z" fill="#ff5a3c"/>' +
    '<path d="M-9 -22Q-10 -47 0 -48Q-5 -36 -2 -22Z" fill="#c93a2b"/>' +
    '<path d="M3 -42L19 -41" stroke="#ff5a3c" stroke-width="5.5" stroke-linecap="round"/>' +
    '<circle cx="2" cy="-54" r="6" fill="#e9b08d"/>' +
    '<path d="M-5 -54Q-5 -63 3 -62Q9 -61 8 -55Z" fill="#ffd24a"/>' +
    '<path d="M18 -47h14v10h-14zM32 -45h7v6h-7z" fill="#14122e"/>';

  function build() {
    var W = scene.clientWidth, H = scene.clientHeight, narrow = W < 700;
    var textEnd = intro.offsetTop + intro.offsetHeight;
    var crestLine = Math.max(H * 0.45, textEnd + 14);          /* highest summit */
    var amp = clamp(H * 0.17, 90, narrow ? 100 : 170);
    var first = crestLine + amp, last = H * (narrow ? 0.88 : 0.9);
    var step = narrow ? 3 : 4;
    geo = { W: W, H: H, narrow: narrow, crestLine: crestLine, amp: amp, lines: [] };

    ranges.forEach(function (r, i) {
      var base = first + (last - first) * i / Math.max(1, N - 1);
      geo.lines.push(outline(r, W, base, amp * (1 - 0.3 * i / N), step));
    });

    var stars = '';
    for (var s = 0; s < 110; s++) {
      var starX = rand(s + 3) * W, starY = rand(s + 400) * crestLine * 1.15;
      if (starY < 70 || (starY < textEnd + 6 && starX < intro.offsetLeft + intro.offsetWidth + 12)) continue;   /* keep text clear */
      stars += '<circle cx="' + starX.toFixed(1) + '" cy="' + starY.toFixed(1) +
        '" r="' + (0.5 + rand(s + 900) * 1.1).toFixed(2) + '"/>';
    }

    var g0 = H * (narrow ? 0.85 : 0.86);
    var slope = function (x) { var t = x / W; return g0 + H * 0.045 * Math.sin(t * 3.4 + 2.3) - H * 0.02 * t; };
    var snow = [];
    for (var x = 0; x <= W + 20; x += 20) snow.push([x, slope(x)]);
    var px = W * (narrow ? 0.62 : 0.58), k = clamp(H / 760, 0.9, 1.3) * (narrow ? 0.85 : 1.1);
    var pines = (narrow ? [[0.86, 58], [0.95, 82]] : [[0.8, 74], [0.835, 104], [0.9, 88], [0.935, 132], [0.985, 108], [0.03, 84], [0.07, 58]])
      .map(function (p) { return pine(p[0] * W, slope(p[0] * W) + 6, p[1] * H / 850); }).join('');

    scene.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    scene.innerHTML =
      '<defs>' +
        '<radialGradient id="gold" cx=".5" cy="0" r=".5" gradientTransform="scale(1 2)"><stop offset=".25" stop-color="#ffd27a"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>' +
        '<linearGradient id="sky" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="' + (crestLine + amp) + '">' +
          '<stop class="c-top" offset="' + ((textEnd - 10) / (crestLine + amp)).toFixed(3) + '"/><stop class="c-hor" offset="1"/></linearGradient>' +
        '<radialGradient id="glow"><stop class="c-sun" offset="0" stop-opacity=".6"/><stop class="c-sun" offset="1" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="rim" gradientUnits="userSpaceOnUse" r="' + W * 0.5 + '"><stop class="c-sun" offset="0" stop-opacity=".95"/><stop class="c-sun" offset="1" stop-opacity=".12"/></radialGradient>' +
      '</defs>' +
      '<rect width="100%" height="100%" fill="url(#sky)"/>' +
      '<g id="stars" fill="#fff">' + stars + '</g>' +
      '<circle id="halo" r="' + W * (narrow ? 0.2 : 0.16) + '" fill="url(#glow)"/>' +
      '<g id="disc"></g>' +
      ranges.map(function (r, i) {
        return '<g class="depth" style="--i:' + i + '"><g class="ridge" data-i="' + i + '" style="--i:' + i + '">' +
          '<path class="face" fill="var(--r' + i + ')" d="' + toPath([[-9, H + 200]].concat([[-9, geo.lines[i][0][1]]], geo.lines[i], [[W + 9, geo.lines[i][geo.lines[i].length - 1][1]], [W + 9, H + 200]])) + 'Z"/>' +
          '<path class="shade"/></g></g>';
      }).join('') +
      '<g fill="var(--near)">' + pines + '</g>' +
      '<path class="snow" d="' + toPath(snow) + 'V' + (H + 5) + 'H0Z"/>' +
      '<g transform="translate(' + px + ' ' + (slope(px) + 5) + ') scale(' + k + ')">' + PHOTOGRAPHER + '</g>';

    drawRows();
    paint();
  }

  function ridgeSvg(r, w, h, fill) {
    return '<path fill="' + fill + '" d="' + toPath([[0, h]].concat(outline(r, w, h, h * 0.92, 3), [[w, h]])) + 'Z"/>';
  }

  /* What appears on a peak when its tool is pointed at: gold light and a flag */
  function summit(r, p, j, w, h) {
    var pts = outline(r, w, h, h * 0.92, 2).filter(function (q) { return Math.abs(q[0] / w - p.x) < p.w * 1.1; });
    var top = pts.reduce(function (a, b) { return b[1] < a[1] ? b : a; }), f = h < 60 ? 0.7 : 1;
    return '<g class="summit" data-j="' + j + '"><path fill="url(#gold)" d="' + toPath([[pts[0][0], h]].concat(pts, [[pts[pts.length - 1][0], h]])) + 'Z"/>' +
      '<g transform="translate(' + top[0].toFixed(1) + ' ' + top[1].toFixed(1) + ') scale(' + f + ')"><path class="flag" d="M0 2V-21M0-20.5 14-15.5 0-10.5"/></g></g>';
  }

  function drawRows() {
    ranges.forEach(function (r, i) {
      if (!r.svg) {
        r.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        r.svg.setAttribute('aria-hidden', 'true');
        r.el.querySelector('.terrain').prepend(r.svg);
      }
      var w = r.svg.clientWidth, h = r.svg.clientHeight;
      r.svg.innerHTML = ridgeSvg(r, w, h, 'var(--r' + i + ')') + r.peaks.map(function (p, j) { return summit(r, p, j, w, h); }).join('');
      r.items.forEach(function (li, j) {
        var p = r.peaks[j], top = 0;
        for (var t = p.x - p.w * 0.5; t < p.x + p.w * 0.5; t += 0.002) top = Math.max(top, height(r, t));
        li.style.setProperty('--x', p.x);
        li.style.setProperty('--y', top * h * 0.92);
      });
    });
    crest.innerHTML = ridgeSvg(ranges[4 % N], crest.clientWidth, crest.clientHeight, 'var(--near)');
  }

  function paint() {
    var c = lightAt(hour), g = geo;
    var day = hour >= 5.5 && hour <= 20.5;
    var t = day ? (hour - 5.5) / 15 : ((hour + 24 - 20.5) % 24) / 9;   /* 0 rise .. 1 set */
    var low = g.crestLine + g.amp * 0.75;
    var high = g.narrow ? g.crestLine + 4 : g.H * 0.17;
    var sx = g.W * (g.narrow ? 0.5 + 0.42 * t : 0.6 + 0.32 * t), sy = low - (low - high) * Math.pow(Math.sin(Math.PI * t), 0.8);
    var R = g.narrow ? 24 : clamp(g.H * 0.052, 34, 56);

    root.style.setProperty('--near', c.near);
    root.style.setProperty('--sky', c.top);
    ranges.forEach(function (r, i) {
      var fill = mix(c.far, c.near, Math.pow(i / Math.max(1, N - 1), 0.85));
      root.style.setProperty('--r' + i, fill);
      root.style.setProperty('--on' + i, inkOn(fill));
    });
    root.dataset.ground = hour >= 6 && hour < 20 ? 'day' : 'night';
    document.querySelector('meta[name="theme-color"]').content = c.top;

    var tint = function (cls, color) {
      scene.querySelectorAll(cls).forEach(function (s) { s.setAttribute('stop-color', color); });
    };
    tint('.c-top', c.top); tint('.c-hor', c.horizon); tint('.c-sun', c.sun);
    $('stars').setAttribute('opacity', hour < 12 ? clamp((6 - hour) / 1.5, 0, 0.9) : clamp((hour - 19.5) / 1.5, 0, 0.9));
    ['halo', 'rim'].forEach(function (id) { $(id).setAttribute('cx', sx); $(id).setAttribute('cy', sy); });
    $('halo').setAttribute('opacity', (day ? 1 : 0.45) * (g.narrow ? 0.55 : 1));
    $('disc').innerHTML = day
      ? '<circle cx="' + sx + '" cy="' + sy + '" r="' + R + '" fill="' + c.sun + '"/>'
      : '<path fill="' + c.sun + '" transform="translate(' + sx + ' ' + sy + ') scale(' + R * 0.8 + ') rotate(-28)" d="M.35 -.94A1 1 0 1 0 .35 .94A.98 .98 0 0 1 .35 -.94Z"/>';

    scene.querySelectorAll('.shade').forEach(function (el, i) {
      el.setAttribute('d', shadePath(ranges[i], g.lines[i], g.W, g.amp * (1 - 0.3 * i / N), sx));
    });

    var line = SIGNOFF.filter(function (s) { return s[0] <= hour; }).pop();
    $('signoff').textContent = line[1];
    $('signicon').innerHTML = ICON[line[2]];
    root.dataset.sky = day ? 'sun' : 'moon';

    var mins = Math.round(hour * 60);
    var label = String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
    $('clock').textContent = label;
    $('hour').value = hour;
    $('hour').setAttribute('aria-valuetext', label);
  }

  /* ── Controls ────────────────────────────────────────────── */
  function localHour() { var d = new Date(); return d.getHours() + d.getMinutes() / 60; }

  var asked = parseFloat(new URLSearchParams(location.search).get('hour'));   /* e.g. /?hour=19 */
  var following = !(asked >= 0 && asked < 24);
  hour = following ? localHour() : asked;
  $('light').hidden = false;
  $('now').classList.toggle('off', following);

  $('hour').addEventListener('input', function () {
    following = false;
    hour = parseFloat(this.value);
    this.nextElementSibling.classList.remove('off');
    paint();
  });
  $('now').addEventListener('click', function () {
    following = true;
    hour = localHour();
    $('hour').focus();
    this.classList.add('off');
    paint();
  });
  setInterval(function () { if (following) { hour = localHour(); paint(); } }, 60000);

  /* Point at a tool, or at its peak, to plant a flag on it */
  ranges.forEach(function (r) {
    var plant = function (j) {
      r.items.forEach(function (li, k) { li.classList.toggle('on', k === j); });
      r.svg.querySelectorAll('.summit').forEach(function (g, k) { g.classList.toggle('on', k === j); });
    };
    r.el.addEventListener('pointerover', function (e) {
      var g = e.target.closest('.summit'), li = e.target.closest('li');
      plant(g ? +g.dataset.j : li ? r.items.indexOf(li) : -1);
    });
    r.el.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') plant(-1); });
  });

  /* Point at a ridge to name it, click to find it in the list */
  var picked = -1;
  function select(i) {
    scene.querySelectorAll('.ridge').forEach(function (el, k) { el.classList.toggle('on', k === i); });
    if (i === picked) return;
    picked = i;
    caption.classList.toggle('picked', i >= 0);
    caption.textContent = i < 0 ? captionText : '';
    if (i < 0) return;

    var add = function (parent, tag, text) {
      var el = document.createElement(tag);
      el.textContent = text;
      return parent.appendChild(el);
    };
    caption.style.setProperty('--fill', 'var(--r' + i + ')');
    caption.style.setProperty('--on', 'var(--on' + i + ')');
    caption.appendChild(ranges[i].el.querySelector('h3 svg').cloneNode(true));
    add(caption, 'strong', ranges[i].name);
    var tags = add(caption, 'span', '');
    ranges[i].tools.forEach(function (tool, k) { add(tags, 'i', tool).style.setProperty('--k', k); });
  }
  function ridgeOf(e) { var el = e.target.closest('.ridge'); return el ? +el.dataset.i : -1; }
  scene.addEventListener('pointermove', function (e) { select(ridgeOf(e)); });
  scene.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') select(-1); });
  scene.addEventListener('click', function (e) {
    var i = ridgeOf(e);
    select(i);
    if (i < 0 || !matchMedia('(hover: hover)').matches) return;       /* touch: just name it */
    ranges.forEach(function (r, k) { r.el.classList.toggle('hit', k === i); });
    ranges[i].el.scrollIntoView({ block: 'start' });
  });

  /* Redraw only when the width or hero height really changes, or the font arrives */
  var size = '';
  function resize() {
    var next = [scene.clientWidth, scene.clientHeight, intro.offsetHeight].join();
    if (next !== size) { size = next; build(); }
  }
  resize();
  setTimeout(function () { root.classList.add('settled'); }, 3400);   /* don't replay the rise on resize */
  new ResizeObserver(resize).observe(scene);
  new ResizeObserver(resize).observe(intro);
}());
