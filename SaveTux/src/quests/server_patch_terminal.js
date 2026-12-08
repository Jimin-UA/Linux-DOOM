(function () {
  window.registerQuestScene("server_patch_terminal", {
    _onKeyDown: null,
    _rafId: null,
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

      const monoFont =
        '"Liberation Mono", "DejaVu Sans Mono", "Cascadia Mono", Consolas, monospace';

      const modalEl = document.getElementById("quest-modal");
      const boxEl = document.getElementById("quest-box");

      if (modalEl) {
        this._prevModalStyle = modalEl.getAttribute("style") || "";
        modalEl.style.cssText =
          "position:fixed;inset:0;width:100vw;height:100vh;z-index:40;display:flex;align-items:stretch;justify-content:stretch;background:#000000;padding:0;margin:0;";
      }

      if (boxEl) {
        this._prevBoxStyle = boxEl.getAttribute("style") || "";
        boxEl.style.cssText =
          "position:relative;width:100vw;height:100vh;max-width:none;max-height:none;border:none;background:#000000;color:#ffffff;padding:0;margin:0;overflow:hidden;";
      }

      if (titleEl) titleEl.textContent = "";
      if (descEl) descEl.textContent = "";

      const billSprite = new Image();
      billSprite.src = "textures/bill.png";

      const state = {
        scanned: false,
        patched: false,
        showFastfetch: false,
        history: [],
        histIdx: -1,
        lines: [
          "MS-DOS Version 6.22 (C)Copyright Microsoft Corp 1981-1994.",
          "SERVER NODE: REDMOND-SRV-04 [RESCUE LINK]",
          "Type HELP for commands. Try FASTFETCH for hardware specs.",
          "",
        ],
      };

      container.style.cssText = `position:relative;width:100%;height:100%;background:#000000;font-family:${monoFont};`;

      container.innerHTML = `
        <canvas id="dos-pixel-canvas" width="480" height="270"
          style="width:100%;height:100%;display:block;image-rendering:pixelated;image-rendering:crisp-edges;background:#000000;"></canvas>
        <input id="dos-hidden-input" type="text" autocomplete="off" spellcheck="false"
          style="position:fixed;left:-9999px;top:-9999px;opacity:0;" />
      `;

      const canvas = container.querySelector("#dos-pixel-canvas");
      const ctx = canvas.getContext("2d");
      const inputEl = container.querySelector("#dos-hidden-input");

      const playSnd = (name) => {
        if (audio && typeof audio.play === "function") {
          try {
            audio.play(name);
          } catch (_) {}
        }
      };

      const pushLine = (txt) => {
        const parts = String(txt).split("\n");
        for (const p of parts) {
          state.lines.push(p);
        }
        if (state.lines.length > 120) {
          state.lines.splice(0, state.lines.length - 120);
        }
      };

      const execCmd = (raw) => {
        const cmdLine = raw.trim();
        pushLine(`C:\\SRV>${raw}`);
        if (!cmdLine) return;

        state.history.push(cmdLine);
        state.histIdx = state.history.length;

        const low = cmdLine.toLowerCase();
        const verb = low.split(/\s+/)[0];

        if (verb === "help" || verb === "?") {
          pushLine("HELP      SCAN      PATCH     REBOOT");
          pushLine("DIR       VER       MEM       FASTFETCH");
          pushLine("CLS       EXIT");
          return;
        }

        if (verb === "cls") {
          state.lines = ["C:\\SRV>"];
          state.showFastfetch = false;
          return;
        }

        if (verb === "ver") {
          pushLine("MS-DOS [Version 6.22.1994]");
          return;
        }

        if (verb === "mem") {
          pushLine("655360 bytes total conventional memory");
          pushLine("Sam Altman RAM: 64 GB HYPE-SDRAM (98% allocated to swap)");
          return;
        }

        if (verb === "dir") {
          pushLine(" Volume in drive C is MS_SERVER");
          pushLine(" Directory of C:\\SRV");
          pushLine("TELEMETR EXE     4194304  01-01-95  12:00a");
          pushLine("LINUXKRN IMG     2097152  01-01-95  12:00a");
          pushLine("CLIPPY   COM       65536  01-01-95  12:00a");
          return;
        }

        if (verb === "fastfetch" || verb === "neofetch") {
          playSnd("pickup");
          state.showFastfetch = true;
          pushLine("BILL@MS-DOS-6.22");
          pushLine("CPU: Intel Pentium 133 MHz (Turbo LED: ON)");
          pushLine("RAM: Sam Altman (128 TB borrowed, 0 MB free)");
          pushLine("OS : Windows Server 95/2026 (99% updates)");
          pushLine("BTW: I use Arch / Linux kernel ready");
          pushLine("MSG: Clippy asks if you want to cancel");
          return;
        }

        if (verb === "scan") {
          playSnd("pickup");
          state.scanned = true;
          pushLine("Scanning IRQ / DMA / COM1...");
          pushLine("Found unlocked debug hook at 0x03F8.");
          pushLine("Run PATCH to load Linux rescue image.");
          return;
        }

        if (verb === "patch") {
          if (!state.scanned) {
            pushLine("Run SCAN first.");
            return;
          }
          playSnd("pickup");
          state.patched = true;
          pushLine("Writing LINUXKRN.IMG to 0x03F8...");
          pushLine("Telemetry daemon halted. Run REBOOT.");
          return;
        }

        if (verb === "reboot") {
          if (!state.patched) {
            pushLine("Patch not applied. Run SCAN then PATCH.");
            return;
          }
          playSnd("pickup");
          pushLine("Warm rebooting into Linux rescue kernel...");
          schedule(() => finish(true), 650);
          return;
        }

        if (verb === "exit" || verb === "quit") {
          finish(false);
          return;
        }

        if (verb === "sudo") {
          pushLine("Bad command or file name (try PATCH or REBOOT)");
          return;
        }

        pushLine("Bad command or file name");
      };

      const renderFrame = (nowMs) => {
        if (!ctx) return;
        const w = canvas.width;
        const h = canvas.height;

        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, w, h);

        // Піксельна рамка в стилі старого консольного екрана
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(6, 6, w - 12, 1);
        ctx.fillRect(6, h - 7, w - 12, 1);
        ctx.fillRect(6, 6, 1, h - 12);
        ctx.fillRect(w - 7, 6, 1, h - 12);

        const fontSize = 10;
        const lineH = 13;
        ctx.font = `${fontSize}px ${monoFont}`;
        ctx.textBaseline = "top";
        ctx.fillStyle = "#ffffff";

        const maxVisibleLines = Math.floor((h - 44) / lineH);
        const startIdx = Math.max(0, state.lines.length - maxVisibleLines);
        let y = 14;

        for (let i = startIdx; i < state.lines.length; i++) {
          ctx.fillText(state.lines[i], 14, y);
          y += lineH;
        }

        // Спрайт Білла в правому верхньому куті піксельного екрана після fastfetch
        if (state.showFastfetch) {
          const boxSize = 56;
          const bx = w - boxSize - 16;
          const by = 14;
          ctx.fillStyle = "#000000";
          ctx.fillRect(bx - 1, by - 1, boxSize + 2, boxSize + 2);
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1;
          ctx.strokeRect(bx - 0.5, by - 0.5, boxSize + 1, boxSize + 1);

          if (billSprite.complete && billSprite.naturalWidth > 0) {
            ctx.drawImage(billSprite, bx, by, boxSize, boxSize);
          }
        }

        // Нижній рядок вводу з миготливим блоком-курсором
        const promptY = h - 24;
        const typed = inputEl ? inputEl.value : "";
        const promptText = `C:\\SRV>${typed}`;
        ctx.fillStyle = "#ffffff";
        ctx.fillText(promptText, 14, promptY);

        const cursorX = 14 + Math.round(ctx.measureText(promptText).width) + 1;
        if (Math.floor(nowMs / 450) % 2 === 0) {
          ctx.fillRect(cursorX, promptY, 6, 10);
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
            return;
          }

          if (e.code === "ArrowUp") {
            e.preventDefault();
            if (state.history.length > 0) {
              state.histIdx = Math.max(0, state.histIdx - 1);
              inputEl.value = state.history[state.histIdx] || "";
            }
            return;
          }

          if (e.code === "ArrowDown") {
            e.preventDefault();
            if (state.history.length > 0) {
              state.histIdx = Math.min(state.history.length, state.histIdx + 1);
              inputEl.value = state.history[state.histIdx] || "";
            }
          }
        });
      }

      this._onKeyDown = (e) => {
        if (e.code === "Escape") {
          e.preventDefault();
          finish(false);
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
      for (const id of this._timers) {
        clearTimeout(id);
      }
      this._timers = [];

      const modalEl = document.getElementById("quest-modal");
      const boxEl = document.getElementById("quest-box");

      if (modalEl) {
        modalEl.setAttribute("style", this._prevModalStyle);
      }
      if (boxEl) {
        boxEl.setAttribute("style", this._prevBoxStyle);
      }
      if (this._onKeyDown) {
        window.removeEventListener("keydown", this._onKeyDown);
        this._onKeyDown = null;
      }
    },
  });
})();