(function () {
  window.BsodParticles = {
    items: [],

    reset() {
      this.items = [];
    },

    spawnFountain(x, y, count = 48) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 0.7 + Math.random() * 2.6;
        this.items.push({
          x,
          y,
          z: 0.2 + Math.random() * 0.5,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          vz: 2.2 + Math.random() * 3.4,
          life: 1.8 + Math.random() * 1.6,
          maxLife: 3.4,
          size: 0.12 + Math.random() * 0.14,
          isBsodShard: i % 2 === 0,
        });
      }
    },

    update(dt, map) {
      // Поки точка боса ще не активована — підкидаємо нові частинки фонтану
      const pt = map && map.bossDefeatedPoint;
      if (pt && !pt.triggered && this.items.length < 36 && Math.random() < dt * 14) {
        this.spawnFountain(pt.x, pt.y, 4);
      }

      for (let i = this.items.length - 1; i >= 0; i--) {
        const p = this.items[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.items.splice(i, 1);
          continue;
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vz -= 7.5 * dt;
        p.z += p.vz * dt;

        if (p.z <= 0.05) {
          p.z = 0.05;
          p.vz = Math.abs(p.vz) * 0.42;
          p.vx *= 0.72;
          p.vy *= 0.72;
        }
      }
    },
  };
})();