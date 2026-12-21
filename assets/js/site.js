/* SIHACNC 움직임. 라이브러리 없이 동작한다.
   생각(빨간 점)이 실행(사선 판)이 된다는 한 가지 이야기로 묶었다. */
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => 1 - Math.pow(1 - clamp(t), 4);
const RED = '#e60012';
const mouse = { x: innerWidth / 2, y: innerHeight / 2, on: false };
addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; } }, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { mouse.on = false; });

/* 화면에 보이는 동안에만 그린다 */
function whileVisible(el, draw) {
  let on = false, raf = 0;
  const loop = t => { if (!on) return; draw(t); raf = requestAnimationFrame(loop); };
  new IntersectionObserver(es => {
    cancelAnimationFrame(raf); on = es[es.length - 1].isIntersecting;
    if (on) raf = requestAnimationFrame(loop);
  }).observe(el);
}
function fit(cv) {
  const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), w = Math.round(r.width * d), h = Math.round(r.height * d);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
  return { c, w: r.width, h: r.height, r };
}

/* ---------- 메뉴 ---------- */
const burger = $('.burger'), gnb = $('#gnb');
const menu = open => { const was = gnb.classList.contains('open'); if (open === was) return; $$('main,.foot').forEach(e => e.inert = open); if (open) setTimeout(() => $('a', gnb).focus(), 60); gnb.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기'); document.body.style.overflow = open ? 'hidden' : ''; };
burger.addEventListener('click', () => menu(!gnb.classList.contains('open')));
gnb.addEventListener('click', e => { if (e.target.closest('a')) menu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && gnb.classList.contains('open')) { menu(false); burger.focus(); } });
matchMedia('(min-width:900px)').addEventListener('change', () => menu(false));

/* ---------- 커서 ---------- */
if (fine && !calm) {
  const cur = $('.cursor'), tx = $('b', cur); let x = mouse.x, y = mouse.y;
  const look = t => {
    const lab = t.closest?.('[data-cursor]'), link = t.closest?.('a,button,select');
    cur.classList.toggle('label', !!lab); if (lab) tx.textContent = lab.dataset.cursor;
    cur.classList.toggle('link', !lab && !!link);
    cur.classList.toggle('hide', !!t.closest?.('input,textarea,iframe,[data-cursor-hide] canvas'));
    const red = t.closest?.('.contact,.cta,.side.off,.btn-red,.gnb.open,[aria-pressed=true]');
    cur.classList.toggle('onred', !!red && !lab);
  };
  addEventListener('pointerover', e => look(e.target));
  addEventListener('pointerdown', () => cur.classList.add('down'));
  addEventListener('pointerup', () => cur.classList.remove('down'));
  const tick = () => {
    x = mix(x, mouse.x, .2); y = mix(y, mouse.y, .2);
    cur.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    cur.classList.toggle('live', mouse.on); requestAnimationFrame(tick);
  };
  tick();

  /* 버튼이 손끝을 조금 따라온다 */
  $$('[data-magnet]').forEach(b => {
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .16}px,${(e.clientY - r.top - r.height / 2) * .28}px)`; });
    b.addEventListener('pointerleave', () => { b.style.transition = 'transform .45s cubic-bezier(.2,.75,.15,1)'; b.style.transform = ''; setTimeout(() => b.style.transition = '', 450); });
  });
  /* 프로젝트 사진이 마우스 반대쪽으로 살짝 밀린다 */
  $$('.card').forEach(c => {
    const im = $('.card-img', c);
    c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); im.style.setProperty('--px', `${(.5 - (e.clientX - r.left) / r.width) * 24}px`); im.style.setProperty('--py', `${(.5 - (e.clientY - r.top) / r.height) * 24}px`); });
    c.addEventListener('pointerleave', () => { im.style.removeProperty('--px'); im.style.removeProperty('--py'); });
  });
}

/* ---------- 첫 화면: 사선 판 ---------- */
const slats = $('.slats');
if (slats) {
  const data = JSON.parse($('#hero-data').textContent), hero = $('.hero');
  const nameEl = $('.now-name'), ticks = $$('.ticks button:not(.pause)'), pause = $('.ticks .pause');
  const K = .6, N = 7, HOLD = 5200, WIPE = 900;
  const imgs = data.map(d => { const o = { im: new Image(), gray: null, ok: false };
    o.im.onload = () => { const s = Math.min(1, 1800 / o.im.width), g = document.createElement('canvas'); g.width = o.im.width * s; g.height = o.im.height * s;
      const c = g.getContext('2d'); c.drawImage(o.im, 0, 0, g.width, g.height); c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(0, 0, g.width, g.height); o.gray = g; o.ok = true; if (calm) paint(0); };
    o.im.src = d.src; return o; });
  const seen = (() => { try { const s = sessionStorage.siha; sessionStorage.siha = 1; return !!s; } catch { return false; } })();
  const heat = Array(N).fill(0), slide = Array(N).fill(0);
  let cur = 0, prev = -1, swapAt = 0, t0 = 0, auto = !calm, first = true;
  const go = (i, now = performance.now()) => { if (i === cur) return; prev = cur; cur = i; swapAt = now; label(); if (calm) paint(now); };
  const label = () => { nameEl.textContent = data[cur].name; nameEl.href = data[cur].href; ticks.forEach((b, i) => b.classList.toggle('on', i === cur)); };
  ticks.forEach((b, i) => b.addEventListener('click', () => go(i)));
  pause.addEventListener('click', () => { auto = !auto; swapAt = performance.now(); pause.classList.toggle('off', !auto); pause.setAttribute('aria-label', auto ? '자동 넘김 멈추기' : '자동 넘김 다시 켜기'); });
  if (calm) pause.hidden = true;

  /* 판 하나의 경로. y가 내려갈수록 왼쪽으로 K만큼 기운다 */
  const path = (c, x, w, y0, y1, cy) => { c.beginPath(); c.moveTo(x + (cy - y0) * K, y0); c.lineTo(x + w + (cy - y0) * K, y0); c.lineTo(x + w + (cy - y1) * K, y1); c.lineTo(x + (cy - y1) * K, y1); c.closePath(); };
  const cover = (c, src, F) => { const iw = src.width, ih = src.height, s = Math.max(F.w / iw, F.h / ih), w = iw * s, h = ih * s; c.drawImage(src, F.x + (F.w - w) / 2, F.y + (F.h - h) / 2, w, h); };

  /* 바뀐 것이 없으면 다시 그리지 않는다 (배터리) */
  let still = 0, key = '';
  const frame = now => {
    const k = [mouse.x | 0, mouse.y | 0, mouse.on, scrollY | 0, innerWidth, innerHeight, cur, imgs.filter(o => o.ok).length].join();
    if (k !== key || first || now - swapAt < WIPE + 800) { key = k; still = now; }
    if (now - still < 1500 || (auto && now - swapAt > HOLD + WIPE)) paint(now);
  };
  function paint(now) {
    const { c, w, h, r } = fit(slats); if (!w) return;
    c.clearRect(0, 0, w, h);
    const small = w < 900, cy = h / 2;
    const total = small ? w * .74 : Math.min(w * .5, h * 1.02), left = small ? w * .13 : w * .735 - total / 2;
    const gap = small ? 4 : 7;
    /* 처음 한 번: 점 → 판 하나 → 여러 판 */
    if (!t0) t0 = now;
    const el = calm || seen ? 9e9 : now - t0;
    const grow = ease((el - 250) / 700), spread = ease((el - 700) / 900);
    /* 마우스에 가까운 판이 넓어지고, 색이 돌아오고, 축을 따라 밀린다 */
    const mx = mouse.x - r.left, my = mouse.y - r.top, inside = mouse.on && !calm && my > 0 && my < h;
    const base = total / N, axis = mx - (cy - my) * K;
    let sum = 0; const ws = [];
    for (let i = 0; i < N; i++) {
      const d = Math.abs(axis - (left + base * (i + .5))) / (base * 1.7), f = inside ? clamp(1 - d) : 0;
      heat[i] = mix(heat[i], f, .09); slide[i] = mix(slide[i], f * (my - cy) * .22, .07); ws[i] = 1 + heat[i] * .75; sum += ws[i];
    }
    const F = { x: left - (small ? h * .1 : h * .3), y: 0, w: total + (small ? h * .2 : h * .6), h };
    const tops = small ? [.3, .12, 0, .05, 0, .1, .22] : [.34, .16, .04, .1, .0, .06, .2], ends = small ? [.8, .94, 1, .9, 1, .92, .74] : [.78, .93, 1, .9, 1, .95, .8];
    let x = left;
    for (let i = 0; i < N; i++) {
      const wi = total * ws[i] / sum, px = mix(left + total / 2 - 7, x, spread), pw = mix(14, wi - gap, Math.min(grow, spread * .7 + .3));
      const y0 = mix(cy - 7, h * tops[i], grow) + slide[i], y1 = mix(cy + 7, h * ends[i], grow) + slide[i], L = y1 - y0;
      x += wi;
      if (el < 250 && i) continue;
      c.save(); path(c, px, pw, y0, y1, cy); c.clip();
      /* 사진이 바뀔 때 빨간 띠가 판마다 차례로 지나간다 */
      const start = first ? t0 + (calm || seen ? 0 : 1250) : swapAt, p = calm ? 1 : clamp((now - start - i * 75) / WIPE), q = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      const back = prev >= 0 && imgs[prev].ok ? imgs[prev] : null, front = imgs[cur].ok ? imgs[cur] : null;
      if (back && p < 1) { cover(c, back.gray, F); } else { c.fillStyle = RED; c.fillRect(px - h, y0, pw + 2 * h, L); }
      if (front) {
        const edge = y1 - L * 1.35 * q;
        c.save(); c.beginPath(); c.rect(0, edge + L * .35, w, h * 2); c.clip();
        cover(c, front.gray, F); if (heat[i] > .01) { c.globalAlpha = Math.min(1, heat[i] * 1.5); cover(c, front.im, F); c.globalAlpha = 1; }
        c.restore();
        if (p > 0 && p < 1) { c.fillStyle = RED; c.fillRect(0, edge, w, L * .35 + 1); }
      }
      c.restore();
    }
    /* 기획서의 빨간 판 세 장: 사진 판 앞뒤에서 반대로 움직인다 */
    const drift = inside ? (my - cy) * -.08 : 0, reds = small ? [[-.09, .055, .06, .42], [.98, .1, .52, .9]] : [[-.135, .11, .1, .4], [.985, .1, .5, 1.02]];
    c.fillStyle = RED;
    reds.forEach(([a, b, y0, y1], i) => { const s = ease((el - 1200 - i * 130) / 800); if (s <= 0) return; const A = h * y0 + drift * (1 + i * .5), B = h * y1 + drift * (1 + i * .5); path(c, left + total * a, total * b, mix(B, A, s), B, cy); c.fill(); });
    if (first && now - t0 > (seen ? 0 : 1250) + WIPE + N * 75 + 200) { first = false; swapAt = now - WIPE - N * 75; }
    if (!first && auto && now - swapAt > HOLD + WIPE) { const n = (cur + 1) % data.length; if (imgs[n].ok) go(n, now); }
  }
  if (calm) { paint(0); addEventListener('resize', () => paint(0)); } else whileVisible(slats, frame);
}

/* ---------- 역량 세 칸: 같은 네모가 다르게 움직인다 ---------- */
const SHAPES = [
  (x, y) => Math.hypot(x, y) - .72,                                                             // 점
  (x, y) => Math.max(-x - .5, Math.abs(y) * 1.05 + x * .62 - .52),                               // 재생
  (x, y) => { const b = Math.max(Math.abs(x) - .82, Math.abs(y + .12) - .5), t = Math.max(Math.abs(x + .3) - .2 + (y - .3) * .4, Math.abs(y - .55) - .28); return Math.min(b, t); }, // 말풍선
  (x, y) => Math.max(Math.abs(y) - .62, Math.abs(x + y * .6) - .5),                              // 사선 판
];
$$('canvas[data-field]').forEach(cv => {
  const mode = cv.dataset.field, m = { x: 0, y: 0, k: 0, vx: 0, vy: 0 }; let hover = false, size = null, waves = [], last = 0; const st = new Map();
  cv.addEventListener('pointerenter', () => hover = true); cv.addEventListener('pointerleave', () => hover = false);
  if (mode === 'activation') cv.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(); waves.push({ x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now(), a: 1.5 }); });
  const draw = t => {
    const { c, w, h, r } = fit(cv); if (!w) return;
    if (!size) { m.x = w * .6; m.y = h * .45; size = 1; }
    const idle = { x: w * (.5 + .27 * Math.sin(t / 1900)), y: h * (.5 + .28 * Math.sin(t / 1300 + 1)) };
    const tx = hover ? mouse.x - r.left : idle.x, ty = hover ? mouse.y - r.top : idle.y;
    m.x = mix(m.x, tx, hover ? .16 : .05); m.y = mix(m.y, ty, hover ? .16 : .05);
    c.clearRect(0, 0, w, h);
    const g = w > 340 ? 26 : 22, nx = Math.ceil(w / g), ny = Math.ceil(h / g), ox = (w - (nx - 1) * g) / 2, oy = (h - (ny - 1) * g) / 2;
    if (mode === 'activation') { if (t - last > (hover ? 900 : 1700)) { waves.push({ x: m.x, y: m.y, t, a: 1 }); last = t; } waves = waves.filter(v => t - v.t < 3200); }
    const cyc = t / 2600, si = Math.floor(cyc) % SHAPES.length, sn = (si + 1) % SHAPES.length, sp = ease(clamp((cyc % 1 - .62) / .38)), sc = Math.min(w, h) * .5;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      let x = ox + i * g, y = oy + j * g; const dx = m.x - x, dy = m.y - y, d = Math.hypot(dx, dy);
      if (mode === 'strategy') {                       // 바늘이 빨간 점을 찾아 돈다
        const id = j * 100 + i, near = clamp(1 - d / (w * .62)), lost = Math.sin(id * 12.9) * 3; let a = st.get(id) ?? lost;
        const want = near > .02 ? Math.atan2(dy, dx) : lost + Math.sin(t / 1400 + id) * .4; let da = want - a; da = Math.atan2(Math.sin(da), Math.cos(da)); a += da * (.03 + near * .14); st.set(id, a);
        c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = d < 60 ? RED : '#0a0a0a'; c.globalAlpha = .28 + near * .72; const l = 7 + near * 10; c.fillRect(-l / 2, -1.6, l, 3.2); c.restore();
      } else if (mode === 'creative') {                // 네모가 모여 모양이 된다
        const u = (x - w / 2) / sc, v = (y - h / 2) / sc, sd = mix(SHAPES[si](u, v), SHAPES[sn](u, v), sp), on = clamp(.5 - sd * 6), push = clamp(1 - d / 74);
        x -= dx / (d || 1) * push * 22; y -= dy / (d || 1) * push * 22;
        const s = mix(4, g * .74, on) * (1 - push * .35); c.fillStyle = on > .5 && push > .12 ? RED : '#0a0a0a'; c.globalAlpha = mix(.32, 1, on); c.fillRect(x - s / 2, y - s / 2, s, s);
      } else {                                         // 점 하나에서 물결이 번진다
        let e = 0; for (const v of waves) { const q = (t - v.t) / 1000, R = q * w * .42; e = Math.max(e, v.a * (1 - q / 3.2) * Math.exp(-Math.pow((Math.hypot(x - v.x, y - v.y) - R) / 26, 2))); }
        e = clamp(e); const s = mix(4, g * .8, e); c.fillStyle = e > .22 ? RED : '#0a0a0a'; c.globalAlpha = mix(.32, 1, e * 1.4 > 1 ? 1 : e * 1.4); c.fillRect(x - s / 2, y - s / 2, s, s);
      }
    }
    c.globalAlpha = 1;
    if (mode !== 'creative') { c.fillStyle = RED; const s = mode === 'strategy' ? 18 : 14; c.fillRect(m.x - s / 2, m.y - s / 2, s, s); }
  };
  if (calm) { requestAnimationFrame(() => { draw(6500); if (mode === 'activation') { waves = [{ x: m.x, y: m.y, t: 5600, a: 1 }]; draw(6500); } }); } else whileVisible(cv, draw);
});

/* ---------- 온·오프: 경계선이 마우스를 따라 기운다 ---------- */
const oo = $('.onoff');
if (oo && fine && !calm) {
  let x = 50, hover = false; oo.addEventListener('pointerenter', () => hover = true); oo.addEventListener('pointerleave', () => hover = false);
  whileVisible(oo, () => { const want = hover ? 50 - (mouse.x / innerWidth - .5) * 9 : 50; x = mix(x, want, .07); oo.style.setProperty('--x', x.toFixed(2) + '%'); });
}

/* ---------- 고객 로고: 커서 가까이 갈수록 붉어진다 ---------- */
const logos = $('.logos');
if (logos && fine && !calm) {
  const it = $$('.lg', logos), p = it.map(() => 0);
  whileVisible(logos, () => { const R = it.map(e => e.getBoundingClientRect()); it.forEach((e, i) => { const r = R[i], d = Math.hypot(mouse.x - r.left - r.width / 2, (mouse.y - r.top - r.height / 2) * 1.3), v = mouse.on ? clamp(1.15 - d / (r.width * 1.25)) : 0; const n = mix(p[i], v, .14); if (Math.abs(n - p[i]) > .001) { p[i] = n; e.style.setProperty('--p', n.toFixed(3)); } }); });
}

/* ---------- 숫자: 자리마다 굴러 올라간다 ---------- */
if (!calm) $$('[data-count]').forEach(el => {
  const s = el.dataset.count; 
  el.innerHTML = `<span class="sr">${s}</span>` + [...s].map(n => `<span class="digit" aria-hidden="true"><i>${Array.from({ length: 10 }, (_, k) => `<b>${k}</b>`).join('')}</i></span>`).join('');
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { $$('.digit i', el).forEach((d, i) => { d.style.transitionDelay = i * 90 + 'ms'; d.style.transform = `translateY(-${s[i]}em)`; document.fonts.ready.then(() => { d.parentElement.style.width = d.children[s[i]].getBoundingClientRect().width / parseFloat(getComputedStyle(d).fontSize) + 'em'; }); }); o.disconnect(); } }, { threshold: .4 }).observe(el);
});

/* ---------- 일하는 방식: 점 → 윤곽 → 채워진 판 ---------- */
const how = $('.how');
if (how) {
  const dot = $('#howdot'), line = $('#howline'), fill = $('#howfill'), li = $$('li', how), wide = matchMedia('(min-width:900px)');
  const P = [[235, 70], [560, 70], [365, 530], [40, 530]], seg = P.map((a, i) => Math.hypot(P[(i + 1) % 4][0] - a[0], P[(i + 1) % 4][1] - a[1])), len = seg.reduce((a, b) => a + b);
  line.setAttribute('points', P.map(p => p.join()).join(' ')); line.style.strokeDasharray = len;
  const at = d => { d = clamp(d, 0, len - .01); for (let i = 0; i < 4; i++) { if (d <= seg[i]) { const a = P[i], b = P[(i + 1) % 4], t = d / seg[i]; return [mix(a[0], b[0], t), mix(a[1], b[1], t)]; } d -= seg[i]; } return P[0]; };
  const set = t => {
    const a = clamp(t * 3.2), b = clamp(t * 3 - .9), c = clamp((t * 3 - 1.95) / .8), e = 1 - Math.pow(1 - c, 3);
    const o = b > 0 ? at(b * len) : [mix(300, P[0][0], ease(a)), mix(300, P[0][1], ease(a))], s = 26 + (b > 0 ? 0 : (1 - ease(a)) * 44);
    dot.setAttribute('x', o[0] - s / 2); dot.setAttribute('y', o[1] - s / 2); dot.setAttribute('width', s); dot.setAttribute('height', s);
    line.style.strokeDashoffset = len * (1 - b);
    const y = 530 - 460 * e, k = (235 - 40) / 460, L = 40 + (530 - y) * k, R = 365 + (530 - y) * k;
    fill.setAttribute('points', `${L},${y} ${R},${y} 365,530 40,530`);
    li.forEach((n, i) => n.classList.toggle('on', i === Math.min(2, Math.floor(t * 3))));
  };
  if (calm) set(1); else {
    let v = 0; whileVisible(how, () => { const r = how.getBoundingClientRect(); const want = wide.matches ? clamp(-(r.top - 72) / (r.height - innerHeight)) : clamp((innerHeight * .75 - $('.how-art').getBoundingClientRect().top) / (innerHeight * .7)); v = mix(v, want, .12); set(Math.min(v * 1.06, 1)); });
  }
}

/* ---------- 사진 열림 ---------- */
if (!calm) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.gal img').forEach(e => { e.classList.add('wipe'); io.observe(e.parentElement); });
  const mo = new MutationObserver(ms => ms.forEach(m => m.target.classList.contains('in') && $('img', m.target)?.classList.add('in')));
  $$('.gal figure').forEach(f => mo.observe(f, { attributes: true, attributeFilter: ['class'] }));
}

/* ---------- 전체 프로젝트 분류 ---------- */
const fl = $('.filters');
if (fl) {
  const cards = $$('.flow .card'), minis = $$('.mini'), cnt = $('#fcount'), none = $('.none');
  const lay = () => { const v = cards.filter(c => !c.hidden); v.forEach((c, i) => { c.classList.remove('l', 'r', 'w'); c.classList.add(v.length % 2 && i === 0 ? 'w' : (i - v.length % 2) % 2 ? 'r' : 'l'); }); };
  const pick = f => {
    $$('button', fl).forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f));
    [...cards, ...minis].forEach(e => e.hidden = f !== 'all' && !e.dataset.cat.split(' ').includes(f));
    lay(); const n = cards.filter(c => !c.hidden).length, m = minis.filter(c => !c.hidden).length; none.hidden = m > 0; cnt.textContent = `프로젝트 ${n + m}건을 보고 있습니다.`;
  };
  fl.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const run = () => pick(b.dataset.f); document.startViewTransition && !calm ? document.startViewTransition(run) : run(); });
  lay();
}

/* ---------- 문의: 메일 앱에 내용을 채워 연다 ---------- */
const ask = $('.ask');
if (ask) {
  const msg = $('.ask-msg', ask), names = { 회사명: '회사명을 적어 주세요.', 담당자: '담당자 이름을 적어 주세요.', 이메일: '회신받을 이메일 주소를 확인해 주세요.', 내용: '프로젝트 내용을 한 줄이라도 적어 주세요.' };
  ask.addEventListener('input', e => { e.target.removeAttribute('aria-invalid'); });
  ask.addEventListener('submit', e => {
    e.preventDefault(); const bad = $$('input,textarea', ask).filter(i => { const no = !i.value.trim() || !i.checkValidity(); no ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid'); return no; });
    if (bad.length) { msg.textContent = names[bad[0].name]; bad[0].focus(); return; }
    const f = Object.fromEntries(new FormData(ask)); const body = Object.entries(f).map(([k, v]) => `${k}: ${v}`).join('\n');
    location.href = `mailto:${ask.dataset.mail}?subject=${encodeURIComponent(`[프로젝트 문의] ${f['회사명']}`)}&body=${encodeURIComponent(body)}`;
    msg.textContent = `메일 앱이 열리지 않으면 ${ask.dataset.mail}로 보내 주세요.`;
  });
}
})();
