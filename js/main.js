/* Бед Санті — interactions & motion (vanilla, no deps) */
(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = () => window.matchMedia('(max-width: 767px)').matches;
  const fmt = n => Math.round(n).toLocaleString('uk-UA').replace(/ |\s/g, ' ');

  /* ---------- split KV title into chars ---------- */
  let ci = 0;
  document.querySelectorAll('[data-split]').forEach(el => {
    const text = el.textContent.trim();
    el.textContent = '';
    el.setAttribute('aria-label', text);
    [...text].forEach(ch => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.setAttribute('aria-hidden', 'true');
      s.style.setProperty('--i', ci++);
      s.textContent = ch;
      el.appendChild(s);
    });
  });

  /* ---------- count-up ---------- */
  const countUp = (el, dur = 1400, delay = 0) => {
    const to = +el.dataset.count;
    if (reduce) { el.textContent = fmt(to); return; }
    el.textContent = '0';
    setTimeout(() => {
      const t0 = performance.now();
      const tick = t => {
        const p = Math.min(1, (t - t0) / dur);
        const e = 1 - Math.pow(1 - p, 4);
        el.textContent = fmt(to * e);
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, delay);
  };

  /* ---------- KV intro (after hero image decoded) ---------- */
  const kvEl = document.getElementById('kv');
  const scenes = kvEl ? [...kvEl.querySelectorAll('.kv__scene')] : [];
  const sceneOf = name => scenes.find(sc => sc.dataset.scene === name);
  const replay = sc => { sc.classList.remove('is-play'); void sc.offsetWidth; sc.classList.add('is-play'); };
  const start = () => requestAnimationFrame(() => {
    if (root.classList.contains('is-ready')) return;
    root.classList.add('is-ready');
    const sc = sceneOf(kvEl.dataset.state); if (sc) replay(sc);
    const prize = document.querySelector('.kv__prize [data-count]');
    if (prize) countUp(prize, 2200, 1700);
  });
  const heroImg = document.querySelector(isMobile() ? '.kvm__santa' : '.kv__santa img');
  if (heroImg && !heroImg.complete) {
    heroImg.addEventListener('load', start, { once: true });
    heroImg.addEventListener('error', start, { once: true });
    setTimeout(start, 2500); // safety
  } else start();

  /* ---------- KV pointer + scroll parallax ---------- */
  const kv = kvEl;
  const layers = [...document.querySelectorAll('.kv__layer[data-depth]')];
  if (kv && !reduce) {
    let mx = 0, my = 0, cx = 0, cy = 0, sy = 0, raf = 0;
    const loop = () => {
      cx += (mx - cx) * 0.035; cy += (my - cy) * 0.035;
      layers.forEach(l => {
        const d = +l.dataset.depth;
        l.style.translate = `${(cx * 16 * d).toFixed(2)}px ${(cy * 10 * d + sy * d * 0.2).toFixed(2)}px`;
      });
      const content = kv.querySelector('.kv__content');
      if (!isMobile()) {
        content.style.opacity = Math.max(0, 1 - sy / 420).toFixed(3);
        content.style.translate = `0 ${(sy * -0.12).toFixed(1)}px`;
      }
      raf = (Math.abs(mx - cx) > 0.001 || Math.abs(my - cy) > 0.001) ? requestAnimationFrame(loop) : 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
    kv.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = kv.getBoundingClientRect();
      mx = (e.clientX - r.left) / r.width - 0.5;
      my = (e.clientY - r.top) / r.height - 0.5;
      kick();
    });
    kv.addEventListener('pointerleave', () => { mx = 0; my = 0; kick(); });
    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      if (y < 800) { sy = y; kick(); cx += 0.0011; } // nudge so loop runs once
    }, { passive: true });
  }

  /* ---------- KV particles: embers (Pre-party) / glitter (Party) / champagne bubbles (After-party) ---------- */
  const canvas = document.querySelector('.kv__fx');
  const fx = { mode: kvEl ? kvEl.dataset.state : 'pre', reset: () => {} };
  if (canvas && !reduce) {
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1, parts = [], running = false, visible = true;
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const x0 = () => (w > 767 ? w * 0.42 : 0);
    const rnd = (a, b) => a + Math.random() * (b - a);
    const spawn = init => {
      const m = fx.mode, p = { x: rnd(x0(), w), ph: rnd(0, Math.PI * 2) };
      if (m === 'party') Object.assign(p, { y: init ? rnd(0, h) : -10, r: rnd(1, 2.4), vy: rnd(.18, .45), vx: rnd(-.2, .2), a: rnd(.4, 1), rot: rnd(0, 3) });
      else if (m === 'after') Object.assign(p, { y: init ? rnd(0, h) : h + 12, r: rnd(1.5, 4.5), vy: rnd(.14, .34), vx: 0, a: rnd(.25, .6) });
      else Object.assign(p, { y: init ? rnd(0, h) : h + 10, r: rnd(.6, 2.2), vy: rnd(.14, .5), vx: rnd(-.08, .08), a: rnd(.18, .65) });
      return p;
    };
    const counts = { pre: 30, party: 34, after: 22 };
    fx.reset = () => { parts = Array.from({ length: counts[fx.mode] || 40 }, () => spawn(true)); };
    const star = (x, y, r) => { ctx.beginPath(); ctx.moveTo(x, y - r * 3); ctx.lineTo(x + r * .6, y - r * .6); ctx.lineTo(x + r * 3, y); ctx.lineTo(x + r * .6, y + r * .6); ctx.lineTo(x, y + r * 3); ctx.lineTo(x - r * .6, y + r * .6); ctx.lineTo(x - r * 3, y); ctx.lineTo(x - r * .6, y - r * .6); ctx.closePath(); ctx.fill(); };
    const frame = t => {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        if (fx.mode === 'party') {
          p.y += p.vy; p.x += p.vx + Math.sin(t / 700 + p.ph) * .3;
          if (p.y > h + 10) Object.assign(p, spawn(false));
          ctx.globalAlpha = p.a * (.4 + .6 * Math.abs(Math.sin(t / 520 + p.ph)));
          ctx.fillStyle = p.ph > 3 ? '#fff4e0' : '#ffb35c';
          star(p.x, p.y, p.r);
        } else if (fx.mode === 'after') {
          p.y -= p.vy; p.x += Math.sin(t / 600 + p.ph) * .35;
          if (p.y < -12) Object.assign(p, spawn(false));
          ctx.globalAlpha = p.a * Math.min(1, p.y / (h * .3));
          ctx.strokeStyle = '#ffd59a'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = 'rgba(255,240,210,.8)'; ctx.beginPath(); ctx.arc(p.x - p.r * .35, p.y - p.r * .35, p.r * .25, 0, Math.PI * 2); ctx.fill();
        } else {
          p.y -= p.vy; p.x += p.vx + Math.sin(t / 900 + p.ph) * 0.25;
          if (p.y < -10) Object.assign(p, spawn(false));
          ctx.globalAlpha = p.a * (0.7 + 0.3 * Math.sin(t / 480 + p.ph)) * Math.min(1, p.y / (h * 0.35));
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
          g.addColorStop(0, '#ffd2a1'); g.addColorStop(0.35, '#ff7a1a'); g.addColorStop(1, 'rgba(255,110,0,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2); ctx.fill();
        }
      }
      requestAnimationFrame(frame);
    };
    const run = () => { if (!running && visible && !document.hidden) { running = true; requestAnimationFrame(frame); } };
    const stop = () => { running = false; };
    resize(); fx.reset();
    window.addEventListener('resize', resize);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? run() : stop(); }).observe(canvas);
    document.addEventListener('visibilitychange', () => document.hidden ? stop() : run());
    setTimeout(run, 900);
  }

  /* ---------- Party: camera flashes ---------- */
  const flashes = (() => {
    let timer = 0, on = false;
    const sc = sceneOf('party');
    if (!sc || reduce) return { start() {}, stop() {} };
    const wash = sc.querySelector('.kv__wash');
    const pop = (delay) => setTimeout(() => {
      if (!on) return;
      const box = [...sc.querySelectorAll('.kv__flashes')].find(b => b.offsetParent !== null);
      if (!box) return;
      const W = box.clientWidth, H = box.clientHeight, mob = W < 500;
      const f = document.createElement('span');
      f.className = 'flash';
      const x = mob ? W * (.25 + Math.random() * .75) : 330 + Math.random() * 840;
      const y = mob ? H * Math.random() * .9 : 30 + Math.random() * 470;
      f.style.left = x + 'px'; f.style.top = y + 'px';
      f.style.setProperty('--d', (mob ? 80 + Math.random() * 70 : 150 + Math.random() * 140) + 'px');
      box.appendChild(f);
      f.addEventListener('animationend', () => f.remove());
      sc.classList.add('is-flash'); setTimeout(() => sc.classList.remove('is-flash'), 160);
      if (wash) { wash.classList.remove('is-on'); void wash.offsetWidth; wash.classList.add('is-on'); }
    }, delay);
    const burst = (n) => { for (let i = 0; i < n; i++) pop(i * (220 + Math.random() * 180)); };
    const loop = () => { burst(Math.random() < .7 ? 1 : 2); timer = setTimeout(loop, 2800 + Math.random() * 3200); };
    return {
      start() { if (on) return; on = true; setTimeout(() => burst(2), 900); timer = setTimeout(loop, 3600); },
      stop() { on = false; clearTimeout(timer); },
    };
  })();

  /* ---------- KV switcher (stage tabs 01/02/03) ---------- */
  const stages = [...document.querySelectorAll('.stage[data-kv]')];
  const setKV = name => {
    if (!kvEl || kvEl.dataset.state === name || !sceneOf(name)) return;
    const next = sceneOf(name);
    kvEl.dataset.state = name;
    scenes.forEach(sc => {
      const act = sc === next;
      sc.classList.toggle('is-active', act);
      sc.setAttribute('aria-hidden', act ? 'false' : 'true');
      if (!act) setTimeout(() => { if (!sc.classList.contains('is-active')) sc.classList.remove('is-play'); }, 750);
    });
    const go = () => replay(next);
    const img = next.querySelector(isMobile() ? '.kvm__santa' : '.kv__santa img');
    if (img && !img.complete) { img.loading = 'eager'; let done = false; const f = () => { if (!done) { done = true; go(); } }; img.addEventListener('load', f, { once: true }); setTimeout(f, 1200); }
    else go();
    name === 'party' ? flashes.start() : flashes.stop();
    fx.mode = name; fx.reset();
    stages.forEach(st => { const a = st.dataset.kv === name; st.classList.toggle('is-current', a); st.setAttribute('aria-pressed', a); });
  };
  stages.forEach(st => {
    st.addEventListener('click', () => {
      setKV(st.dataset.kv);
      if (kvEl.getBoundingClientRect().bottom < 120) kvEl.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
    st.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); st.click(); } });
  });
  // warm up the other scenes' images once the page is idle
  window.addEventListener('load', () => setTimeout(() => {
    document.querySelectorAll('.kv__scene img[loading="lazy"]').forEach(i => { const ph = i.closest('.kv__photo, .kv__photo-m'); if (ph && getComputedStyle(ph).display !== 'none') i.loading = 'eager'; });
  }, 2500));

  /* ---------- scroll reveal ---------- */
  document.querySelectorAll('.reveal-stagger').forEach(g => [...g.children].forEach((c, i) => c.style.setProperty('--i', i)));
  document.querySelectorAll('.bonus').forEach((c, i) => c.style.setProperty('--i', i % 3));
  document.querySelectorAll('.table__row').forEach((r, i) => r.style.setProperty('--i', i));
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      el.classList.add('is-in');
      if (el.classList.contains('pass')) el.querySelectorAll('[data-count]').forEach((n, i) => countUp(n, 1200, 250 + i * 120));
      io.unobserve(el);
    });
  }, { threshold: 0.18, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal, .reveal-stagger, .bonus, .podium, .table').forEach(el => io.observe(el));

  /* ---------- bonus tabs filter ---------- */
  const tabs = document.querySelector('.tabs');
  if (tabs) {
    const ink = tabs.querySelector('.tabs__ink');
    const btns = [...tabs.querySelectorAll('.tabs__btn')];
    const cards = [...document.querySelectorAll('#bonus-grid .bonus')];
    const counter = document.querySelector('[data-bonus-count]');
    const moveInk = b => { ink.style.width = b.offsetWidth + 'px'; ink.style.transform = `translateX(${b.offsetLeft - 4}px)`; };
    const plural = n => (n % 10 === 1 && n % 100 !== 11) ? 'бонус' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? 'бонуси' : 'бонусів';
    btns.forEach(b => b.addEventListener('click', () => {
      btns.forEach(x => { x.classList.toggle('is-active', x === b); x.setAttribute('aria-selected', x === b); });
      moveInk(b);
      const f = b.dataset.filter; let n = 0;
      cards.forEach(c => {
        const show = f === 'all' || c.dataset.type === f;
        c.classList.toggle('is-hidden', !show);
        c.classList.remove('is-entering');
        if (show) { c.style.setProperty('--i', n++); void c.offsetWidth; c.classList.add('is-entering', 'is-in'); }
      });
      if (counter) { counter.textContent = n; counter.parentNode.lastChild.textContent = ` ${plural(n)} у списку`; }
    }));
    const init = () => moveInk(tabs.querySelector('.is-active'));
    init(); window.addEventListener('resize', init);
    document.fonts && document.fonts.ready.then(init);
  }

  /* ---------- claim button micro-feedback ---------- */
  document.querySelectorAll('.bonus__btn:not([disabled])').forEach(btn => btn.addEventListener('click', () => {
    if (btn.classList.contains('is-claimed')) return;
    btn.classList.add('is-claimed');
    btn.animate([{ transform: 'scale(1)' }, { transform: 'scale(.92)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 450, easing: 'ease-out' });
    btn.textContent = 'Забрано ✓';
  }));

  /* ---------- accordions: animated height ---------- */
  document.querySelectorAll('details.accordion').forEach(d => {
    const sum = d.querySelector('summary'), body = d.querySelector('.accordion__body');
    sum.addEventListener('click', e => {
      if (reduce) return;
      e.preventDefault();
      if (d.open) {
        const a = body.animate([{ height: body.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 300, easing: 'cubic-bezier(.65,0,.35,1)' });
        d.classList.add('is-closing');
        a.onfinish = () => { d.open = false; d.classList.remove('is-closing'); };
      } else {
        d.open = true;
        const h = body.offsetHeight;
        body.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.16,1,.3,1)' });
      }
    });
  });

  /* ---------- "Мої бонуси" dropdown ---------- */
  const myBtn = document.querySelector('.my-bonuses'), myList = document.getElementById('my-bonuses-list');
  if (myBtn && myList) myBtn.addEventListener('click', () => {
    const open = myList.hidden;
    myList.hidden = !open; myBtn.setAttribute('aria-expanded', open);
    if (open) { myList.classList.remove('is-open'); void myList.offsetWidth; myList.classList.add('is-open'); }
  });

  /* ---------- promo code: desktop popover ---------- */
  const promoLink = document.querySelector('.promo-link');
  const promoPop = document.getElementById('promo-pop');
  if (promoLink && promoPop) {
    const input = promoPop.querySelector('input');
    const pass = promoLink.closest('.pass');
    const place = () => { const pr = pass.getBoundingClientRect(), ar = promoLink.closest('.pass__actions').getBoundingClientRect(), lr = promoLink.getBoundingClientRect();
      promoPop.style.top = (lr.bottom - pr.top + 10) + 'px'; promoPop.style.right = (pr.right - ar.right) + 'px'; };
    const open = () => { place(); pass.classList.add('is-pop'); promoPop.hidden = false; promoPop.classList.remove('is-open'); void promoPop.offsetWidth; promoPop.classList.add('is-open'); promoLink.setAttribute('aria-expanded', 'true'); setTimeout(() => input.focus(), 50); };
    const close = () => { pass.classList.remove('is-pop'); promoPop.hidden = true; promoLink.setAttribute('aria-expanded', 'false'); };
    promoLink.addEventListener('click', e => { e.stopPropagation(); promoPop.hidden ? open() : close(); });
    promoPop.querySelector('.promo-pop__close').addEventListener('click', close);
    promoPop.addEventListener('click', e => e.stopPropagation());
    document.addEventListener('click', () => { if (!promoPop.hidden) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !promoPop.hidden) { close(); promoLink.focus(); } });
    promoPop.querySelector('form').addEventListener('submit', e => {
      e.preventDefault();
      const code = input.value.trim();
      if (!code) { input.classList.remove('is-error'); void input.offsetWidth; input.classList.add('is-error'); input.focus(); return; }
      input.classList.remove('is-error');
      close();
      promoLink.classList.add('is-applied');
      promoLink.querySelector('span').textContent = `Промокод ${code.toUpperCase()} застосовано`;
      promoLink.querySelector('u').textContent = 'Змінити';
    });
    input.addEventListener('input', () => input.classList.remove('is-error'));
    window.addEventListener('resize', () => { if (!promoPop.hidden) place(); });
  }

  /* ---------- top list: show all (mobile) ---------- */
  const more = document.querySelector('.table__more');
  if (more) more.addEventListener('click', () => {
    const t = document.querySelector('.table');
    const open = t.classList.toggle('is-expanded');
    more.setAttribute('aria-expanded', open);
    more.textContent = open ? 'Згорнути' : 'Усі призові місця · 12';
    if (open) t.querySelectorAll('.is-extra').forEach((r, i) => r.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 350, delay: i * 50, easing: 'ease-out', fill: 'backwards' }));
  });

  /* ---------- tilt on polaroids & bonus cards (desktop mouse) ---------- */
  if (!reduce) document.querySelectorAll('.polaroid').forEach(p => {
    p.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = p.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      p.style.rotate = `${(x * 2.5).toFixed(2)}deg`;
      p.style.translate = `${(x * 6).toFixed(1)}px ${(y * 6).toFixed(1)}px`;
    });
    p.addEventListener('pointerleave', () => { p.style.rotate = ''; p.style.translate = ''; });
  });
})();
