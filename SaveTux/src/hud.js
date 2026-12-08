(function () {
  const FONT_STACK = '"JetBrains Mono", "Liberation Mono", "DejaVu Sans Mono", monospace';

  function createMetalPattern(ctx) {
    const pw = 32;
    const ph = 28;
    const off = document.createElement("canvas");
    off.width = pw;
    off.height = ph;
    const octx = off.getContext("2d", { willReadFrequently: true });
    if (!octx) return "#181c24";

    octx.imageSmoothingEnabled = false;
    const img = octx.createImageData(pw, ph);
    const buf = new Uint32Array(img.data.buffer);

    for (let y = 0; y < ph; y++) {
      for (let x = 0; x < pw; x++) {
        // Горизонтальна шліфовка + легке зерно + заклепки по кутах тайлу
        const grain = ((x * 17 + y * 31 + ((y >> 1) * 7)) & 15) - 7;
        const streak = y % 4 === 0 ? -4 : y % 4 === 2 ? 3 : 0;
        const isRivet = (x === 2 || x === pw - 3) && (y === 4 || y === ph - 5);

        let r = 26 + grain + streak;
        let g = 30 + grain + streak;
        let b = 38 + grain + streak;

        if (isRivet) {
          r = 74;
          g = 82;
          b = 96;
        }

        r = Math.max(10, Math.min(255, r));
        g = Math.max(12, Math.min(255, g));
        b = Math.max(16, Math.min(255, b));

        buf[y * pw + x] = (255 << 24) | (b << 16) | (g << 8) | r;
      }
    }

    octx.putImageData(img, 0, 0);

    // Легка фаска по верхньому й нижньому краю тайлу
    octx.fillStyle = "rgba(255, 255, 255, 0.08)";
    octx.fillRect(0, 0, pw, 1);
    octx.fillStyle = "rgba(0, 0, 0, 0.45)";
    octx.fillRect(0, ph - 1, pw, 1);

    return ctx.createPattern(off, "repeat") || "#1a1f28";
  }

  function drawDivider(ctx, x, y0, barH) {
    ctx.fillStyle = "#0b0d12";
    ctx.fillRect(x, y0 + 2, 1, barH - 4);
    ctx.fillStyle = "#3a4252";
    ctx.fillRect(x + 1, y0 + 2, 1, barH - 4);
  }

  function drawAmmoBar(ctx, x, y, w, h, ratio, fillColor) {
    const clamped = Math.max(0, Math.min(1, ratio));
    ctx.fillStyle = "#0c0f14";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#343b49";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

    const innerW = Math.max(0, Math.round((w - 2) * clamped));
    if (innerW > 0) {
      ctx.fillStyle = fillColor;
      ctx.fillRect(x + 1, y + 1, innerW, h - 2);
    }
  }
function drawBossCompilationBar(ctx, width, boss) {
  if (!boss || !boss.maxHp) return;
  const ratio = Math.max(0, Math.min(1, boss.hp / boss.maxHp));
  // Чим менше HP у боса, тим більше "зібрано" Linux-компіляцію
  const compiledRatio = 1 - ratio;
  const totalBlocks = 16;
  const filled = Math.round(compiledRatio * totalBlocks);
  const barStr =
    "Compilation [" + "#".repeat(filled) + ".".repeat(totalBlocks - filled) + "]";

  ctx.font = '700 8px "JetBrains Mono", monospace';
  const textW = Math.round(ctx.measureText(barStr).width);
  const boxW = Math.min(width - 12, textW + 14);
  const bx = Math.round((width - boxW) / 2);
  const by = 6;

  ctx.fillStyle = "rgba(6, 10, 16, 0.88)";
  ctx.fillRect(bx, by, boxW, 14);
  ctx.strokeStyle = "#7ee787";
  ctx.lineWidth = 1;
  ctx.strokeRect(bx + 0.5, by + 0.5, boxW - 1, 13);

  ctx.fillStyle = "#7ee787";
  ctx.fillText(barStr, bx + 7, by + 3);
}
  window.HUD = {
    message: "",
    messageTimer: 0,
    _metalPattern: null,

    setMessage(msg, duration = 1.6) {
      this.message = msg;
      this.messageTimer = duration;
    },

    update(dt) {
      if (this.messageTimer > 0) {
        this.messageTimer = Math.max(0, this.messageTimer - dt);
        if (this.messageTimer === 0) this.message = "";
      }
    },

    draw(ctx, width, height, player, weapons, map, enemies) {
      if (!ctx || !player) return;

      const viewH = height - 28;
      const barH = 28;
      const y0 = height - barH;

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.textBaseline = "top";

      // 1. Тонкий приціл у центрі зони огляду (якщо гравець живий)
      if (player.hp > 0) {
        const cx = width >> 1;
        const cy = viewH >> 1;
        ctx.fillStyle = "rgba(230, 238, 248, 0.72)";
        ctx.fillRect(cx - 4, cy, 3, 1);
        ctx.fillRect(cx + 2, cy, 3, 1);
        ctx.fillRect(cx, cy - 4, 1, 3);
        ctx.fillRect(cx, cy + 2, 1, 3);
      }

      // 2. Текстурована нижня панель HUD
      if (!this._metalPattern) {
        this._metalPattern = createMetalPattern(ctx);
      }
      ctx.fillStyle = this._metalPattern;
      ctx.fillRect(0, y0, width, barH);

      // Верхня межа панелі
      ctx.fillStyle = "#566178";
      ctx.fillRect(0, y0, width, 1);
      ctx.fillStyle = "#0a0c10";
      ctx.fillRect(0, y0 + 1, width, 1);

      // Секції: [0..74] HP | [76..144] ARCH | [146..214] VENTOY | [216..320] WEAPON
      drawDivider(ctx, 74, y0, barH);
      drawDivider(ctx, 144, y0, barH);
      drawDivider(ctx, 214, y0, barH);

      // --- Секція 1: HP + індикатор стану ---
      const hpVal = Math.max(0, Math.round(player.hp || 0));
      const hpCritical = hpVal <= 35;
      const hpColor = hpCritical ? "#ff5c5c" : "#7ee787";

      ctx.font = `700 7px ${FONT_STACK}`;
      ctx.fillStyle = hpCritical ? "#ff8a8a" : "#9aa7b8";
      ctx.fillText(hpCritical ? "HP [LOW]" : "HP", 7, y0 + 3);

      ctx.font = `700 10px ${FONT_STACK}`;
      ctx.fillStyle = hpColor;
      ctx.fillText(`${hpVal}%`, 7, y0 + 11);

      drawAmmoBar(ctx, 7, y0 + 22, 62, 4, hpVal / 100, hpColor);

      // --- Секція 2: ARCH боєприпаси ---
      const archActive = player.activeWeapon === "arch";
      const archAmmo = Math.max(0, player.archAmmo || 0);
      const archColor = archActive ? "#79c0ff" : "#4b79a8";

      if (archActive) {
        ctx.fillStyle = "rgba(88, 166, 255, 0.14)";
        ctx.fillRect(77, y0 + 2, 66, barH - 4);
      }

      ctx.font = `700 7px ${FONT_STACK}`;
      ctx.fillStyle = archActive ? "#c8e4ff" : "#8b98a8";
      ctx.fillText("[2] ARCH", 81, y0 + 3);

      ctx.font = `700 10px ${FONT_STACK}`;
      ctx.fillStyle = archColor;
      ctx.fillText(String(archAmmo).padStart(2, "0"), 81, y0 + 11);

      drawAmmoBar(ctx, 81, y0 + 22, 56, 4, archAmmo / 30, archColor);

      // --- Секція 3: VENTOY боєприпаси ---
      const ventoyActive = player.activeWeapon === "ventoy";
      const ventoyAmmo = Math.max(0, player.ventoyAmmo || 0);
      const ventoyColor = ventoyActive ? "#76e4ec" : "#438a90";

      if (ventoyActive) {
        ctx.fillStyle = "rgba(86, 212, 221, 0.14)";
        ctx.fillRect(147, y0 + 2, 66, barH - 4);
      }

      ctx.font = `700 7px ${FONT_STACK}`;
      ctx.fillStyle = ventoyActive ? "#c9f7fa" : "#8b98a8";
      ctx.fillText("[3] VTOY", 151, y0 + 3);

      ctx.font = `700 10px ${FONT_STACK}`;
      ctx.fillStyle = ventoyColor;
      ctx.fillText(String(ventoyAmmo).padStart(2, "0"), 151, y0 + 11);

      drawAmmoBar(ctx, 151, y0 + 22, 56, 4, ventoyAmmo / 10, ventoyColor);

      // --- Секція 4: Активна зброя ---
      let wTag = "[1] T480";
      let wSub = "INF SHELL";
      let wAccent = "#f2cc60";

      if (player.activeWeapon === "arch") {
        wTag = "[2] ARCH";
        wSub = "DISC DMG";
        wAccent = "#79c0ff";
      } else if (player.activeWeapon === "ventoy") {
        wTag = "[3] VENTOY";
        wSub = "FREEZE USB";
        wAccent = "#76e4ec";
      } else if (player.activeWeapon === "tux") {
        wTag = "[4] TUX";
        wSub = "SWARM -O3";
        wAccent = "#7ee787";
      }

      ctx.font = `700 7px ${FONT_STACK}`;
      ctx.fillStyle = "#9aa7b8";
      ctx.fillText("ACTIVE", 221, y0 + 3);

      ctx.font = `700 9px ${FONT_STACK}`;
      ctx.fillStyle = wAccent;
      ctx.fillText(wTag, 221, y0 + 11);

      ctx.font = `700 7px ${FONT_STACK}`;
      ctx.fillStyle = "#c5d0de";
      ctx.fillText(wSub, 221, y0 + 20);

      // 3. Повідомлення HUD зверху (не перекриває центр бою)
      if (this.message) {
        ctx.font = `700 8px ${FONT_STACK}`;
        const textW = Math.round(ctx.measureText(this.message).width);
        const boxW = Math.min(width - 12, textW + 14);
        const boxH = 15;
        const bx = 6;
        const by = 6;

        ctx.fillStyle = "rgba(8, 11, 16, 0.85)";
        ctx.fillRect(bx, by, boxW, boxH);
        ctx.strokeStyle = "#f2cc60";
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + 0.5, by + 0.5, boxW - 1, boxH - 1);

        ctx.fillStyle = "#f2cc60";
        ctx.fillText(this.message, bx + 7, by + 3);
      }

      // 4. Екран смерті (KERNEL PANIC)
      if (hpVal <= 0) {
        ctx.fillStyle = "rgba(110, 10, 16, 0.66)";
        ctx.fillRect(0, 0, width, viewH);

        const bannerW = 228;
        const bannerH = 34;
        const sx = Math.round((width - bannerW) / 2);
        const sy = Math.round((viewH - bannerH) / 2);

        ctx.fillStyle = "rgba(10, 12, 16, 0.9)";
        ctx.fillRect(sx, sy, bannerW, bannerH);
        ctx.strokeStyle = "#ff6b6b";
        ctx.lineWidth = 1;
        ctx.strokeRect(sx + 0.5, sy + 0.5, bannerW - 1, bannerH - 1);

        ctx.font = `700 10px ${FONT_STACK}`;
        ctx.fillStyle = "#ffffff";
        ctx.fillText("KERNEL PANIC — UNIT OFFLINE", sx + 14, sy + 6);

        ctx.font = `700 8px ${FONT_STACK}`;
        ctx.fillStyle = "#ffd166";
        ctx.fillText("PRESS [R] TO REBOOT SECTOR", sx + 34, sy + 20);
      }
      if (map && map.bossArena && Array.isArray(enemies)) {
      const boss = enemies.find((e) => e && (e.isBoss || e.type === "bill_giant") && e.hp > 0);
      if (boss) drawBossCompilationBar(ctx, width, boss);
    }

      ctx.restore();
    },

  };
})();