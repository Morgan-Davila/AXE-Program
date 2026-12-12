//AI made
// Text Cursor : un texte qui suit la souris (traînée de mots), dans un conteneur donné.
// Adapté du composant React « Text Cursor » de React Bits (copie d'origine : note/text cursor/).
// Le contenu du conteneur est conservé : la traînée passe dans une couche à part.
// Purement décoratif. Styles : src/scss/components/_textCursor.scss.
//
// Utilisation :
//   const textCursor = new TextCursor(conteneur, { text: "AXE", mode: "stamp" });
//   textCursor.setOptions({ mode: "ribbon" });   // change des options à la volée
//   textCursor.destroy();                         // arrête tout et retire la couche

import { createDebug } from "../debug.js";

const LOCAL_DEBUG = false;
const debug = createDebug(LOCAL_DEBUG);

debug("Chargement textCursor.js");


const DEFAULTS = {
  text: 'Hello',
  mode: 'stamp', // 'stamp' | 'chain' | 'ribbon'
  spacing: 88,
  maxPoints: 7,
  followMouseDirection: true,
  randomFloat: true,
  exitDuration: 0.5,
  removalInterval: 30,
  shrink: 0.5,
  fade: 0.6,
  smoothing: 0.3,
  popIn: true,
  keepUpright: true,
  hideCursor: false,
  color: 'currentColor',
  fontSize: 28,
  fontWeight: 600,
  fontFamily: 'inherit'
};

// Les options qui obligent à tout reconstruire quand elles changent
const REBUILD_KEYS = ['mode', 'text', 'spacing', 'fontSize', 'fontWeight', 'fontFamily', 'maxPoints'];

// ---------- Courbes d'animation ----------
const smootherstep = t => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
};

// Petit dépassement puis retour (effet "pop")
const backOut = t => {
  const x = Math.min(1, Math.max(0, t)) - 1;
  return 1 + x * x * (2.6 * x + 1.6);
};

// Découpe le texte en "vrais" caractères (gère les emojis)
const graphemes = value => {
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    return Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(value), part => part.segment);
  }
  return Array.from(value);
};

export class TextCursor {
  constructor(container, options = {}) {
    if (!container) throw new Error('TextCursor : conteneur introuvable');
    this.root = container;
    this.settings = { ...DEFAULTS, ...options };

    container.classList.add('text-cursor');
    this.layer = document.createElement('div');
    this.layer.className = 'text-cursor__layer';
    this.layer.setAttribute('aria-hidden', 'true');
    container.appendChild(this.layer);

    this._applyStyle();
    this._start();
  }

  /** Change une ou plusieurs options */
  setOptions(options = {}) {
    const before = this.settings;
    this.settings = { ...before, ...options };
    this._applyStyle();
    if (REBUILD_KEYS.some(key => before[key] !== this.settings[key])) {
      this._stop?.();
      this._start();
    }
  }

  /** Arrête tout et retire la couche de texte */
  destroy() {
    this._stop?.();
    this._stop = null;
    this.layer.remove();
    this.root.style.cursor = '';
  }

  _applyStyle() {
    const s = this.settings;
    this.root.style.cursor = s.hideCursor ? 'none' : '';
    Object.assign(this.layer.style, {
      color: s.color,
      fontSize: typeof s.fontSize === 'number' ? `${s.fontSize}px` : s.fontSize,
      fontWeight: s.fontWeight,
      fontFamily: s.fontFamily
    });
  }

  _start() {
    const self = this;
    const root = this.root;
    const layer = this.layer;
    const { mode, text } = this.settings;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ribbon = mode === 'ribbon';
    const chain = mode === 'chain';
    const glyphs = ribbon ? graphemes(text) : [];
    const pool = [];
    const stamps = [];
    const path = []; // trajet de la souris : { x, y, s (distance parcourue) }
    const head = { x: 0, y: 0, tx: 0, ty: 0, s: 0, live: false, inside: false };
    let advances = [];
    let ribbonLength = 0;
    let ribbonSpan = 0;
    let cut = 0;
    let nextStamp = 0;
    let lastMove = 0;
    let raf = 0;
    let last = 0;
    let clock = 0;
    let disposed = false;

    // Réutilise les <span> au lieu d'en créer sans arrêt
    const take = content => {
      const element = pool.pop() || document.createElement('span');
      element.className = 'text-cursor__item';
      element.textContent = content;
      element.style.opacity = '0';
      layer.appendChild(element);
      return element;
    };

    const release = element => {
      element.remove();
      pool.push(element);
    };

    // En mode ribbon : une lettre par span ; en mode chain : un mot par span
    const links = [];
    if (ribbon) {
      for (const glyph of glyphs) links.push(take(glyph));
    } else if (chain) {
      for (let i = 0; i < Math.max(1, self.settings.maxPoints); i++) links.push(take(text));
    }

    const measure = () => {
      if (!ribbon) return;
      const gap = Math.max(0, self.settings.spacing);
      advances = links.map(element => element.offsetWidth + gap);
      ribbonLength = advances.reduce((sum, width) => sum + width, 0);
    };
    measure();
    document.fonts?.ready.then(() => {
      if (disposed) return;
      measure();
      wake();
    });

    // Longueur de trajet à garder derrière la souris
    const reach = () => {
      const s = self.settings;
      if (ribbon) return ribbonSpan + (advances.length ? ribbonLength / advances.length : 0);
      return Math.max(1, s.maxPoints) * Math.max(4, s.spacing);
    };

    // Position (interpolée) sur le trajet à une distance donnée
    const point = target => {
      if (!path.length) return { x: head.x, y: head.y };
      if (target >= head.s) return { x: head.x, y: head.y };
      if (target <= path[0].s) return { x: path[0].x, y: path[0].y };
      let low = 0;
      let high = path.length - 1;
      while (high - low > 1) {
        const mid = (low + high) >> 1;
        if (path[mid].s <= target) low = mid;
        else high = mid;
      }
      const a = path[low];
      const b = path[high];
      const t = b.s > a.s ? (target - a.s) / (b.s - a.s) : 0;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    };

    // Direction du trajet à cet endroit
    const heading = target => {
      const span = Math.max(6, self.settings.spacing * 0.5);
      const ahead = point(Math.min(head.s, target + span));
      const behind = point(target - span);
      const dx = ahead.x - behind.x;
      const dy = ahead.y - behind.y;
      return dx * dx + dy * dy > 0.01 ? Math.atan2(dy, dx) : 0;
    };

    const sample = distance => {
      const target = head.s - distance;
      if (path.length < 2 || target >= head.s) return { x: head.x, y: head.y, angle: heading(head.s) };
      let low = 0;
      let high = path.length - 1;
      while (high - low > 1) {
        const mid = (low + high) >> 1;
        if (path[mid].s <= target) low = mid;
        else high = mid;
      }
      const a = path[low];
      const b = path[high];
      const t = b.s > a.s ? Math.min(1, Math.max(0, (target - a.s) / (b.s - a.s))) : 0;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, angle: heading(target) };
    };

    // Ajoute la position actuelle au trajet et oublie le trop vieux
    const record = () => {
      const tail = path[path.length - 1];
      const dx = head.x - (tail ? tail.x : head.x);
      const dy = head.y - (tail ? tail.y : head.y);
      const step = Math.hypot(dx, dy);
      if (!tail) {
        path.push({ x: head.x, y: head.y, s: head.s });
        return;
      }
      if (step < 0.5) return;
      head.s += step;
      path.push({ x: head.x, y: head.y, s: head.s });
      const keep = head.s - reach() - Math.max(40, self.settings.spacing * 2);
      let drop = 0;
      while (drop < path.length - 2 && path[drop + 1].s < keep) drop += 1;
      if (drop) path.splice(0, drop);
    };

    const place = (element, x, y, angle, scale, opacity) => {
      element.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) translate(-50%, -50%) rotate(${angle.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      element.style.opacity = opacity.toFixed(3);
    };

    // ---------- Boucle d'animation ----------
    const frame = now => {
      raf = 0;
      const s = self.settings;
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      clock += dt;
      const spacingNow = Math.max(4, s.spacing);
      const tau = Math.max(0, s.smoothing) * 0.12;

      // La "tête" suit la souris avec un peu de retard (lissage)
      if (head.live) {
        const k = tau > 0 ? 1 - Math.exp(-dt / tau) : 1;
        head.x += (head.tx - head.x) * k;
        head.y += (head.ty - head.y) * k;
        record();
      }
      const idle = !head.inside || now - lastMove > 100;
      if (ribbon) {
        let span = 0;
        for (let order = 0; order < links.length; order++) {
          span += (advances[links.length - 1 - order] || 0) * (1 - s.shrink * (span / Math.max(1, ribbonLength)));
        }
        ribbonSpan = span;
      }
      const extent = reach();
      cut = Math.max(cut, head.s - extent);
      // Souris immobile : la traînée se résorbe petit à petit
      if (idle && head.live) {
        const unit = ribbon && advances.length ? ribbonLength / advances.length : spacingNow;
        cut += (unit / Math.max(0.005, s.removalInterval / 1000)) * dt;
      }
      if (cut >= head.s && !head.inside) head.live = false;
      cut = Math.min(cut, head.s);
      const float = s.randomFloat && !reduced;
      const enter = s.popIn && !reduced;
      let busy = head.live && (!idle || cut < head.s);

      if (!ribbon && !chain) {
        // ----- Mode "stamp" : on dépose un mot tous les `spacing` pixels -----
        while (head.live && nextStamp <= head.s) {
          if (nextStamp >= cut) {
            const spot = point(nextStamp);
            let angle = s.followMouseDirection ? (heading(nextStamp) * 180) / Math.PI : 0;
            if (s.keepUpright && Math.abs(angle) > 90) angle -= Math.sign(angle) * 180;
            stamps.push({
              element: take(text),
              x: spot.x,
              y: spot.y,
              s: nextStamp,
              angle,
              born: now,
              died: 0,
              seed: Math.random() * Math.PI * 2
            });
          }
          nextStamp += spacingNow;
        }
        const count = Math.max(1, s.maxPoints);
        let alive = 0;
        for (let i = stamps.length - 1; i >= 0; i--) {
          const stamp = stamps[i];
          if (!stamp.died && (stamp.s < cut || alive >= count)) stamp.died = now;
          if (!stamp.died) alive += 1;
        }
        let order = 0;
        for (let i = stamps.length - 1; i >= 0; i--) {
          const stamp = stamps[i];
          const age = (now - stamp.born) / 1000;
          const rank = Math.min(1, order / Math.max(1, count - 1));
          if (!stamp.died) order += 1;
          let scale = (1 - s.shrink * rank) * (enter ? backOut(age / 0.42) : 1);
          let opacity = (1 - s.fade * rank) * (enter ? smootherstep(age / 0.12) : 1);
          if (stamp.died) {
            const gone = (now - stamp.died) / 1000 / Math.max(0.05, s.exitDuration);
            if (gone >= 1) {
              release(stamp.element);
              stamps.splice(i, 1);
              continue;
            }
            const ease = smootherstep(gone);
            scale *= 1 - 0.55 * ease;
            opacity *= 1 - ease;
          }
          let x = stamp.x;
          let y = stamp.y;
          let angle = stamp.angle;
          if (float) {
            const sway = smootherstep(age / 0.6) * s.fontSize * 0.14;
            x += Math.sin(clock * 1.3 + stamp.seed) * sway;
            y += Math.cos(clock * 1.1 + stamp.seed * 1.7) * sway;
            angle += Math.sin(clock * 0.9 + stamp.seed * 2.3) * 6 * smootherstep(age / 0.6);
          }
          place(stamp.element, x, y, angle, Math.max(0, scale), Math.max(0, opacity));
        }
        if (stamps.length) busy = true;
      } else {
        // ----- Modes "chain" et "ribbon" : les éléments suivent le trajet comme un serpent -----
        let distance = 0;
        for (let order = 0; order < links.length; order++) {
          const index = ribbon ? links.length - 1 - order : order;
          const element = links[index];
          const rank = ribbon ? distance / Math.max(1, ribbonLength) : order / Math.max(1, links.length - 1);
          const width = ribbon ? (advances[index] || 0) * (1 - s.shrink * rank) : spacingNow;
          const offset = ribbon ? distance + width / 2 : order * spacingNow;
          distance += width;
          const along = head.s - offset;
          const shown = head.live ? smootherstep((along - cut) / Math.max(4, ribbon ? width : spacingNow)) : 0;
          if (shown <= 0.001) {
            element.style.opacity = '0';
            continue;
          }
          const spot = sample(offset);
          let x = spot.x;
          let y = spot.y;
          if (float) {
            const wave = Math.sin(along / Math.max(30, s.fontSize * 2.2) - clock * 3.2) * s.fontSize * 0.12;
            x += -Math.sin(spot.angle) * wave;
            y += Math.cos(spot.angle) * wave;
          }
          const angle = s.followMouseDirection ? (spot.angle * 180) / Math.PI : 0;
          const scale = (1 - s.shrink * rank) * (enter ? backOut(shown) : shown);
          const opacity = (1 - s.fade * rank) * Math.min(1, shown * 1.6);
          place(element, x, y, angle, Math.max(0, scale), Math.max(0, opacity));
        }
        if (head.live) busy = true;
      }

      if (!head.live && !stamps.length) {
        path.length = 0;
        head.s = 0;
        cut = 0;
        nextStamp = 0;
      }
      if (busy || (float && stamps.length)) raf = requestAnimationFrame(frame);
    };

    const wake = () => {
      if (raf || disposed) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    // ---------- Souris / tactile ----------
    const onMove = event => {
      const rect = root.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (!head.live) {
        head.s = 0;
        path.length = 0;
        cut = 0;
        nextStamp = 0;
      } else if (!head.inside) {
        path.push({ x, y, s: head.s });
        cut = head.s;
        nextStamp = head.s;
      }
      if (!head.live || !head.inside) {
        head.x = x;
        head.y = y;
        head.live = true;
      }
      head.tx = x;
      head.ty = y;
      head.inside = true;
      lastMove = performance.now();
      wake();
    };

    const onLeave = () => {
      head.inside = false;
      wake();
    };

    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerdown', onMove);
    root.addEventListener('pointerleave', onLeave);

    this._stop = () => {
      disposed = true;
      cancelAnimationFrame(raf);
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerdown', onMove);
      root.removeEventListener('pointerleave', onLeave);
      layer.replaceChildren();
    };
  }
}
//end AI made
