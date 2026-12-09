(function () {
  const BOSS_STATE = {
    spawnTimer: 5.5,
    maxCreeps: 5,
    activeError: null,
    hitQuestCooldown: 0,
  };

  function canWalkTile(map, x, y) {
    const gx = Math.floor(x);
    const gy = Math.floor(y);
    if (!map || gy < 0 || gy >= map.grid.length || gx < 0 || gx >= map.grid[0].length) {
      return false;
    }
    const cell = map.grid[gy][gx];
    if (cell === 0) return true;
    if (cell === 6 && map.doorStates && (map.doorStates[`${gx},${gy}`] || 0) >= 0.75) {
      return true;
    }
    return false;
  }

  function hasLineOfSight(map, x0, y0, x1, y1) {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.ceil(dist * 6));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const sx = x0 + (x1 - x0) * t;
      const sy = y0 + (y1 - y0) * t;
      if (!canWalkTile(map, sx, sy)) return false;
    }
    return true;
  }

  function spawnCreepAround(map, enemiesList, boss) {
    if (!map || !Array.isArray(enemiesList) || !boss || boss.hp <= 0) return;

    const aliveCreeps = enemiesList.filter((e) => e && !e.isBoss && e.hp > 0).length;
    if (aliveCreeps >= BOSS_STATE.maxCreeps) return;

    const kinds = [
      { type: "tpm", textureKey: "tpm", hp: 35, speed: 2.1, damage: 10 },
      { type: "ubuntu", textureKey: "ubuntu", hp: 40, speed: 2.35, damage: 12 },
    ];
    const tpl = kinds[Math.floor(Math.random() * kinds.length)];

    for (let attempt = 0; attempt < 8; attempt++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 1.4 + Math.random() * 1.4;
      const cx = boss.x + Math.cos(ang) * dist;
      const cy = boss.y + Math.sin(ang) * dist;
      const gx = Math.floor(cx);
      const gy = Math.floor(cy);

      const px = window.Player ? window.Player.x : 0;
      const py = window.Player ? window.Player.y : 0;

      if (
        map.grid[gy] &&
        map.grid[gy][gx] === 0 &&
        Math.hypot(cx - px, cy - py) > 1.8
      ) {
        enemiesList.push({
          id: "creep_" + Date.now() + "_" + attempt,
          type: tpl.type,
          role: tpl.type === "tpm" ? "tank" : "rusher",
          textureKey: tpl.textureKey,
          x: cx,
          y: cy,
          hp: tpl.hp,
          maxHp: tpl.hp,
          speed: tpl.speed,
          damage: tpl.damage,
          strafeDir: attempt % 2 === 0 ? 1 : -1,
          strafeTimer: 0.7 + Math.random() * 0.6,
          shootTimer: 1.5,
          lastSeen: { x: px, y: py },
          hitFlash: 0,
          freezeTimer: 0,
          knockX: 0,
          knockY: 0,
        });
        if (window.Explosions && typeof window.Explosions.spawn === "function") {
          window.Explosions.spawn(cx, cy, 0.75, "fire");
        }
        if (window.HUD && typeof window.HUD.setMessage === "function") {
          window.HUD.setMessage(`SPAWNED: ${tpl.type.toUpperCase()} DAEMON`, 1.4);
        }
        break;
      }
    }
  }

  function triggerAsyncWindowsError(onMessage) {
    if (BOSS_STATE.activeError) return;

    const errors = [
      "CRITICAL_PROCESS_DIED // TELEMETRY_LOCK",
      "IRQL_NOT_LESS_OR_EQUAL // CLIPPY_THREAD",
      "KERNEL_SECURITY_CHECK_FAILURE // UPDATE_NAG",
    ];
    const title = errors[Math.floor(Math.random() * errors.length)];


    if (window.GameAudio && typeof window.GameAudio.play === "function") {
      window.GameAudio.play("hit");
    }
    if (typeof onMessage === "function") {
      onMessage(`WIN ERR: ${title} — PRESS [Q] FOR POWERSHELL!`, 2.2);
    }
  }

  function updateBossArena(dt, map, enemiesList) {
    if (!map || !map.bossArena || !Array.isArray(enemiesList)) return;

    const boss = enemiesList.find((e) => e && (e.isBoss || e.type === "bill_giant") && e.hp > 0);
    if (!boss) {
      BOSS_STATE.activeError = null;
      return;
    }

    BOSS_STATE.spawnTimer -= dt;
    if (BOSS_STATE.spawnTimer <= 0) {
      BOSS_STATE.spawnTimer = 6.0;
      spawnCreepAround(map, enemiesList, boss);
    }
  }
  function triggerBossBsodFountain(map, boss, onMessage) {
    if (!map || !boss) return;

    BOSS_STATE.activeError = null;
    window.Enemies.enemyProjectiles = [];

    map.bossDefeatedPoint = {
      x: boss.x,
      y: boss.y,
      triggered: false,
    };

    if (window.Explosions && typeof window.Explosions.triggerShake === "function") {
      window.Explosions.triggerShake(0.8, 5);
    }

    if (window.Explosions && typeof window.Explosions.spawn === "function") {
      for (let i = 0; i < 10; i++) {
        const ang = (Math.PI * 2 * i) / 10;
        const r = 0.25 + (i % 3) * 0.25;
        window.Explosions.spawn(
          boss.x + Math.cos(ang) * r,
          boss.y + Math.sin(ang) * r,
          0.9 + (i % 2) * 0.35,
          "fire"
        );
      }
    }

    if (window.BsodParticles && typeof window.BsodParticles.spawnFountain === "function") {
      window.BsodParticles.spawnFountain(boss.x, boss.y, 48);
    }

    if (typeof onMessage === "function") {
      onMessage("BILL PURGED — APPROACH CORE REMAINS", 2.6);
    }
  }
  function tryMoveStep(map, e, dx, dy) {
    let moved = false;
    if (canWalkTile(map, e.x + dx, e.y)) {
      e.x += dx;
      moved = true;
    }
    if (canWalkTile(map, e.x, e.y + dy)) {
      e.y += dy;
      moved = true;
    }
    return moved;
  }

  function moveEnemySmart(map, e, dirX, dirY, stepLen) {
    if (tryMoveStep(map, e, dirX * stepLen, dirY * stepLen)) {
      return true;
    }

    // Якщо прямий вектор уперся в стіну/кут — пробуємо відхилення вліво/вправо
    const angles = [0.45, -0.45, 0.9, -0.9, 1.35, -1.35, Math.PI * 0.5, -Math.PI * 0.5];
    for (const ang of angles) {
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const rx = dirX * cos - dirY * sin;
      const ry = dirX * sin + dirY * cos;
      if (tryMoveStep(map, e, rx * stepLen, ry * stepLen)) {
        return true;
      }
    }

    e.strafeDir *= -1;
    return false;
  }
  window.Enemies = {
    list: [],
    enemyProjectiles: [],
    attackCooldown: 0,

    get activeError() {
      return BOSS_STATE.activeError;
    },

    set activeError(val) {
      BOSS_STATE.activeError = val;
    },

    loadFromMap(map) {
      BOSS_STATE.spawnTimer = 5.0;
      BOSS_STATE.hitQuestCooldown = 0;
      BOSS_STATE.activeError = null;

      this.list = (map.enemies || []).map((e, idx) => ({
        id: e.id || `enemy_${idx}`,
        type: e.type || "bill",
        role: e.role || (e.type === "bill" || e.type === "bill_giant" ? "ranged" : e.type === "tpm" ? "tank" : "rusher"),
        textureKey: e.textureKey || e.type || "bill",
        x: e.x,
        y: e.y,
        hp: e.hp || 50,
        maxHp: e.maxHp || e.hp || 50,
        speed: e.speed || 1.2,
        damage: e.damage || (e.type === "tpm" ? 16 : e.type === "ubuntu" ? 11 : 10),
        attackTimer: 0,
        isGiant: Boolean(e.isGiant) || e.type === "bill_giant",
        isBoss: Boolean(e.isBoss) || e.type === "bill_giant",
        strafeDir: idx % 2 === 0 ? 1 : -1,
        strafeTimer: 0.8 + (idx % 3) * 0.3,
        shootTimer: 1.2 + (idx % 4) * 0.4,
        lastSeen: null,
        hitFlash: 0,
        freezeTimer: 0,
        knockX: 0,
        knockY: 0,
      }));

      this.list.applyDamage = (enemy, amount, onMessage) => this.applyDamage(enemy, amount, onMessage);
      this.list.applyFreezeRadius = (x, y, radius, duration, onMessage) =>
        this.applyFreezeRadius(x, y, radius, duration, onMessage);
      this.enemyProjectiles = [];
      this.attackCooldown = 0;
    },

    applyDamage(enemy, amount, onMessage) {
      if (!enemy || enemy.hp <= 0 || amount <= 0) return;
      enemy.hp = Math.max(0, enemy.hp - amount);
      enemy.hitFlash = 0.22;

      if (enemy.hp === 0) {
        if (enemy.isBoss || enemy.type === "bill_giant") {
          triggerBossBsodFountain(window.__CURRENT_MAP || null, enemy, onMessage);
        } else if (onMessage) {
          const left = this.list.filter((e) => e.hp > 0).length;
          onMessage(`${enemy.type.toUpperCase()} DOWN (${left} LEFT)`);
        }
      }
    },
    
    applyFreezeRadius(x, y, radius, duration, onMessage) {
      let hitCount = 0;
      for (const e of this.list) {
        if (e.hp <= 0) continue;
        if (Math.hypot(e.x - x, e.y - y) <= radius) {
          e.freezeTimer = Math.max(e.freezeTimer, duration);
          hitCount++;
        }
      }
      if (hitCount > 0 && onMessage) {
        onMessage(`VENTOY FREEZE (${duration.toFixed(1)}s)`);
      }
    },

    spawnEnemyShot(e, player) {
      const dx = player.x - e.x;
      const dy = player.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const speed = e.isGiant ? 7.8 : 6.2;
      this.enemyProjectiles.push({
        x: e.x + (dx / dist) * 0.4,
        y: e.y + (dy / dist) * 0.4,
        vx: (dx / dist) * speed,
        vy: (dy / dist) * speed,
        damage: e.isGiant ? 18 : 11,
        fromBill: e.type === "bill" || e.type === "bill_giant",
        life: 3.0,
      });
    },

    update(dt, map, player, onMessage) {
      if (this.attackCooldown > 0) {
        this.attackCooldown = Math.max(0, this.attackCooldown - dt);
      }

      const aliveCount = this.list.filter((en) => en && en.hp > 0).length;
      const totalCount = Math.max(1, this.list.length);
      const lowEnemyFactor = Math.max(
        0,
        Math.min(1, 1 - (aliveCount - 1) / Math.max(1, totalCount * 0.45))
      );

      for (const e of this.list) {
        if (e.hp <= 0) continue;

        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

        if (Math.abs(e.knockX) > 0.02 || Math.abs(e.knockY) > 0.02) {
          const kx = e.knockX * dt;
          const ky = e.knockY * dt;
          if (canWalkTile(map, e.x + kx, e.y)) e.x += kx;
          if (canWalkTile(map, e.x, e.y + ky)) e.y += ky;
          e.knockX *= Math.pow(0.04, dt);
          e.knockY *= Math.pow(0.04, dt);
        }

        if (e.freezeTimer > 0) {
          e.freezeTimer = Math.max(0, e.freezeTimer - dt);
          continue;
        }
        if (e.attackTimer > 0) {
          e.attackTimer = Math.max(0, e.attackTimer - dt);
        }

        const isHuntingPack = aliveCount <= 7;
        const isLastStand = aliveCount <= 2;
        const senseRadius = isHuntingPack ? 999 : 13.0 + lowEnemyFactor * 15.0;
        const dx = player.x - e.x;
        const dy = player.y - e.y;
        const dist = Math.hypot(dx, dy);

        const meleeRange = e.isGiant ? 1.45 : 0.85;
        if (dist <= meleeRange && player.hp > 0 && e.attackTimer <= 0 && this.attackCooldown <= 0) {
          const dmg = e.damage || (e.type === "tpm" ? 16 : 11);
          player.takeDamage(dmg);
          e.attackTimer = e.type === "tpm" ? 1.15 : 0.85;
          this.attackCooldown = 0.35;

          if (window.GameAudio && typeof window.GameAudio.play === "function") {
            window.GameAudio.play("hit");
          }
          if (typeof onMessage === "function") {
            onMessage(
              e.type === "tpm"
                ? `TPM MODULE SLAM (-${dmg} HP)`
                : `${e.type.toUpperCase()} MELEE HIT (-${dmg} HP)`,
              1.1
            );
          }
        }
        const directSight =
          isLastStand || (dist < senseRadius && hasLineOfSight(map, e.x, e.y, player.x, player.y));
        const alertedByHunt = isLastStand || (aliveCount <= 4 && dist < 24.0);
        const sees = directSight || alertedByHunt;

        if (isLastStand) {
          e.lastSeen = { x: player.x, y: player.y };
        } else if (sees) {
          e.lastSeen = { x: player.x, y: player.y };
        }

        const target = isLastStand
          ? { x: player.x, y: player.y }
          : sees
            ? { x: player.x, y: player.y }
            : e.lastSeen;
        if (!target) continue;

        const tdx = target.x - e.x;
        const tdy = target.y - e.y;
        const tdist = Math.hypot(tdx, tdy) || 0.001;
        const nx = tdx / tdist;
        const ny = tdy / tdist;

        if (!isLastStand && !directSight && !alertedByHunt && tdist < 0.35) {
          e.lastSeen = null;
          continue;
        }

        e.strafeTimer -= dt;
        if (e.strafeTimer <= 0) {
          e.strafeDir *= -1;
          e.strafeTimer = 0.65 + Math.random() * 0.75;
        }

        const perpX = -ny * e.strafeDir;
        const perpY = nx * e.strafeDir;

        let forwardFactor = 1.0;
        let strafeFactor = 0.0;

        if (isLastStand) {
          forwardFactor = 1.2;
          strafeFactor = dist < 2.0 ? 0.2 : 0.0;
          if (e.role === "ranged" && dist < 18.0) {
            e.shootTimer -= dt;
            if (e.shootTimer <= 0) {
              this.spawnEnemyShot(e, player);
              e.shootTimer = e.isGiant ? 1.05 : 1.4;
            }
          }
        } else if (e.role === "ranged") {
          forwardFactor = dist > 6.5 ? 0.9 : dist < 3.5 ? -0.5 : 0.1;
          strafeFactor = 0.75;
          if (directSight || (aliveCount <= 3 && dist < 14.0)) {
            e.shootTimer -= dt;
            if (e.shootTimer <= 0) {
              this.spawnEnemyShot(e, player);
              e.shootTimer = e.isGiant ? 1.25 : 1.9 + Math.random() * 0.6;
            }
          }
        } else if (e.role === "rusher") {
          forwardFactor = 1.05;
          strafeFactor = dist < 5.0 ? 0.55 : 0.2;
        } else {
          forwardFactor = 1.0;
          strafeFactor = 0.1;
        }

        const speedBoost = (1.0 + lowEnemyFactor * 0.25) * (isLastStand ? 1.25 : 1.0);
        const stepLen = e.speed * speedBoost * dt;

        let dirX = nx * forwardFactor + perpX * strafeFactor;
        let dirY = ny * forwardFactor + perpY * strafeFactor;
        const dirLen = Math.hypot(dirX, dirY) || 1;
        dirX /= dirLen;
        dirY /= dirLen;

        const prevX = e.x;
        const prevY = e.y;
        const moved = moveEnemySmart(map, e, dirX, dirY, stepLen);

        if (isHuntingPack) {
          e._stuckTimer = (e._stuckTimer || 0) + dt;
          const stuckLimit = isLastStand ? 2.0 : 4.0;
          if (Math.hypot(e.x - prevX, e.y - prevY) > stepLen * 0.25) {
            e._stuckTimer = 0;
          } else if (e._stuckTimer >= stuckLimit && dist > 3.0) {
            e._stuckTimer = 0;
            const ang = Math.atan2(e.y - player.y, e.x - player.x);
            for (let r = 2.5; r <= 5.5; r += 0.75) {
              const tx = player.x + Math.cos(ang) * r;
              const ty = player.y + Math.sin(ang) * r;
              if (canWalkTile(map, tx, ty) && hasLineOfSight(map, tx, ty, player.x, player.y)) {
                e.x = tx;
                e.y = ty;
                if (window.Explosions && typeof window.Explosions.spawn === "function") {
                  window.Explosions.spawn(e.x, e.y, 0.5, "fire");
                }
                break;
              }
            }
          }
        } else {
          e._stuckTimer = 0;
        }
      }

      for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
        const ep = this.enemyProjectiles[i];
        ep.life -= dt;
        const nx = ep.x + ep.vx * dt;
        const ny = ep.y + ep.vy * dt;

        if (!canWalkTile(map, nx, ny) || ep.life <= 0) {
          this.enemyProjectiles.splice(i, 1);
          continue;
        }
        if (Math.hypot(player.x - nx, player.y - ny) < 0.36) {
          player.takeDamage(ep.damage);
          this.enemyProjectiles.splice(i, 1);

          const canTriggerBsod =
            ep.fromBill &&
            map &&
            map.windowsErrorEvents &&
            player.hp > 0 &&
            BOSS_STATE.hitQuestCooldown <= 0 &&
            window.Quests &&
            !window.Quests.isActive &&
            typeof window.Quests.openById === "function";

          if (canTriggerBsod) {
            const errors = [
              "CRITICAL_PROCESS_DIED // TELEMETRY_LOCK",
              "IRQL_NOT_LESS_OR_EQUAL // CLIPPY_THREAD",
              "KERNEL_SECURITY_CHECK_FAILURE // UPDATE_NAG",
            ];
            BOSS_STATE.activeError = {
              id: "ps_bsod_fix",
              title: errors[Math.floor(Math.random() * errors.length)],
              remaining: 8.0,
            };
            // Очищаємо решту снарядів у повітрі, щоб не добивали після виходу з консолі
            this.enemyProjectiles = [];

            window.Quests.openById("ps_bsod_fix", player, window.GameAudio, (passed) => {
              BOSS_STATE.hitQuestCooldown = 2.5;
              if (typeof onMessage === "function") {
                onMessage(passed ? "BSOD PATCHED // -55 BOSS HP" : "BSOD TIMEOUT! -20 HP", 1.8);
              }
              const screen = document.getElementById("screen");
              if (screen && screen.requestPointerLock) {
                try {
                  screen.requestPointerLock();
                } catch (_) {}
              }
            });
          } else if (onMessage) {
            onMessage("BSOD PACKET HIT!");
          }
          continue;
        }
        ep.x = nx;
        ep.y = ny;
      }

      updateBossArena(dt, map, this.list, player, onMessage);
    },
  };
})();
