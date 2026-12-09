(function () {
  const W = 320;
  const H = 200;
  const MONO = '"Liberation Mono", "DejaVu Sans Mono", "Cascadia Mono", Consolas, monospace';

  function drawAtariTux(ctx, x, y, frame, hasPaste) {
    const px = Math.round(x);
    const py = Math.round(y);
    const bob = frame % 2 === 0 ? 0 : -1;

    // Тіло пінгвіна
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(px - 5, py - 8 + bob, 10, 12);
    // Біле пузо
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(px - 3, py - 4 + bob, 6, 7);
    // Очі
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(px - 3, py - 7 + bob, 2, 2);
    ctx.fillRect(px + 1, py - 7 + bob, 2, 2);
    // Дзьоб і лапи
    ctx.fillStyle = "#facc15";
    ctx.fillRect(px - 2, py - 5 + bob, 4, 2);
    ctx.fillRect(px - 4 + (frame % 2), py + 4, 3, 2);
    ctx.fillRect(px + 1 - (frame % 2), py + 4, 3, 2);

    // Тюбик MX-4 в лапах
    if (hasPaste) {
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(px + 5, py - 4 + bob, 4, 6);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(px + 6, py - 6 + bob, 2, 2);
    }
  }

  function drawPurpleBill(ctx, x, y, frame, alertMode) {
    const px = Math.round(x);
    const py = Math.round(y);
    const step = frame % 2 === 0 ? -1 : 1;

    ctx.fillStyle = alertMode ? "#3b82f6" : "#7c3aed";
    ctx.fillRect(px - 5, py - 14, 10, 7);
    ctx.fillRect(px - 2, py - 7, 4, 3);
    ctx.fillRect(px - 6, py - 4, 12, 10);
    ctx.fillRect(px - 5, py + 6, 3, 6 + step);
    ctx.fillRect(px + 2, py + 6, 3, 6 - step);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(px - 3, py - 12, 2, 2);
    ctx.fillRect(px + 2, py - 12, 2, 2);
    ctx.fillRect(px - 3, py - 9, 7, 1);

    ctx.fillStyle = "#facc15";
    ctx.fillRect(px + 2, py - 2, 3, 2);
  }

  function drawServerRack(ctx, x, y, fixed, pulse) {
    const px = Math.round(x);
    const py = Math.round(y);

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(px - 8, py - 11, 16, 22);
    ctx.strokeStyle = fixed ? "#22c55e" : "#ef4444";
    ctx.lineWidth = 1;
    ctx.strokeRect(px - 7.5, py - 10.5, 15, 21);

    ctx.fillStyle = "#1e293b";
    ctx.fillRect(px - 5, py - 8, 10, 4);
    ctx.fillRect(px - 5, py - 2, 10, 4);
    ctx.fillRect(px - 5, py + 4, 10, 4);

    ctx.fillStyle = fixed ? "#4ade80" : pulse ? "#ef4444" : "#7f1d1d";
    ctx.fillRect(px - 4, py - 7, 2, 2);
    ctx.fillRect(px - 4, py - 1, 2, 2);
    ctx.fillRect(px - 4, py + 5, 2, 2);
  }

  function drawPastePickup(ctx, x, y, t) {
    const py = Math.round(y + Math.sin(t * 5) * 1.5);
    const px = Math.round(x);
    ctx.fillStyle = "#0284c7";
    ctx.fillRect(px - 3, py - 4, 6, 8);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(px - 2, py - 3, 4, 6);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(px - 1, py - 6, 2, 2);
  }

  window.Minigame = {
    isOpen: false,

    async play(onDone) {
      if (this.isOpen) return;
      this.isOpen = true;

      if (document.pointerLockElement) {
        try {
          document.exitPointerLock();
        } catch (_) {}
      }

      const root = document.createElement("div");
      root.id = "fnaf-atari-minigame";
      root.style.cssText =
        "position:fixed;inset:0;z-index:90;background:#000000;display:flex;align-items:center;justify-content:center;user-select:none;";

      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      canvas.style.cssText =
        "width:100vw;height:100vh;display:block;image-rendering:pixelated;image-rendering:crisp-edges;background:#000000;";
      root.appendChild(canvas);
      document.body.appendChild(root);

      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = false;

      // Мелодія у форматі WAV
      const bgm = new Audio("audio/minigame_bgm.wav");
      bgm.loop = true;
      bgm.volume = 0.65;
      bgm.play().catch(() => {});

      const playSfx = (key) => {
        if (window.GameAudio && typeof window.GameAudio.play === "function") {
          window.GameAudio.play(key);
        }
      };

      // Стіни та перегородки серверної
      const walls = [
        { x: 10, y: 22, w: 300, h: 6 },
        { x: 10, y: 184, w: 300, h: 6 },
        { x: 10, y: 22, w: 6, h: 168 },
        { x: 304, y: 22, w: 6, h: 168 },
        { x: 86, y: 28, w: 6, h: 52 },
        { x: 86, y: 126, w: 6, h: 58 },
        { x: 226, y: 28, w: 6, h: 52 },
        { x: 226, y: 126, w: 6, h: 58 },
        { x: 132, y: 98, w: 56, h: 6 },
      ];

      const servers = [
        { x: 42, y: 48, fixed: false },
        { x: 42, y: 160, fixed: false },
        { x: 160, y: 46, fixed: false },
        { x: 160, y: 164, fixed: false },
        { x: 278, y: 48, fixed: false },
        { x: 278, y: 160, fixed: false },
      ];

      let pasteItem = { x: 160, y: 118, active: true };

      const player = {
        x: 44,
        y: 104,
        speed: 66,
        hasPaste: false,
        dashTimer: 0,
        dashCooldown: 0,
        animTimer: 0,
        frame: 0,
      };

      const bill = {
        x: 274,
        y: 104,
        dirAngle: Math.PI,
        alertTimer: 0,
        animTimer: 0,
        frame: 0,
      };

      const keys = {};
      let state = "play"; // "play" | "jumpscare" | "win"
      let stateTimer = 0;
      let elapsed = 0;
      let lastNow = performance.now();
      let rafId = null;

      const collidesWall = (nx, ny, hw = 4.5, hh = 4.5) => {
        for (const w of walls) {
          if (nx + hw > w.x && nx - hw < w.x + w.w && ny + hh > w.y && ny - hh < w.y + w.h) {
            return true;
          }
        }
        return false;
      };

      const respawnPaste = () => {
        const spots = [
          { x: 160, y: 118 },
          { x: 114, y: 54 },
          { x: 206, y: 154 },
          { x: 114, y: 154 },
          { x: 206, y: 54 },
        ];
        const pick = spots[Math.floor(Math.random() * spots.length)];
        pasteItem = { x: pick.x, y: pick.y, active: true };
      };

      const cleanupAndExit = async () => {
        if (!this.isOpen) return;
        this.isOpen = false;
        if (rafId !== null) cancelAnimationFrame(rafId);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        try {
          bgm.pause();
          bgm.currentTime = 0;
        } catch (_) {}
        if (root.parentNode) root.parentNode.removeChild(root);
        if (typeof onDone === "function") {
          await onDone();
        }
      };

      const onKeyDown = (e) => {
        if (bgm.paused && state === "play") {
          bgm.play().catch(() => {});
        }
        keys[e.code] = true;
        if (e.code === "Escape") {
          e.preventDefault();
          cleanupAndExit();
          return;
        }
        if ((e.code === "Space" || e.code === "KeyE") && state === "play") {
          if (player.dashCooldown <= 0) {
            player.dashTimer = 0.22;
            player.dashCooldown = 0.85;
            playSfx("thinkpad_throw");
          }
        }
        if (
          (e.code === "Enter" || e.code === "Space") &&
          (state === "win" || (state === "jumpscare" && stateTimer > 1.0))
        ) {
          cleanupAndExit();
        }
      };

      const onKeyUp = (e) => {
        keys[e.code] = false;
      };

      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);

      const loop = (now) => {
        if (!this.isOpen) return;
        const dt = Math.min(0.05, (now - lastNow) / 1000);
        lastNow = now;
        elapsed += dt;

        if (state === "play") {
          if (player.dashTimer > 0) player.dashTimer = Math.max(0, player.dashTimer - dt);
          if (player.dashCooldown > 0) player.dashCooldown = Math.max(0, player.dashCooldown - dt);

          let mx = 0;
          let my = 0;
          if (keys["KeyW"] || keys["ArrowUp"]) my -= 1;
          if (keys["KeyS"] || keys["ArrowDown"]) my += 1;
          if (keys["KeyA"] || keys["ArrowLeft"]) mx -= 1;
          if (keys["KeyD"] || keys["ArrowRight"]) mx += 1;

          const len = Math.hypot(mx, my);
          if (len > 0) {
            mx /= len;
            my /= len;
            const curSpeed = player.dashTimer > 0 ? player.speed * 2.1 : player.speed;
            const nx = player.x + mx * curSpeed * dt;
            const ny = player.y + my * curSpeed * dt;
            if (!collidesWall(nx, player.y)) player.x = nx;
            if (!collidesWall(player.x, ny)) player.y = ny;

            player.animTimer += dt;
            if (player.animTimer >= 0.14) {
              player.animTimer = 0;
              player.frame++;
            }
          }

          // Підбір MX-4
          if (pasteItem.active && !player.hasPaste) {
            if (Math.hypot(player.x - pasteItem.x, player.y - pasteItem.y) < 13) {
              player.hasPaste = true;
              pasteItem.active = false;
              playSfx("pickup");
            }
          }

          // Охолодження червоної серверної стійки
          let fixedCount = 0;
          for (const srv of servers) {
            if (srv.fixed) {
              fixedCount++;
              continue;
            }
            if (player.hasPaste && Math.hypot(player.x - srv.x, player.y - srv.y) < 17) {
              srv.fixed = true;
              fixedCount++;
              player.hasPaste = false;
              playSfx("heal");
              if (fixedCount < servers.length) {
                respawnPaste();
              }
            }
          }

          if (fixedCount >= servers.length) {
            state = "win";
            stateTimer = 0;
            playSfx("open_door");
          }

          // AI Purple Bill (збалансована швидкість і радіус виявлення)
          const distToPlayer = Math.hypot(player.x - bill.x, player.y - bill.y);
          const seesPlayer = distToPlayer < 72;
          if (seesPlayer) {
            bill.alertTimer = 1.25;
          } else if (bill.alertTimer > 0) {
            bill.alertTimer = Math.max(0, bill.alertTimer - dt);
          }

          const isChasing = bill.alertTimer > 0;
          const bSpeed = isChasing ? 43 + fixedCount * 1.8 : 30;

          if (isChasing) {
            bill.dirAngle = Math.atan2(player.y - bill.y, player.x - bill.x);
          } else if (Math.random() < dt * 0.85) {
            bill.dirAngle += (Math.random() - 0.5) * 1.6;
          }

          const bvx = Math.cos(bill.dirAngle) * bSpeed;
          const bvy = Math.sin(bill.dirAngle) * bSpeed;
          let moved = false;

          if (!collidesWall(bill.x + bvx * dt, bill.y, 4.5, 5.5)) {
            bill.x += bvx * dt;
            moved = true;
          }
          if (!collidesWall(bill.x, bill.y + bvy * dt, 4.5, 5.5)) {
            bill.y += bvy * dt;
            moved = true;
          }
          if (!moved) {
            bill.dirAngle += Math.PI * 0.65;
          }

          bill.animTimer += dt;
          if (bill.animTimer >= (isChasing ? 0.11 : 0.2)) {
            bill.animTimer = 0;
            bill.frame++;
          }

          // Скример при зіткненні
          if (distToPlayer < 10.5) {
            state = "jumpscare";
            stateTimer = 0;
            try {
              bgm.pause();
            } catch (_) {}
            playSfx("explosion");
            playSfx("hit");
          }
        } else {
          stateTimer += dt;
        }

        // === РЕНДЕР У СТИЛІ ATARI / FNaF 2-4 ===
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, W, H);

        if (state === "jumpscare") {
          const flash = Math.floor(stateTimer * 26) % 2 === 0;
          ctx.fillStyle = flash ? "#1e1b4b" : "#450a0a";
          ctx.fillRect(0, 0, W, H);

          const jx = W / 2 + (Math.random() - 0.5) * 16;
          const jy = H / 2 + 12 + (Math.random() - 0.5) * 12;
          ctx.save();
          ctx.translate(jx, jy);
          ctx.scale(5.4, 5.4);
          drawPurpleBill(ctx, 0, 0, Math.floor(stateTimer * 20), true);
          ctx.restore();

          for (let i = 0; i < 22; i++) {
            ctx.fillStyle = i % 2 === 0 ? "#3b82f6" : "#ffffff";
            ctx.fillRect(Math.random() * W, Math.random() * H, 18 + Math.random() * 40, 2);
          }

          if (stateTimer > 1.0) {
            ctx.fillStyle = "#000000";
            ctx.fillRect(54, 154, 212, 24);
            ctx.fillStyle = "#ef4444";
            ctx.font = `bold 9px ${MONO}`;
            ctx.textAlign = "center";
            ctx.fillText("SYSTEM OVERWRITTEN BY WINDOWS", W / 2, 165);
            ctx.fillStyle = "#cbd5e1";
            ctx.font = `7px ${MONO}`;
            ctx.fillText("[ENTER / ESC] ПОВЕРНУТИСЯ В МЕНЮ", W / 2, 175);
          }
        } else {
          const fixedNow = servers.filter((s) => s.fixed).length;
          ctx.font = `bold 8px ${MONO}`;
          ctx.textBaseline = "top";
          ctx.textAlign = "left";
          ctx.fillStyle = "#7ee787";
          ctx.fillText("SAVE THEM // MX-4 COOLING", 10, 7);

          ctx.textAlign = "right";
          ctx.fillStyle = fixedNow === servers.length ? "#4ade80" : "#facc15";
          ctx.fillText(`SERVERS: ${fixedNow}/${servers.length}`, W - 10, 7);

          // Стіни лабіринту
          ctx.fillStyle = "#334155";
          for (const w of walls) {
            ctx.fillRect(w.x, w.y, w.w, w.h);
          }

          // Сервери
          const pulse = Math.floor(elapsed * 6) % 2 === 0;
          for (const srv of servers) {
            drawServerRack(ctx, srv.x, srv.y, srv.fixed, pulse);
          }

          // Тюбик MX-4
          if (pasteItem.active) {
            drawPastePickup(ctx, pasteItem.x, pasteItem.y, elapsed);
          }

          // Промінь сканера Purple Bill
          ctx.save();
          ctx.fillStyle = bill.alertTimer > 0 ? "rgba(239, 68, 68, 0.18)" : "rgba(139, 92, 246, 0.12)";
          ctx.beginPath();
          ctx.moveTo(bill.x, bill.y - 8);
          ctx.arc(bill.x, bill.y - 8, 52, bill.dirAngle - 0.42, bill.dirAngle + 0.42);
          ctx.closePath();
          ctx.fill();
          ctx.restore();

          drawPurpleBill(ctx, bill.x, bill.y, bill.frame, bill.alertTimer > 0);
          drawAtariTux(ctx, player.x, player.y, player.frame, player.hasPaste);

          // Локальне освітлення навколо Tux (ширший радіус огляду, ніж раніше)
          const darkGrad = ctx.createRadialGradient(player.x, player.y, 52, player.x, player.y, 175);
          darkGrad.addColorStop(0, "rgba(0,0,0,0)");
          darkGrad.addColorStop(1, "rgba(0,0,0,0.74)");
          ctx.fillStyle = darkGrad;
          ctx.fillRect(10, 22, 300, 168);

          // Індикатор ривка
          const dashReady = player.dashCooldown <= 0;
          ctx.textAlign = "left";
          ctx.font = `7px ${MONO}`;
          ctx.fillStyle = dashReady ? "#38bdf8" : "#475569";
          ctx.fillText(dashReady ? "[SPACE] DASH: READY" : "[SPACE] DASH: ...", 12, 191);

          ctx.textAlign = "right";
          if (state === "win") {
            ctx.textAlign = "center";
            ctx.fillStyle = "#000000";
            ctx.fillRect(42, 82, 236, 44);
            ctx.strokeStyle = "#4ade80";
            ctx.strokeRect(42.5, 82.5, 235, 43);
            ctx.fillStyle = "#4ade80";
            ctx.font = `bold 9px ${MONO}`;
            ctx.fillText("УСІ СЕРВЕРИ ОХОЛОДЖЕНО!", W / 2, 94);
            ctx.fillStyle = "#e2e8f0";
            ctx.font = `7px ${MONO}`;
            ctx.fillText("[ENTER / ESC] ВИХІД У ГОЛОВНЕ МЕНЮ", W / 2, 111);
          } else {
            ctx.fillStyle = "#94a3b8";
            ctx.fillText(
              player.hasPaste ? "ВІДНЕСИ MX-4 ДО ЧЕРВОНОГО СЕРВЕРА!" : "ЗБЕРИ MX-4 ТА ОХОЛОДИ СЕРВЕРИ",
              W - 12,
              191
            );
          }
        }

        // CRT-сканлайни FNaF 2/4
        ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
        for (let sy = 0; sy < H; sy += 2) {
          ctx.fillRect(0, sy, W, 1);
        }

        rafId = requestAnimationFrame(loop);
      };

      rafId = requestAnimationFrame(loop);
    },
  };
})();