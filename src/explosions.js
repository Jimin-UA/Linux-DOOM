(function () {
  window.Explosions = {
    items: [],
    shakeTimer: 0,
    shakePower: 0,

    reset() {
      this.items = [];
      this.shakeTimer = 0;
      this.shakePower = 0;
    },

    triggerShake(power = 3.5, duration = 0.22) {
      this.shakePower = Math.max(this.shakePower, power);
      this.shakeTimer = Math.max(this.shakeTimer, duration);
    },

    spawn(x, y, radius = 1.0, mode = "fire") {
      this.items.push({
        x,
        y,
        radius,
        mode,
        age: 0,
        duration: mode === "freeze" ? 0.38 : mode === "athlon" ? 0.45 : 0.28,
      });
      if (mode === "athlon") {
        this.triggerShake(5.5, 0.32);
        if (window.Player) window.Player.fovImpulse = Math.max(window.Player.fovImpulse || 0, 0.11);
      } else if (mode === "fire") {
        this.triggerShake(2.2, 0.14);
        if (window.Player) window.Player.fovImpulse = Math.max(window.Player.fovImpulse || 0, 0.035);
      }
    },

    damageBarrelsInRadius(map, x, y, radius, damage, enemies, audio, onMessage) {
      if (!map || !Array.isArray(map.barrels)) return;
      for (const b of map.barrels) {
        if (b.exploded) continue;
        const d = Math.hypot(b.x - x, b.y - y);
        if (d <= radius) {
          b.hp -= damage;
          b.heatFlash = 0.18;
          if (b.hp <= 0) {
            this.detonateBarrel(map, b, enemies, audio, onMessage);
          }
        }
      }
    },

    detonateBarrel(map, barrel, enemies, audio, onMessage) {
      if (!barrel || barrel.exploded) return;
      barrel.exploded = true;

      const blastRadius = 2.4;
      const blastDamage = 95;

      this.spawn(barrel.x, barrel.y, blastRadius, "athlon");
      if (audio && typeof audio.play === "function") {
        audio.play("explosion");
      }
      if (onMessage) {
        onMessage("AMD ATHLON OVERHEATED — BOOM!");
      }

      this.applySplashDamage(barrel.x, barrel.y, blastRadius, blastDamage, enemies, onMessage, 1.4);

      // Ланцюгова реакція на сусідні процесори Athlon
      for (const other of map.barrels || []) {
        if (other.exploded) continue;
        if (Math.hypot(other.x - barrel.x, other.y - barrel.y) <= blastRadius) {
          this.detonateBarrel(map, other, enemies, audio, onMessage);
        }
      }
    },

    applySplashDamage(x, y, radius, damage, enemies, onMessage, knockbackForce = 0.7) {
      if (!damage || damage <= 0 || !enemies) return;
      for (const enemy of enemies) {
        if (enemy.hp <= 0) continue;
        const dx = enemy.x - x;
        const dy = enemy.y - y;
        const d = Math.hypot(dx, dy);
        if (d <= radius) {
          const falloff = 1 - d / (radius + 0.05);
          const dmg = Math.max(6, Math.round(damage * falloff));
          if (typeof enemies.applyDamage === "function") {
            enemies.applyDamage(enemy, dmg, onMessage);
          }
          // Відкидання ворога вибуховою хвилею
          if (d > 0.01 && knockbackForce > 0) {
            enemy.knockX = (enemy.knockX || 0) + (dx / d) * knockbackForce * falloff * 4.5;
            enemy.knockY = (enemy.knockY || 0) + (dy / d) * knockbackForce * falloff * 4.5;
          }
        }
      }
    },

    update(dt, map) {
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
        if (this.shakeTimer === 0) this.shakePower = 0;
      }

      if (map && Array.isArray(map.barrels)) {
        for (const b of map.barrels) {
          if (b.heatFlash > 0) {
            b.heatFlash = Math.max(0, b.heatFlash - dt);
          }
        }
      }

      for (let i = this.items.length - 1; i >= 0; i--) {
        this.items[i].age += dt;
        if (this.items[i].age >= this.items[i].duration) {
          this.items.splice(i, 1);
        }
      }
    },
  };
})();