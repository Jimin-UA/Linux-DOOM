(function () {
  const TUX_QUOTES = [
    "i use arch btw",
    "windows 11 is soooo lagy",
    "linus need only electricity",
    "sudo rm -rf /windows",
    "compiled with -O3",
    "no forced reboot here",
    "kernel 6.12 > nt",
    "tux swarm deployed",
  ];

  let lastQuoteIdx = -1;

  function pickNextQuote() {
    if (TUX_QUOTES.length === 0) return "";
    if (TUX_QUOTES.length === 1) return TUX_QUOTES[0];
    let idx = Math.floor(Math.random() * TUX_QUOTES.length);
    if (idx === lastQuoteIdx) {
      idx = (idx + 1) % TUX_QUOTES.length;
    }
    lastQuoteIdx = idx;
    return TUX_QUOTES[idx];
  }

  const SPECS = {
    thinkpad: {
      name: "THINKPAD",
      textureKey: "thinkpad",
      cooldown: 0.32,
      speed: 10.5,
      damage: 25,
      knockback: 3.2,
      freezeDuration: 0,
      explosionRadius: 0.95,
      scale: 0.48,
      kind: "damage",
    },
    arch: {
      name: "ARCH DISC",
      textureKey: "arch",
      cooldown: 0.22,
      speed: 14.0,
      damage: 45,
      knockback: 4.8,
      freezeDuration: 0,
      explosionRadius: 1.4,
      scale: 0.48,
      kind: "damage",
    },
    ventoy: {
      name: "VENTOY USB",
      textureKey: "ventoy",
      cooldown: 0.28,
      speed: 12.0,
      damage: 0,
      knockback: 0,
      freezeDuration: 4.5,
      explosionRadius: 1.35,
      scale: 0.48,
      kind: "freeze",
    },
    tux: {
      name: "TUX SWARM",
      textureKey: "tux",
      cooldown: 0.52,
      speed: 11.2,
      damage: 34,
      knockback: 3.8,
      freezeDuration: 0,
      explosionRadius: 1.1,
      splitDistance: 3.6,
      scale: 0.62,
      kind: "tux_main",
    },
  };

  function isWallAt(map, x, y) {
    const gx = Math.floor(x);
    const gy = Math.floor(y);
    return (
      !map ||
      !Array.isArray(map.grid) ||
      gy < 0 ||
      gy >= map.grid.length ||
      gx < 0 ||
      gx >= map.grid[0].length ||
      map.grid[gy][gx] !== 0
    );
  }

  function spawnMiniTuxSwarm(projectiles, originX, originY, baseAngle, audio) {
    if (audio && typeof audio.play === "function") {
      audio.play("tux_split");
    }

    const count = 6;
    const spread = 0.85;
    for (let i = 0; i < count; i++) {
      const ratio = count === 1 ? 0 : i / (count - 1) - 0.5;
      const ang = baseAngle + ratio * spread + (Math.random() - 0.5) * 0.1;
      const spd = 12.5 + Math.random() * 2.5;
      projectiles.push({
        weaponKey: "tux",
        textureKey: "tux",
        kind: "tux_mini",
        x: originX,
        y: originY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        damage: 15,
        knockback: 1.4,
        freezeDuration: 0,
        explosionRadius: 0.65,
        scale: 0.28,
        life: 0.72,
        homing: true,
      });
    }
  }

  window.Weapons = {
    projectiles: [],
    cooldownTimer: 0,
    recoilAnim: 0,
    muzzleFlash: 0,

    reset() {
      this.projectiles = [];
      this.cooldownTimer = 0;
      this.recoilAnim = 0;
      this.muzzleFlash = 0;
    },

    getCurrentSpec(player) {
      return SPECS[player.activeWeapon] || SPECS.thinkpad;
    },

    tryFire(player, audio, onMessage) {
      if (this.cooldownTimer > 0) return false;

      let key = player.activeWeapon;
      let spec = SPECS[key] || SPECS.thinkpad;

      if (key === "arch" && player.archAmmo <= 0) {
        player.activeWeapon = "thinkpad";
        key = "thinkpad";
        spec = SPECS.thinkpad;
      } else if (key === "ventoy" && player.ventoyAmmo <= 0) {
        player.activeWeapon = "thinkpad";
        key = "thinkpad";
        spec = SPECS.thinkpad;
      }

      if (key === "arch") player.archAmmo = Math.max(0, player.archAmmo - 1);
      else if (key === "ventoy") player.ventoyAmmo = Math.max(0, player.ventoyAmmo - 1);

      this.cooldownTimer = spec.cooldown;
      this.recoilAnim = 1.0;
      this.muzzleFlash = 0.08;

      const cosA = Math.cos(player.angle);
      const sinA = Math.sin(player.angle);
      const startX = player.x + cosA * 0.35;
      const startY = player.y + sinA * 0.35;

      this.projectiles.push({
        weaponKey: key,
        textureKey: spec.textureKey,
        kind: spec.kind,
        x: startX,
        y: startY,
        vx: cosA * spec.speed,
        vy: sinA * spec.speed,
        damage: spec.damage,
        knockback: spec.knockback,
        freezeDuration: spec.freezeDuration,
        explosionRadius: spec.explosionRadius,
        splitDistance: spec.splitDistance || 0,
        distTraveled: 0,
        scale: spec.scale || 0.48,
        life: 2.2,
        homing: false,
      });

      if (key === "tux") {
        if (audio && typeof audio.play === "function") {
          audio.play("tux_throw");
        }
        const quote = pickNextQuote();
        if (quote && typeof onMessage === "function") {
          onMessage(quote, 1.5);
        }
      } else if (audio && typeof audio.play === "function") {
        audio.play(key === "arch" ? "arch_throw" : "thinkpad_throw");
      }

      return true;
    },

    update(dt, input, player, map, enemies, explosions, audio, onMessage) {
      if (this.cooldownTimer > 0) this.cooldownTimer = Math.max(0, this.cooldownTimer - dt);
      if (this.recoilAnim > 0) this.recoilAnim = Math.max(0, this.recoilAnim - dt * 5.0);
      if (this.muzzleFlash > 0) this.muzzleFlash = Math.max(0, this.muzzleFlash - dt);

      if (input.keys["Space"] || input.mouseDown) {
        this.tryFire(player, audio, onMessage);
      }

      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.life -= dt;

        // Легке підрулювання міні-туксів до найближчого живого ворога
        if (p.homing && Array.isArray(enemies) && enemies.length > 0) {
          let best = null;
          let bestDist = 5.0;
          for (const e of enemies) {
            if (!e || e.hp <= 0) continue;
            const d = Math.hypot(e.x - p.x, e.y - p.y);
            if (d < bestDist) {
              bestDist = d;
              best = e;
            }
          }
          if (best) {
            const curAng = Math.atan2(p.vy, p.vx);
            const targetAng = Math.atan2(best.y - p.y, best.x - p.x);
            let diff = targetAng - curAng;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            const spd = Math.hypot(p.vx, p.vy) || 12.0;
            const nextAng = curAng + Math.max(-6.5 * dt, Math.min(6.5 * dt, diff));
            p.vx = Math.cos(nextAng) * spd;
            p.vy = Math.sin(nextAng) * spd;
          }
        }

        const stepX = p.vx * dt;
        const stepY = p.vy * dt;
        const nextX = p.x + stepX;
        const nextY = p.y + stepY;
        const hitWall = isWallAt(map, nextX, nextY);

        let hitEnemy = null;
        for (const enemy of enemies || []) {
          if (!enemy || enemy.hp <= 0) continue;
          const hitRadius = enemy.isGiant || enemy.type === "bill_giant" ? 0.85 : 0.44;
          if (Math.hypot(enemy.x - nextX, enemy.y - nextY) < hitRadius) {
            hitEnemy = enemy;
            break;
          }
        }

        let hitBarrel = null;
        for (const b of map.barrels || []) {
          if (b.exploded) continue;
          if (Math.hypot(b.x - nextX, b.y - nextY) < 0.42) {
            hitBarrel = b;
            break;
          }
        }

        p.distTraveled = (p.distTraveled || 0) + Math.hypot(stepX, stepY);

        // Розпад основного Тукса на рій міні-туксів при досягненні дистанції польоту
        if (
          p.kind === "tux_main" &&
          !hitWall &&
          !hitEnemy &&
          !hitBarrel &&
          p.life > 0 &&
          p.splitDistance > 0 &&
          p.distTraveled >= p.splitDistance
        ) {
          if (explosions) explosions.spawn(nextX, nextY, 0.75, "freeze");
          spawnMiniTuxSwarm(this.projectiles, nextX, nextY, Math.atan2(p.vy, p.vx), audio);
          this.projectiles.splice(i, 1);
          continue;
        }

        if (hitWall || hitEnemy || hitBarrel || p.life <= 0) {
          const impactX = hitWall ? p.x : nextX;
          const impactY = hitWall ? p.y : nextY;

          if (p.kind === "tux_main") {
            if (hitEnemy && enemies && enemies.applyDamage) {
              enemies.applyDamage(hitEnemy, p.damage, onMessage);
              const len = Math.hypot(p.vx, p.vy) || 1;
              hitEnemy.knockX = (hitEnemy.knockX || 0) + (p.vx / len) * p.knockback;
              hitEnemy.knockY = (hitEnemy.knockY || 0) + (p.vy / len) * p.knockback;
            }
            if (explosions) explosions.spawn(impactX, impactY, 0.85, "freeze");
            spawnMiniTuxSwarm(this.projectiles, impactX, impactY, Math.atan2(p.vy, p.vx), audio);
            this.projectiles.splice(i, 1);
            continue;
          }

          if (p.kind === "freeze") {
            if (explosions) explosions.spawn(impactX, impactY, p.explosionRadius, "freeze");
            if (enemies && typeof enemies.applyFreezeRadius === "function") {
              enemies.applyFreezeRadius(
                impactX,
                impactY,
                p.explosionRadius,
                p.freezeDuration,
                onMessage
              );
            }
          } else {
            if (explosions) explosions.spawn(impactX, impactY, p.explosionRadius, "fire");
            if (hitEnemy && enemies && enemies.applyDamage) {
              enemies.applyDamage(hitEnemy, p.damage, onMessage);
              const len = Math.hypot(p.vx, p.vy) || 1;
              hitEnemy.knockX = (hitEnemy.knockX || 0) + (p.vx / len) * p.knockback;
              hitEnemy.knockY = (hitEnemy.knockY || 0) + (p.vy / len) * p.knockback;
            }
            if (hitBarrel && explosions) {
              explosions.damageBarrelsInRadius(
                map,
                impactX,
                impactY,
                0.6,
                p.damage,
                enemies,
                audio,
                onMessage
              );
            }
            if (explosions && enemies) {
              explosions.applySplashDamage(
                impactX,
                impactY,
                p.explosionRadius,
                Math.round(p.damage * 0.5),
                enemies,
                onMessage,
                0.5
              );
              explosions.damageBarrelsInRadius(
                map,
                impactX,
                impactY,
                p.explosionRadius,
                Math.round(p.damage * 0.6),
                enemies,
                audio,
                onMessage
              );
            }
          }

          if (audio && typeof audio.play === "function") audio.play("explosion");
          this.projectiles.splice(i, 1);
        } else {
          p.x = nextX;
          p.y = nextY;
        }
      }
    },
  };
})();