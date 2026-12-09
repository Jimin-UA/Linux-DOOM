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

      if (window.GameAudio && typeof window.GameAudio.playPrologMusic === "function") {
        window.GameAudio.playPrologMusic(data.music || "audio/prolog_quake.wav");
      }

      const pctx = meltCanvas.getContext("2d");
      pctx.imageSmoothingEnabled = false;

      const drawFrame = () => {
        pctx.fillStyle = "#040806";
        pctx.fillRect(0, 0, PW, PH);

        // Тайлений фон + темний зелений фільтр NETRICSA
        const ts = Math.max(16, Math.min(64, Number(data.tileSize) || 32));
        if (bgImg && bgImg.naturalWidth > 0) {
          pctx.save();
          pctx.globalAlpha = 0.24;
          for (let y = 0; y < PH; y += ts) {
            for (let x = 0; x < PW; x += ts) {
              pctx.drawImage(bgImg, x, y, ts, ts);
            }
          }
          pctx.restore();
        }

        // Тактична сітка Serious Sam NETRICSA
        pctx.strokeStyle = "rgba(46, 160, 67, 0.14)";
        pctx.lineWidth = 1;
        for (let gx = 0; gx < PW; gx += 16) {
          pctx.beginPath();
          pctx.moveTo(gx + 0.5, 0);
          pctx.lineTo(gx + 0.5, PH);
          pctx.stroke();
        }
        for (let gy = 0; gy < PH; gy += 16) {
          pctx.beginPath();
          pctx.moveTo(0, gy + 0.5);
          pctx.lineTo(PW, gy + 0.5);
          pctx.stroke();
        }

        // Верхня системна плашка NETRICSA v2.6
        pctx.fillStyle = "rgba(10, 28, 16, 0.92)";
        pctx.fillRect(8, 6, PW - 16, 14);
        pctx.strokeStyle = "#3fb950";
        pctx.strokeRect(8.5, 6.5, PW - 17, 13);

        pctx.fillStyle = "#7ee787";
        pctx.font = "bold 7px 'MichromaCustom', monospace";
        pctx.textBaseline = "top";
        pctx.fillText(`NETRICSA // SECTOR: ${String(mapId || "01").toUpperCase()}`, 12, 10);
        pctx.fillStyle = "#facc15";
        pctx.fillText("TACTICAL BRIEF", PW - 78, 10);

        // Лівий блок: голографічний портрет об'єкта + телеметрія
        const boxX = 8;
        const boxY = 24;
        const boxW = 64;
        const boxH = 64;
        pctx.fillStyle = "rgba(6, 18, 11, 0.92)";
        pctx.fillRect(boxX, boxY, boxW, boxH);
        pctx.strokeStyle = "#3fb950";
        pctx.strokeRect(boxX + 0.5, boxY + 0.5, boxW - 1, boxH - 1);

        if (portImg && portImg.naturalWidth > 0) {
          pctx.drawImage(portImg, boxX + 4, boxY + 4, boxW - 8, boxH - 8);
        }

        // Сканлайни поверх портрета
        pctx.fillStyle = "rgba(0, 0, 0, 0.28)";
        for (let sy = boxY + 2; sy < boxY + boxH - 2; sy += 2) {
          pctx.fillRect(boxX + 1, sy, boxW - 2, 1);
        }

        // Міні-панель статусу під портретом
        const statY = boxY + boxH + 4;
        const statH = PH - statY - 8;
        pctx.fillStyle = "rgba(6, 18, 11, 0.9)";
        pctx.fillRect(boxX, statY, boxW, statH);
        pctx.strokeStyle = "#238636";
        pctx.strokeRect(boxX + 0.5, statY + 0.5, boxW - 1, statH - 1);

        pctx.fillStyle = "#7ee787";
        pctx.font = "6px 'MichromaCustom', monospace";
        pctx.fillText("KERNEL: OK", boxX + 4, statY + 5);
        pctx.fillStyle = "#f85149";
        pctx.fillText("THREAT: HIGH", boxX + 4, statY + 15);
        pctx.fillStyle = "#58a6ff";
        pctx.fillText("ARMOR: READY", boxX + 4, statY + 25);
        pctx.fillStyle = "#9aa7b2";
        pctx.fillText("MODE: RIP&TEAR", boxX + 4, statY + 35);

        // Права головна панель брифінгу
        const tx0 = 76;
        const ty0 = 24;
        const tw = PW - tx0 - 8;
        const th = PH - ty0 - 8;
        pctx.fillStyle = "rgba(5, 14, 9, 0.92)";
        pctx.fillRect(tx0, ty0, tw, th);
        pctx.strokeStyle = "#3fb950";
        pctx.strokeRect(tx0 + 0.5, ty0 + 0.5, tw - 1, th - 1);

        // Заголовок місії з підкресленням
        pctx.fillStyle = "#facc15";
        pctx.font = "bold 8px 'MichromaCustom', monospace";
        pctx.fillText(String(data.title || "").slice(0, 32), tx0 + 6, ty0 + 6);
        pctx.fillStyle = "#238636";
        pctx.fillRect(tx0 + 6, ty0 + 17, tw - 12, 1);

        // Текст лору
        pctx.fillStyle = "#d2f8d8";
        pctx.font = "7px 'MichromaCustom', monospace";
        const lines = wrapLines(pctx, data.lore, tw - 12);
        let ly = ty0 + 22;
        for (const line of lines) {
          if (ly > ty0 + th - 22) break;
          pctx.fillText(line, tx0 + 6, ly);
          ly += 10;
        }

        // Нижня смуга підказки
        pctx.fillStyle = "rgba(16, 42, 24, 0.95)";
        pctx.fillRect(tx0 + 2, ty0 + th - 14, tw - 4, 12);
        pctx.fillStyle = "#7ee787";
        pctx.font = "6px 'MichromaCustom', monospace";
        pctx.fillText(">> НАТИСНІТЬ [SPACE / ENTER / CLICK] ДЛЯ ДЕСАНТУ", tx0 + 6, ty0 + th - 11);
      };

      drawFrame();

      await new Promise((resolve) => {
        let done = false;

        const startRainMelt = () => {
          if (done) return;
          done = true;
          if (window.GameAudio && typeof window.GameAudio.stopPrologMusic === "function") {
            window.GameAudio.stopPrologMusic();
          }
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