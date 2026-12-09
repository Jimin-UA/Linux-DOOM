(function () {
  const MONO_FONT = '"Liberation Mono", "DejaVu Sans Mono", "Cascadia Mono", Consolas, monospace';

  // Лише учасники з плашками зі скріншотів (без звичайних учасників без плашок)
  const BADGED_MEMBERS = [
    { name: "Макс", badge: "Тиранід", style: "admin_purple" },
    { name: "Lucia Krzyszto...", badge: "Нічна Ельдарка", style: "emerald" },
    { name: "Dana the Arch...", badge: "Archana Vintage", style: "plain" },
    { name: "유키", badge: "Лексмеханік", style: "emerald" },
    { name: "Kaptur", badge: "Маленький Фюрер", style: "plain" },
    { name: "Zxcian", badge: "Дотер", style: "plain" },
    { name: "Marmex Mander", badge: "Кібер Фуррі", style: "plain" },
    { name: "Вотойво", badge: "MobilePenetrator", style: "plain" },
    { name: "Вена", badge: "Хтиволюбець", style: "plain" },
    { name: "death_hunter", badge: "Black Hunter", style: "plain" },
    { name: "кавуся (\"сл...", badge: "ЛаттеНаКокосовом", style: "plain" },
    { name: "Ілля Середюк", badge: "Радіотато", style: "plain" },
    { name: "Khekhowich", badge: "Хіхехович", style: "plain" },
    { name: "Анжеліця", badge: "Кудрява Легенда", style: "plain" },
    { name: "Serhii", badge: "Носій слова", style: "emerald" },
  ];

  const FAST_LICENSE_TEXT = [
    "УВАГА: ПРОГРАМНЕ ЗАБЕЗПЕЧЕННЯ НАДАЄТЬСЯ «ЯК Є» БЕЗ БУДЬ-ЯКИХ ПРЯМИХ АБО НЕПРЯМИХ ГАРАНТІЙ, ВКЛЮЧАЮЧИ ГАРАНТІЇ ТОВАРНОГО СТАНУ, ПРИДАТНОСТІ ДЛЯ КОНКРЕТНОЇ МЕТИ ТА НЕПОРУШЕННЯ ПРАВ, УСІ ПРАВА НА ГРУ ПЕРЕДАНО НЕОФІЦІЙНІЙ УКРАЇНСЬКІЙ ЛІНУКС-СПІЛЬНОТІ (T.ME/LINUX_UA_SOCIETY), АВТОР ОРИГІНАЛЬНОГО БІЛДА @NOCTILUXIS НЕ НЕСЕ ВІДПОВІДАЛЬНОСТІ ЗА ПЕРЕГРІВ I5, ВТРАТУ НЕЗБЕРЕЖЕНИХ ДАНИХ, КОМПІЛЯЦІЮ GENTOO, СУПЕРЕЧКИ ПРО ПАКЕТНІ МЕНЕДЖЕРИ, ВИПАДКОВИЙ RM -RF ТА ІНШІ ПОБІЧНІ ЕФЕКТИ ВИКОРИСТАННЯ СИСТЕМИ, ПЕРЕД ПОЧАТКОМ РОБОТИ ОЗНАЙОМТЕСЯ З ДОКУМЕНТАЦІЄЮ ТА ЗРОБІТЬ БЕКАП. ЛОГОТИПИ СПІЛЬНОТИ — @TETANA_V",
  ].join(" ");

  function badgePalette(style) {
    if (style === "admin_purple") {
      return { bg: "#5b2c98", fg: "#f3e8ff", border: "#b779ff" };
    }
    if (style === "emerald") {
      return { bg: "#144536", fg: "#d8fff0", border: "#48c79b" };
    }
    return { bg: "#141820", fg: "#d8e2ee", border: "#6e7f96" };
  }

  function formatRunTime(sec) {
    const total = Math.max(0, Number(sec) || 0);
    const mins = Math.floor(total / 60);
    const rem = total % 60;
    const whole = Math.floor(rem);
    const tenths = Math.floor((rem - whole) * 10);
    return `${String(mins).padStart(2, "0")}:${String(whole).padStart(2, "0")}.${tenths}`;
  }

  function resolveCompletionTime(options) {
    if (options && typeof options.runTimeSec === "number" && Number.isFinite(options.runTimeSec)) {
      return Math.max(0.1, options.runTimeSec);
    }
    if (typeof window.__LAST_RUN_SEC__ === "number" && Number.isFinite(window.__LAST_RUN_SEC__)) {
      return Math.max(0.1, window.__LAST_RUN_SEC__);
    }
    try {
      const startRaw = localStorage.getItem("linux_doom_run_start");
      const startedAt = Number(startRaw || 0);
      if (startedAt > 0) {
        return Math.max(1, (performance.now() - startedAt) / 1000);
      }
    } catch (_) {}
    return 0;
  }

  window.Credits = {
    isOpen: false,
    _raf: null,
    _root: null,
    _keyHandler: null,

    play(onDone, options = {}) {
      const cb = typeof onDone === "function" ? onDone : options.onDone;
      const opts = typeof onDone === "object" && onDone !== null ? onDone : options;
      const finalRunSec = resolveCompletionTime(opts);

      if (this.isOpen) {
        return typeof cb === "function" ? Promise.resolve(cb()) : Promise.resolve();
      }
      this.isOpen = true;

      if (window.GameAudio && typeof window.GameAudio.playCreditsMusic === "function") {
        window.GameAudio.playCreditsMusic("audio/credits_bgm.wav");
      }

      if (document.pointerLockElement) {
        try {
          document.exitPointerLock();
        } catch (_) {}
      }

      const root = document.createElement("div");
      root.id = "linux-ua-credits-overlay";
      root.style.cssText = [
        "position:fixed;inset:0;z-index:85;background:#000000;color:#ffffff;",
        `font-family:${MONO_FONT};padding:0;margin:0;overflow:hidden;user-select:none;`,
      ].join("");

      const canvas = document.createElement("canvas");
      canvas.width = 480;
      canvas.height = 270;
      canvas.style.cssText =
        "width:100vw;height:100vh;display:block;image-rendering:pixelated;image-rendering:crisp-edges;background:#000000;";
      root.appendChild(canvas);
      document.body.appendChild(root);
      this._root = root;

      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = false;

      // Завантаження логотипа укр лінукс спільноти з textures/linux/logo.png
      const logoImg = new Image();
      logoImg.src = "textures/linux/logo.png";

      const logoRows = 28;
      let revealedLogoRows = 0;
      let logoRowTimer = 0;
      const logoRowInterval = 0.085;

      let elapsed = 0;
      let scrollY = 0;
      let fastLegalPos = 0;
      let lastNow = performance.now();
      let settled = false;
      let creditsStopped = false;
      let confettiBurstDone = false;
      const confetti = [];
      const CONFETTI_COLORS = ["#ef4444", "#3b82f6", "#22c55e", "#facc15", "#a855f7", "#38bdf8", "#fb923c"];

      const spawnFnafConfetti = (cx, cy, count = 42) => {
        for (let i = 0; i < count; i++) {
          const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.15;
          const speed = 75 + Math.random() * 115;
          confetti.push({
            x: cx + (Math.random() - 0.5) * 16,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: Math.random() < 0.55 ? 2 : 3,
            color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
            phase: Math.random() * Math.PI * 2,
          });
        }
      };

      const finishCredits = async () => {
        if (settled) return;
        settled = true;
        this.isOpen = false;

        if (window.GameAudio && typeof window.GameAudio.stopCreditsMusic === "function") {
          window.GameAudio.stopCreditsMusic();
        } 

        if (this._raf !== null) {
          cancelAnimationFrame(this._raf);
          this._raf = null;
        }
        if (this._keyHandler) {
          window.removeEventListener("keydown", this._keyHandler);
          this._keyHandler = null;
        }
        if (this._root && this._root.parentNode) {
          this._root.parentNode.removeChild(this._root);
        }
        this._root = null;

        if (typeof cb === "function") {
          await cb();
        }
      };

      const skipCredits = () => {
        finishCredits();
      };

      this._keyHandler = (e) => {
        if (e.code === "Escape" || e.code === "Space" || e.code === "Enter") {
          e.preventDefault();
          skipCredits();
        }
      };
      window.addEventListener("keydown", this._keyHandler);
      canvas.addEventListener("click", skipCredits);

      const drawAnsiLogoRow = (rowIdx, x, y, boxW, boxH) => {
        const sliceH = boxH / logoRows;
        const sy = Math.floor((rowIdx / logoRows) * (logoImg.naturalHeight || 64));
        const sh = Math.max(1, Math.ceil((logoImg.naturalHeight || 64) / logoRows));
        const dy = Math.floor(y + rowIdx * sliceH);
        const dh = Math.max(1, Math.ceil(sliceH));

        const ansiCode = `\x1b[38;5;${39 + (rowIdx % 6) * 26}m`;
        ctx.font = `7px ${MONO_FONT}`;
        ctx.fillStyle = "#7aa2f7";
        ctx.fillText(ansiCode.slice(0, 10), x + 2, dy + 1);

        const imgX = x + 46;
        const imgW = boxW - 50;
        if (logoImg.complete && logoImg.naturalWidth > 0) {
          ctx.drawImage(
            logoImg,
            0,
            sy,
            logoImg.naturalWidth,
            sh,
            imgX,
            dy,
            imgW,
            dh
          );
        } else {
          ctx.fillStyle = rowIdx % 2 === 0 ? "#3b82f6" : "#eab308";
          ctx.fillRect(imgX + 8, dy + 1, imgW - 16, Math.max(1, dh - 2));
        }
      };

      const render = (now) => {
        if (!this.isOpen) return;
        const dt = Math.min(0.05, (now - lastNow) / 1000);
        lastNow = now;
        elapsed += dt;

        const w = canvas.width;
        const h = canvas.height;

        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(6, 6, w - 12, 1);
        ctx.fillRect(6, h - 7, w - 12, 1);
        ctx.fillRect(6, 6, 1, h - 12);
        ctx.fillRect(w - 7, 6, 1, h - 12);

        if (revealedLogoRows < logoRows) {
          logoRowTimer += dt;
          while (logoRowTimer >= logoRowInterval && revealedLogoRows < logoRows) {
            logoRowTimer -= logoRowInterval;
            revealedLogoRows += 1;
          }
        }

        const topBoxX = 12;
        const topBoxY = 12;
        const topBoxW = w - 24;
        const topBoxH = 74;

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1;
        ctx.strokeRect(topBoxX - 0.5, topBoxY - 0.5, topBoxW + 1, topBoxH + 1);

        const logoAreaW = 148;
        const logoAreaH = topBoxH - 8;
        const logoAreaX = topBoxX + 4;
        const logoAreaY = topBoxY + 4;

        for (let r = 0; r < revealedLogoRows; r++) {
          drawAnsiLogoRow(r, logoAreaX, logoAreaY, logoAreaW, logoAreaH);
        }

        if (revealedLogoRows < logoRows) {
          const scanY = Math.floor(logoAreaY + (revealedLogoRows / logoRows) * logoAreaH);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(logoAreaX + 46, scanY, logoAreaW - 50, 1);
        }

        const rightX = topBoxX + logoAreaW + 12;
        ctx.font = `9px ${MONO_FONT}`;
        ctx.textBaseline = "top";
        ctx.fillStyle = "#ffffff";

        const communityLines = [
          "УКРАЇНСЬКА ЛІНУКС-СПІЛЬНОТА",
          "TELEGRAM: t.me/linux_ua_society",
          "ВСТУПАЙТЕ ДО НАШИХ — ОБГОВОРЕННЯ,",
          "КОШЕНЯТКІ, МЄМИ ТА ЖИВИЙ ЧАТ.",
        ];
        const totalCommunityChars = communityLines.reduce((sum, s) => sum + s.length, 0);
        const visibleChars = Math.min(totalCommunityChars, Math.floor(elapsed * 28));
        let accChars = 0;
        let textCurY = topBoxY + 7;
        for (let i = 0; i < communityLines.length; i++) {
          const fullLine = communityLines[i];
          const take = Math.max(0, Math.min(fullLine.length, visibleChars - accChars));
          accChars += fullLine.length;
          if (take > 0) {
            ctx.fillStyle = i === 1 ? "#7dd3fc" : "#ffffff";
            ctx.fillText(fullLine.slice(0, take), rightX, textCurY);
          }
          textCurY += 15;
        }

        const listClipX = 12;
        const listClipY = 92;
        const listClipW = w - 24;
        const listClipH = 140;

        ctx.save();
        ctx.beginPath();
        ctx.rect(listClipX, listClipY, listClipW, listClipH);
        ctx.clip();

        // Висота всього контенту до фінального підпису
        if (revealedLogoRows >= 12 && !creditsStopped) {
          scrollY += dt * 15;
        }

        let cy = listClipY + listClipH - scrollY + 6;

        ctx.font = `9px ${MONO_FONT}`;
        ctx.fillStyle = "#ffffff";
        ctx.fillText("СТВОРЕНО: @noctiluxis", listClipX + 8, cy);
        cy += 14;
        ctx.fillStyle = "#7dd3fc";
        ctx.fillText("ЛОГОТИПИ СПІЛЬНОТИ: @tetana_V", listClipX + 8, cy);
        cy += 16;
        ctx.fillStyle = "#ffffff";
        ctx.fillText("УСІ ПРАВА НА ГРУ ПЕРЕДАНО НЕОФІЦІЙНІЙ", listClipX + 8, cy);
        cy += 16;
        ctx.fillStyle = "#ffffff";
        ctx.fillText("UA-Linux СПІЛЬНОТІ В ТЕЛЕГРАМ", listClipX + 8, cy);
        cy += 16;

        ctx.fillStyle = "#facc15";
        ctx.fillText("im use arch btw", listClipX + 8, cy);
        cy += 20;

        ctx.fillStyle = "#ffffff";
        ctx.fillText("--- УЧАСНИКИ З ПЛАШКАМИ ---", listClipX + 8, cy);
        cy += 16;

        for (const member of BADGED_MEMBERS) {
          const pal = badgePalette(member.style);
          ctx.font = `8px ${MONO_FONT}`;
          ctx.fillStyle = "#ffffff";
          ctx.fillText(member.name, listClipX + 8, cy + 2);

          const badgeText = member.badge;
          const badgeW = Math.round(ctx.measureText(badgeText).width) + 10;
          const badgeH = 12;
          const badgeX = listClipX + listClipW - badgeW - 8;

          ctx.fillStyle = pal.bg;
          ctx.fillRect(badgeX, cy, badgeW, badgeH);
          ctx.strokeStyle = pal.border;
          ctx.lineWidth = 1;
          ctx.strokeRect(badgeX + 0.5, cy + 0.5, badgeW - 1, badgeH - 1);

          ctx.fillStyle = pal.fg;
          ctx.fillText(badgeText, badgeX + 5, cy + 2);

          cy += 17;
        }

        cy += 14;
        ctx.fillStyle = "#475569";
        ctx.fillRect(listClipX + 8, cy, listClipW - 24, 1);
        cy += 10;

        ctx.font = `bold 9px ${MONO_FONT}`;
        ctx.fillStyle = "#facc15";
        ctx.fillText("Ваш час проходження:", listClipX + 8, cy);
        cy += 14;

        ctx.font = `bold 11px ${MONO_FONT}`;
        ctx.fillStyle = "#7dd3fc";
        ctx.fillText(formatRunTime(finalRunSec), listClipX + 8, cy);
        cy += 18;

        ctx.font = `8px ${MONO_FONT}`;
        ctx.fillStyle = "#e2e8f0";
        ctx.fillText("Для зарахування у зал слави відправте", listClipX + 8, cy);
        cy += 12;
        ctx.fillText("скріншот в гілку Gaming у спільноті.", listClipX + 8, cy);
        cy += 24;

        // Зупиняємо скрол, коли нижній край фінального тексту повністю зайшов у рамку
        if (!creditsStopped && cy <= listClipY + listClipH - 6) {
          creditsStopped = true;
        }

        // Піксельний фонтан конфетті у стилі FNaF після зупинки титрів
        if (creditsStopped) {
          const fountainX = listClipX + Math.floor(listClipW * 0.76);
          const fountainY = listClipY + listClipH - 4;
          if (!confettiBurstDone) {
            confettiBurstDone = true;
            spawnFnafConfetti(fountainX, fountainY, 55);
          } else if (confetti.length < 75 && Math.random() < dt * 18) {
            spawnFnafConfetti(fountainX, fountainY, 3);
          }

          for (let i = confetti.length - 1; i >= 0; i--) {
            const p = confetti[i];
            p.vy += 155 * dt; // піксельна гравітація
            p.x += (p.vx + Math.sin(elapsed * 9 + p.phase) * 14) * dt;
            p.y += p.vy * dt;

            if (p.y > listClipY + listClipH + 6) {
              confetti.splice(i, 1);
              continue;
            }
            ctx.fillStyle = p.color;
            ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
          }
        }

        ctx.restore();

        const legalBoxX = 12;
        const legalBoxY = 236;
        const legalBoxW = w - 24;
        const legalBoxH = 22;

        ctx.fillStyle = "#000000";
        ctx.fillRect(legalBoxX, legalBoxY, legalBoxW, legalBoxH);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1;
        ctx.strokeRect(legalBoxX - 0.5, legalBoxY - 0.5, legalBoxW + 1, legalBoxH + 1);

        fastLegalPos += dt * 115;
        ctx.font = `7px ${MONO_FONT}`;
        ctx.fillStyle = "#cbd5e1";

        const totalLegalW = Math.max(120, Math.round(ctx.measureText(FAST_LICENSE_TEXT).width));
        const offsetX = legalBoxX + legalBoxW - (fastLegalPos % (totalLegalW + legalBoxW));

        ctx.save();
        ctx.beginPath();
        ctx.rect(legalBoxX + 2, legalBoxY + 2, legalBoxW - 4, legalBoxH - 4);
        ctx.clip();
        ctx.fillText(FAST_LICENSE_TEXT, offsetX, legalBoxY + 7);
        ctx.restore();

        if (this.isOpen) {
          this._raf = requestAnimationFrame(render);
        }
      };

      this._raf = requestAnimationFrame(render);
    },
  };
})();