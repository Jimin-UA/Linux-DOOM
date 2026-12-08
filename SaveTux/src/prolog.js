(function () {
  const PW = 320;
  const PH = 200;

  function loadImg(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.src = src;
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
    });
  }

  function wrapLines(ctx, text, maxWidth) {
    const paragraphs = String(text || "").split("\n");
    const lines = [];
    for (const p of paragraphs) {
      const words = p.split(/\s+/).filter(Boolean);
      if (words.length === 0) {
        lines.push("");
        continue;
      }
      let cur = words[0];
      for (let i = 1; i < words.length; i++) {
        const test = cur + " " + words[i];
        if (ctx.measureText(test).width <= maxWidth) {
          cur = test;
        } else {
          lines.push(cur);
          cur = words[i];
        }
      }
      lines.push(cur);
    }
    return lines;
  }

  window.PrologScene = {
    isOpen: false,

    async play(mapId, mapObj) {
      const screenEl = document.getElementById("prolog-screen");
      const bgEl = document.getElementById("prolog-bg");
      const portraitEl = document.getElementById("prolog-portrait");
      const titleEl = document.getElementById("prolog-title");
      const loreEl = document.getElementById("prolog-lore");
      const meltCanvas = document.getElementById("prolog-melt-canvas");
      const mainCanvas = document.getElementById("screen");

      // Ховаємо HTML-шари прологу, рендеримо піксельно в 320x200 на meltCanvas
      if (bgEl) bgEl.style.display = "none";
      if (portraitEl) portraitEl.style.display = "none";
      if (titleEl) titleEl.style.display = "none";
      if (loreEl) loreEl.style.display = "none";
      const skipEl = document.getElementById("prolog-skip");
      if (skipEl) skipEl.style.display = "none";

      let data = {
        title: mapObj && mapObj.name ? mapObj.name : String(mapId || "MAP").toUpperCase(),
        portrait: "textures/thinkpad.png",
        bgTexture: "textures/07_server_rack.png",
        tileSize: 32,
        lore: "LINUX KERNEL BREACH DETECTED.\nCLEAR THE SECTOR AND INFILTRATE.",
      };

      try {
        const res = await fetch(`prolog/${mapId}.json`);
        if (res.ok) {
          const json = await res.json();
          data = Object.assign(data, json);
        }
      } catch (_) {}

      const [bgImg, portImg] = await Promise.all([
        loadImg(data.bgTexture),
        loadImg(data.portrait),
      ]);

      meltCanvas.width = PW;
      meltCanvas.height = PH;
      meltCanvas.style.imageRendering = "pixelated";
      meltCanvas.classList.add("melting");
      screenEl.classList.add("active");
      this.isOpen = true;

      const pctx = meltCanvas.getContext("2d");
      pctx.imageSmoothingEnabled = false;

      const drawFrame = () => {
        pctx.fillStyle = "#080b10";
        pctx.fillRect(0, 0, PW, PH);

        // Тайлений фон у низькій роздільності (пікселі чіткі)
        const ts = Math.max(16, Math.min(64, Number(data.tileSize) || 32));
        if (bgImg && bgImg.naturalWidth > 0) {
          pctx.save();
          pctx.globalAlpha = 0.35;
          for (let y = 0; y < PH; y += ts) {
            for (let x = 0; x < PW; x += ts) {
              pctx.drawImage(bgImg, x, y, ts, ts);
            }
          }
          pctx.restore();
        }

        // Рамка та картинка в лівому куті
        const boxX = 10;
        const boxY = 14;
        const boxS = 54;
        pctx.fillStyle = "#0d131c";
        pctx.fillRect(boxX, boxY, boxS, boxS);
        pctx.strokeStyle = "#7ee787";
        pctx.lineWidth = 1;
        pctx.strokeRect(boxX + 0.5, boxY + 0.5, boxS - 1, boxS - 1);

        if (portImg && portImg.naturalWidth > 0) {
          pctx.drawImage(portImg, boxX + 3, boxY + 3, boxS - 6, boxS - 6);
        }

        // Текстова панель праворуч у піксельній сітці
        const tx0 = 72;
        const ty0 = 14;
        const tw = PW - tx0 - 10;
        const th = 156;
        pctx.fillStyle = "rgba(8, 12, 18, 0.86)";
        pctx.fillRect(tx0, ty0, tw, th);
        pctx.strokeStyle = "#58a6ff";
        pctx.strokeRect(tx0 + 0.5, ty0 + 0.5, tw - 1, th - 1);

        pctx.fillStyle = "#7ee787";
        pctx.font = "bold 8px 'MichromaCustom', monospace";
        pctx.textBaseline = "top";
        pctx.fillText(String(data.title || "").slice(0, 34), tx0 + 6, ty0 + 6);

        pctx.fillStyle = "#e6ecf2";
        pctx.font = "7px 'MichromaCustom', monospace";
        const lines = wrapLines(pctx, data.lore, tw - 12);
        let ly = ty0 + 20;
        for (const line of lines) {
          if (ly > ty0 + th - 22) break;
          pctx.fillText(line, tx0 + 6, ly);
          ly += 10;
        }

        pctx.fillStyle = "#9aa7b2";
        pctx.font = "6px 'MichromaCustom', monospace";
        pctx.fillText("[SPACE / ENTER / CLICK]", tx0 + 6, ty0 + th - 11);
      };

      drawFrame();

      await new Promise((resolve) => {
        let done = false;

        const startRainMelt = () => {
          if (done) return;
          done = true;
          window.removeEventListener("keydown", onKey);
          meltCanvas.removeEventListener("click", startRainMelt);

          // Знімаємо знімок прологу (320x200) і тягнемо колонки вниз поверх рендеру карти
          const snapCanvas = document.createElement("canvas");
          snapCanvas.width = PW;
          snapCanvas.height = PH;
          const sctx = snapCanvas.getContext("2d");
          sctx.imageSmoothingEnabled = false;
          sctx.drawImage(meltCanvas, 0, 0);

          const colY = new Float32Array(PW);
          const colSpeed = new Float32Array(PW);
          for (let x = 0; x < PW; x++) {
            colY[x] = 0;
            colSpeed[x] = 1.4 + Math.random() * 3.2;
          }

          if (mainCanvas) {
            const mctx = mainCanvas.getContext("2d");
            mctx.imageSmoothingEnabled = false;
            mctx.drawImage(snapCanvas, 0, 0);
          }

          const meltStep = () => {
            try {
              pctx.clearRect(0, 0, PW, PH);
              let completed = 0;

              for (let x = 0; x < PW; x++) {
                const drop = Math.floor(colY[x]);
                if (drop >= PH) {
                  completed++;
                  continue;
                }
                colY[x] += colSpeed[x];
                const remH = PH - drop;
                if (remH > 0) {
                  pctx.drawImage(snapCanvas, x, 0, 1, remH, x, drop, 1, remH);
                }
              }

              if (completed < PW) {
                requestAnimationFrame(meltStep);
                return;
              }
            } finally {
              if (meltCanvas) {
                pctx.clearRect(0, 0, PW, PH);
                meltCanvas.classList.remove("melting");
              }
              if (screenEl) {
                screenEl.classList.remove("active");
              }
              this.isOpen = false;
              resolve();
            }
          };

          requestAnimationFrame(meltStep);
        };

        const onKey = (e) => {
          if (e.code === "Space" || e.code === "Enter" || e.code === "Escape") {
            e.preventDefault();
            startRainMelt();
          }
        };

        window.addEventListener("keydown", onKey);
        meltCanvas.addEventListener("click", startRainMelt);
      });
    },
  };
})();