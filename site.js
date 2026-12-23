// Four small toys, one per game, and the WinBall soundtrack. No libraries, no tracking.
{
const $ = s => document.querySelector(s);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const wait = ms => new Promise(r => setTimeout(r, still.matches ? ms / 4 : ms));
const move = (el, frames, o) => el.animate(frames, {fill: 'forwards', ...o, duration: still.matches ? 1 : o.duration}).finished;
const put = (src, box) => { const i = new Image(); i.src = src; i.alt = ''; box.append(i); return i; };

/* Sound: recordings from the games. Nothing is fetched or played until the button is pressed. */
const sound = (() => {
  const key = $('#hear'), kept = {}, beds = {}, LOUD = {zomplunk: .34, crowd: .3, marblemau: .4, combobble: .34, winball: .3};
  const OWN = {zomplunk: ['zomplunk', 'crowd'], marblemau: ['marblemau'], combobble: ['combobble'], winball: ['winball']};
  const FIRST = {zomplunk: 'z-hatch z-fall z-win z-groan0 z-groan1 z-groan2', marblemau: 'm-hit m-burst m-cascade m-sun m-meow m-hiss', combobble: 'c-lift c-put c-bee c-wings c-season c-gust c-note0 c-note1 c-note2 c-note3 c-note4 c-note5', winball: 'w-touch w-wall w-land'};
  let ctx, out, on = false, here = '', quiet = false;
  const get = n => kept[n] ||= fetch('/assets/sound/' + n + '.mp3').then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).catch(() => { delete kept[n]; return null; });
  function play(n, loud = .6, rate = 1, late = 0) {
    if (!on || document.hidden) return; const asked = ctx.currentTime;
    get(n).then(b => { if (!b || !on || ctx.currentTime - asked > .5) return; const a = ctx.createBufferSource(), g = ctx.createGain(); a.buffer = b; a.playbackRate.value = rate; g.gain.value = loud; a.connect(g).connect(out); a.start(ctx.currentTime + late); });
  }
  const fade = (g, to, t) => { const n = ctx.currentTime; g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(to, n + t); };
  function mix() {
    if (!ctx) return;
    const want = on && !quiet ? OWN[here] || [] : [];
    for (const n in beds) if (!want.includes(n)) { const b = beds[n]; delete beds[n]; if (b.a) { fade(b.g, 0, .9); b.a.stop(ctx.currentTime + 1); } }
    for (const n of want) if (!beds[n]) {
      const b = beds[n] = {};
      get(n).then(d => { if (!d || beds[n] !== b) return; b.a = ctx.createBufferSource(); b.g = ctx.createGain(); b.g.gain.value = 0; b.a.buffer = d; b.a.loop = true; b.a.connect(b.g).connect(out); b.a.start(); fade(b.g, LOUD[n], 1.4); });
    }
    if (on && FIRST[here]) FIRST[here].split(' ').forEach(get);
  }
  function flip() {
    if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createDynamicsCompressor(); const v = ctx.createGain(); v.gain.value = .8; out.connect(v).connect(ctx.destination); }
    on = !on; key.setAttribute('aria-pressed', on); key.lastElementChild.textContent = on ? 'Sound is on' : 'Sound is off';
    if (on) { ctx.resume(); play('ident', .55); }
    mix();
  }
  if (key && (window.AudioContext || window.webkitAudioContext)) { key.hidden = false; key.addEventListener('click', flip); document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : on && ctx.resume(); }); }
  return {play, world: n => { if (n !== here) { here = n; mix(); } }, hush: q => { quiet = q; mix(); }};
})();

/* What floats in the air of a world. Few soft shapes, only while the scene is on screen. */
function air(box, kind) {
  const cv = box.querySelector('.air'); if (!cv || still.matches) return {puff() {}, kind() {}};
  const g = cv.getContext('2d'), rnd = (a, b) => a + Math.random() * (b - a); let W = 0, H = 0, bits = [], seen = false, raf = 0, last = 0, wind = 0, px = 0;
  const KIND = {
    feather: {n: 14, c: ['#ffffff', '#ffd2a8', '#ffb06b'], r: [7, 14], v: [14, 30], sway: 26, a: .85},
    night: {n: 34, c: ['#ffe58a', '#fff3c4', '#ffd35c'], r: [2, 4.200], v: [-10, 4], sway: 20, glow: true, a: 1},
    sand: {n: 22, c: ['#fff0b8', '#ffd98a', '#ffffff'], r: [1.4, 3], v: [-4, 8], push: 34, sway: 8, a: .8},
    spring: {n: 28, c: ['#ff9fc9', '#ffd3e6', '#ffffff'], r: [8, 13], v: [22, 44], sway: 30, a: .95},
    summer: {n: 34, c: ['#fff6a8', '#ffe25c', '#ffffff'], r: [3, 6], v: [-16, -4], sway: 16, a: .9},
    autumn: {n: 26, c: ['#d9541e', '#b83a1a', '#f0a01e'], r: [10, 16], v: [30, 58], sway: 44, a: .95},
    winter: {n: 70, c: ['#ffffff'], r: [3, 7], v: [24, 52], sway: 14, a: .95},
    crowd: {n: 0, c: ['#ffffff'], r: [3, 6], v: [0, 0], sway: 0, a: 1}
  };
  let K = KIND[kind];
  const born = (y = rnd(0, H)) => ({x: rnd(0, W), y, r: rnd(...K.r), v: rnd(...K.v), c: K.c[Math.floor(rnd(0, K.c.length))], t: rnd(0, 6.300), s: rnd(.6, 1.400), k: kind, a: 0});
  function size() { const d = Math.min(devicePixelRatio || 1, 1.500); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); bits = Array.from({length: Math.round(K.n * Math.min(1, .45 + W / 2200))}, () => born()); }
  function draw(b) {
    g.globalAlpha = b.a; g.fillStyle = b.c;
    if (b.k === 'night') { g.globalAlpha = b.a * (.35 + .65 * Math.abs(Math.sin(b.t * 1.300))); g.shadowColor = b.c; g.shadowBlur = 12; }
    g.save(); g.translate(b.x, b.y); g.beginPath();
    if (b.spark) { g.globalAlpha = b.a; const r = b.r * 2.400; g.moveTo(0, -r); g.quadraticCurveTo(0, 0, r, 0); g.quadraticCurveTo(0, 0, 0, r); g.quadraticCurveTo(0, 0, -r, 0); g.quadraticCurveTo(0, 0, 0, -r); }
    else if (b.paper) { g.rotate(b.t); g.rect(-b.r, -b.r * .5 * Math.cos(b.t * 3), b.r * 2, b.r * Math.cos(b.t * 3)); }
    else if (b.k === 'feather' || b.k === 'spring' || b.k === 'autumn') { g.rotate(Math.sin(b.t) * .9 + b.s * 2); const r = b.r; g.moveTo(-r, 0); g.quadraticCurveTo(0, -r * .9, r, 0); g.quadraticCurveTo(0, r * .9, -r, 0); }
    else g.arc(0, 0, b.r, 0, 6.300);
    g.fill(); g.restore(); g.shadowBlur = 0;
  }
  function loop(now) {
    raf = 0; const t = Math.min(.05, (now - last) / 1000); last = now; g.clearRect(0, 0, W, H); wind *= 1 - 1.200 * t;
    for (const b of bits) {
      b.t += t * b.s * 1.600;
      if (b.life !== undefined) { b.life -= t; b.a = Math.min(1, b.life * 3); if (!b.spark) { b.vy += 260 * t; b.vx *= 1 - .9 * t; b.x += b.vx * t; b.y += Math.min(b.vy, 120) * t; } }
      else {
        b.a += ((b.k === kind ? K.a : 0) - b.a) * Math.min(1, t * 2.500); b.x += (Math.cos(b.t) * K.sway + (K.push || 0) + wind) * t; b.y += b.v * t;
        if (b.y > H + 14) { b.y = -12; b.x = rnd(0, W); } if (b.y < -16) { b.y = H + 8; b.x = rnd(0, W); } if (b.x > W + 16) b.x = -14; if (b.x < -16) b.x = W + 14;
      }
      draw(b);
    }
    bits = bits.filter(b => b.life === undefined ? b.k === kind || b.a > .03 : b.life > 0);
    if (seen && (bits.length || kind !== 'crowd')) raf = requestAnimationFrame(loop);
  }
  const wake = () => { if (!raf && seen) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) { if (cv.clientWidth !== W || cv.clientHeight !== H) size(); wake(); } }).observe(cv);
  new ResizeObserver(() => { if (seen && (cv.clientWidth !== W || cv.clientHeight !== H)) { size(); wake(); } }).observe(cv);
  if (kind !== 'crowd') addEventListener('scroll', () => { const d = scrollY - px; px = scrollY; if (seen) wind = Math.max(-160, Math.min(160, wind + d * .5)); }, {passive: true});
  return {
    kind(k) { if (k === kind) return; kind = k; K = KIND[k]; bits.push(...Array.from({length: Math.round(K.n * Math.min(1, .45 + W / 2200))}, () => born(rnd(-H * .6, H)))); wind = 150; wake(); },
    puff(n, x, y, colors, how = {}) { for (let i = 0; i < n; i++) bits.push({x: (x + rnd(-1, 1) * (how.wide || .03)) * W, y: (y + rnd(-1, 1) * (how.high || .02)) * H, vx: rnd(-1, 1) * (how.push || 170), vy: rnd(-1, -.35) * (how.up ?? 230), r: how.spark ? rnd(6, 11) : rnd(4, 7.500), c: colors[i % colors.length], t: rnd(0, 6), s: rnd(.8, 2), k: how.k || kind, a: 1, life: rnd(how.long || .9, (how.long || .9) * 1.900), spark: how.spark, paper: how.paper}); wake(); }
  };
}

/* Zomplunk: the horde lies on a hatch. Round bodies, gravity, two leaves that swing open. */
const pit = $('#pit');
if (pit) {
  const cv = pit.querySelector('.pile'), g = cv.getContext('2d'), sky = air(pit, 'feather'), key = $('#hatch'), say = $('#pitsay');
  const art = new Image(), pip = new Image(), glad = new Image();
  let moan = 0, W = 0, H = 0, R = 30, gap = 0, floor = 0, open = 0, state = 'fill', bodies = [], due = 0, seen = false, raf = 0, last = 0, calm = 0, total = 0;
  const slope = x => { const d = Math.max(0, Math.abs(x - W / 2) - gap); return floor - d * .2; };
  function size() {
    const d = Math.min(devicePixelRatio || 1, 2), w = pit.clientWidth, h = pit.clientHeight;
    if (w === W && h === H) return;
    W = w; H = h; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    R = Math.max(20, Math.min(36, W / 34)); gap = R * 3.1; floor = H - 40;
    total = Math.min(64, Math.round(W * 150 / (R * R * 4)) + 8);
    bodies = []; due = total; state = 'fill'; open = 0; key.disabled = false; wake();
  }
  const drop = () => bodies.push({x: W / 2 + (Math.random() - .5) * W * .7, y: -R - Math.random() * R * 6, vx: 0, vy: 60, a: Math.random() * 6.3, s: (Math.random() - .5) * 2, k: Math.floor(Math.random() * 24)});
  function step(t) {
    for (const b of bodies) { b.vy += 1700 * t; b.x += b.vx * t; b.y += b.vy * t; b.a += b.s * t; }
    for (let n = 0; n < 3; n++) {
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        for (let j = i + 1; j < bodies.length; j++) {
          const c = bodies[j], dx = c.x - b.x, dy = c.y - b.y, q = dx * dx + dy * dy, m = R * 1.72;
          if (q >= m * m || q < .01) continue;
          const l = Math.sqrt(q), nx = dx / l, ny = dy / l, o = (m - l) * .48, v = (c.vx - b.vx) * nx + (c.vy - b.vy) * ny;
          b.x -= nx * o; b.y -= ny * o; c.x += nx * o; c.y += ny * o;
          if (v < 0) { const p = v * .52; b.vx += nx * p; b.vy += ny * p; c.vx -= nx * p; c.vy -= ny * p; }
        }
        if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx) * .2; }
        if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx) * .2; }
        const hole = open > .5 && Math.abs(b.x - W / 2) < gap;
        const y = slope(b.x) - R * .86;
        if (!hole && b.y > y && b.y < floor + R) {
          b.y = y; if (b.vy > 0) b.vy *= -.12;
          const side = Math.abs(b.x - W / 2) > gap ? Math.sign(W / 2 - b.x) : 0;
          b.vx = b.vx * .985 + side * (open > .5 ? 26 : 2); b.s = b.vx / R * .8;
        }
      }
    }
    bodies = bodies.filter(b => b.y < H + R * 3);
  }
  function paint() {
    g.clearRect(0, 0, W, H);
    const back = g.createLinearGradient(0, 0, 0, H); back.addColorStop(0, '#4a24a0'); back.addColorStop(1, '#170836'); g.fillStyle = back; g.fillRect(0, 0, W, H);
    const s = R * 2.9;
    if (art.naturalWidth) for (const b of bodies) {
      const w = art.naturalWidth / 6, h = art.naturalHeight / 4;
      g.save(); g.translate(b.x, b.y); g.rotate(Math.sin(b.a) * .9); g.drawImage(art, b.k % 6 * w, Math.floor(b.k / 6) * h, w, h, -s / 2, -s / 2, s, s); g.restore();
    }
    g.fillStyle = '#7b52e0';
    for (const d of [-1, 1]) {
      const c = W / 2, e = d < 0 ? 0 : W;
      g.beginPath(); g.moveTo(c + d * gap, floor); g.lineTo(e, slope(e)); g.lineTo(e, H); g.lineTo(c + d * gap, H); g.fill();
      g.save(); g.translate(c + d * gap, floor + 4); g.rotate(-d * open * 1.45);
      g.fillStyle = '#ff7a14'; g.fillRect(d < 0 ? 0 : -gap, 0, gap, 16);
      g.fillStyle = '#23104a'; for (let k = 0; k < 3; k++) g.fillRect((d < 0 ? 0 : -gap) + gap * (.12 + k * .32), 0, gap * .14, 16);
      g.restore(); g.fillStyle = '#7b52e0';
    }
    const who = state === 'gone' ? glad : pip;
    if (who.naturalWidth && W > 1120) { const h = Math.min(330, H * .42), w = h * who.naturalWidth / who.naturalHeight, x = W - W * .125 - w / 2, y = H * .1; g.fillStyle = '#ff7a14'; g.beginPath(); g.roundRect(W - W * .125 - 150, y + h - 4, W * .125 + 170, 22, 11); g.fill(); g.drawImage(who, x, y, w, h); }
  }
  function loop(now) {
    raf = 0; const t = Math.min(.034, (now - last) / 1000 || .016); last = now;
    if (due > 0 && (state === 'fill') && Math.random() < t * 34) { drop(); due--; }
    open += ((state === 'open' ? 1 : 0) - open) * Math.min(1, t * 14);
    step(t / 2); step(t / 2); paint();
    if (state === 'open' && !bodies.length) {
      state = 'gone'; say.textContent = 'All of them. Pip can breathe.'; sound.play('z-win', .5); sky.puff(26, .5, .5, ['#ffffff', '#ffb06b', '#ff7a14'], {wide: .4, up: 300, long: 1.600});
      setTimeout(() => { state = 'fill'; due = total; key.disabled = false; say.textContent = 'Poke them, or let them drop.'; wake(); }, 2600);
    }
    const fast = bodies.some(b => Math.abs(b.vy) + Math.abs(b.vx) > 45);
    calm = fast || due > 0 || state === 'open' || open > .01 ? 0 : calm + t;
    if (seen && calm < 1.2) raf = requestAnimationFrame(loop);
  }
  function wake() { calm = 0; if (!raf && seen) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  pit.addEventListener('pointermove', e => {
    const q = cv.getBoundingClientRect(), k = W / q.width, x = (e.clientX - q.left) * k, y = (e.clientY - q.top) * k; let hit = false;
    for (const b of bodies) { const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy) || 1; if (d < R * 2.6) { const p = (1 - d / (R * 2.6)) * 420; b.vx += dx / d * p; b.vy += dy / d * p - p * .5; hit = true; } }
    if (hit) { wake(); if (performance.now() - moan > 700) { moan = performance.now(); sound.play('z-groan' + Math.floor(Math.random() * 3), .4, .9 + Math.random() * .3); } }
  });
  key.addEventListener('click', () => { if (state !== 'fill') return; state = 'open'; due = 0; key.disabled = true; say.textContent = 'There they go.'; sound.play('z-hatch', .7); sound.play('z-fall', .7, 1, .12); sky.puff(20, .5, .96, ['#ffffff', '#c9b2ff', '#a5dc3c'], {wide: .12, up: 420, push: 240}); wake(); });
  new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) { if (!art.src) { art.src = '/assets/zomplunk/horde.webp'; pip.src = '/assets/zomplunk/pip-shout.webp'; glad.src = '/assets/zomplunk/pip.webp'; } size(); wake(); } }).observe(pit);
  new ResizeObserver(() => { if (seen) size(); }).observe(pit);
}

/* Marblemau: a heart joins two hearts, the ends pull together and the drops match as well. */
const chain = $('#chain');
if (chain) {
  const rail = chain.querySelector('.rail'), key = $('#shoot'), say = $('#chainsay'), dir = '/assets/marblemau/', sky = air(chain, 'night'), apep = chain.querySelector('.apep');
  let row = [], shot, size = 56, busy = true, k = 0;
  const at = i => `translateX(${i * size}px)`;
  function deal() {
    size = Math.max(38, Math.min(76, rail.clientWidth / 14)); const room = Math.ceil(rail.clientWidth / size), odd = ['clover', 'diamond', 'clover', 'star', 'diamond']; k = Math.max(0, Math.floor((room - 8) / 2)); chain.style.setProperty('--o', size + 'px');
    rail.replaceChildren(); chain.querySelectorAll('.pts,.fly').forEach(e => e.remove());
    const side = n => Array.from({length: n}, (_, i) => odd[i % 5]);
    const all = [...side(k).reverse(), 'star', 'drop', 'drop', 'heart', 'heart', 'drop', 'star', ...side(Math.max(0, room - k - 7))].map((n, i) => { const e = put(dir + n + '.webp', rail); e.style.transform = at(i); return e; });
    row = all.slice(k);
    shot = put(dir + 'heart.webp', key); shot.className = 'fly';
    busy = false; say.textContent = chain.classList.contains('day') ? 'Night falls again. Tap Mau to shoot the heart.' : 'It is night. Tap Mau to win the sun back.'; chain.classList.remove('day'); sky.kind('night');
  }
  function points(text, i) {
    const p = document.createElement('span'); p.className = 'pts'; p.textContent = text; p.style.left = rail.offsetLeft + (k + i + .5) * size + 'px'; p.style.top = rail.offsetTop - 10 + 'px'; chain.append(p);
    move(p, [{transform: 'translateY(0)', opacity: 1}, {transform: 'translateY(-46px)', opacity: 1, offset: .7}, {transform: 'translateY(-56px)', opacity: 0}], {duration: 1300});
  }
  const pop = list => Promise.all(list.map((e, k) => move(e, [{scale: 1}, {scale: 1.25, offset: .4}, {scale: 0}], {duration: 330, delay: still.matches ? 0 : k * 40})));
  const recoil = d => { if (!still.matches) apep.animate([{rotate: '0deg', translate: '0 0'}, {rotate: -d + 'deg', translate: -d * 2 + 'px 0', offset: .25}, {rotate: d * .4 + 'deg', offset: .6}, {rotate: '0deg', translate: '0 0'}], {duration: 700, easing: 'ease-out'}); };
  const slide = (e, a, b) => { e.style.transform = at(k + b); return move(e, [{transform: at(k + a)}, {transform: at(k + b)}], {duration: 260, easing: 'cubic-bezier(.5,0,.8,.6)'}); };
  key.addEventListener('click', async () => {
    if (busy) return; busy = true; sound.play('m-hit', .8);
    const s = shot.getBoundingClientRect(), r = rail.getBoundingClientRect(), z = r.width / rail.clientWidth || 1, tx = (r.left - s.left) / z + (k + 5) * size, ty = (r.top - s.top) / z; const tail = (a, b) => row.slice(6).map((e, i) => slide(e, i + a, i + b));
    slide(row[5], 5, 6); tail(6, 7);
    await move(shot, [{transform: 'none'}, {transform: `translate(${tx}px,${ty}px)`}], {duration: 320, easing: 'cubic-bezier(.2,.4,.6,1)'});
    say.textContent = 'Three hearts. Now watch the drops.'; points('+300', 4); sound.play('m-burst', .7); recoil(6);
    await pop([row[3], row[4], shot]); await wait(200);
    await Promise.all([slide(row[5], 6, 3), ...tail(7, 4)]);
    points('+600', 2); say.textContent = 'Two matches with one shot. The sun is back.'; sound.play('m-cascade', .7); sound.play('m-hiss', .5, 1, .1); sound.play('m-sun', .7, 1, .35); sound.play('m-meow', .5, 1, 1.100); recoil(14); chain.classList.add('day'); sky.kind('sand');
    await pop([row[1], row[2], row[5]]);
    await Promise.all(tail(4, 1)); await wait(6500); deal();
  });
  deal();
  let w = chain.clientWidth; new ResizeObserver(() => { if (!busy && chain.clientWidth !== w) { w = chain.clientWidth; deal(); } }).observe(chain);
}

/* Combobble: six around one. Close the ring and the bee in the middle wakes up. */
const comb = $('#comb');
if (comb) {
  const box = comb.querySelector('.cells'), key = $('#place'), wax = key.firstElementChild, say = $('#combsay'), dir = '/assets/combobble/';
  const ring = [[-.5, -1, 'red'], [.5, -1, 'teal'], [1, 0, 'green'], [.5, 1, 'pink'], [-.5, 1, 'red'], [-1, 0, 'indigo']];
  const YEAR = ['spring', 'summer', 'autumn', 'winter'], TOLD = ['Spring again. One gap left, tap the wax.', 'Summer. One gap left, tap the wax.', 'Autumn. One gap left, tap the wax.', 'Winter, with northern lights. One gap left, tap the wax.'], sky = air(comb, 'spring');
  let bits = [], bee, busy = true, year = 0;
  const cell = (n, x, y) => { const e = put(dir + n + '.webp', box); e.style.setProperty('--x', x); e.style.setProperty('--y', y); return e; };
  function deal() {
    box.replaceChildren(); cell('cell', 0, 0); ring.forEach(([x, y]) => cell('cell', x, y));
    bits = ring.map(([x, y, n], i) => i === 3 ? null : cell(n, x, y)); bee = cell('asleep', 0, 0);
    wax.getAnimations().forEach(a => a.cancel()); wax.style.visibility = ''; key.disabled = false; busy = false;
    say.textContent = year ? TOLD[year % 4] : 'One gap left. Tap the wax to close the ring.';
  }
  function season() { comb.classList.remove(YEAR[year % 4]); year++; comb.classList.add(YEAR[year % 4]); sky.kind(YEAR[year % 4]); sound.play('c-gust', .7); sound.play('c-season', .4, 1, .5); }
  async function close() {
    if (busy) return; busy = true; key.disabled = true; sound.play('c-lift', .7);
    const last = cell('pink', .5, 1); box.append(bee); const a = last.getBoundingClientRect(), b = wax.getBoundingClientRect(); wax.style.visibility = 'hidden';
    await move(last, [{transform: `translate(${b.left - a.left}px,${b.top - a.top}px) scale(1.12)`}, {transform: 'none'}], {duration: 330, easing: 'cubic-bezier(.3,.7,.3,1.2)'});
    bits[3] = last; say.textContent = 'Six around one.'; sound.play('c-put', .8); for (let i = 0; i < 6; i++) sound.play('c-note' + i, .45, 1, .12 + i * .075);
    await Promise.all(bits.map((e, i) => move(e, [{scale: 1, filter: 'brightness(1)'}, {scale: 1.13, filter: 'brightness(1.5)', offset: .45}, {scale: 0, filter: 'brightness(1.6)'}], {duration: 620, delay: still.matches ? 0 : i * 45, easing: 'ease-in-out'})));
    bee.src = dir + 'bee.webp'; say.textContent = 'The bee wakes up, and the season turns.'; sound.play('c-bee', .6); sound.play('c-wings', .4, 1, .35); season();
    if (!still.matches) {
      const flap = setInterval(() => { bee.src = dir + (bee.src.endsWith('bee.webp') ? 'bee2.webp' : 'bee.webp'); }, 90);
      await move(bee, [{transform: 'none'}, {transform: 'translate(0,-12%) scale(1.15)', offset: .2}, {transform: 'translate(24%,-60%) rotate(8deg) scale(1.1)', offset: .55}, {transform: 'translate(-10%,-95%) rotate(-8deg) scale(1.05)', offset: .8}, {transform: 'translate(0,-90%)'}], {duration: 2200, easing: 'ease-in-out'});
      await wait(900); clearInterval(flap);
    } else await wait(8000);
    deal();
  }
  key.addEventListener('click', close); deal();
}

/* WinBall: keep the ball up. Lengths are in hundredths of the picture's width. */
const spot = $('#spot');
if (spot) {
  const stand = spot.querySelector('.stand'), ball = spot.querySelector('.ball'), skin = ball.firstElementChild, shade = spot.querySelector('.shade'), say = $('#spotsay'), sky = air(stand, 'crowd');
  const flashes = n => { for (let i = 0; i < n; i++) setTimeout(() => sky.puff(1, .5, .5, ['#ffffff'], {wide: .48, high: .075, spark: true, long: .16}), Math.random() * 420); };
  let x = 0, y = 0, vx = 0, vy = 0, turn = 0, n = 0, best = 0, raf = 0, last = 0, u = 1, wall = 40, roof = 40;
  const size = () => { u = stand.clientWidth / 100; wall = Math.min(50, spot.clientWidth / u / 2) - 6; const lead = spot.querySelector(".lead"); roof = Math.max(14, (spot.clientHeight - lead.offsetTop - lead.offsetHeight) / u - 16.500); };
  const show = () => {
    ball.style.transform = `translate(${x * u}px,${-y * u}px)`; shade.style.transform = `translateX(${x * u}px) scale(${1 - Math.min(.6, y / 60)})`; shade.style.opacity = 1 - Math.min(.8, y / 45);
    const f = ((Math.floor(turn) % 12) + 12) % 12; skin.style.backgroundPosition = f % 4 * 100 / 3 + '% ' + Math.floor(f / 4) * 50 + '%';
  };
  const side = name => { const d = stand.querySelector(name); d.classList.add('hit'); setTimeout(() => d.classList.remove('hit'), 90); };
  function loop(now) {
    raf = 0; const t = Math.min(.034, (now - last) / 1000); last = now;
    vy -= 125 * t; x += vx * t; y += vy * t; turn += vx * t * .5 + Math.sign(vx || 1) * Math.abs(vy) * t * .12;
    if (Math.abs(x) > wall) { x = Math.sign(x) * wall; vx *= -.8; side(x < 0 ? '.red' : '.blue'); sound.play('w-wall', .7); }
    if (y > roof) { y = roof; vy = -Math.abs(vy) * .4; }
    if (y <= 0) {
      y = 0; if (vy < -14) sound.play('w-land', Math.min(.8, -vy / 90));
      if (n) { say.textContent = n > 1 && n >= best ? `${n} touches. That is your best.` : `${n} ${n === 1 ? 'touch' : 'touches'}. Your best is ${best}.`; n = 0; }
      if (vy < -14) { vy *= -.5; vx *= .7; } else { vy = 0; vx *= 1 - 2.4 * t; if (Math.abs(vx) < 1.2) { show(); ball.classList.add('rest'); return; } }
    }
    show(); raf = requestAnimationFrame(loop);
  }
  function kick(e) {
    size(); const r = ball.getBoundingClientRect(), off = e.clientX ? (r.left + r.width / 2 - e.clientX) / r.width : Math.random() - .5;
    vy = Math.min(78, Math.sqrt(250 * Math.max(6, Math.min(roof - 4, 31) - y * .55))); vx = vx * .35 + off * 46 + (Math.random() - .5) * 10; if (Math.abs(x) > wall * .7) vx -= Math.sign(x) * 14;
    n++; sound.play('w-touch', .7, .95 + Math.min(.4, n * .02)); flashes(Math.min(14, 3 + n)); if (n > 2 && n > best) sky.puff(Math.min(46, 12 + n * 4), .5, .32, ['#ff5a36', '#3f7bff', '#ffffff', '#ffc21a'], {wide: .4, high: .06, up: 120, push: 120, long: 1.500, paper: true}); best = Math.max(best, n); say.textContent = n === 1 ? 'Again, before it lands.' : n + ' touches';
    ball.classList.remove('rest'); if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
  }
  ball.addEventListener('pointerdown', e => { if (e.button === 0) kick(e); });
  ball.addEventListener('click', e => { if (e.detail === 0) kick(e); });
  new ResizeObserver(() => { size(); x = Math.max(-wall, Math.min(wall, x)); show(); }).observe(spot);
  ball.classList.add('rest');
}

/* The strip of seasons folds open under the pointer or finger */
const fold = [...document.querySelectorAll('.fold li')];
fold.forEach(li => ['pointerenter', 'click', 'focusin'].forEach(n => li.addEventListener(n, () => fold.forEach(o => o.classList.toggle('on', o === li)))));

/* The characters lean toward the pointer or finger */
const cast = [...document.querySelectorAll('.who, .lean')].map(e => ({e, x: 0, y: 0, tx: 0, ty: 0}));
if (cast.length && !still.matches) {
  let run = 0;
  const tick = () => {
    run = 0; let on = false;
    for (const c of cast) {
      c.x += (c.tx - c.x) * .12; c.y += (c.ty - c.y) * .12;
      if (Math.abs(c.tx - c.x) + Math.abs(c.ty - c.y) > .004) on = true;
      c.e.style.setProperty('--mx', (c.x * 16).toFixed(2) + 'px'); c.e.style.setProperty('--my', (Math.min(0, c.y) * 14).toFixed(2) + 'px'); c.e.style.setProperty('--mr', (c.x * 5).toFixed(2) + 'deg');
    }
    if (on) run = requestAnimationFrame(tick);
  };
  const look = ev => {
    for (const c of cast) { const r = c.e.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) continue; const f = v => Math.max(-1, Math.min(1, v)); c.tx = f((ev.clientX - r.left - r.width / 2) / (innerWidth * .4)); c.ty = f((ev.clientY - r.top - r.height / 2) / (innerHeight * .6)); }
    if (!run) run = requestAnimationFrame(tick);
  };
  addEventListener('pointermove', look, {passive: true}); addEventListener('pointerdown', look, {passive: true});
}

/* The layers of a scene shift with the pointer */
const deep = $('#spot');
if (deep && !still.matches && matchMedia('(hover: hover)').matches) {
  let x = 0, y = 0, tx = 0, ty = 0, run = 0;
  const tick = () => { run = 0; x += (tx - x) * .09; y += (ty - y) * .09; deep.style.setProperty('--px', x.toFixed(3)); deep.style.setProperty('--py', y.toFixed(3)); if (Math.abs(tx - x) + Math.abs(ty - y) > .004) run = requestAnimationFrame(tick); };
  deep.addEventListener('pointermove', e => { const r = deep.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width * 2 - 1; ty = (e.clientY - r.top) / r.height * 2 - 1; if (!run) run = requestAnimationFrame(tick); }, {passive: true});
}

/* The menu shows which game is on screen */
const links = [...document.querySelectorAll('.top nav a')].map(a => [a, document.getElementById(a.hash.slice(1))]).filter(p => p[1]);
const spy = new IntersectionObserver(es => es.forEach(e => { const a = links.find(p => p[1] === e.target)[0]; if (e.isIntersecting) { a.setAttribute('aria-current', 'true'); sound.world(e.target.id); } else { a.removeAttribute('aria-current'); if (!links.some(l => l[0].hasAttribute('aria-current'))) sound.world(''); } }), {rootMargin: '-45% 0px -54% 0px'});
links.forEach(p => spy.observe(p[1]));

/* A gate closes over this world and opens in the next one */
const LOGO = {zomplunk: ['--lime', '/assets/zomplunk/logo.webp'], marblemau: ['--gold', '/assets/marblemau/logo.webp'], combobble: ['--sky', '/assets/combobble/logo.webp'], winball: ['--navy', '/assets/winball/word.webp']};
let passing = false;
async function pass(id) {
  passing = true; const to = document.getElementById(id), gate = document.createElement('div'), [tint, logo] = LOGO[id];
  gate.className = 'gate'; gate.setAttribute('aria-hidden', 'true'); gate.style.setProperty('--c', `var(${tint})`); gate.append(document.createElement('i'), document.createElement('i')); const name = put(logo, gate); document.body.append(gate);
  to.querySelectorAll('.scene img').forEach(i => { i.loading = 'eager'; });
  const guard = setTimeout(() => { gate.remove(); passing = false; to.scrollIntoView({behavior: 'instant', block: 'start'}); }, 5000);
  const [a, b] = gate.children, leaf = (e, way, shut, ms, easing) => move(e, [{transform: `translateX(${shut ? way * 101 : 0}%)`}, {transform: `translateX(${shut ? 0 : way * 101}%)`}], {duration: ms, easing});
  try {
    sound.play('gate', .6);
    await Promise.all([leaf(a, -1, true, 340, 'cubic-bezier(.5,0,.8,.5)'), leaf(b, 1, true, 340, 'cubic-bezier(.5,0,.8,.5)')]);
    to.scrollIntoView({behavior: 'instant', block: 'start'}); if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
    await Promise.race([name.decode().catch(() => {}), wait(300)]);
    await move(name, [{scale: 0}, {scale: 1.120, offset: .7}, {scale: 1}], {duration: 300, easing: 'ease-out'}); await wait(230);
    move(name, [{scale: 1, opacity: 1}, {scale: 1.500, opacity: 0}], {duration: 300, easing: 'ease-in'}); sound.play('gate', .5, .8);
    await Promise.all([leaf(a, -1, false, 460, 'cubic-bezier(.6,0,.2,1)'), leaf(b, 1, false, 460, 'cubic-bezier(.6,0,.2,1)')]);
  } finally { clearTimeout(guard); gate.remove(); passing = false; to.tabIndex = -1; to.focus({preventScroll: true}); }
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a || !LOGO[a.hash.slice(1)] || still.matches || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault(); if (!passing) pass(a.hash.slice(1));
});

/* WinBall soundtrack */
const list = [...document.querySelectorAll('.player button')], seek = $('#seek');
if (list.length) {
  const au = new Audio(); au.preload = 'none'; let now = -1, held = false;
  const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  const mark = () => list.forEach((b, i) => b.setAttribute('aria-pressed', i === now && !au.paused));
  const play = i => { if (i !== now) { now = i; au.src = list[i].dataset.src; } seek.disabled = false; au.play().catch(mark); };
  list.forEach((b, i) => b.addEventListener('click', () => i === now && !au.paused ? au.pause() : play(i)));
  au.addEventListener('play', mark); au.addEventListener('pause', mark);
  au.addEventListener('ended', () => play((now + 1) % list.length));
  au.addEventListener('timeupdate', () => { if (!au.duration) return; if (!held) seek.value = au.currentTime / au.duration * 1000; list[now].lastElementChild.textContent = clock(au.currentTime) + ' / ' + clock(au.duration); });
  seek.addEventListener('input', () => { held = true; });
  seek.addEventListener('change', () => { held = false; if (au.duration) au.currentTime = seek.value / 1000 * au.duration; });
  const films = [...document.querySelectorAll('.film video')], hush = but => films.forEach(f => { if (f !== but) f.pause(); });
  const calm = () => sound.hush(!au.paused || films.some(f => !f.paused && !f.ended));
  films.forEach(f => { f.addEventListener('play', () => { au.pause(); hush(f); calm(); }); f.addEventListener('pause', calm); f.addEventListener('ended', calm); }); au.addEventListener('play', () => { hush(); calm(); }); au.addEventListener('pause', calm); mark();
}
}
