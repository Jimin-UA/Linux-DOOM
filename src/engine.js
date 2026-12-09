(function () {
  const WIDTH = 320;
  const HEIGHT = 200;
  const VIEW_H = 172;
  const TEX_SIZE = 64;

  const canvas = document.getElementById("screen");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;

  const imgData = ctx.createImageData(WIDTH, HEIGHT);
  const buf32 = new Uint32Array(imgData.data.buffer);
  const zBuffer = new Float32Array(WIDTH);

  const overlay = document.getElementById("overlay");
  const startBtn = document.getElementById("start-btn");

  const input = {
    keys: {},
    mouseDown: false,
    mouseDeltaX: 0,
    mouseDeltaY: 0,
  };

  const textures = {};
  const weaponImgs = {
    thinkpad: new Image(),
    arch: new Image(),
    ventoy: new Image(),
    tux: new Image(),
  };
  weaponImgs.thinkpad.src = "textures/thinkpad.png";
  weaponImgs.arch.src = "textures/arch.png";
  weaponImgs.ventoy.src = "textures/ventoy.png";
  weaponImgs.tux.src = "textures/tux.png";

  let currentMapId = "map1";
  let currentMap = null;
  let isStarting = false;
  let isTransitioningMap = false;
  let lastTime = performance.now();

  function makeFallbackWall(seedTone) {
    const arr = new Uint32Array(TEX_SIZE * TEX_SIZE);
    for (let y = 0; y < TEX_SIZE; y++) {
      for (let x = 0; x < TEX_SIZE; x++) {
        const border = x === 0 || y === 0 || x === TEX_SIZE - 1 || y === TEX_SIZE - 1;
        const n = ((x * 13 + y * 29 + seedTone * 7) & 15) * 2;
        const base = 0xff383c44 + (n << 16) + (n << 8) + n;
        arr[y * TEX_SIZE + x] = border ? 0xff101216 : base;
      }
    }
    return arr;
  }

  function makeFallbackSprite(kind) {
    const arr = new Uint32Array(TEX_SIZE * TEX_SIZE);
    for (let y = 0; y < TEX_SIZE; y++) {
      for (let x = 0; x < TEX_SIZE; x++) {
        const dx = x - 32;
        const dy = y - 32;
        const r2 = dx * dx + dy * dy;
        let col = 0x00000000;
        if (kind === "bill" || kind === "tpm" || kind === "ubuntu") {
          if (Math.abs(dx) < 16 && Math.abs(dy) < 20) col = 0xffcfd6dc;
          if (dy < -6 && Math.abs(dx) < 12) {
            col = kind === "ubuntu" ? 0xff2954dd : kind === "tpm" ? 0xff46a346 : 0xff98593b;
          }
          if (Math.abs(dx - 5) < 3 && Math.abs(dy + 4) < 3) col = 0xff111111;
          if (Math.abs(dx + 5) < 3 && Math.abs(dy + 4) < 3) col = 0xff111111;
        } else if (kind === "thinkpad") {
          if (Math.abs(dx) < 18 && Math.abs(dy) < 12) col = 0xff1a1d22;
          if (Math.abs(dx) < 14 && Math.abs(dy + 2) < 7) col = 0xff3c7868;
          if (Math.abs(dy - 8) < 2 && Math.abs(dx) < 3) col = 0xff2b2bd4;
        } else if (kind === "arch") {
          if (r2 < 24 * 24 && r2 > 14 * 14) col = 0xffe8a217;
          if (dx > -4 && dx < 12 && dy > -14 && dy < 14) col = 0x00000000;
        } else if (kind === "ventoy") {
          if (Math.abs(dx) < 10 && Math.abs(dy) < 20) col = 0xffd6a520;
          if (dy < -14 && Math.abs(dx) < 7) col = 0xffb8c0c8;
        }
        arr[y * TEX_SIZE + x] = col;
      }
    }
    return arr;
  }

  function loadImageTexture(key, url, fallbackArr) {
    textures[key] = fallbackArr;
    const img = new Image();
    img.src = url;
    img.onload = () => {
      const off = document.createElement("canvas");
      off.width = TEX_SIZE;
      off.height = TEX_SIZE;
      const octx = off.getContext("2d", { willReadFrequently: true });
      octx.imageSmoothingEnabled = false;
      octx.clearRect(0, 0, TEX_SIZE, TEX_SIZE);
      octx.drawImage(img, 0, 0, TEX_SIZE, TEX_SIZE);
      const data = octx.getImageData(0, 0, TEX_SIZE, TEX_SIZE).data;
      const arr = new Uint32Array(TEX_SIZE * TEX_SIZE);
      for (let i = 0; i < TEX_SIZE * TEX_SIZE; i++) {
        const idx = i * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const a = data[idx + 3];
        arr[i] = a < 20 ? 0x00000000 : (a << 24) | (b << 16) | (g << 8) | r;
      }
      textures[key] = arr;
    };
  }

  function initTextures() {
    const wallMap = {
      1: "textures/01_concrete_gray.png",
      2: "textures/02_brick_red.png",
      3: "textures/03_metal_panel.png",
      4: "textures/04_tech_wall_green.png",
      5: "textures/05_hazard_stripes.png",
      6: "textures/06_door_locked.png",
      7: "textures/07_server_rack.png",
      8: "textures/08_bsod_wall.png",
      9: "textures/09_corp_logo_wall.png",
      10: "textures/10_linux_terminal.png",
      11: "textures/11_office_carpet.png",
      12: "textures/12_floor_tiles.png",
      13: "textures/13_ceiling_lights.png",
    };

    for (const [codeStr, path] of Object.entries(wallMap)) {
      const code = Number(codeStr);
      loadImageTexture(code, path, makeFallbackWall(code));
    }

    loadImageTexture("bill", "textures/bill.png", makeFallbackSprite("bill"));
    loadImageTexture("tpm", "textures/TPM.png", makeFallbackSprite("tpm"));
    loadImageTexture("ubuntu", "textures/ubuntu.png", makeFallbackSprite("ubuntu"));
    loadImageTexture("thinkpad", "textures/thinkpad.png", makeFallbackSprite("thinkpad"));
    loadImageTexture("arch", "textures/arch.png", makeFallbackSprite("arch"));
    loadImageTexture("ventoy", "textures/ventoy.png", makeFallbackSprite("ventoy"));
    loadImageTexture("athlon", "textures/athlon.png", makeFallbackSprite("ventoy"));
    loadImageTexture("mx4", "textures/MX-4.png", makeFallbackSprite("ventoy"));
    loadImageTexture("tux", "textures/tux.png", makeFallbackSprite("ubuntu"));
  }

  function shadeColor(abgr, factor, lr = 0, lg = 0, lb = 0) {
    const a = (abgr >>> 24) & 0xff;
    if (a === 0) return 0;
    const baseR = abgr & 0xff;
    const baseG = (abgr >>> 8) & 0xff;
    const baseB = (abgr >>> 16) & 0xff;
    const r = Math.min(255, Math.max(0, Math.round(baseR * factor + (baseR * lr) / 255)));
    const g = Math.min(255, Math.max(0, Math.round(baseG * factor + (baseG * lg) / 255)));
    const b = Math.min(255, Math.max(0, Math.round(baseB * factor + (baseB * lb) / 255)));
    return (a << 24) | (b << 16) | (g << 8) | r;
  }

  function buildDynamicLights(player, weapons, explosions) {
    const lights = [];
    if (weapons && weapons.muzzleFlash > 0) {
      const k = Math.min(1, weapons.muzzleFlash * 12);
      lights.push({ x: player.x, y: player.y, r: 255 * k, g: 195 * k, b: 105 * k, radSq: 18.0 });
    }
    for (const p of (weapons && weapons.projectiles) || []) {
      const isFreeze = p.kind === "freeze";
      const isTux = p.weaponKey === "tux";
      lights.push({
        x: p.x,
        y: p.y,
        r: isFreeze ? 70 : isTux ? 90 : 255,
        g: isFreeze ? 210 : isTux ? 255 : 165,
        b: isFreeze ? 255 : isTux ? 120 : 65,
        radSq: 10.5,
      });
    }
    for (const ep of (window.Enemies && window.Enemies.enemyProjectiles) || []) {
      lights.push({ x: ep.x, y: ep.y, r: 55, g: 145, b: 255, radSq: 8.5 });
    }
    for (const ex of (explosions && explosions.items) || []) {
      const fade = Math.max(0, 1 - ex.age / ex.duration);
      const isFreeze = ex.mode === "freeze";
      lights.push({
        x: ex.x,
        y: ex.y,
        r: (isFreeze ? 90 : 255) * fade * 1.4,
        g: (isFreeze ? 225 : 145) * fade * 1.4,
        b: (isFreeze ? 255 : 50) * fade * 1.4,
        radSq: Math.pow(ex.radius * 3.4, 2),
      });
    }
    return lights;
  }

  function sampleLightsAt(lights, wx, wy, out) {
    let r = 0, g = 0, b = 0;
    for (let i = 0; i < lights.length; i++) {
      const l = lights[i];
      const dx = l.x - wx;
      const dy = l.y - wy;
      const d2 = dx * dx + dy * dy;
      if (d2 < l.radSq) {
        const att = 1 - d2 / l.radSq;
        const w = att * att;
        r += l.r * w;
        g += l.g * w;
        b += l.b * w;
      }
    }
    out[0] = r;
    out[1] = g;
    out[2] = b;
  }

  function renderWorld(map, player, enemies, weapons, explosions) {
    if (!map || !map.grid) return;

    const nowSec = performance.now() * 0.001;
    const fovScale = 0.66 + (player.fovImpulse || 0);
    const dirX = Math.cos(player.angle);
    const dirY = Math.sin(player.angle);
    const planeX = -dirY * fovScale;
    const planeY = dirX * fovScale;
    const pitchOffset = map.allowPitch ? Math.round((player.pitch || 0) * 90) : 0;
    const jumpScreenOffset = map.allowJump ? Math.round((player.z || 0) * 42) : 0;
    const halfH = Math.max(24, Math.min(VIEW_H - 24, (VIEW_H >> 1) + pitchOffset + jumpScreenOffset));
    const dynLights = buildDynamicLights(player, weapons, explosions);
    const lightAcc = [0, 0, 0];

    // 1. Спочатку текстурована підлога та стеля (на задньому плані)
    const floorTex = textures[map.floorTex || 12] || textures[12];
    const ceilTex = textures[map.ceilingTex || 13] || textures[13];
    const posZ = 0.5 * VIEW_H;
    const rayLeftX = dirX - planeX;
    const rayLeftY = dirY - planeY;
    const rayRightX = dirX + planeX;
    const rayRightY = dirY + planeY;

    for (let y = halfH + 1; y < VIEW_H; y++) {
      const p = y - halfH;
      const rowDist = posZ / Math.max(1, p);
      const fogF = Math.max(0.2, Math.min(1.0, 1.1 / (1 + rowDist * 0.14)));

      const stepXFloor = (rowDist * (rayRightX - rayLeftX)) / WIDTH;
      const stepYFloor = (rowDist * (rayRightY - rayLeftY)) / WIDTH;

      let floorX = player.x + rowDist * rayLeftX;
      let floorY = player.y + rowDist * rayLeftY;

      for (let x = 0; x < WIDTH; x++) {
        const tx = Math.floor(TEX_SIZE * (floorX - Math.floor(floorX))) & (TEX_SIZE - 1);
        const ty = Math.floor(TEX_SIZE * (floorY - Math.floor(floorY))) & (TEX_SIZE - 1);

        floorX += stepXFloor;
        floorY += stepYFloor;

        let lr = 0, lg = 0, lb = 0;
        if (dynLights.length > 0) {
          sampleLightsAt(dynLights, floorX, floorY, lightAcc);
          lr = lightAcc[0];
          lg = lightAcc[1];
          lb = lightAcc[2];
        }

        const fCol = floorTex[ty * TEX_SIZE + tx];
        buf32[y * WIDTH + x] = shadeColor(fCol, fogF, lr, lg, lb);

        const ceilY = VIEW_H - y - 1;
        if (ceilY >= 0) {
          const cCol = ceilTex[ty * TEX_SIZE + tx];
          buf32[ceilY * WIDTH + x] = shadeColor(cCol, fogF * 0.82, lr * 0.65, lg * 0.65, lb * 0.65);
        }
      }
    }

    // 2. Поверх підлоги та стелі — рейкастинг стін
    for (let x = 0; x < WIDTH; x++) {
      const cameraX = (2 * x) / WIDTH - 1;
      const rayDirX = dirX + planeX * cameraX;
      const rayDirY = dirY + planeY * cameraX;

      let mapX = Math.floor(player.x);
      let mapY = Math.floor(player.y);

      const deltaDistX = Math.abs(rayDirX) < 1e-6 ? 1e30 : Math.abs(1 / rayDirX);
      const deltaDistY = Math.abs(rayDirY) < 1e-6 ? 1e30 : Math.abs(1 / rayDirY);

      let stepX, sideDistX;
      if (rayDirX < 0) {
        stepX = -1;
        sideDistX = (player.x - mapX) * deltaDistX;
      } else {
        stepX = 1;
        sideDistX = (mapX + 1.0 - player.x) * deltaDistX;
      }

      let stepY, sideDistY;
      if (rayDirY < 0) {
        stepY = -1;
        sideDistY = (player.y - mapY) * deltaDistY;
      } else {
        stepY = 1;
        sideDistY = (mapY + 1.0 - player.y) * deltaDistY;
      }

      let hit = 0;
      let side = 0;
      let doorShift = 0;
      while (hit === 0) {
        if (sideDistX < sideDistY) {
          sideDistX += deltaDistX;
          mapX += stepX;
          side = 0;
        } else {
          sideDistY += deltaDistY;
          mapY += stepY;
          side = 1;
        }
        if (
          mapY < 0 ||
          mapY >= map.grid.length ||
          mapX < 0 ||
          mapX >= map.grid[0].length
        ) {
          hit = 1;
          break;
        }
        const cell = map.grid[mapY][mapX];
        if (cell === 6) {
          const openAmt = (map.doorStates && map.doorStates[`${mapX},${mapY}`]) || 0;
          if (openAmt >= 0.98) {
            continue;
          }
          const testDist =
            side === 0
              ? (mapX - player.x + (1 - stepX) / 2) / (Math.abs(rayDirX) < 1e-6 ? 1e-6 : rayDirX)
              : (mapY - player.y + (1 - stepY) / 2) / (Math.abs(rayDirY) < 1e-6 ? 1e-6 : rayDirY);
          let wx = side === 0 ? player.y + testDist * rayDirY : player.x + testDist * rayDirX;
          wx -= Math.floor(wx);
          const halfGap = openAmt * 0.5;
          if (wx > 0.5 - halfGap && wx < 0.5 + halfGap) {
            continue; // Промінь проходить у щілину між розсунутими стулками
          }
          doorShift = wx < 0.5 ? halfGap : -halfGap;
        }
        hit = cell;
      }

      const perpWallDist = Math.max(
        0.1,
        side === 0
          ? (mapX - player.x + (1 - stepX) / 2) / (Math.abs(rayDirX) < 1e-6 ? 1e-6 : rayDirX)
          : (mapY - player.y + (1 - stepY) / 2) / (Math.abs(rayDirY) < 1e-6 ? 1e-6 : rayDirY)
      );
      zBuffer[x] = perpWallDist;

      const lineHeight = Math.floor(VIEW_H / perpWallDist);
      let drawStart = Math.floor(-lineHeight / 2 + halfH);
      let drawEnd = Math.floor(lineHeight / 2 + halfH);
      if (drawStart < 0) drawStart = 0;
      if (drawEnd >= VIEW_H) drawEnd = VIEW_H - 1;

      const hitWorldX = player.x + perpWallDist * rayDirX;
      const hitWorldY = player.y + perpWallDist * rayDirY;
      let wallX = side === 0 ? hitWorldY : hitWorldX;
      wallX -= Math.floor(wallX);
      if (hit === 6) {
        wallX = Math.max(0, Math.min(0.999, wallX + doorShift));
      }

      let texX = Math.floor(wallX * TEX_SIZE);
      if (hit !== 6 && ((side === 0 && rayDirX > 0) || (side === 1 && rayDirY < 0))) {
        texX = TEX_SIZE - texX - 1;
      }

      const wallTex = textures[hit] || textures[1];
      let pulseBoost = 1.0;
      if (hit === 7) {
        // Серверні стійки: пульсація діодів
        pulseBoost = 0.88 + 0.18 * Math.sin(nowSec * 7.5 + mapX * 1.7 + mapY * 2.3);
      } else if (hit === 8) {
        // BSOD-стіна: тривожне мерехтіння
        pulseBoost = 0.85 + 0.22 * Math.sin(nowSec * 12.0 + mapX);
      } else if (hit === 10) {
        // Linux-термінал: м'яке світіння екрана без зсуву текстури
        pulseBoost = 0.94 + 0.08 * Math.sin(nowSec * 4.5 + mapX + mapY);
      }

      let wlr = 0, wlg = 0, wlb = 0;
      if (dynLights.length > 0) {
        sampleLightsAt(dynLights, hitWorldX, hitWorldY, lightAcc);
        wlr = lightAcc[0];
        wlg = lightAcc[1];
        wlb = lightAcc[2];
      }

      const fog =
        Math.max(0.22, Math.min(1.0, 1.15 / (1 + perpWallDist * 0.12))) *
        (side === 1 ? 0.75 : 1.0) *
        pulseBoost;
      const step = TEX_SIZE / Math.max(1, lineHeight);
      let texPos = (drawStart - halfH + lineHeight / 2) * step;

      for (let y = drawStart; y <= drawEnd; y++) {
        const texY = Math.floor(texPos) & (TEX_SIZE - 1);
        texPos += step;
        buf32[y * WIDTH + x] = shadeColor(wallTex[texY * TEX_SIZE + texX], fog, wlr, wlg, wlb);
      }
    }

    // 3. Спрайти: підбирані предмети, вороги, снаряди, вибухи
    const sprites = [];
    for (const pt of (window.BsodParticles && window.BsodParticles.items) || []) {
      sprites.push({
        x: pt.x,
        y: pt.y,
        scale: pt.size,
        tex: textures[8] || textures.bill,
        redFlash: false,
        frozenTint: pt.isBsodShard,
      });
    }
    const defeatMarker = map.bossDefeatedPoint;
    if (defeatMarker && !defeatMarker.triggered) {
      const pulse = 0.55 + Math.sin(performance.now() * 0.008) * 0.14;
      sprites.push({
        x: defeatMarker.x,
        y: defeatMarker.y,
        scale: pulse,
        tex: textures.arch || textures[8] || textures.bill,
        redFlash: false,
        frozenTint: true,
      });
    }
    for (const item of map.pickups || []) {
  if (item.collected) continue;
  const isVentoy = item.type === "ventoy_ammo";
  const isMx4 = item.type === "medkit_mx4";
  sprites.push({
    x: item.x,
    y: item.y,
    scale: isMx4 ? 0.56 : isVentoy ? 0.5 : 0.55,
    tex: isMx4 ? textures.mx4 : isVentoy ? textures.ventoy : textures.arch,
    redFlash: false,
    frozenTint: false,
  });
}

    for (const e of enemies || []) {
      if (e.hp <= 0) continue;
      const isGiant = Boolean(e.isGiant) || e.type === "bill_giant";
      sprites.push({
        x: e.x,
        y: e.y,
        scale: isGiant ? 2.25 : e.type === "bill" ? 1.05 : 0.92,
        tex: textures[e.textureKey] || textures.bill,
        redFlash: e.hitFlash > 0,
        frozenTint: e.freezeTimer > 0,
      });
    }

    for (const ex of (explosions && explosions.items) || []) {
      const progress = ex.age / ex.duration;
      sprites.push({
        x: ex.x,
        y: ex.y,
        scale: ex.radius * (0.5 + progress * 1.1),
        explosionAlpha: 1 - progress,
        explosionMode: ex.mode,
      });
    }
    for (const b of map.barrels || []) {
  if (b.exploded) continue;
  sprites.push({
    x: b.x,
    y: b.y,
    scale: 0.68,
    tex: textures.athlon,
    redFlash: b.heatFlash > 0,
    frozenTint: false,
  });
}

for (const ep of (window.Enemies && window.Enemies.enemyProjectiles) || []) {
  sprites.push({
    x: ep.x,
    y: ep.y,
    scale: 0.38,
    tex: textures[8] || textures[1], // синій BSOD-пакет Білла
    redFlash: false,
    frozenTint: true,
  });
}
    for (const p of (weapons && weapons.projectiles) || []) {
    sprites.push({
      x: p.x,
      y: p.y,
      scale: p.scale || 0.48,
      tex: textures[p.textureKey] || textures.thinkpad,
      redFlash: false,
      frozenTint: p.kind === "freeze",
    });
  }
    const invDet = 1.0 / (planeX * dirY - dirX * planeY);
    sprites.sort(
      (a, b) =>
        (b.x - player.x) ** 2 +
        (b.y - player.y) ** 2 -
        ((a.x - player.x) ** 2 + (a.y - player.y) ** 2)
    );

    for (const sp of sprites) {
      const sx = sp.x - player.x;
      const sy = sp.y - player.y;

      const tx = invDet * (dirY * sx - dirX * sy);
      const ty = invDet * (-planeY * sx + planeX * sy);
      if (ty <= 0.15) continue;

      const screenX = Math.floor((WIDTH / 2) * (1 + tx / ty));
      const sprH = Math.abs(Math.floor((VIEW_H / ty) * sp.scale));
      const sprW = sprH;

      let drawStartY = Math.floor(-sprH / 2 + halfH);
      let drawEndY = Math.floor(sprH / 2 + halfH);
      let drawStartX = Math.floor(-sprW / 2 + screenX);
      let drawEndX = Math.floor(sprW / 2 + screenX);

      if (drawStartY < 0) drawStartY = 0;
      if (drawEndY >= VIEW_H) drawEndY = VIEW_H - 1;
      if (drawStartX < 0) drawStartX = 0;
      if (drawEndX >= WIDTH) drawEndX = WIDTH - 1;

      const fog = Math.max(0.3, Math.min(1.0, 1.2 / (1 + ty * 0.11)));

      for (let stripe = drawStartX; stripe <= drawEndX; stripe++) {
        if (ty >= zBuffer[stripe]) continue;

        if (sp.explosionAlpha !== undefined) {
          const cx = (stripe - screenX) / Math.max(1, sprW / 2);
          for (let y = drawStartY; y <= drawEndY; y++) {
            const cy = (y - halfH) / Math.max(1, sprH / 2);
            const dist2 = cx * cx + cy * cy;
            if (dist2 <= 1.0) {
              const hot =
                sp.explosionMode === "freeze"
                  ? dist2 < 0.45
                    ? 0xffffe89e
                    : 0xffd46a2a
                  : dist2 < 0.45
                  ? 0xff40f8ff
                  : 0xff1a68ff;
              buf32[y * WIDTH + stripe] = shadeColor(hot, fog * sp.explosionAlpha);
            }
          }
          continue;
        }

        const texX = Math.floor(((stripe - (-sprW / 2 + screenX)) * TEX_SIZE) / Math.max(1, sprW));
        for (let y = drawStartY; y <= drawEndY; y++) {
          const d = y * 256 - VIEW_H * 128 + sprH * 128;
          const texY = Math.floor(((d * TEX_SIZE) / Math.max(1, sprH)) / 256) & (TEX_SIZE - 1);
          const raw = sp.tex[texY * TEX_SIZE + (texX & (TEX_SIZE - 1))];
          if (((raw >>> 24) & 0xff) < 20) continue;

          let finalCol = raw;
          if (sp.redFlash) {
            finalCol = 0xff2424ff;
          } else if (sp.frozenTint) {
            const r = Math.min(255, Math.round((raw & 0xff) * 0.45 + 60));
            const g = Math.min(255, Math.round(((raw >>> 8) & 0xff) * 0.85 + 90));
            const b = Math.min(255, Math.round(((raw >>> 16) & 0xff) * 1.15 + 110));
            finalCol = (0xff << 24) | (b << 16) | (g << 8) | r;
          }
          buf32[y * WIDTH + stripe] = shadeColor(finalCol, fog);
        }
      }
    }

    if (player.hurtFlash > 0) {
      const alpha = Math.floor(player.hurtFlash * 260);
      for (let i = 0; i < VIEW_H * WIDTH; i++) {
        const cur = buf32[i];
        const r = Math.min(255, (cur & 0xff) + alpha);
        buf32[i] =
          (0xff << 24) |
          (((cur >>> 16) & 0xff) << 16) |
          (((cur >>> 8) & 0xff) << 8) |
          r;
      }
    }

    const shakeX =
  explosions && explosions.shakeTimer > 0
    ? Math.round((Math.random() - 0.5) * 2 * explosions.shakePower)
    : 0;
const shakeY =
  explosions && explosions.shakeTimer > 0
    ? Math.round((Math.random() - 0.5) * 2 * explosions.shakePower)
    : 0;
ctx.putImageData(imgData, shakeX, shakeY);

    // 4. Активна зброя в нижньому правому куті (інерція руху/повороту + спалах пострілу)
    const spec = weapons.getCurrentSpec(player);
    const recoilOffset = Math.round(weapons.recoilAnim * 13);
    const swayX = Math.round(player.swayX || 0);
    const swayY = Math.round(player.swayY || 0);
    const wSize = 52;
    const wx = WIDTH - wSize - 18 + swayX + Math.round(weapons.recoilAnim * 3);
    const wy = VIEW_H - wSize + 6 + recoilOffset + swayY;

    if (weapons.muzzleFlash > 0) {
      const fx = wx + 10;
      const fy = wy + 6;
      const flashCol =
        spec.textureKey === "ventoy"
          ? "#76e4ec"
          : spec.textureKey === "tux"
          ? "#7ee787"
          : "#ffcc4d";
      ctx.fillStyle = flashCol;
      ctx.fillRect(fx - 8, fy - 2, 16, 4);
      ctx.fillRect(fx - 2, fy - 8, 4, 16);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(fx - 3, fy - 3, 6, 6);
    }

    const wImg = weaponImgs[spec.textureKey] || weaponImgs.thinkpad;
    if (wImg.complete && wImg.naturalWidth > 0) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(wImg, wx, wy, wSize, wSize);
    } else {
      ctx.fillStyle =
        spec.textureKey === "ventoy"
          ? "#56d4dd"
          : spec.textureKey === "arch"
          ? "#e8a217"
          : "#22262e";
      ctx.fillRect(wx, wy, wSize, 32);
    }

    // 5. Нижній HUD
    if (window.HUD && typeof window.HUD.draw === "function") {
      window.HUD.draw(
        ctx,
        WIDTH,
        HEIGHT,
        player,
        weapons,
        map,
        enemies
      );
    }
  }

  async function loadMapById(mapId, keepStats = false, skipProlog = false) {
    const mapsDict = window.MAPS || {};
    const srcMap = mapsDict[mapId] || mapsDict.map1;
    if (!srcMap) return;
    if (window.BsodParticles && typeof window.BsodParticles.reset === "function") window.BsodParticles.reset();
    currentMapId = mapId;
    currentMap = JSON.parse(JSON.stringify(srcMap));
    currentMap.doorStates = {};
    currentMap.doorTargets = {};
    window.__CURRENT_MAP = currentMap;

    const prevHp = keepStats && window.Player ? window.Player.hp : 100;
    const prevArch = keepStats && window.Player ? window.Player.archAmmo : 15;
    const prevVentoy = keepStats && window.Player ? window.Player.ventoyAmmo : 4;
    const prevWeapon = keepStats && window.Player ? window.Player.activeWeapon : "thinkpad";

    window.Player.reset(currentMap);
    if (keepStats) {
      window.Player.hp = Math.max(40, prevHp);
      window.Player.archAmmo = prevArch;
      window.Player.ventoyAmmo = prevVentoy;
      window.Player.activeWeapon = prevWeapon;
    }

    window.Weapons.reset();
    window.Explosions.reset();
    window.Enemies.loadFromMap(currentMap);
    if (window.Quests && typeof window.Quests.reset === "function") {
      window.Quests.reset(currentMap);
    }

    if (!skipProlog && window.PrologScene && typeof window.PrologScene.play === "function") {
      await window.PrologScene.play(mapId, currentMap);
    }

    if (window.GameAudio) {
      if (typeof window.GameAudio.playMapMusic === "function" && currentMap.music) {
        window.GameAudio.playMapMusic(currentMap.music);
      } else if (typeof window.GameAudio.startMusic === "function") {
        window.GameAudio.startMusic();
      }
    }
    try {
  localStorage.setItem("linux_doom_current_map", mapId);
} catch (_) {}
  }
    function silenceLevelMusic() {
    const audio = window.GameAudio;
    if (!audio) return;
    for (const fnName of ["stopMusic", "pauseMusic", "muteMusic", "stopSadMusic"]) {
      if (typeof audio[fnName] === "function") {
        try {
          audio[fnName]();
        } catch (_) {}
      }
    }
    if (typeof audio.setMusicVolume === "function") {
      try {
        audio.setMusicVolume(0);
      } catch (_) {}
    }
    if (audio.musicGain && audio.musicGain.gain) {
      try {
        audio.musicGain.gain.value = 0;
      } catch (_) {}
    }
    if (audio.bgmAudio && typeof audio.bgmAudio.pause === "function") {
      try {
        audio.bgmAudio.pause();
        audio.bgmAudio.currentTime = 0;
      } catch (_) {}
    }
    if (typeof audio.stopCreditsMusic === "function") {
      try {
        audio.stopCreditsMusic();
      } catch (_) {}
    }
  }
  function openQuakeMainMenu() {
    if (!window.MainMenu || typeof window.MainMenu.open !== "function") return;
    window.MainMenu.open({
      onStartGame: async () => {
        await startGame();
      },
      onNewGame: async () => {
        if (window.GameAudio && typeof window.GameAudio.init === "function") window.GameAudio.init();
        try {
          localStorage.setItem("linux_doom_run_start", String(performance.now()));
        } catch (_) {}
        await loadMapById("map1", false);
        if (canvas.requestPointerLock) {
          try {
            canvas.requestPointerLock();
          } catch (_) {}
        }
      },
      onOpenCredits: async () => {
        silenceLevelMusic();
        if (window.Credits && typeof window.Credits.play === "function") {
          await window.Credits.play(async () => {
            openQuakeMainMenu();
          });
        }
      },
      onOpenMinigame: async () => {
        silenceLevelMusic();
        if (window.Minigame && typeof window.Minigame.play === "function") {
          await window.Minigame.play(async () => {
            openQuakeMainMenu();
          });
        }
      },
    });
  }
  async function startGame() {
    if (isStarting) return;
    isStarting = true;
    overlay.classList.add("hidden");

    if (window.GameAudio && typeof window.GameAudio.init === "function") {
      window.GameAudio.init();
    }

    let savedMapId = "map1";
    try {
      const stored = localStorage.getItem("linux_doom_current_map");
      if (stored && window.MAPS && window.MAPS[stored]) {
        savedMapId = stored;
      }
      if (!localStorage.getItem("linux_doom_run_start")) {
        localStorage.setItem("linux_doom_run_start", String(performance.now()));
      }
    } catch (_) {}

    await loadMapById(savedMapId, false);
    isStarting = false;

    if (canvas.requestPointerLock) {
      try {
        canvas.requestPointerLock();
      } catch (_) {}
    }
  }

  window.addEventListener("keydown", (e) => {
    input.keys[e.code] = true;

    if (e.code === "KeyM" && window.GameAudio && typeof window.GameAudio.toggleMusic === "function") {
      window.GameAudio.toggleMusic();
    }

    if (e.code === "KeyR" && window.Player && window.Player.hp <= 0) {
      isStarting = false;
      isTransitioningMap = false;
      overlay.classList.add("hidden");
      if (window.GameAudio && typeof window.GameAudio.init === "function") {
        window.GameAudio.init();
      }
      loadMapById(currentMapId || "map1", false, true);
    } 
   if (
      e.code === "KeyE" &&
      currentMap &&
      overlay.classList.contains("hidden") &&
      !(window.PrologScene && window.PrologScene.isOpen) &&
      !(window.Quests && window.Quests.isActive)
    ) {
      const openedDoor =
        window.Player &&
        typeof window.Player.tryInteractDoor === "function" &&
        window.Player.tryInteractDoor(
          currentMap,
          window.Enemies && window.Enemies.list,
          (msg) => window.HUD && window.HUD.setMessage(msg, 1.5),
          (snd) => window.GameAudio && typeof window.GameAudio.play === "function" && window.GameAudio.play(snd)
        );

      if (!openedDoor && window.Quests && typeof window.Quests.tryOpen === "function") {
        window.Quests.tryOpen(currentMap, window.Player, window.GameAudio, (passed) => {
          if (window.HUD) {
            window.HUD.setMessage(passed ? "QUEST PASSED" : "QUEST FAILED", 2.0);
          }
          if (canvas.requestPointerLock) {
            try {
              canvas.requestPointerLock();
            } catch (_) {}
          }
        });
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    input.keys[e.code] = false;
  });

  window.addEventListener("blur", () => {
    input.keys = {};
    input.mouseDown = false;
  });

  canvas.addEventListener("click", () => {
    window.focus();
    if (
      overlay.classList.contains("hidden") &&
      !(window.PrologScene && window.PrologScene.isOpen) &&
      !(window.Quests && window.Quests.isActive) &&
      canvas.requestPointerLock
    ) {
      try {
        canvas.requestPointerLock();
      } catch (_) {}
    }
  });

  canvas.addEventListener("mousedown", (e) => {
    if (e.button === 0) input.mouseDown = true;
  });

  window.addEventListener("mouseup", (e) => {
    if (e.button === 0) input.mouseDown = false;
  });

  document.addEventListener("mousemove", (e) => {
    if (document.pointerLockElement === canvas) {
      input.mouseDeltaX += e.movementX || 0;
      if (currentMap && currentMap.allowPitch) {
        input.mouseDeltaY += e.movementY || 0;
      }
    }
  });

  startBtn.addEventListener("click", startGame);

  async function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
const prologOpen = Boolean(window.PrologScene && window.PrologScene.isOpen);
    const questOpen = Boolean(window.Quests && window.Quests.isActive);
    const cutsceneOpen = Boolean(window.Cutscene && window.Cutscene.isOpen);
const creditsOpen = Boolean(window.Credits && window.Credits.isOpen);
const isPlaying =
  Boolean(currentMap) &&
  !isStarting &&
  !isTransitioningMap &&
  !prologOpen &&
  !questOpen &&
  !cutsceneOpen &&
  !creditsOpen &&
  overlay.classList.contains("hidden");
    if (questOpen) {
  input.keys = {};
  input.mouseDown = false;
}
    if (isPlaying) {
      if (window.Player.hp > 0) {
        window.Player.update(
          dt,
          input,
          currentMap,
          (item, heal) => {
            if (item.type === "medkit_mx4") {
              if (window.GameAudio && typeof window.GameAudio.play === "function") {
                window.GameAudio.play("heal");
              }
              if (window.HUD) window.HUD.setMessage(`+${heal || 30} HP // MX-4 APPLIED`, 1.8);
              return;
            }
            if (window.GameAudio && typeof window.GameAudio.play === "function") {
              window.GameAudio.play("pickup");
            }
            const kindLabel = item.type === "ventoy_ammo" ? "VENTOY USB" : "ARCH AMMO";
            if (window.HUD) window.HUD.setMessage(`+${item.amount} ${kindLabel}`);
          },
          window.Enemies.list,
          async (nextMapId) => {
            if (isTransitioningMap) return;
            isTransitioningMap = true;
            input.keys = {};
            input.mouseDown = false;
            await loadMapById(nextMapId || "map2", true);
            isTransitioningMap = false;
          },
          (allDead, questOk) => {
            if (window.HUD) {
              if (!allDead) window.HUD.setMessage("CLEAR ALL ENEMIES FIRST", 1.2);
              else if (!questOk) window.HUD.setMessage("COMPLETE QUEST [E] FIRST", 1.2);
            }
          }
        );

        window.Weapons.update(
          dt,
          input,
          window.Player,
          currentMap,
          window.Enemies.list,
          window.Explosions,
          window.GameAudio,
          (msg) => window.HUD && window.HUD.setMessage(msg)
        );

        window.Enemies.update(dt, currentMap, window.Player, (msg) =>
          window.HUD && window.HUD.setMessage(msg)
        );

        if (window.Quests && typeof window.Quests.update === "function") {
          window.Quests.update(currentMap, window.Player, window.Enemies.list, (msg) =>
            window.HUD && window.HUD.setMessage(msg, 2.0)
          );
        }

        window.Explosions.update(dt, currentMap);
      } else {
        silenceLevelMusic();
      }

      if (window.HUD && typeof window.HUD.update === "function") {
        window.HUD.update(dt);
      }
      if (window.BsodParticles && typeof window.BsodParticles.update === "function") {
  window.BsodParticles.update(dt, currentMap);
}

const defeatPt = currentMap && currentMap.bossDefeatedPoint;
if (defeatPt && !defeatPt.triggered && window.Player) {
  const distToBoss = Math.hypot(window.Player.x - defeatPt.x, window.Player.y - defeatPt.y);

  if (distToBoss < 2.6 && window.HUD && typeof window.HUD.setMessage === "function") {
    window.HUD.setMessage("BOSS REMAINS — STEP ON MARKER", 0.35);
  }

  if (distToBoss < 1.45) {
    defeatPt.triggered = true;
    input.keys = {};
    input.mouseDown = false;
    silenceLevelMusic();

    let runSec = 0;
    try {
      const startedAt = Number(localStorage.getItem("linux_doom_run_start") || 0);
      if (startedAt > 0) {
        runSec = Math.max(1, (performance.now() - startedAt) / 1000);
      }
      localStorage.removeItem("linux_doom_run_start");
    } catch (_) {}
    window.__LAST_RUN_SEC__ = runSec;

    if (window.MainMenu) {
      if (typeof window.MainMenu.recordCompletion === "function" && runSec > 0) {
        window.MainMenu.recordCompletion(runSec);
      } else if (typeof window.MainMenu.unlockCredits === "function") {
        window.MainMenu.unlockCredits();
      }
    }

    if (window.FedoraCutscene && typeof window.FedoraCutscene.play === "function") {
      await window.FedoraCutscene.play({
        audio: window.GameAudio,
        onNextCutscene: async () => {
          if (window.Credits && typeof window.Credits.play === "function") {
            await window.Credits.play(async () => {
              openQuakeMainMenu();
            }, { runTimeSec: runSec });
          } else {
            openQuakeMainMenu();
          }
        },
      });
    } else if (window.Credits && typeof window.Credits.play === "function") {
      await window.Credits.play(async () => {
        openQuakeMainMenu();
      }, { runTimeSec: runSec });
    }
  }
} // <--- закриває if (defeatPt && !defeatPt.triggered && window.Player)

      renderWorld(
        currentMap,
        window.Player,
        window.Enemies.list,
        window.Weapons,
        window.Explosions
      );
    }

    requestAnimationFrame(loop);
  }

  let initialMapId = "map1";
  try {
    const stored = localStorage.getItem("linux_doom_current_map");
    if (stored && window.MAPS && window.MAPS[stored]) {
      initialMapId = stored;
    }
  } catch (_) {}

  initTextures();
  if (window.MAPS && window.MAPS[initialMapId]) {
    currentMapId = initialMapId;
    currentMap = JSON.parse(JSON.stringify(window.MAPS[initialMapId]));
    window.Player.reset(currentMap);
    window.__CURRENT_MAP = currentMap;  
    window.Enemies.loadFromMap(currentMap);
    renderWorld(currentMap, window.Player, window.Enemies.list, window.Weapons, window.Explosions);
  }
  openQuakeMainMenu();
  requestAnimationFrame(loop);

})();