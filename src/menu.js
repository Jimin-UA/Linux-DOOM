(function () {
  const WIDTH = 320;
  const HEIGHT = 200;
  const COMPLETED_KEY = "linux_doom_completed";
  const HOF_LOCAL_KEY = "linux_doom_hall_of_fame";
  const MENU_MUSIC_SRC = "audio/menu_hell.wav";
  const HOF_JSON_SRC = "data/hall_of_fame.json";
  const MONO_FONT = '"Liberation Mono", "DejaVu Sans Mono", "Cascadia Mono", Consolas, monospace';

  function formatTime(sec) {
    const total = Math.max(0, Number(sec) || 0);
    const mins = Math.floor(total / 60);
    const rem = total % 60;
    const whole = Math.floor(rem);
    const tenths = Math.floor((rem - whole) * 10);
    return `${String(mins).padStart(2, "0")}:${String(whole).padStart(2, "0")}.${tenths}`;
  }

  function createMenuAudio() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    let ctx = null;
    let sfxMaster = null;
    let bgmEl = null;

    const ensureCtx = () => {
      if (!AudioCtx) return null;
      if (!ctx) {
        try {
          ctx = new AudioCtx();
          sfxMaster = ctx.createGain();
          sfxMaster.gain.value = 0.25;
          sfxMaster.connect(ctx.destination);
        } catch (_) {
          return null;
        }
      }
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      return ctx;
    };

    const startMusic = () => {
      if (!bgmEl) {
        bgmEl = new Audio(MENU_MUSIC_SRC);
        bgmEl.loop = true;
        bgmEl.volume = 0.65;
        bgmEl.preload = "auto";
      }
      if (bgmEl.paused) {
        bgmEl.play().catch(() => {});
      }
    };

    const stopMusic = () => {
      if (bgmEl) {
        try {
          bgmEl.pause();
          bgmEl.currentTime = 0;
          bgmEl.removeAttribute("src");
        } catch (_) {}
        bgmEl = null;
      }
    };

    const playSfx = (kind) => {
      const ac = ensureCtx();
      if (!ac || !sfxMaster) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();

      if (kind === "move") {
        // Короткий сухий клік перемикання у стилі Quake
        osc.type = "square";
        osc.frequency.setValueAtTime(195, now);
        osc.frequency.exponentialRampToValueAtTime(115, now + 0.038);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
        osc.connect(gain);
        gain.connect(sfxMaster);
        osc.start(now);
        osc.stop(now + 0.045);
      } else if (kind === "select") {
        // Низький індастріальний удар/підтвердження
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(128, now);
        osc.frequency.exponentialRampToValueAtTime(64, now + 0.12);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.connect(gain);
        gain.connect(sfxMaster);
        osc.start(now);
        osc.stop(now + 0.14);
      } else if (kind === "reset") {
        // Двохактний скид прогресу
        osc.type = "square";
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.setValueAtTime(95, now + 0.065);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(gain);
        gain.connect(sfxMaster);
        osc.start(now);
        osc.stop(now + 0.17);
      } else if (kind === "locked") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(84, now);
        osc.frequency.setValueAtTime(62, now + 0.06);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.connect(gain);
        gain.connect(sfxMaster);
        osc.start(now);
        osc.stop(now + 0.15);
      }
    };

    const close = () => {
      stopMusic();
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
        sfxMaster = null;
      }
    };

    return { startMusic, stopMusic, playSfx, close };
  }

  window.MainMenu = {
    isOpen: false,
    _raf: null,
    _root: null,
    _keyHandler: null,
    _audio: null,

    isGameCompleted() {
      try {
        return localStorage.getItem(COMPLETED_KEY) === "1";
      } catch (_) {
        return false;
      }
    },

    unlockCredits() {
      try {
        localStorage.setItem(COMPLETED_KEY, "1");
      } catch (_) {}
    },

    recordCompletion(timeSec, playerName = "YOU") {
      const cleanTime = Math.max(0.1, Number(timeSec) || 0);
      this.unlockCredits();
      try {
        const raw = localStorage.getItem(HOF_LOCAL_KEY);
        const list = raw ? JSON.parse(raw) : [];
        list.push({
          player: String(playerName || "YOU").slice(0, 18),
          time_sec: Number(cleanTime.toFixed(1)),
          map: "FINAL",
        });
        list.sort((a, b) => a.time_sec - b.time_sec);
        localStorage.setItem(HOF_LOCAL_KEY, JSON.stringify(list.slice(0, 15)));
      } catch (_) {}
    },

    resetSaveData() {
      const keysToClear = [
        "linux_doom_current_map",
        "linux_doom_save",
        "linux_doom_run_start",
        COMPLETED_KEY,
      ];
      try {
        for (const k of keysToClear) {
          localStorage.removeItem(k);
        }
      } catch (_) {}
    },
    async loadHallOfFame() {
      let remoteRows = [];
      try {
        const res = await fetch(HOF_JSON_SRC, { cache: "no-store" });
        if (res.ok) {
          const parsed = await res.json();
          if (Array.isArray(parsed)) remoteRows = parsed;
        }
      } catch (_) {}

      let localRows = [];
      try {
        const raw = localStorage.getItem(HOF_LOCAL_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) localRows = parsed;
        }
      } catch (_) {}

      return [...remoteRows, ...localRows]
        .filter((r) => r && typeof r.time_sec === "number" && Number.isFinite(r.time_sec))
        .sort((a, b) => a.time_sec - b.time_sec)
        .slice(0, 7);
    },

    open(options = {}) {
      if (this.isOpen) return;
      this.isOpen = true;

      const onStartGame = options.onStartGame || null;
      const onNewGame = options.onNewGame || null;
      const onOpenCredits = options.onOpenCredits || null;
      const onOpenMinigame = options.onOpenMinigame || null;

      if (document.pointerLockElement) {
        try {
          document.exitPointerLock();
        } catch (_) {}
      }

      const legacyOverlay = document.getElementById("overlay");
      if (legacyOverlay) {
        legacyOverlay.classList.add("hidden");
      }

      const root = document.createElement("div");
      root.id = "quake-hell-menu";
      root.style.cssText = [
        "position:fixed;inset:0;z-index:65;background:#090303;",
        "display:flex;align-items:center;justify-content:center;user-select:none;",
      ].join("");

      const canvas = document.createElement("canvas");
      canvas.width = WIDTH;
      canvas.height = HEIGHT;
      canvas.style.cssText =
        "width:100vw;height:100vh;display:block;image-rendering:pixelated;image-rendering:crisp-edges;background:#090303;";
      root.appendChild(canvas);
      document.body.appendChild(root);
      this._root = root;

      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = false;

      const menuAudio = createMenuAudio();
      this._audio = menuAudio;
      menuAudio.startMusic();

      const textTexImg = new Image();
      textTexImg.src = "texture/text.png";
      let textPattern = null;
      textTexImg.onload = () => {
        textPattern = ctx.createPattern(textTexImg, "repeat");
      };

      const hellBgImg = new Image();
      hellBgImg.src = "texture/hell_bg.png";

      let viewMode = "main"; // "main" | "hof"
      let hofRows = [];
      this.loadHallOfFame().then((rows) => {
        hofRows = rows;
      });

      const drips = Array.from({ length: 26 }, (_, i) => ({
        x: 42 + i * 9 + ((i * 7) % 5),
        baseLen: 4 + ((i * 13) % 14),
        speed: 0.7 + (i % 4) * 0.25,
        phase: i * 0.9,
      }));

      const embers = Array.from({ length: 30 }, (_, i) => ({
        x: (i * 37) % WIDTH,
        y: (i * 53) % HEIGHT,
        vy: 10 + (i % 5) * 4,
        vx: ((i % 3) - 1) * 4,
        hot: i % 3 === 0,
      }));

      // 0 = ГРАТИ, 1 = НОВА ГРА, 2 = ЗАЛА СЛАВИ, 3 = ТИТРИ
      let selectedIdx = 0;
      let statusHint = "";
      let statusTimer = 0;
      let cheatBuffer = "";
      let elapsed = 0;
      let lastNow = performance.now();

      const itemRects = [
        { x: 84, y: 84, w: 152, h: 16 },
        { x: 84, y: 103, w: 152, h: 16 },
        { x: 84, y: 122, w: 152, h: 16 },
        { x: 84, y: 141, w: 152, h: 16 },
      ];

      const closeMenu = () => {
        this.isOpen = false;
        if (this._raf !== null) {
          cancelAnimationFrame(this._raf);
          this._raf = null;
        }
        if (this._keyHandler) {
          window.removeEventListener("keydown", this._keyHandler);
          this._keyHandler = null;
        }
        if (this._audio) {
          this._audio.close();
          this._audio = null;
        }
        if (this._root && this._root.parentNode) {
          this._root.parentNode.removeChild(this._root);
        }
        this._root = null;
      };

      const openHofView = async () => {
        viewMode = "hof";
        hofRows = await this.loadHallOfFame();
        menuAudio.playSfx("select");
      };

      const activateSelected = async () => {
        menuAudio.startMusic();
        if (viewMode === "hof") {
          viewMode = "main";
          menuAudio.playSfx("move");
          return;
        }

        if (selectedIdx === 0) {
          menuAudio.playSfx("select");
          closeMenu();
          if (typeof onStartGame === "function") {
            await onStartGame();
          }
          return;
        }

        if (selectedIdx === 1) {
          this.resetSaveData();
          hofRows = await this.loadHallOfFame();
          menuAudio.playSfx("reset");
          closeMenu();
          if (typeof onNewGame === "function") {
            await onNewGame();
          } else if (typeof onStartGame === "function") {
            await onStartGame();
          }
          return;
        }

        if (selectedIdx === 2) {
          await openHofView();
          return;
        }

        if (selectedIdx === 3) {
          if (!this.isGameCompleted()) {
            menuAudio.playSfx("locked");
            statusHint = "ДОСТУПНО ЛИШЕ ПІСЛЯ ПРОХОДЖЕННЯ ГРИ";
            statusTimer = 2.6;
            return;
          }
          menuAudio.playSfx("select");
          closeMenu();
          if (typeof onOpenCredits === "function") {
            await onOpenCredits();
          }
        }
      };

      this._keyHandler = async (e) => {
        menuAudio.startMusic();

        // GTA-style перехоплення чит-кодів із клавіатури
        if (e.key && e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
          cheatBuffer = (cheatBuffer + e.key.toLowerCase()).slice(-24);

          if (cheatBuffer.endsWith("minigame")) {
            cheatBuffer = "";
            menuAudio.playSfx("select");
            closeMenu();
            if (typeof onOpenMinigame === "function") {
              await onOpenMinigame();
            } else if (window.Minigame && typeof window.Minigame.play === "function") {
              await window.Minigame.play(() => this.open(options));
            }
            return;
          }

          if (cheatBuffer.endsWith("unlockall")) {
            cheatBuffer = "";
            this.unlockCredits();
            menuAudio.playSfx("select");
            statusHint = "CHEAT ACTIVATED // ТИТРИ РОЗБЛОКОВАНО";
            statusTimer = 2.5;
            return;
          }
        }

        if (viewMode === "hof") {
          if (e.code === "Escape" || e.code === "Enter" || e.code === "Space" || e.code === "Backspace") {
            e.preventDefault();
            viewMode = "main";
            menuAudio.playSfx("move");
          }
          return;
        }

        if (e.code === "ArrowUp" || e.code === "KeyW") {
          e.preventDefault();
          selectedIdx = (selectedIdx + 3) % 4;
          menuAudio.playSfx("move");
        } else if (e.code === "ArrowDown" || e.code === "KeyS") {
          e.preventDefault();
          selectedIdx = (selectedIdx + 1) % 4;
          menuAudio.playSfx("move");
        } else if (e.code === "Enter" || e.code === "Space") {
          e.preventDefault();
          activateSelected();
        }
      };
      window.addEventListener("keydown", this._keyHandler);

      canvas.addEventListener("mousemove", (e) => {
        if (viewMode !== "main") return;
        const rect = canvas.getBoundingClientRect();
        const mx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * WIDTH;
        const my = ((e.clientY - rect.top) / Math.max(1, rect.height)) * HEIGHT;
        for (let i = 0; i < itemRects.length; i++) {
          const r = itemRects[i];
          if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
            if (selectedIdx !== i) {
              selectedIdx = i;
              menuAudio.startMusic();
              menuAudio.playSfx("move");
            }
          }
        }
      });

      canvas.addEventListener("click", (e) => {
        menuAudio.startMusic();
        if (viewMode === "hof") {
          viewMode = "main";
          menuAudio.playSfx("move");
          return;
        }
        const rect = canvas.getBoundingClientRect();
        const mx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * WIDTH;
        const my = ((e.clientY - rect.top) / Math.max(1, rect.height)) * HEIGHT;
        for (let i = 0; i < itemRects.length; i++) {
          const r = itemRects[i];
          if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
            selectedIdx = i;
            activateSelected();
            return;
          }
        }
      });

      const drawQuakeText = (text, x, y, fontPx, opts = {}) => {
        const {
          align = "center",
          locked = false,
          active = false,
          offsetScroll = 0,
        } = opts;

        ctx.save();
        ctx.font = `bold ${fontPx}px ${MONO_FONT}`;
        ctx.textAlign = align;
        ctx.textBaseline = "top";

        ctx.fillStyle = "#050101";
        ctx.fillText(text, x + 2, y + 2);
        ctx.fillText(text, x + 1, y + 2);

        ctx.fillStyle = locked ? "#4b4b52" : active ? "#ff9e7d" : "#b84a39";
        ctx.fillText(text, x - 1, y - 1);

        if (locked) {
          ctx.fillStyle = "#5c5c66";
          ctx.fillText(text, x, y);
        } else if (textPattern) {
          ctx.save();
          ctx.translate(Math.floor(offsetScroll), Math.floor(y));
          ctx.fillStyle = textPattern;
          ctx.fillText(text, x - Math.floor(offsetScroll), 0);
          ctx.restore();
        } else {
          ctx.fillStyle = active ? "#d92b2b" : "#9e1c1c";
          ctx.fillText(text, x, y);
        }

        if (active && !locked) {
          ctx.strokeStyle = "rgba(255, 110, 70, 0.45)";
          ctx.lineWidth = 1;
          ctx.strokeText(text, x, y);
        }
        ctx.restore();
      };

      const drawQuakeCursorSigil = (cx, cy, t) => {
        const spin = Math.cos(t * 4.2);
        const w = Math.max(2, Math.round(Math.abs(spin) * 6));
        ctx.save();
        ctx.fillStyle = "#080202";
        ctx.fillRect(cx - w - 1, cy - 5, w * 2 + 3, 11);
        ctx.fillStyle = spin >= 0 ? "#d63826" : "#8c1d14";
        ctx.fillRect(cx - w, cy - 4, w * 2 + 1, 7);
        ctx.fillStyle = "#ff8c42";
        ctx.fillRect(cx - 1, cy - 1, 3, 6);
        ctx.restore();
      };

      const render = (now) => {
        if (!this.isOpen) return;
        const dt = Math.min(0.05, (now - lastNow) / 1000);
        lastNow = now;
        elapsed += dt;

        if (statusTimer > 0) {
          statusTimer = Math.max(0, statusTimer - dt);
          if (statusTimer === 0) statusHint = "";
        }

        ctx.imageSmoothingEnabled = false;

        if (hellBgImg.complete && hellBgImg.naturalWidth > 0) {
          const tile = 64;
          const scrollX = Math.floor(elapsed * 7) % tile;
          const scrollY = Math.floor(elapsed * 4) % tile;
          for (let y = -tile; y < HEIGHT + tile; y += tile) {
            for (let x = -tile; x < WIDTH + tile; x += tile) {
              ctx.drawImage(hellBgImg, x + scrollX, y + scrollY, tile, tile);
            }
          }
        } else {
          ctx.fillStyle = "#160707";
          ctx.fillRect(0, 0, WIDTH, HEIGHT);
        }

        const lavaPulse = 0.14 + Math.sin(elapsed * 2.2) * 0.05;
        const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
        grad.addColorStop(0, "rgba(0, 0, 0, 0.74)");
        grad.addColorStop(0.5, "rgba(18, 4, 4, 0.36)");
        grad.addColorStop(1, `rgba(140, 24, 8, ${lavaPulse.toFixed(3)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        for (const em of embers) {
          em.y -= em.vy * dt;
          em.x += em.vx * dt;
          if (em.y < 0) {
            em.y = HEIGHT;
            em.x = (em.x + 47) % WIDTH;
          }
          const px = ((Math.floor(em.x) % WIDTH) + WIDTH) % WIDTH;
          const py = Math.floor(em.y);
          ctx.fillStyle = em.hot ? "#ff7b29" : "#9c2a1c";
          ctx.fillRect(px, py, 1, 1);
        }

        if (viewMode === "hof") {
          drawQuakeText("ЗАЛА СЛАВИ", WIDTH / 2, 18, 18, {
            align: "center",
            active: true,
            offsetScroll: elapsed * 10,
          });
          drawQuakeText("НАЙШВИДШІ ПРОХОДЖЕННЯ // SPEEDRUN", WIDTH / 2, 40, 7, {
            align: "center",
          });

          ctx.fillStyle = "rgba(8, 2, 2, 0.82)";
          ctx.fillRect(36, 56, WIDTH - 72, 114);
          ctx.strokeStyle = "#7a1d14";
          ctx.lineWidth = 1;
          ctx.strokeRect(36.5, 56.5, WIDTH - 73, 113);

          ctx.font = `bold 8px ${MONO_FONT}`;
          ctx.textBaseline = "top";
          const rowsToShow = hofRows.slice(0, 6);
          if (rowsToShow.length === 0) {
            ctx.fillStyle = "#9e8a8a";
            ctx.textAlign = "center";
            ctx.fillText("ЗАПИСІВ ПОКИ НЕМАЄ", WIDTH / 2, 104);
          } else {
            for (let i = 0; i < rowsToShow.length; i++) {
              const r = rowsToShow[i];
              const ry = 64 + i * 17;
              ctx.textAlign = "left";
              ctx.fillStyle = i === 0 ? "#ffb347" : "#d6b8b2";
              ctx.fillText(`#${i + 1} ${String(r.player).slice(0, 16)}`, 46, ry);

              ctx.textAlign = "right";
              ctx.fillStyle = i === 0 ? "#ff6b4a" : "#e8d8d5";
              ctx.fillText(formatTime(r.time_sec), WIDTH - 46, ry);
            }
          }

          ctx.font = `7px ${MONO_FONT}`;
          ctx.textAlign = "center";
          ctx.textBaseline = "bottom";
          ctx.fillStyle = "#9c8484";
          ctx.fillText("[ESC / ENTER / CLICK] — НАЗАД У МЕНЮ", WIDTH / 2, HEIGHT - 8);
        } else {
          for (const d of drips) {
            const len = d.baseLen + Math.round((Math.sin(elapsed * d.speed + d.phase) + 1) * 4);
            ctx.fillStyle = "#3a0707";
            ctx.fillRect(d.x + 1, 40, 2, len);
            ctx.fillStyle = "#a81818";
            ctx.fillRect(d.x, 40, 2, Math.max(2, len - 1));
          }

          drawQuakeText("LINUX DOOM", WIDTH / 2, 16, 22, {
            align: "center",
            active: true,
            offsetScroll: elapsed * 10,
          });
          drawQuakeText("QUAKE EDITION // KERNEL RAGE", WIDTH / 2, 42, 7, {
            align: "center",
          });

          const completed = this.isGameCompleted();
          const menuItems = [
            { label: "ГРАТИ", y: 85, locked: false },
            { label: "НОВА ГРА", y: 104, locked: false },
            { label: "ЗАЛА СЛАВИ", y: 123, locked: false },
            { label: "ТИТРИ", y: 142, locked: !completed },
          ];

          for (let i = 0; i < menuItems.length; i++) {
            const item = menuItems[i];
            const isSel = selectedIdx === i;

            if (isSel) {
              ctx.fillStyle = "rgba(10, 2, 2, 0.76)";
              ctx.fillRect(84, item.y - 2, WIDTH - 168, 16);
              ctx.strokeStyle = item.locked ? "#4b4b52" : "#8f2419";
              ctx.lineWidth = 1;
              ctx.strokeRect(84.5, item.y - 1.5, WIDTH - 169, 15);

              drawQuakeCursorSigil(72, item.y + 6, elapsed);
              drawQuakeCursorSigil(WIDTH - 72, item.y + 6, elapsed + Math.PI);
            }

            drawQuakeText(item.label, WIDTH / 2, item.y, 12, {
              align: "center",
              locked: item.locked,
              active: isSel,
              offsetScroll: isSel ? elapsed * 14 : 0,
            });
          }

          ctx.font = `7px ${MONO_FONT}`;
          ctx.textAlign = "center";
          ctx.textBaseline = "bottom";

          if (statusHint) {
            ctx.fillStyle = "#ff6b4a";
            ctx.fillText(statusHint, WIDTH / 2, HEIGHT - 18);
          } else if (selectedIdx === 1) {
            ctx.fillStyle = "#e08a5b";
            ctx.fillText("СКИД ЗБЕРЕЖЕНОГО ПРОГРЕСУ ТА СТАРТ З ПОЧАТКУ", WIDTH / 2, HEIGHT - 18);
          } else if (!completed) {
            ctx.fillStyle = "#8c7a7a";
            ctx.fillText("ТИТРИ РОЗБЛОКУЮТЬСЯ ПІСЛЯ ПРОХОДЖЕННЯ ГРИ", WIDTH / 2, HEIGHT - 18);
          } else {
            ctx.fillStyle = "#d97757";
            ctx.fillText("STATUS: COMPLETED // ТИТРИ ВІДКРИТО", WIDTH / 2, HEIGHT - 18);
          }

          ctx.fillStyle = "#6e5a5a";
          ctx.fillText("[W/S / ARROWS] ВИБІР   [ENTER / CLICK] ДІЯ", WIDTH / 2, HEIGHT - 8);
        }

        if (this.isOpen) {
          this._raf = requestAnimationFrame(render);
        }
      };

      this._raf = requestAnimationFrame(render);
    },
  };
})();