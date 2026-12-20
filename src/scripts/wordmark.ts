const hoverQuery = matchMedia('(any-hover: hover)');
const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
const STORAGE_KEY = 'larpnotes-dot';

function clearRootVars() {
  const rs = document.documentElement.style;
  for (const name of ['--bx', '--by', '--bsx', '--bsy', '--ba']) rs.removeProperty(name);
}

function readSavedState() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(STORAGE_KEY);
    const parsed = JSON.parse(raw);
    if (!parsed || Date.now() - parsed.ts >= 1500) return null;
    return parsed as {
      x: number;
      y: number;
      vx: number;
      vy: number;
      tx: number;
      ty: number;
      sx?: number;
      sy?: number;
      a?: number;
      ts: number;
    };
  } catch {
    return null;
  }
}

function initWordmark(el: HTMLElement) {
  const dot = el.querySelector<HTMLElement>('.brand-dot');
  if (!dot) return;

  let x = 0, y = 0, vx = 0, vy = 0;
  let tx = 0, ty = 0;
  let lastSx = 1, lastSy = 1, lastAngle = 0;
  let pressScale = 1, pressTarget = 1;
  let raf = 0, last = 0;
  let active = false;
  let peeking = false;
  let bouncing = false;
  let navigating = false;
  let activeIndex = -1;
  let letterOffsets: number[] = [];

  const measureLetters = () => {
    const node = el.firstChild;
    if (!node || node.nodeType !== Node.TEXT_NODE) {
      letterOffsets = [];
      return;
    }
    const text = node.textContent || '';
    const dr = dot.getBoundingClientRect();
    const homeX = dr.left + dr.width / 2;
    const range = document.createRange();
    const centers: number[] = [];
    for (let i = 0; i < text.length; i++) {
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const r = range.getBoundingClientRect();
      if (r.width > 0) centers.push(r.left + r.width / 2 - homeX);
    }
    letterOffsets = centers;
  };

  const setVars = (sx = 1, sy = 1, angle = 0) => {
    lastSx = sx;
    lastSy = sy;
    lastAngle = angle;
    dot.style.setProperty('--bx', `${x.toFixed(2)}px`);
    dot.style.setProperty('--by', `${y.toFixed(2)}px`);
    dot.style.setProperty('--bsx', (sx * pressScale).toFixed(3));
    dot.style.setProperty('--bsy', (sy * pressScale).toFixed(3));
    dot.style.setProperty('--ba', `${angle.toFixed(1)}deg`);
  };

  const resetImmediate = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    x = y = vx = vy = tx = ty = 0;
    pressScale = pressTarget = 1;
    active = peeking = bouncing = false;
    activeIndex = -1;
    dot.classList.remove('is-ripple');
    setVars();
    clearRootVars();
  };

  const triggerRipple = () => {
    dot.style.setProperty('--rx', `${x.toFixed(2)}px`);
    dot.style.setProperty('--ry', `${y.toFixed(2)}px`);
    dot.classList.remove('is-ripple');
    void dot.offsetWidth;
    dot.classList.add('is-ripple');
  };

  const saveState = () => {
    if (!hoverQuery.matches || reducedQuery.matches) return;
    if (!active && Math.abs(x) < 0.2 && Math.abs(y) < 0.2) return;
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ x, y, vx, vy, tx, ty, sx: lastSx, sy: lastSy, a: lastAngle, ts: Date.now() }),
      );
    } catch {}
  };

  const tick = (now: number) => {
    const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
    last = now;

    // Lively spring with lighter damping during playful click hops.
    const k = bouncing ? 220 : active ? 255 : peeking ? 150 : 205;
    const c = bouncing ? 12 : active ? 21 : peeking ? 18 : 19;
    vx += ((tx - x) * k - vx * c) * dt;
    vy += ((ty - y) * k - vy * c) * dt;
    x += vx * dt;
    y += vy * dt;

    pressScale += (pressTarget - pressScale) * Math.min(1, dt * 18);

    // Liquid volume-preserving squash-and-stretch along velocity.
    const speed = Math.hypot(vx, vy);
    const stretch = Math.min(0.88, speed / 740);
    const sx = 1 + stretch;
    const sy = 1 / Math.sqrt(sx);
    const angle = speed > 18 ? (Math.atan2(vy, vx) * 180) / Math.PI : 0;

    setVars(sx, sy, angle);

    const settled =
      Math.abs(tx - x) < 0.08 &&
      Math.abs(ty - y) < 0.08 &&
      Math.abs(vx) < 0.8 &&
      Math.abs(vy) < 0.8 &&
      Math.abs(pressTarget - pressScale) < 0.005;

    if (settled) {
      x = tx; y = ty; vx = vy = 0; pressScale = pressTarget;
      bouncing = false;
      setVars(1, 1, 0);
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(tick);
  };

  const kick = () => {
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  };

  const aim = (event: PointerEvent) => {
    if (event.pointerType === 'touch' || !hoverQuery.matches || reducedQuery.matches) return;
    if (!letterOffsets.length) measureLetters();

    const wr = el.getBoundingClientRect();
    const dr = dot.getBoundingClientRect();
    const fs = parseFloat(getComputedStyle(el).fontSize) || 32;
    const homeX = dr.left + dr.width / 2;
    const minX = wr.left + 3 - homeX;
    const maxX = 8;
    const rawX = Math.max(minX, Math.min(maxX, event.clientX - homeX));

    // Magnetic letter detents: gently pull toward the center of the hovered letter.
    let targetX = rawX;
    let nearest = -1;
    let bestDist = Infinity;
    for (let i = 0; i < letterOffsets.length; i++) {
      const dist = Math.abs(rawX - letterOffsets[i]);
      if (dist < bestDist) {
        bestDist = dist;
        nearest = i;
      }
    }
    if (nearest >= 0 && bestDist < fs * 0.45) {
      // Softly magnetize toward letter center while keeping fluid drag between letters.
      targetX = rawX + (letterOffsets[nearest] - rawX) * 0.62;
    }

    // Playful tiny pebble hop each time the bead steps onto a new letter.
    if (active && nearest !== -1 && nearest !== activeIndex && activeIndex !== -1 && !bouncing) {
      vy -= 74;
    }
    activeIndex = nearest;

    // Dip smoothly around the p descender stem.
    const u = (homeX + targetX - wr.left) / wr.width;
    const dip = Math.exp(-(((u - 0.32) / 0.068) ** 2));
    // Subtle 2D lean toward the pointer.
    const leanY = Math.max(-1.5, Math.min(3.5, (event.clientY - (wr.top + wr.height * 0.55)) * 0.12));

    tx = targetX;
    ty = fs * (0.35 + 0.19 * dip) + leanY;
    active = true;
    peeking = false;
    kick();
  };

  // Subtle proximity awareness: the dot leans quietly toward an approaching cursor.
  const onProximity = (event: PointerEvent) => {
    if (active || bouncing || navigating || event.pointerType === 'touch' || !hoverQuery.matches || reducedQuery.matches) return;
    const wr = el.getBoundingClientRect();
    const pad = 44;
    const near =
      event.clientX >= wr.left - pad &&
      event.clientX <= wr.right + pad &&
      event.clientY >= wr.top - pad &&
      event.clientY <= wr.bottom + pad;
    if (near) {
      const dr = dot.getBoundingClientRect();
      const dx = event.clientX - (dr.left + dr.width / 2);
      const dy = event.clientY - (dr.top + dr.height / 2);
      const dist = Math.hypot(dx, dy) || 1;
      const pull = Math.min(4.2, Math.max(0, 1 - dist / (wr.width + pad)) * 8);
      tx = (dx / dist) * pull;
      ty = (dy / dist) * pull;
      peeking = true;
      kick();
    } else if (peeking) {
      peeking = false;
      tx = 0;
      ty = 0;
      kick();
    }
  };

  // Restore bead position across navigation before handing control back to the pointer.
  const saved = readSavedState();
  if (saved && hoverQuery.matches && !reducedQuery.matches) {
    x = saved.x;
    y = saved.y;
    vx = saved.vx;
    vy = saved.vy;
    tx = saved.tx;
    ty = saved.ty;
    setVars(saved.sx ?? 1, saved.sy ?? 1, saved.a ?? 0);
    clearRootVars();
    if (el.matches(':hover')) {
      active = true;
    } else {
      active = false;
      tx = 0;
      ty = 0;
    }
    kick();
  } else {
    clearRootVars();
  }

  void document.fonts?.ready.then(measureLetters);
  window.addEventListener('resize', measureLetters, { passive: true });
  window.addEventListener('pointermove', onProximity, { passive: true });

  el.addEventListener('pointerenter', aim);
  el.addEventListener('pointermove', aim);
  el.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch' || !hoverQuery.matches || reducedQuery.matches) return;
    pressTarget = 0.74;
    triggerRipple();
    kick();
  });
  el.addEventListener('pointerup', () => {
    pressTarget = 1;
    kick();
  });
  el.addEventListener('pointerleave', () => {
    pressTarget = 1;
    if (navigating) return;
    active = false;
    activeIndex = -1;
    tx = 0;
    ty = 0;
    kick();
  });

  if (el.tagName === 'A') {
    el.addEventListener('click', () => {
      navigating = true;
      triggerRipple();
      saveState();
    });
  } else {
    el.addEventListener('click', () => {
      if (!hoverQuery.matches || reducedQuery.matches) return;
      // Playful damped hop + ring ripple on the home masthead.
      bouncing = true;
      vy -= 260;
      pressScale = 1.3;
      pressTarget = 1;
      triggerRipple();
      kick();
    });
  }

  reducedQuery.addEventListener('change', () => {
    if (reducedQuery.matches) resetImmediate();
  });
  window.addEventListener('pagehide', () => {
    if (!navigating) resetImmediate();
    else cancelAnimationFrame(raf);
  });
  window.addEventListener('pageshow', (event) => {
    navigating = false;
    if (event.persisted && !el.matches(':hover')) {
      active = false;
      peeking = false;
      activeIndex = -1;
      tx = 0;
      ty = 0;
      kick();
    }
  });
}

document.querySelectorAll<HTMLElement>('.wordmark, .home-brand').forEach(initWordmark);
