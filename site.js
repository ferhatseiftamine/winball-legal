// Four small toys, one per game, and the WinBall soundtrack. No libraries, no tracking.
{
const $ = s => document.querySelector(s);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const wait = ms => new Promise(r => setTimeout(r, still.matches ? ms / 4 : ms));
const move = (el, frames, o) => el.animate(frames, {fill: 'forwards', ...o, duration: still.matches ? 1 : o.duration}).finished;
const put = (src, box) => { const i = new Image(); i.src = src; i.alt = ''; box.append(i); return i; };

/* Zomplunk: the horde lies on a hatch. Round bodies, gravity, two leaves that swing open. */
const pit = $('#pit');
if (pit) {
  const cv = pit.querySelector('canvas'), g = cv.getContext('2d'), key = $('#hatch'), say = $('#pitsay');
  const art = new Image(), pip = new Image(), glad = new Image();
  let W = 0, H = 0, R = 30, gap = 0, floor = 0, open = 0, state = 'fill', bodies = [], due = 0, seen = false, raf = 0, last = 0, calm = 0, total = 0;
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
      state = 'gone'; say.textContent = 'All of them. Pip can breathe.';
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
    if (hit) wake();
  });
  key.addEventListener('click', () => { if (state !== 'fill') return; state = 'open'; due = 0; key.disabled = true; say.textContent = 'There they go.'; wake(); });
  new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) { if (!art.src) { art.src = '/assets/zomplunk/horde.webp'; pip.src = '/assets/zomplunk/pip-shout.webp'; glad.src = '/assets/zomplunk/pip.webp'; } size(); wake(); } }).observe(pit);
  new ResizeObserver(() => { if (seen) size(); }).observe(pit);
}

/* Marblemau: a heart joins two hearts, the ends pull together and the drops match as well. */
const chain = $('#chain');
if (chain) {
  const rail = chain.querySelector('.rail'), key = $('#shoot'), say = $('#chainsay'), dir = '/assets/marblemau/';
  let row = [], shot, size = 56, busy = true, k = 0;
  const at = i => `translateX(${i * size}px)`;
  function deal() {
    size = Math.max(38, Math.min(76, rail.clientWidth / 14)); const room = Math.ceil(rail.clientWidth / size), odd = ['clover', 'diamond', 'clover', 'star', 'diamond']; k = Math.max(0, Math.floor((room - 8) / 2)); chain.style.setProperty('--o', size + 'px');
    rail.replaceChildren(); chain.querySelectorAll('.pts,.fly').forEach(e => e.remove());
    const side = n => Array.from({length: n}, (_, i) => odd[i % 5]);
    const all = [...side(k).reverse(), 'star', 'drop', 'drop', 'heart', 'heart', 'drop', 'star', ...side(Math.max(0, room - k - 7))].map((n, i) => { const e = put(dir + n + '.webp', rail); e.style.transform = at(i); return e; });
    row = all.slice(k);
    shot = put(dir + 'heart.webp', key); shot.className = 'fly';
    busy = false; say.textContent = 'Tap Mau to shoot the heart.';
  }
  function points(text, i) {
    const p = document.createElement('span'); p.className = 'pts'; p.textContent = text; p.style.left = rail.offsetLeft + (k + i + .5) * size + 'px'; p.style.top = rail.offsetTop - 10 + 'px'; chain.append(p);
    move(p, [{transform: 'translateY(0)', opacity: 1}, {transform: 'translateY(-46px)', opacity: 1, offset: .7}, {transform: 'translateY(-56px)', opacity: 0}], {duration: 1300});
  }
  const pop = list => Promise.all(list.map((e, k) => move(e, [{scale: 1}, {scale: 1.25, offset: .4}, {scale: 0}], {duration: 330, delay: still.matches ? 0 : k * 40})));
  const slide = (e, a, b) => { e.style.transform = at(k + b); return move(e, [{transform: at(k + a)}, {transform: at(k + b)}], {duration: 260, easing: 'cubic-bezier(.5,0,.8,.6)'}); };
  key.addEventListener('click', async () => {
    if (busy) return; busy = true;
    const s = shot.getBoundingClientRect(), r = rail.getBoundingClientRect(), z = r.width / rail.clientWidth || 1, tx = (r.left - s.left) / z + (k + 5) * size, ty = (r.top - s.top) / z; const tail = (a, b) => row.slice(6).map((e, i) => slide(e, i + a, i + b));
    slide(row[5], 5, 6); tail(6, 7);
    await move(shot, [{transform: 'none'}, {transform: `translate(${tx}px,${ty}px)`}], {duration: 320, easing: 'cubic-bezier(.2,.4,.6,1)'});
    say.textContent = 'Three hearts. Now watch the drops.'; points('+300', 4);
    await pop([row[3], row[4], shot]); await wait(200);
    await Promise.all([slide(row[5], 6, 3), ...tail(7, 4)]);
    points('+600', 2); say.textContent = 'Two matches with one shot.';
    await pop([row[1], row[2], row[5]]);
    await Promise.all(tail(4, 1)); await wait(2400); deal();
  });
  deal();
  let w = chain.clientWidth; new ResizeObserver(() => { if (!busy && chain.clientWidth !== w) { w = chain.clientWidth; deal(); } }).observe(chain);
}

/* Combobble: six around one. Close the ring and the bee in the middle wakes up. */
const comb = $('#comb');
if (comb) {
  const box = comb.querySelector('.cells'), key = $('#place'), wax = key.firstElementChild, say = $('#combsay'), dir = '/assets/combobble/';
  const ring = [[-.5, -1, 'red'], [.5, -1, 'teal'], [1, 0, 'green'], [.5, 1, 'pink'], [-.5, 1, 'red'], [-1, 0, 'indigo']];
  let bits = [], bee, busy = true;
  const cell = (n, x, y) => { const e = put(dir + n + '.webp', box); e.style.setProperty('--x', x); e.style.setProperty('--y', y); return e; };
  function deal() {
    box.replaceChildren(); cell('cell', 0, 0); ring.forEach(([x, y]) => cell('cell', x, y));
    bits = ring.map(([x, y, n], i) => i === 3 ? null : cell(n, x, y)); bee = cell('asleep', 0, 0);
    wax.getAnimations().forEach(a => a.cancel()); wax.style.visibility = ''; key.disabled = false; busy = false;
    say.textContent = 'One gap left. Tap the wax to close the ring.';
  }
  async function close() {
    if (busy) return; busy = true; key.disabled = true;
    const last = cell('pink', .5, 1); box.append(bee); const a = last.getBoundingClientRect(), b = wax.getBoundingClientRect(); wax.style.visibility = 'hidden';
    await move(last, [{transform: `translate(${b.left - a.left}px,${b.top - a.top}px) scale(1.12)`}, {transform: 'none'}], {duration: 330, easing: 'cubic-bezier(.3,.7,.3,1.2)'});
    bits[3] = last; say.textContent = 'Six around one.';
    await Promise.all(bits.map((e, i) => move(e, [{scale: 1, filter: 'brightness(1)'}, {scale: 1.13, filter: 'brightness(1.5)', offset: .45}, {scale: 0, filter: 'brightness(1.6)'}], {duration: 620, delay: still.matches ? 0 : i * 45, easing: 'ease-in-out'})));
    bee.src = dir + 'bee.webp'; say.textContent = 'And the bee in the middle wakes up.';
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
  const stand = spot.querySelector('.stand'), ball = spot.querySelector('.ball'), skin = ball.firstElementChild, shade = spot.querySelector('.shade'), say = $('#spotsay');
  let x = 0, y = 0, vx = 0, vy = 0, turn = 0, n = 0, best = 0, raf = 0, last = 0, u = 1, wall = 40, roof = 40;
  const size = () => { u = stand.clientWidth / 100; wall = Math.min(50, spot.clientWidth / u / 2) - 6; roof = spot.clientHeight / u - 16; };
  const show = () => {
    ball.style.transform = `translate(${x * u}px,${-y * u}px)`; shade.style.transform = `translateX(${x * u}px) scale(${1 - Math.min(.6, y / 60)})`; shade.style.opacity = 1 - Math.min(.8, y / 45);
    const f = ((Math.floor(turn) % 12) + 12) % 12; skin.style.backgroundPosition = f % 4 * 100 / 3 + '% ' + Math.floor(f / 4) * 50 + '%';
  };
  const side = name => { const d = stand.querySelector(name); d.classList.add('hit'); setTimeout(() => d.classList.remove('hit'), 90); };
  function loop(now) {
    raf = 0; const t = Math.min(.034, (now - last) / 1000); last = now;
    vy -= 125 * t; x += vx * t; y += vy * t; turn += vx * t * .5 + Math.sign(vx || 1) * Math.abs(vy) * t * .12;
    if (Math.abs(x) > wall) { x = Math.sign(x) * wall; vx *= -.8; side(x < 0 ? '.red' : '.blue'); }
    if (y > roof) { y = roof; vy = -Math.abs(vy) * .4; }
    if (y <= 0) {
      y = 0;
      if (n) { say.textContent = n > 1 && n >= best ? `${n} touches. That is your best.` : `${n} ${n === 1 ? 'touch' : 'touches'}. Your best is ${best}.`; n = 0; }
      if (vy < -14) { vy *= -.5; vx *= .7; } else { vy = 0; vx *= 1 - 2.4 * t; if (Math.abs(vx) < 1.2) { show(); ball.classList.add('rest'); return; } }
    }
    show(); raf = requestAnimationFrame(loop);
  }
  function kick(e) {
    size(); const r = ball.getBoundingClientRect(), off = e.clientX ? (r.left + r.width / 2 - e.clientX) / r.width : Math.random() - .5;
    vy = Math.min(78, Math.sqrt(250 * Math.max(6, Math.min(roof - 4, 31) - y * .55))); vx = vx * .35 + off * 46 + (Math.random() - .5) * 10; if (Math.abs(x) > wall * .7) vx -= Math.sign(x) * 14;
    n++; best = Math.max(best, n); say.textContent = n === 1 ? 'Again, before it lands.' : n + ' touches';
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

/* The menu shows which game is on screen */
const links = [...document.querySelectorAll('.top nav a')].map(a => [a, document.getElementById(a.hash.slice(1))]).filter(p => p[1]);
const spy = new IntersectionObserver(es => es.forEach(e => { const a = links.find(p => p[1] === e.target)[0]; if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }), {rootMargin: '-45% 0px -54% 0px'});
links.forEach(p => spy.observe(p[1]));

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
  films.forEach(f => f.addEventListener('play', () => { au.pause(); hush(f); })); au.addEventListener('play', () => hush()); mark();
}
}
