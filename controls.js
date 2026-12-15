/* ============================================================
   BLACKSITE: ZERO — controls.js
   Unified input: keyboard + mouse (pointer lock) and touch
   (virtual joystick, drag-look, action buttons).
   ============================================================ */
window.BZ = window.BZ || {};

BZ.controls = (function () {
  const C = {
    enabled: false,
    isTouch: false,
    keys: {},
    lookDX: 0, lookDY: 0,
    firing: false, aiming: false,
    crouchToggle: false,
    stick: { active: false, id: -1, x: 0, y: 0 },
    lookTouch: { id: -1, lx: 0, ly: 0 },
    hooks: {},
    locked: false
  };

  C.init = function (canvas, hooks) {
    C.canvas = canvas;
    C.hooks = hooks || {};
    C.isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
    if (C.isTouch) document.body.classList.add('touch');

    /* ---------- keyboard ---------- */
    window.addEventListener('keydown', (e) => {
      if (e.repeat) { if (['Tab', 'Space'].includes(e.code)) e.preventDefault(); return; }
      C.keys[e.code] = true;
      if (!C.enabled) return;
      switch (e.code) {
        case 'Space': C.hooks.onJump && C.hooks.onJump(); e.preventDefault(); break;
        case 'KeyR': C.hooks.onReload && C.hooks.onReload(); break;
        case 'KeyF': C.hooks.onFlash && C.hooks.onFlash(); break;
        case 'KeyG': C.hooks.onNadeDown && C.hooks.onNadeDown(); break;
        case 'KeyE': C.hooks.onInteract && C.hooks.onInteract(); break;
        case 'Digit1': C.hooks.onWeapon && C.hooks.onWeapon(0); break;
        case 'Digit2': C.hooks.onWeapon && C.hooks.onWeapon(1); break;
        case 'Digit3': C.hooks.onWeapon && C.hooks.onWeapon(2); break;
        case 'KeyC': C.crouchToggle = !C.crouchToggle; break;
        case 'KeyP': C.hooks.onPause && C.hooks.onPause(); break;
        case 'Tab': C.hooks.onScore && C.hooks.onScore(true); e.preventDefault(); break;
      }
    });
    window.addEventListener('keyup', (e) => {
      C.keys[e.code] = false;
      if (e.code === 'KeyG') { C.hooks.onNadeUp && C.hooks.onNadeUp(); }
      if (e.code === 'Tab') { C.hooks.onScore && C.hooks.onScore(false); e.preventDefault(); }
    });
    window.addEventListener('blur', () => {
      C.keys = {}; C.firing = false; C.aiming = false;
      C.hooks.onNadeCancel && C.hooks.onNadeCancel();
    });

    /* ---------- mouse / pointer lock ---------- */
    document.addEventListener('pointerlockchange', () => {
      C.locked = document.pointerLockElement === canvas;
      if (!C.locked && C.enabled) C.hooks.onLockLost && C.hooks.onLockLost();
    });
    document.addEventListener('mousemove', (e) => {
      if (!C.locked || !C.enabled) return;
      C.lookDX += e.movementX || 0;
      C.lookDY += e.movementY || 0;
    });
    canvas.addEventListener('mousedown', (e) => {
      if (!C.enabled) return;
      if (!C.locked && !C.isTouch) { C.lock(); return; }
      if (e.button === 0) C.firing = true;
      if (e.button === 2) C.aiming = true;
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) C.firing = false;
      if (e.button === 2) C.aiming = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => {
      if (C.enabled && C.locked) C.hooks.onCycle && C.hooks.onCycle(e.deltaY > 0 ? 1 : -1);
    }, { passive: true });

    /* ---------- touch ---------- */
    if (C.isTouch) initTouch();
  };

  function bindBtn(id, down, up) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.classList.add('active'); down && down(); });
    const rel = (e) => { e.preventDefault(); el.classList.remove('active'); up && up(); };
    el.addEventListener('pointerup', rel);
    el.addEventListener('pointercancel', rel);
    el.addEventListener('pointerleave', rel);
  }

  function initTouch() {
    const zone = document.getElementById('stick-zone');
    const base = document.getElementById('stick-base');
    const knob = document.getElementById('stick-knob');
    if (zone) {
      zone.addEventListener('pointerdown', (e) => {
        C.stick.active = true; C.stick.id = e.pointerId;
        const r = zone.getBoundingClientRect();
        base.style.left = (e.clientX - r.left) + 'px';
        base.style.top = (e.clientY - r.top) + 'px';
        base.style.opacity = '1';
        moveKnob(e, zone, knob, base);
        zone.setPointerCapture(e.pointerId);
      });
      zone.addEventListener('pointermove', (e) => {
        if (C.stick.active && e.pointerId === C.stick.id) moveKnob(e, zone, knob, base);
      });
      const end = (e) => {
        if (e.pointerId === C.stick.id) {
          C.stick.active = false; C.stick.id = -1; C.stick.x = 0; C.stick.y = 0;
          knob.style.transform = 'translate(-50%,-50%)';
          base.style.opacity = '.55';
        }
      };
      zone.addEventListener('pointerup', end);
      zone.addEventListener('pointercancel', end);
    }

    // look = drag on canvas (right side)
    let lookId = -1;
    C.canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' && lookId === -1) {
        lookId = e.pointerId;
        C.lookTouch.lx = e.clientX; C.lookTouch.ly = e.clientY;
      }
    });
    C.canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' && e.pointerId === lookId && C.enabled) {
        C.lookDX += (e.clientX - C.lookTouch.lx) * 2.4;
        C.lookDY += (e.clientY - C.lookTouch.ly) * 2.4;
        C.lookTouch.lx = e.clientX; C.lookTouch.ly = e.clientY;
      }
    });
    const lookEnd = (e) => { if (e.pointerId === lookId) lookId = -1; };
    C.canvas.addEventListener('pointerup', lookEnd);
    C.canvas.addEventListener('pointercancel', lookEnd);

    bindBtn('btn-fire', () => C.firing = true, () => C.firing = false);
    bindBtn('btn-aim', () => { C.aiming = !C.aiming; document.getElementById('btn-aim').classList.toggle('active', C.aiming); });
    bindBtn('btn-jump', () => C.hooks.onJump && C.hooks.onJump());
    bindBtn('btn-crouch', () => { C.crouchToggle = !C.crouchToggle; document.getElementById('btn-crouch').classList.toggle('active', C.crouchToggle); });
    bindBtn('btn-reload', () => C.hooks.onReload && C.hooks.onReload());
    // grenade: press = start trajectory aim, release = throw
    const nadeBtn = document.getElementById('btn-nade');
    if (nadeBtn) {
      nadeBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault(); nadeBtn.classList.add('active');
        C.hooks.onNadeDown && C.hooks.onNadeDown();
      });
      const nadeUp = (e) => {
        e.preventDefault(); nadeBtn.classList.remove('active');
        C.hooks.onNadeUp && C.hooks.onNadeUp();
      };
      nadeBtn.addEventListener('pointerup', nadeUp);
      nadeBtn.addEventListener('pointercancel', (e) => {
        e.preventDefault(); nadeBtn.classList.remove('active');
        C.hooks.onNadeCancel && C.hooks.onNadeCancel();
      });
    }
    bindBtn('btn-weapon', () => C.hooks.onCycle && C.hooks.onCycle(1));
    bindBtn('btn-board', () => C.hooks.onScore && C.hooks.onScore(true), () => C.hooks.onScore && C.hooks.onScore(false));
  }

  function moveKnob(e, zone, knob, base) {
    const zr = zone.getBoundingClientRect();
    const br = base.getBoundingClientRect();
    const cx = br.left - zr.left + br.width / 2;
    const cy = br.top - zr.top + br.height / 2;
    let dx = (e.clientX - zr.left) - cx;
    let dy = (e.clientY - zr.top) - cy;
    const max = br.width / 2;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    C.stick.x = dx / max;
    C.stick.y = dy / max;
  }

  C.lock = function () {
    if (C.isTouch) return;
    try {
      const p = C.canvas.requestPointerLock();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (e) {}
  };
  C.unlock = function () {
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {}
  };

  C.consumeLook = function () {
    const s = BZ.store.data.settings;
    const f = (C.isTouch ? BZ.CONFIG.CONTROLS.TOUCH_SENS : BZ.CONFIG.CONTROLS.DEFAULT_SENS) * s.sens * .0022;
    const inv = s.invertY ? -1 : 1;
    const r = { dx: C.lookDX * f, dy: C.lookDY * f * inv };
    C.lookDX = 0; C.lookDY = 0;
    return r;
  };

  C.moveAxes = function () {
    let x = 0, z = 0;
    if (C.keys['KeyW'] || C.keys['ArrowUp']) z += 1;
    if (C.keys['KeyS'] || C.keys['ArrowDown']) z -= 1;
    if (C.keys['KeyA'] || C.keys['ArrowLeft']) x -= 1;
    if (C.keys['KeyD'] || C.keys['ArrowRight']) x += 1;
    if (C.stick.active) { x += C.stick.x; z -= C.stick.y; }
    const len = Math.hypot(x, z);
    if (len > 1) { x /= len; z /= len; }
    return { x, z };
  };

  C.sprint = function () { return !!(C.keys['ShiftLeft'] || C.keys['ShiftRight']) || (C.stick.active && Math.hypot(C.stick.x, C.stick.y) > .92); };
  C.crouch = function () { return !!(C.keys['ControlLeft']) || C.crouchToggle; };

  C.reset = function () {
    C.keys = {}; C.firing = false; C.aiming = false; C.crouchToggle = false;
    C.lookDX = C.lookDY = 0;
    C.hooks.onNadeCancel && C.hooks.onNadeCancel();
    const aim = document.getElementById('btn-aim'); if (aim) aim.classList.remove('active');
    const cr = document.getElementById('btn-crouch'); if (cr) cr.classList.remove('active');
  };

  return C;
})();
