/* ============================================================
   BLACKSITE: ZERO — enemies.js
   Hostile AI: patrol → alert → combat, LOS raycasts, burst
   fire, procedural walk/aim animation, death states.
   ============================================================ */
window.BZ = window.BZ || {};

(function () {
  let nextId = 1;

  class Enemy {
    constructor(opts) {
      this.id = nextId++;
      this.hp = opts.hp; this.maxHp = opts.hp;
      this.dmg = opts.dmg; this.acc = opts.acc; this.speed = opts.speed;
      this.pos = opts.pos.clone();
      this.yaw = Math.random() * Math.PI * 2;
      this.state = 'patrol';
      this.alive = true;
      this.alertT = 0;          // time since alerted
      this.fireCd = 1 + Math.random() * 1.5;
      this.burst = 0;
      this.losCd = Math.random() * .2;
      this.hasLOS = false;
      this.walkPhase = Math.random() * 6;
      this.deathT = 0;
      this.patrolTarget = null;
      this.lastSeen = null;
      this.hitFlash = 0;
      this.strafeDir = Math.random() < .5 ? -1 : 1;
      this.strafeT = 0;

      const built = BZ.assets.buildSoldier('enemy');
      this.group = built.group;
      this.parts = built.parts;
      this.group.position.copy(this.pos);
      // muzzle point for tracers
      this.muzzle = new THREE.Object3D();
      this.muzzle.position.set(.18, 1.32, .85);
      this.group.add(this.muzzle);

      // health bar (two sprites)
      const mkBar = (color, y) => {
        const c = document.createElement('canvas'); c.width = 64; c.height = 8;
        const x = c.getContext('2d'); x.fillStyle = color; x.fillRect(0, 0, 64, 8);
        const t = new THREE.CanvasTexture(c);
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, opacity: .9 }));
        s.scale.set(.8, .1, 1); s.position.y = y;
        return s;
      };
      this.barBg = mkBar('rgba(10,10,12,0.8)', 2.05);
      this.barFg = mkBar('#e5484d', 2.052);
      this.barBg.visible = this.barFg.visible = false;
      this.group.add(this.barBg, this.barFg);

      this._ray = new THREE.Ray();
      this._tmp = new THREE.Vector3();
      this._tmp2 = new THREE.Vector3();
    }

    headPos(out) {
      return (out || this._tmp).set(this.pos.x, this.pos.y + 1.62, this.pos.z);
    }

    alert(pos) {
      if (!this.alive) return;
      this.state = 'combat';
      this.alertT = 0;
      this.lastSeen = pos ? pos.clone() : this.lastSeen;
    }

    takeDamage(dmg, isHead, hitY) {
      if (!this.alive) return 'dead';
      this.hp -= dmg;
      this.hitFlash = .15;
      this.alert();
      if (this.hp <= 0) {
        this.alive = false;
        this.state = 'dead';
        this.deathT = 0;
        this.barBg.visible = this.barFg.visible = false;
        // knockdown impulse rotation direction random
        this._fallDir = (Math.random() - .5) * 1.2;
        return 'dead';
      }
      return 'hit';
    }

    // simple AABB collision resolve against static colliders
    _resolve(colliders) {
      const r = .4, h = 1.7;
      for (let i = 0; i < colliders.length; i++) {
        const b = colliders[i];
        if (this.pos.x + r < b.min.x || this.pos.x - r > b.max.x ||
            this.pos.z + r < b.min.z || this.pos.z - r > b.max.z ||
            this.pos.y > b.max.y || this.pos.y + h < b.min.y) continue;
        const dx1 = b.max.x - (this.pos.x - r), dx2 = (this.pos.x + r) - b.min.x;
        const dz1 = b.max.z - (this.pos.z - r), dz2 = (this.pos.z + r) - b.min.z;
        const m = Math.min(dx1, dx2, dz1, dz2);
        if (m === dx1) this.pos.x = b.max.x + r;
        else if (m === dx2) this.pos.x = b.min.x - r;
        else if (m === dz1) this.pos.z = b.max.z + r;
        else this.pos.z = b.min.z - r;
      }
    }

    _checkLOS(ctx) {
      const head = this.headPos(this._tmp2.set(0, 0, 0)).clone();
      const target = ctx.playerHead;
      const dir = target.clone().sub(head);
      const dist = dir.length();
      if (dist < 0.001) { this.hasLOS = true; return; }
      dir.normalize();
      this._ray.origin.copy(head);
      this._ray.direction.copy(dir);
      let blocked = false;
      const boxes = ctx.colliders;
      for (let i = 0; i < boxes.length; i++) {
        const hit = this._ray.intersectBox(boxes[i], this._tmp);
        if (hit && hit.distanceTo(head) < dist - .3) { blocked = true; break; }
      }
      this.hasLOS = !blocked;
    }

    update(dt, ctx) {
      const p = this.parts;
      if (!this.alive) {
        // death animation: fall then sink
        this.deathT += dt;
        const t = Math.min(1, this.deathT * 2.2);
        this.group.rotation.z = this._fallDir * t * 1.5;
        this.group.position.y = this.pos.y - Math.max(0, this.deathT - 2.6) * .6;
        if (this.deathT > 1) {
          p.legL.rotation.x = p.legR.rotation.x = .3;
          p.armL.rotation.x = p.armR.rotation.x = -.8;
        }
        return this.deathT > 5; // true → remove
      }

      this.hitFlash = Math.max(0, this.hitFlash - dt);
      const distToPlayer = this.pos.distanceTo(ctx.playerPos);

      // LOS throttled
      this.losCd -= dt;
      if (this.losCd <= 0) {
        this.losCd = .18 + Math.random() * .08;
        this._checkLOS(ctx);
        if (this.hasLOS && distToPlayer < 70) this.alert(ctx.playerPos);
      }

      let moveSpeed = 0;
      if (this.state === 'combat' && ctx.playerAlive) {
        this.alertT += dt;
        this.strafeT -= dt;
        if (this.strafeT <= 0) { this.strafeT = 1.2 + Math.random() * 1.6; this.strafeDir *= -1; }

        // face player (or last seen)
        const tgt = this.hasLOS ? ctx.playerPos : (this.lastSeen || ctx.playerPos);
        const want = Math.atan2(tgt.x - this.pos.x, tgt.z - this.pos.z);
        let dy = want - this.yaw;
        while (dy > Math.PI) dy -= Math.PI * 2;
        while (dy < -Math.PI) dy += Math.PI * 2;
        this.yaw += dy * Math.min(1, dt * 6);

        if (this.hasLOS) {
          this.lastSeen = ctx.playerPos.clone();
          // hold range 10–26m, strafe while firing
          if (distToPlayer > 26) { moveSpeed = this.speed; this._move(Math.sin(this.yaw), Math.cos(this.yaw), dt, ctx.colliders); }
          else if (distToPlayer < 9) { moveSpeed = this.speed * .8; this._move(-Math.sin(this.yaw), -Math.cos(this.yaw), dt, ctx.colliders); }
          else { moveSpeed = this.speed * .55; this._move(Math.cos(this.yaw) * this.strafeDir, -Math.sin(this.yaw) * this.strafeDir, dt, ctx.colliders); }

          // fire control
          this.fireCd -= dt;
          if (this.fireCd <= 0 && distToPlayer < 60) {
            if (this.burst <= 0) { this.burst = 3 + (Math.random() * 3 | 0); }
            const hitChance = Math.min(.85, this.acc * (1.15 - distToPlayer / 70) * (ctx.playerMoving ? .75 : 1) * (ctx.playerCrouch ? .8 : 1));
            const hit = Math.random() < hitChance;
            ctx.enemyShot(this, hit);
            this.burst--;
            this.fireCd = this.burst > 0 ? .11 + Math.random() * .06 : .9 + Math.random() * 1.1;
          }
        } else {
          // move to last seen position
          if (this.lastSeen && this.pos.distanceTo(this.lastSeen) > 2.5) {
            moveSpeed = this.speed * .85;
            this._move(Math.sin(this.yaw), Math.cos(this.yaw), dt, ctx.colliders);
          } else if (this.alertT > 9) {
            this.state = 'patrol'; this.lastSeen = null;
          }
        }
      } else if (this.state === 'patrol' || !ctx.playerAlive) {
        // wander around spawn
        if (!this.patrolTarget || this.pos.distanceTo(this.patrolTarget) < 1.5) {
          const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * 14;
          this.patrolTarget = new THREE.Vector3(this.pos.x + Math.sin(a) * r, 0, this.pos.z + Math.cos(a) * r);
        }
        const want = Math.atan2(this.patrolTarget.x - this.pos.x, this.patrolTarget.z - this.pos.z);
        let dy = want - this.yaw;
        while (dy > Math.PI) dy -= Math.PI * 2;
        while (dy < -Math.PI) dy += Math.PI * 2;
        this.yaw += dy * Math.min(1, dt * 3);
        moveSpeed = this.speed * .38;
        this._move(Math.sin(this.yaw), Math.cos(this.yaw), dt, ctx.colliders);
      }

      // ---- animation ----
      if (moveSpeed > 0) this.walkPhase += dt * moveSpeed * 3.4;
      const sw = Math.sin(this.walkPhase) * (moveSpeed > 0 ? .55 : 0);
      p.legL.rotation.x = sw;
      p.legR.rotation.x = -sw;
      const aiming = this.state === 'combat' && ctx.playerAlive;
      const targetArm = aiming ? -1.35 : -.15;
      p.armL.rotation.x += (targetArm - p.armL.rotation.x) * Math.min(1, dt * 8);
      p.armR.rotation.x = p.armL.rotation.x * (1 - Math.min(1, dt * 8)) + targetArm * Math.min(1, dt * 8);
      p.head.rotation.x = aiming ? -.05 : 0;

      // hit flash tint
      if (this.hitFlash > 0) {
        this.group.traverse(o => { if (o.isMesh && o.material && o.material.emissive) o.material.emissiveIntensity = this.hitFlash * 3; });
      }

      this.group.position.copy(this.pos);
      this.group.rotation.y = this.yaw;

      // health bar visibility + scale
      const showBar = this.hp < this.maxHp && this.alive;
      this.barBg.visible = this.barFg.visible = showBar;
      if (showBar) {
        this.barFg.scale.x = .8 * Math.max(0, this.hp / this.maxHp);
        this.barFg.position.x = -(.8 - this.barFg.scale.x) / 2;
      }
      return false;
    }

    _move(dx, dz, dt, colliders) {
      this.pos.x += dx * this.speed * dt;
      this.pos.z += dz * this.speed * dt;
      const lim = BZ.CONFIG.WORLD.SIZE / 2 - 2;
      this.pos.x = Math.max(-lim, Math.min(lim, this.pos.x));
      this.pos.z = Math.max(-lim, Math.min(lim, this.pos.z));
      this._resolve(colliders);
    }
  }

  BZ.Enemy = Enemy;
})();
