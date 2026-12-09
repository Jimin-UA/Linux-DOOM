(function () {
  const RADIUS = 0.22;

  function isWalkable(map, gx, gy) {
    const ix = Math.floor(gx);
    const iy = Math.floor(gy);
    if (!map || iy < 0 || iy >= map.grid.length || ix < 0 || ix >= map.grid[0].length) {
      return false;
    }
    const cell = map.grid[iy][ix];
    if (cell === 0) return true;
    if (cell === 6 && map.doorStates && (map.doorStates[`${ix},${iy}`] || 0) >= 0.75) {
      return true;
    }
    return false;
  }

  function canOccupy(map, x, y) {
    const offsets = [
      [-RADIUS, -RADIUS],
      [RADIUS, -RADIUS],
      [-RADIUS, RADIUS],
      [RADIUS, RADIUS],
    ];
    for (const [ox, oy] of offsets) {
      if (!isWalkable(map, x + ox, y + oy)) return false;
    }
    return true;
  }

  window.Player = {
    x: 2.5,
    y: 2.5,
    z: 0,
    vz: 0,
    angle: 0,
    pitch: 0,
    maxPitch: 0.34,
    hp: 100,
    maxHp: 100,
    archAmmo: 15,
    maxArchAmmo: 99,
    ventoyAmmo: 4,
    maxVentoyAmmo: 25,
    activeWeapon: "thinkpad", // "thinkpad" | "arch" | "ventoy" | "tux"
    hurtFlash: 0,
    fovImpulse: 0,
    swayX: 0,
    swayY: 0,
    walkBobPhase: 0,
    _doorHintCooldown: 0,

    reset(map) {
      this.x = map.spawn.x;
      this.y = map.spawn.y;
      this.z = 0;
      this.vz = 0;
      this.angle = map.spawn.angle;
      this.pitch = 0;
      this.hp = 100;
      this.maxHp = 100;
      this.archAmmo = 15;
      this.maxArchAmmo = 99;
      this.ventoyAmmo = 4;
      this.maxVentoyAmmo = 25;
      this.activeWeapon = "thinkpad";
      this.hurtFlash = 0;
      this.fovImpulse = 0;
      this.swayX = 0;
      this.swayY = 0;
      this.walkBobPhase = 0;
      this.questPassed = false;
      this._doorHintCooldown = 0;
    },

    addArchAmmo(amount) {
      this.archAmmo = Math.min(this.maxArchAmmo, this.archAmmo + amount);
    },

    addVentoyAmmo(amount) {
      this.ventoyAmmo = Math.min(this.maxVentoyAmmo, this.ventoyAmmo + amount);
    },

    takeDamage(dmg) {
      if (this.hp <= 0) return;
      this.hp = Math.max(0, this.hp - dmg);
      this.hurtFlash = 0.25;
      this.fovImpulse = Math.max(this.fovImpulse, 0.08);
    },

    tryInteractDoor(map, enemiesRef, onMessage, onSound) {
      if (!map || !Array.isArray(map.grid)) return false;

      const checkDirs = [
        [0, 0],
        [Math.cos(this.angle), Math.sin(this.angle)],
        [Math.cos(this.angle) * 1.15, Math.sin(this.angle) * 1.15],
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];

      for (const [ox, oy] of checkDirs) {
        const tx = Math.floor(this.x + ox);
        const ty = Math.floor(this.y + oy);
        if (ty < 0 || ty >= map.grid.length || tx < 0 || tx >= map.grid[0].length) {
          continue;
        }

        if (map.grid[ty][tx] === 6) {
          const key = `${tx},${ty}`;
          if (map.doorTargets && map.doorTargets[key]) {
            return true;
          }

          const doorCfg =
            map.doors && map.doors.find((d) => Math.floor(d.x) === tx && Math.floor(d.y) === ty);

          if (doorCfg && doorCfg.requiresClear) {
            const allDead = Array.isArray(enemiesRef)
              ? enemiesRef.every((e) => e.hp <= 0)
              : true;
            if (!allDead) {
              if (onMessage) onMessage("DOOR LOCKED: CLEAR HOSTILES FIRST");
              return false;
            }
          }

          if (doorCfg && doorCfg.requiresQuest && !this.questPassed) {
            if (onMessage) onMessage("DOOR LOCKED: COMPLETE QUEST FIRST");
            return false;
          }

          map.doorTargets = map.doorTargets || {};
          map.doorTargets[key] = 1;
          if (doorCfg) doorCfg.open = true;
          if (typeof onSound === "function") onSound("open_door");
          if (onMessage) onMessage("ACCESS GRANTED — DOOR OPENING");
          return true;
        }
      }

      return false;
    },

    update(dt, input, map, onPickup, enemiesRef, onExitReach, onLockedDoor) {
      if (this.hurtFlash > 0) {
        this.hurtFlash = Math.max(0, this.hurtFlash - dt);
      }
      if (this.fovImpulse > 0) {
        this.fovImpulse = Math.max(0, this.fovImpulse - dt * 0.42);
      }
      if (this._doorHintCooldown > 0) {
        this._doorHintCooldown = Math.max(0, this._doorHintCooldown - dt);
      }

      if (input.keys["Digit1"]) this.activeWeapon = "thinkpad";
      if (input.keys["Digit2"] && this.archAmmo > 0) this.activeWeapon = "arch";
      if (input.keys["Digit3"] && this.ventoyAmmo > 0) this.activeWeapon = "ventoy";
      if (input.keys["Digit4"] && map && map.allowTuxWeapon) {
        this.activeWeapon = "tux";
      }

      const rotSpeed = 2.4;
      if (input.keys["ArrowLeft"]) this.angle -= rotSpeed * dt;
      if (input.keys["ArrowRight"]) this.angle += rotSpeed * dt;

      const turnDelta = input.mouseDeltaX || 0;
      if (input.mouseDeltaX) {
        this.angle += input.mouseDeltaX * 0.0028;
        input.mouseDeltaX = 0;
      }
      const targetSwayX = Math.max(-7, Math.min(7, -turnDelta * 0.16));
      this.swayX += (targetSwayX - this.swayX) * Math.min(1, dt * 14);

      if (map && map.allowPitch) {
        const pitchSpeed = 1.6;
        if (input.keys["ArrowUp"] && !input.keys["KeyW"]) {
          this.pitch = Math.min(this.maxPitch, this.pitch + pitchSpeed * dt);
        }
        if (input.keys["ArrowDown"] && !input.keys["KeyS"]) {
          this.pitch = Math.max(-this.maxPitch, this.pitch - pitchSpeed * dt);
        }
        if (input.mouseDeltaY) {
          this.pitch = Math.max(
            -this.maxPitch,
            Math.min(this.maxPitch, this.pitch - input.mouseDeltaY * 0.0022)
          );
          input.mouseDeltaY = 0;
        }
      } else {
        this.pitch = 0;
        input.mouseDeltaY = 0;
      }

      if (map && map.allowJump) {
        const jumpPressed = Boolean(input.keys["ShiftLeft"] || input.keys["KeyF"]);
        if (jumpPressed && this.z <= 0.001) {
          this.vz = 4.6;
        }
        if (this.z > 0 || this.vz > 0) {
          this.z += this.vz * dt;
          this.vz -= 13.5 * dt;
          if (this.z <= 0) {
            this.z = 0;
            this.vz = 0;
          }
        }
      } else {
        this.z = 0;
        this.vz = 0;
      }

      let moveForward = 0;
      let moveStrafe = 0;
      if (input.keys["KeyW"] || input.keys["ArrowUp"]) moveForward += 1;
      if (input.keys["KeyS"] || input.keys["ArrowDown"]) moveForward -= 1;
      if (input.keys["KeyA"]) moveStrafe -= 1;
      if (input.keys["KeyD"]) moveStrafe += 1;

      const len = Math.hypot(moveForward, moveStrafe);
      if (len > 0) {
        moveForward /= len;
        moveStrafe /= len;
      }

      const speed = 3.3;
      const cosA = Math.cos(this.angle);
      const sinA = Math.sin(this.angle);
      const rightX = -sinA;
      const rightY = cosA;

      const vx = (cosA * moveForward + rightX * moveStrafe) * speed * dt;
      const vy = (sinA * moveForward + rightY * moveStrafe) * speed * dt;

      if (canOccupy(map, this.x + vx, this.y)) this.x += vx;
      if (canOccupy(map, this.x, this.y + vy)) this.y += vy;

      if (len > 0) {
        this.walkBobPhase += dt * 11.5;
        this.swayY += (Math.sin(this.walkBobPhase) * 2.4 - this.swayY) * Math.min(1, dt * 16);
      } else {
        this.swayY += (Math.sin(performance.now() * 0.003) * 0.6 - this.swayY) * Math.min(1, dt * 8);
      }

      // Авто-відкриття незаблокованих дверей при підході та оновлення анімації стулок
      // Оновлення анімації розсування стулок лише після розблокування через [E]
      map.doorStates = map.doorStates || {};
      map.doorTargets = map.doorTargets || {};
      for (const key of Object.keys(map.doorTargets)) {
        const target = map.doorTargets[key] || 0;
        const cur = map.doorStates[key] || 0;
        if (Math.abs(target - cur) > 0.001) {
          map.doorStates[key] = cur + Math.sign(target - cur) * Math.min(Math.abs(target - cur), dt * 2.4);
        }
      }

      for (const item of map.pickups) {
        if (item.collected) continue;
        const dist = Math.hypot(item.x - this.x, item.y - this.y);
        if (dist < 0.65) {
          if (item.type === "medkit_mx4") {
            if (this.hp >= this.maxHp) continue;
            const heal = Math.max(1, Math.round(this.maxHp * 0.3));
            this.hp = Math.min(this.maxHp, this.hp + heal);
            item.collected = true;
            if (onPickup) onPickup(item, heal);
            continue;
          }

          item.collected = true;
          if (item.type === "ventoy_ammo") {
            this.addVentoyAmmo(item.amount);
            this.activeWeapon = "ventoy";
          } else {
            this.addArchAmmo(item.amount);
            this.activeWeapon = "arch";
          }
          if (onPickup) onPickup(item);
        }
      }

      // Перевірка дверей переходу на наступну мапу
      if (map.exitDoor) {
        const allDead = Array.isArray(enemiesRef)
          ? enemiesRef.every((e) => e.hp <= 0)
          : true;
        const questOk = map.questPoint ? Boolean(this.questPassed) : true;
        const distDoor = Math.hypot(map.exitDoor.x - this.x, map.exitDoor.y - this.y);

        if (distDoor < 0.85) {
          if (allDead && questOk && typeof onExitReach === "function") {
            onExitReach(map.exitDoor.nextMap);
          } else if (typeof onLockedDoor === "function") {
            onLockedDoor(allDead, questOk);
          }
        }
      }

      const aheadX = Math.floor(this.x + Math.cos(this.angle) * 0.9);
      const aheadY = Math.floor(this.y + Math.sin(this.angle) * 0.9);
      if (
        map.grid[aheadY] &&
        map.grid[aheadY][aheadX] === 6 &&
        !(map.doorTargets && map.doorTargets[`${aheadX},${aheadY}`]) &&
        this._doorHintCooldown <= 0
      ) {
        this._doorHintCooldown = 1.4;
        if (window.HUD && typeof window.HUD.setMessage === "function") {
          window.HUD.setMessage("LOCKED DOOR — PRESS [E]", 1.2);
        }
      }
    },
  };
})();