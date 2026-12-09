(function () {
  window.registerQuestScene("ps_bsod_fix", {
    _onKeyDown: null,
    _rafId: null,
    _intervalId: null,
    _timers: [],
    _prevModalStyle: "",
    _prevBoxStyle: "",

    mount({ container, titleEl, descEl, audio, finish }) {
      if (!container) return;

      this._timers = [];
      const schedule = (fn, ms) => {
        const id = setTimeout(fn, ms);
        this._timers.push(id);
        return id;
      };

      const monoFont = '"JetBrains Mono", "Liberation Mono", "DejaVu Sans Mono", Consolas, monospace';

      const modalEl = document.getElementById("quest-modal");
      const boxEl = document.getElementById("quest-box");

      if (modalEl) {
        this._prevModalStyle = modalEl.getAttribute("style") || "";
        modalEl.style.cssText =
          "position:fixed;inset:0;width:100vw;height:100vh;z-index:45;display:flex;align-items:stretch;justify-content:stretch;background:#012456;padding:0;margin:0;";
      }

      if (boxEl) {
        this._prevBoxStyle = boxEl.getAttribute("style") || "";
        boxEl.style.cssText =
          "position:relative;width:100vw;height:100vh;max-width:none;max-height:none;border:none;background:#012456;color:#ffffff;padding:0;margin:0;overflow:hidden;";
      }

      if (titleEl) titleEl.textContent = "";
      if (descEl) descEl.textContent = "";

      const activeErr =
        window.Enemies && window.Enemies.activeError ? window.Enemies.activeError : null;

      const state = {
        timeLeft: activeErr && typeof activeErr.remaining === "number" ? Math.max(2.5, activeErr.remaining) : 8.5,
        scanned: false,
        patched: false,
        done: false,
        lines: [
          "Windows PowerShell // ASYNC BSOD INTERCEPT",
          activeErr ? `FAULT: ${activeErr.title}` : "FAULT: KERNEL_TELEMETRY_TRAP",
          "Fast loop: scan -> patch -> reboot",
          "",
        ],
      };

      container.style.cssText = `position:relative;width:100%;height:100%;background:#012456;font-family:${monoFont};`;

      container.innerHTML = `
        <canvas id="ps-bsod-canvas" width="480" height="270"
          style="width:100%;height:100%;display:block;image-rendering:pixelated;image-rendering:crisp-edges;background:#012456;"></canvas>
        <input id="ps-bsod-input" type="text" autocomplete="off" spellcheck="false"
          style="position:fixed;left:-9999px;top:-9999px;opacity:0;" />
      `;

      const canvas = container.querySelector("#ps-bsod-canvas");
      const ctx = canvas.getContext("2d");
      const inputEl = container.querySelector("#ps-bsod-input");

      const playSnd = (name) => {
        if (audio && typeof audio.play === "function") {
          try {
            audio.play(name);
          } catch (_) {}
        }
      };

      const pushLine = (txt) => {
        for (const p of String(txt).split("\n")) {
          state.lines.push(p);
        }
        if (state.lines.length > 60) {
          state.lines.splice(0, state.lines.length - 60);
        }
      };

      const failQuest = () => {
        if (state.done) return;
        state.done = true;
        finish(false);
      };

      const passQuest = () => {
        if (state.done) return;
        state.done = true;
        if (window.Enemies) {
          window.Enemies.activeError = null;
          if (Array.isArray(window.Enemies.list)) {
            const boss = window.Enemies.list.find((e) => e && (e.isBoss || e.type === "bill_giant") && e.hp > 0);
            if (boss && typeof window.Enemies.applyDamage === "function") {
              window.Enemies.applyDamage(boss, 55, (m) => window.HUD && window.HUD.setMessage(m, 1.8));
            }
          }
        }
        finish(true);
      };

      const execCmd = (raw) => {
        if (state.done) return;
        const trimmed = raw.trim();
        pushLine(`PS C:\\SYS32> ${raw}`);
        if (!trimmed) return;

        const verb = trimmed.split(/\s+/)[0].toLowerCase();

        if (verb === "scan") {
          playSnd("pickup");
          state.scanned = true;
          pushLine("Hook 0xDEAD found. Run: patch");
          return;
        }

        if (verb === "patch") {
          if (!state.scanned) {
            pushLine("Run: scan");
            return;
          }
          playSnd("pickup");
          state.patched = true;
          pushLine("Fault neutralized. Run: reboot");
          return;
        }

        if (verb === "reboot") {
          if (!state.patched) {
            pushLine("Run: scan then patch");
            return;
          }
          playSnd("tux_split");
          pushLine("Recovering kernel context...");
          schedule(passQuest, 220);
          return;
        }

        if (verb === "exit" || verb === "quit") {
          failQuest();
          return;
        }

        pushLine("Use: scan | patch | reboot");
      };

      let lastTick = performance.now();
      this._intervalId = setInterval(() => {
        if (state.done) return;
        const now = performance.now();
        const dt = Math.min(0.25, (now - lastTick) / 1000);
        lastTick = now;
        state.timeLeft = Math.max(0, state.timeLeft - dt);
        if (state.timeLeft <= 0) {
          failQuest();
        }
      }, 60);

      const renderFrame = (nowMs) => {
        if (!ctx) return;
        const w = canvas.width;
        const h = canvas.height;

        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = "#012456";
        ctx.fillRect(0, 0, w, h);

        // Піксельна рамка та таймер у правому верхньому куті
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(6, 6, w - 12, 1);
        ctx.fillRect(6, h - 7, w - 12, 1);
        ctx.fillRect(6, 6, 1, h - 12);
        ctx.fillRect(w - 7, 6, 1, h - 12);

        ctx.font = `700 10px ${monoFont}`;
        ctx.textBaseline = "top";
        ctx.fillStyle = state.timeLeft <= 2.0 ? "#ff6b6b" : "#ffe66d";
        ctx.fillText(`TIME LEFT: ${state.timeLeft.toFixed(1)}s`, w - 135, 14);

        const lineH = 13;
        const maxVisible = Math.floor((h - 46) / lineH);
        const startIdx = Math.max(0, state.lines.length - maxVisible);
        let y = 14;
        ctx.fillStyle = "#ffffff";
        for (let i = startIdx; i < state.lines.length; i++) {
          ctx.fillText(state.lines[i], 14, y);
          y += lineH;
        }

        const promptY = h - 24;
        const promptText = `PS C:\\SYS32> ${inputEl ? inputEl.value : ""}`;
        ctx.fillText(promptText, 14, promptY);

        const cx = 14 + Math.round(ctx.measureText(promptText).width) + 2;
        if (Math.floor(nowMs / 400) % 2 === 0) {
          ctx.fillRect(cx, promptY, 6, 10);
        }

        this._rafId = requestAnimationFrame(renderFrame);
      };
      this._rafId = requestAnimationFrame(renderFrame);

      const focusInput = () => {
        if (inputEl) {
          try {
            inputEl.focus({ preventScroll: true });
          } catch (_) {
            inputEl.focus();
          }
        }
      };

      schedule(focusInput, 0);
      canvas.addEventListener("click", focusInput);

      if (inputEl) {
        inputEl.addEventListener("keydown", (e) => {
          e.stopPropagation();
          if (e.code === "Enter") {
            const val = inputEl.value;
            inputEl.value = "";
            execCmd(val);
          }
        });
      }

      this._onKeyDown = (e) => {
        if (e.code === "Escape") {
          e.preventDefault();
          failQuest();
          return;
        }
        if (document.activeElement !== inputEl && e.key && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          focusInput();
        }
      };
      window.addEventListener("keydown", this._onKeyDown);
    },

    unmount() {
      if (this._rafId !== null) {
        cancelAnimationFrame(this._rafId);
        this._rafId = null;
      }
      if (this._intervalId !== null) {
        clearInterval(this._intervalId);
        this._intervalId = null;
      }
      for (const id of this._timers) {
        clearTimeout(id);
      }
      this._timers = [];

      const modalEl = document.getElementById("quest-modal");
      const boxEl = document.getElementById("quest-box");
      if (modalEl) modalEl.setAttribute("style", this._prevModalStyle);
      if (boxEl) boxEl.setAttribute("style", this._prevBoxStyle);
      if (this._onKeyDown) {
        window.removeEventListener("keydown", this._onKeyDown);
        this._onKeyDown = null;
      }
    },
  });
})();