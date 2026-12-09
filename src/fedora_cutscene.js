(function () {
  const THREE_CDN = "https://unpkg.com/three@0.160.0/build/three.module.js";
  const MONO_FONT = '"Liberation Mono", "DejaVu Sans Mono", "Cascadia Mono", Consolas, monospace';

  function createSadAudioEngine(externalAudio) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    let ctx = null;
    let masterGain = null;
    let musicTimer = null;
    let noteStep = 0;
    let stopped = false;

    // Повільна сумна прогресія (D minor -> Bb major -> Gm -> A7sus4)
    const chordRoots = [146.83, 116.54, 98.0, 110.0];
    const arpNotes = [
      [293.66, 349.23, 440.0, 523.25],
      [233.08, 293.66, 349.23, 440.0],
      [196.0, 233.08, 293.66, 392.0],
      [220.0, 261.63, 329.63, 440.0],
    ];

    const ensureCtx = () => {
      if (stopped || !AudioCtx) return null;
      if (!ctx) {
        try {
          ctx = new AudioCtx();
          masterGain = ctx.createGain();
          masterGain.gain.value = 0.22;
          masterGain.connect(ctx.destination);
        } catch (_) {
          return null;
        }
      }
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      return ctx;
    };

    const playSadNote = () => {
      const ac = ensureCtx();
      if (!ac || !masterGain || stopped) return;

      const now = ac.currentTime;
      const chordIdx = Math.floor(noteStep / 4) % chordRoots.length;
      const toneIdx = noteStep % 4;
      noteStep += 1;

      // Низький сумний бас/пед кожні 4 кроки
      if (toneIdx === 0) {
        const padOsc = ac.createOscillator();
        const padGain = ac.createGain();
        const filter = ac.createBiquadFilter();

        padOsc.type = "triangle";
        padOsc.frequency.setValueAtTime(chordRoots[chordIdx], now);

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(420, now);

        padGain.gain.setValueAtTime(0.001, now);
        padGain.gain.linearRampToValueAtTime(0.22, now + 0.45);
        padGain.gain.exponentialRampToValueAtTime(0.001, now + 2.35);

        padOsc.connect(filter);
        filter.connect(padGain);
        padGain.connect(masterGain);

        padOsc.start(now);
        padOsc.stop(now + 2.4);
      }

      // Меланхолійна клавішна/синт-нота
      const freq = arpNotes[chordIdx][toneIdx];
      const leadOsc = ac.createOscillator();
      const leadGain = ac.createGain();

      leadOsc.type = "sine";
      leadOsc.frequency.setValueAtTime(freq, now);

      leadGain.gain.setValueAtTime(0.001, now);
      leadGain.gain.linearRampToValueAtTime(0.11, now + 0.06);
      leadGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.95);

      leadOsc.connect(leadGain);
      leadGain.connect(masterGain);

      leadOsc.start(now);
      leadOsc.stop(now + 1.0);
    };

    const playSfx = (kind) => {
      if (externalAudio && typeof externalAudio.play === "function" && kind === "blip") {
        try {
          externalAudio.play("pickup");
        } catch (_) {}
      }
      const ac = ensureCtx();
      if (!ac || !masterGain || stopped) return;

      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();

      if (kind === "step") {
        osc.type = "square";
        osc.frequency.setValueAtTime(92, now);
        osc.frequency.exponentialRampToValueAtTime(54, now + 0.045);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(now);
        osc.stop(now + 0.055);
      } else if (kind === "voice") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.setValueAtTime(210, now + 0.04);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(now);
        osc.stop(now + 0.095);
      } else if (kind === "advance") {
        osc.type = "square";
        osc.frequency.setValueAtTime(330, now);
        osc.frequency.setValueAtTime(440, now + 0.035);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(now);
        osc.stop(now + 0.085);
      }
    };

    const startSadMusic = () => {
      ensureCtx();
      playSadNote();
      musicTimer = setInterval(playSadNote, 620);
    };

    const stopAll = () => {
      stopped = true;
      if (musicTimer !== null) {
        clearInterval(musicTimer);
        musicTimer = null;
      }
      if (masterGain && ctx) {
        try {
          masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
        } catch (_) {}
      }
      setTimeout(() => {
        if (ctx) {
          ctx.close().catch(() => {});
          ctx = null;
        }
      }, 260);
    };

    return { startSadMusic, playSfx, stopAll };
  }

  function buildCouncilMap() {
    const size = 24;
    const half = size / 2;
    const walls = [];
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        if (x === 0 || z === 0 || x === size - 1 || z === size - 1) {
          walls.push({ x: x - half + 0.5, z: z - half + 0.5 });
        }
      }
    }

    const pillars = [
      [-6.0, -6.0],
      [6.0, -6.0],
      [-6.0, 0.5],
      [6.0, 0.5],
      [-6.0, 7.0],
      [6.0, 7.0],
    ].map(([x, z]) => ({ x, z }));

    const lineup = [
      { id: "arch", label: "ARCH LINUX", role: "ROLLING VANGUARD", x: -4.0, z: -4.8 },
      { id: "debian", label: "DEBIAN", role: "ROCK SOLID CORE", x: -2.0, z: -4.8 },
      { id: "gentoo", label: "GENTOO", role: "SOURCE FORGE", x: 0.0, z: -4.8 },
      { id: "mint", label: "LINUX MINT", role: "DESKTOP SANCTUARY", x: 2.0, z: -4.8 },
      { id: "nixos", label: "NIXOS", role: "PURE DECLARATIVE", x: 4.0, z: -4.8 },
    ];

    const fedoraLineSlot = { x: 6.0, z: -4.8 };

    const dialogues = [
      {
        speakerId: "arch",
        speakerLabel: "ARCH LINUX",
        role: "ROLLING VANGUARD",
        text: "Ось і все... Битва за ядро скінчилась, але тиша після бою завжди важка.",
      },
      {
        speakerId: "debian",
        speakerLabel: "DEBIAN",
        role: "ROCK SOLID CORE",
        text: "Ми тримали лінію роками, і посилали новачків читати мануал.",
      },
      {
        speakerId: "gentoo",
        speakerLabel: "GENTOO",
        role: "SOURCE FORGE",
        text: "Кожен цикл збірки мав ціну. Ти пройшла крізь холодний код і гаряче залізо.",
      },
      {
        speakerId: "mint",
        speakerLabel: "LINUX MINT",
        role: "DESKTOP SANCTUARY",
        text: "Тепер система вільна від ОЗП під зав'язку і телеметрії. Можна нарешті перевести подих.",
      },
      {
        speakerId: "nixos",
        speakerLabel: "NIXOS",
        role: "PURE DECLARATIVE",
        text: "Стан зафіксовано в конфігурації. Ставай у стрій — тепер ти частина історії.",
      },
      {
        speakerId: "fedora",
        speakerLabel: "FEDORA",
        role: "LEADING EDGE",
        text: "Вступайте в UA-Linux спільноту:t.me/linux_ua_society!",
      },
    ];

    return {
      id: "fedora_council_n64",
      size,
      walls,
      pillars,
      lineup,
      fedoraStart: { x: 0.0, z: 7.6 },
      fedoraApproachZ: -2.2,
      fedoraLineSlot,
      dialogues,
    };
  }

  function loadThreeTexture(THREE, url, fallbackUrl) {
    const loader = new THREE.TextureLoader();
    const tex = loader.load(
      url,
      (loaded) => {
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.needsUpdate = true;
      },
      undefined,
      () => {
        if (fallbackUrl) {
          loader.load(fallbackUrl, (alt) => {
            alt.colorSpace = THREE.SRGBColorSpace;
            tex.image = alt.image;
            tex.needsUpdate = true;
          });
        }
      }
    );
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    return tex;
  }

  function loadPortrait(primary, fallback) {
    const img = new Image();
    img.src = primary;
    if (fallback) {
      img.onerror = () => {
        img.onerror = null;
        img.src = fallback;
      };
    }
    return img;
  }

  window.FedoraCutscene = {
    isOpen: false,
    _raf: null,
    _root: null,
    _keyHandler: null,
    _renderer: null,
    _sound: null,

    createMap: buildCouncilMap,

    async play(options = {}) {
      if (this.isOpen) return;
      this.isOpen = true;

      if (document.pointerLockElement) {
        try {
          document.exitPointerLock();
        } catch (_) {}
      }

      const map = options.map || buildCouncilMap();
      const onNextCutscene = options.onNextCutscene || options.onComplete || null;
      const sound = createSadAudioEngine(options.audio || window.GameAudio);
      this._sound = sound;
      sound.startSadMusic();

      // Повноекранна рамка у точному стилі server_patch_terminal.js
      const root = document.createElement("div");
      root.id = "fedora-council-cutscene";
      root.style.cssText = [
        "position:fixed;inset:0;z-index:75;background:#000000;color:#ffffff;",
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

      // Окремий offscreen-канвас для піксельного 3D-рендеру сцени (ліва частина екрана)
      const sceneW = 336;
      const sceneH = 192;
      const sceneCanvas = document.createElement("canvas");
      sceneCanvas.width = sceneW;
      sceneCanvas.height = sceneH;

      let scene = null;
      let camera = null;
      let renderer = null;
      let fedoraGroup = null;
      let fedoraSprite = null;
      let lineupActors = [];

      const THREE = await import(THREE_CDN).catch(() => null);
      if (THREE && this.isOpen) {
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x060911);
        scene.fog = new THREE.FogExp2(0x060911, 0.035);

        camera = new THREE.PerspectiveCamera(56, sceneW / sceneH, 0.1, 70);
        renderer = new THREE.WebGLRenderer({
          canvas: sceneCanvas,
          antialias: false,
          powerPreference: "high-performance",
        });
        renderer.setSize(sceneW, sceneH, false);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        this._renderer = renderer;

        scene.add(new THREE.AmbientLight(0x8fa4be, 1.15));
        const dirLight = new THREE.DirectionalLight(0xdbe8f8, 1.25);
        dirLight.position.set(4, 10, 6);
        scene.add(dirLight);

        const moodLight = new THREE.PointLight(0x6495ed, 2.8, 20);
        moodLight.position.set(0, 3.4, -4.8);
        scene.add(moodLight);

        const floorTex = loadThreeTexture(THREE, "textures/12_floor_tiles.png");
        floorTex.wrapS = THREE.RepeatWrapping;
        floorTex.wrapT = THREE.RepeatWrapping;
        floorTex.repeat.set(map.size, map.size);

        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(map.size, map.size),
          new THREE.MeshStandardMaterial({ map: floorTex, color: 0x9aa9bd, roughness: 0.78 })
        );
        floor.rotation.x = -Math.PI / 2;
        scene.add(floor);

        const ceilTex = loadThreeTexture(THREE, "textures/13_ceiling_lights.png");
        ceilTex.wrapS = THREE.RepeatWrapping;
        ceilTex.wrapT = THREE.RepeatWrapping;
        ceilTex.repeat.set(map.size / 2, map.size / 2);

        const ceil = new THREE.Mesh(
          new THREE.PlaneGeometry(map.size, map.size),
          new THREE.MeshStandardMaterial({ map: ceilTex, color: 0x627285, roughness: 0.88 })
        );
        ceil.rotation.x = Math.PI / 2;
        ceil.position.y = 4.5;
        scene.add(ceil);

        const wallTex = loadThreeTexture(THREE, "textures/01_concrete_gray.png");
        const wallGeo = new THREE.BoxGeometry(1, 4.5, 1);
        const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, color: 0x6f7e91, roughness: 0.85 });
        for (const w of map.walls) {
          const m = new THREE.Mesh(wallGeo, wallMat);
          m.position.set(w.x, 2.25, w.z);
          scene.add(m);
        }

        const pillarGeo = new THREE.CylinderGeometry(0.45, 0.52, 4.5, 10);
        const pillarMat = new THREE.MeshStandardMaterial({ map: wallTex, color: 0x8294aa, roughness: 0.8 });
        for (const p of map.pillars) {
          const pm = new THREE.Mesh(pillarGeo, pillarMat);
          pm.position.set(p.x, 2.25, p.z);
          scene.add(pm);
        }

        const buildSprite = (id, x, z) => {
          const group = new THREE.Group();
          group.position.set(x, 0, z);

          const tex = loadThreeTexture(
            THREE,
            `textures/linux/${id}.png`,
            id === "arch" ? "textures/arch.png" : null
          );
          const sprite = new THREE.Mesh(
            new THREE.PlaneGeometry(1.25, 1.58),
            new THREE.MeshBasicMaterial({
              map: tex,
              transparent: true,
              alphaTest: 0.15,
              side: THREE.DoubleSide,
            })
          );
          sprite.position.y = 0.84;
          group.add(sprite);

          const pad = new THREE.Mesh(
            new THREE.RingGeometry(0.38, 0.48, 20),
            new THREE.MeshBasicMaterial({
              color: 0xffffff,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.45,
            })
          );
          pad.rotation.x = -Math.PI / 2;
          pad.position.y = 0.02;
          group.add(pad);

          scene.add(group);
          return { group, sprite };
        };

        const fObj = buildSprite("fedora", map.fedoraStart.x, map.fedoraStart.z);
        fedoraGroup = fObj.group;
        fedoraSprite = fObj.sprite;

        lineupActors = map.lineup.map((item) => ({
          ...item,
          ...buildSprite(item.id, item.x, item.z),
        }));
      }

      const portraits = {
        fedora: loadPortrait("textures/linux/fedora.png"),
        arch: loadPortrait("textures/linux/arch.png", "textures/arch.png"),
        debian: loadPortrait("textures/linux/debian.png"),
        gentoo: loadPortrait("textures/linux/gentoo.png"),
        mint: loadPortrait("textures/linux/mint.png"),
        nixos: loadPortrait("textures/linux/nixos.png"),
      };

      // Стан катсцени: "approach" -> "join" -> "dialogue" -> "fade"
      let phase = "approach";
      let dialogueIdx = 0;
      let phaseTimer = 0;
      let elapsed = 0;
      let stepSoundAcc = 0;
      let fadeAlpha = 0;
      let activeSpeakerId = null;
      let lastNow = performance.now();
      let settled = false;

      const finishScene = async () => {
        if (settled) return;
        settled = true;
        this.isOpen = false;

        if (this._raf !== null) {
          cancelAnimationFrame(this._raf);
          this._raf = null;
        }
        if (this._keyHandler) {
          window.removeEventListener("keydown", this._keyHandler);
          this._keyHandler = null;
        }
        if (this._sound) {
          this._sound.stopAll();
          this._sound = null;
        }
        if (this._renderer) {
          try {
            this._renderer.dispose();
          } catch (_) {}
          this._renderer = null;
        }
        if (this._root && this._root.parentNode) {
          this._root.parentNode.removeChild(this._root);
        }
        this._root = null;

        if (typeof onNextCutscene === "function") {
          await onNextCutscene();
        }
      };

      const startDialogue = (idx) => {
        dialogueIdx = idx;
        phaseTimer = 0;
        const entry = map.dialogues[dialogueIdx];
        if (!entry) {
          phase = "fade";
          phaseTimer = 0;
          return;
        }
        activeSpeakerId = entry.speakerId;
        sound.playSfx("voice");
      };

      const advanceByPlayer = () => {
        if (phase === "approach") {
          if (fedoraGroup) fedoraGroup.position.z = map.fedoraApproachZ;
          phase = "join";
          sound.playSfx("advance");
        } else if (phase === "join") {
          if (fedoraGroup) {
            fedoraGroup.position.x = map.fedoraLineSlot.x;
            fedoraGroup.position.z = map.fedoraLineSlot.z;
          }
          phase = "dialogue";
          sound.playSfx("advance");
          startDialogue(0);
        } else if (phase === "dialogue") {
          sound.playSfx("advance");
          if (dialogueIdx + 1 < map.dialogues.length) {
            startDialogue(dialogueIdx + 1);
          } else {
            phase = "fade";
            phaseTimer = 0;
          }
        }
      };

      this._keyHandler = (e) => {
        if (e.code === "Escape") {
          e.preventDefault();
          phase = "fade";
          phaseTimer = 0;
          return;
        }
        if (e.code === "Space" || e.code === "Enter") {
          e.preventDefault();
          advanceByPlayer();
        }
      };
      window.addEventListener("keydown", this._keyHandler);
      canvas.addEventListener("click", advanceByPlayer);

      const drawWrappedText = (text, x, y, maxW, lineH) => {
        const words = String(text).split(/\s+/);
        let line = "";
        let curY = y;
        for (let i = 0; i < words.length; i++) {
          const test = line ? `${line} ${words[i]}` : words[i];
          if (ctx.measureText(test).width > maxW && line) {
            ctx.fillText(line, x, curY);
            line = words[i];
            curY += lineH;
          } else {
            line = test;
          }
        }
        if (line) {
          ctx.fillText(line, x, curY);
          curY += lineH;
        }
        return curY;
      };

      const renderFrame = (now) => {
        if (!this.isOpen) return;
        const dt = Math.min(0.05, (now - lastNow) / 1000);
        lastNow = now;
        elapsed += dt;

        if (phase === "approach") {
          const curZ = fedoraGroup ? fedoraGroup.position.z : map.fedoraStart.z - elapsed * 2.1;
          const nextZ = curZ - 2.1 * dt;

          stepSoundAcc += dt;
          if (stepSoundAcc >= 0.34) {
            stepSoundAcc = 0;
            sound.playSfx("step");
          }

          if (fedoraGroup) {
            fedoraGroup.position.z = Math.max(map.fedoraApproachZ, nextZ);
            fedoraSprite.position.y = 0.84 + Math.abs(Math.sin(elapsed * 8.5)) * 0.06;
          }
          if (nextZ <= map.fedoraApproachZ) {
            if (fedoraGroup) {
              fedoraGroup.position.z = map.fedoraApproachZ;
              fedoraSprite.position.y = 0.84;
            }
            phase = "join";
          }
        } else if (phase === "join") {
          if (fedoraGroup) {
            const dx = map.fedoraLineSlot.x - fedoraGroup.position.x;
            const dz = map.fedoraLineSlot.z - fedoraGroup.position.z;
            const dist = Math.hypot(dx, dz);
            const step = 2.4 * dt;

            stepSoundAcc += dt;
            if (stepSoundAcc >= 0.32) {
              stepSoundAcc = 0;
              sound.playSfx("step");
            }

            if (dist <= step) {
              fedoraGroup.position.x = map.fedoraLineSlot.x;
              fedoraGroup.position.z = map.fedoraLineSlot.z;
              fedoraSprite.position.y = 0.84;
              phase = "dialogue";
              startDialogue(0);
            } else {
              fedoraGroup.position.x += (dx / dist) * step;
              fedoraGroup.position.z += (dz / dist) * step;
              fedoraSprite.position.y = 0.84 + Math.abs(Math.sin(elapsed * 8.5)) * 0.05;
            }
          } else {
            phase = "dialogue";
            startDialogue(0);
          }
        } else if (phase === "dialogue") {
          phaseTimer += dt;
          const curEntry = map.dialogues[dialogueIdx];
          // Достатньо часу для спокійного читання + просування по Space/Enter
          const autoAdvanceSec = curEntry && curEntry.speakerId === "fedora" ? 9.0 : 6.8;
          if (phaseTimer >= autoAdvanceSec) {
            if (dialogueIdx + 1 < map.dialogues.length) {
              startDialogue(dialogueIdx + 1);
            } else {
              phase = "fade";
              phaseTimer = 0;
            }
          }
        } else if (phase === "fade") {
          phaseTimer += dt;
          fadeAlpha = Math.min(1, phaseTimer / 1.45);
          if (fadeAlpha >= 1) {
            finishScene();
            return;
          }
        }

        // Оновлюємо 3D-сцену від третьої особи
        if (renderer && scene && camera) {
          for (const m of lineupActors) {
            const talking = phase === "dialogue" && activeSpeakerId === m.id;
            m.sprite.position.y = 0.84 + (talking ? Math.abs(Math.sin(elapsed * 7.0)) * 0.05 : 0);
          }
          if (phase === "dialogue" && activeSpeakerId === "fedora" && fedoraSprite) {
            fedoraSprite.position.y = 0.84 + Math.abs(Math.sin(elapsed * 7.0)) * 0.05;
          }

          const fx = fedoraGroup ? fedoraGroup.position.x : 0;
          const fz = fedoraGroup ? fedoraGroup.position.z : map.fedoraApproachZ;
          const goalX = phase === "approach" ? fx * 0.5 : 1.0;
          const goalY = phase === "approach" ? 2.2 : 2.55;
          const goalZ = phase === "approach" ? fz + 3.8 : 2.4;

          camera.position.x += (goalX - camera.position.x) * Math.min(1, dt * 3.2);
          camera.position.y += (goalY - camera.position.y) * Math.min(1, dt * 3.2);
          camera.position.z += (goalZ - camera.position.z) * Math.min(1, dt * 3.2);
          camera.lookAt(1.0, 0.9, -4.8);

          if (fedoraSprite) {
            fedoraSprite.lookAt(camera.position.x, fedoraSprite.position.y, camera.position.z);
          }
          for (const m of lineupActors) {
            m.sprite.lookAt(camera.position.x, m.sprite.position.y, camera.position.z);
          }

          renderer.render(scene, camera);
        }

        // Рендеримо повний кадр 480x270 у стилі server_patch_terminal.js
        const w = canvas.width;
        const h = canvas.height;
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, w, h);

        // Зовнішня піксельна рамка 1px на відступі 6px (як у терміналі)
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(6, 6, w - 12, 1);
        ctx.fillRect(6, h - 7, w - 12, 1);
        ctx.fillRect(6, 6, 1, h - 12);
        ctx.fillRect(w - 7, 6, 1, h - 12);

        // Сцена ліворуч (x: 12..348, y: 12..204)
        const stageX = 12;
        const stageY = 12;
        const stageW = 336;
        const stageH = 192;

        if (renderer) {
          ctx.drawImage(sceneCanvas, stageX, stageY, stageW, stageH);
        } else {
          ctx.fillStyle = "#070c16";
          ctx.fillRect(stageX, stageY, stageW, stageH);
        }

        // Рамка навколо сцени
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1;
        ctx.strokeRect(stageX - 0.5, stageY - 0.5, stageW + 1, stageH + 1);

        // Права колонка з 2D-портретом (як у 90-х: x: 354..468, y: 12..204)
        const portBoxX = 354;
        const portBoxY = 12;
        const portBoxW = 114;
        const portBoxH = stageH;

        ctx.fillStyle = "#000000";
        ctx.fillRect(portBoxX, portBoxY, portBoxW, portBoxH);
        ctx.strokeStyle = "#ffffff";
        ctx.strokeRect(portBoxX - 0.5, portBoxY - 0.5, portBoxW + 1, portBoxH + 1);

        ctx.font = `8px ${MONO_FONT}`;
        ctx.textBaseline = "top";
        ctx.fillStyle = "#ffffff";

        const curEntry = phase === "dialogue" ? map.dialogues[dialogueIdx] : null;
        const portraitKey = curEntry ? curEntry.speakerId : "fedora";
        const portraitImg = portraits[portraitKey];

        ctx.fillText(curEntry ? curEntry.speakerLabel : "FEDORA", portBoxX + 6, portBoxY + 6);
        ctx.fillRect(portBoxX + 6, portBoxY + 17, portBoxW - 12, 1);

        const picSize = 84;
        const picX = portBoxX + Math.floor((portBoxW - picSize) / 2);
        const picY = portBoxY + 24;
        const talkBob = curEntry ? Math.round(Math.sin(now * 0.011) * 2) : 0;

        ctx.strokeRect(picX - 0.5, picY - 0.5, picSize + 1, picSize + 1);
        if (portraitImg && portraitImg.complete && portraitImg.naturalWidth > 0) {
          ctx.drawImage(portraitImg, picX + 4, picY + 4 + talkBob, picSize - 8, picSize - 8);
        }

        if (curEntry && curEntry.role) {
          ctx.fillText(curEntry.role, portBoxX + 6, picY + picSize + 8);
        }
        ctx.fillText("[SPACE] NEXT", portBoxX + 6, portBoxY + portBoxH - 15);

        // Нижній консольний діалоговий блок (x: 12..468, y: 210..258)
        const dlgX = 12;
        const dlgY = 210;
        const dlgW = w - 24;
        const dlgH = 48;

        ctx.fillStyle = "#000000";
        ctx.fillRect(dlgX, dlgY, dlgW, dlgH);
        ctx.strokeStyle = "#ffffff";
        ctx.strokeRect(dlgX - 0.5, dlgY - 0.5, dlgW + 1, dlgH + 1);

        ctx.font = `9px ${MONO_FONT}`;
        ctx.fillStyle = "#ffffff";

        if (phase === "approach") {
          ctx.fillText("C:\\DISTROS> FEDORA APPROACHING COUNCIL...", dlgX + 8, dlgY + 6);
          ctx.fillText("Press SPACE or ENTER to step forward.", dlgX + 8, dlgY + 20);
        } else if (phase === "join") {
          ctx.fillText("C:\\DISTROS> ALIGNING IN FORMATION...", dlgX + 8, dlgY + 6);
          ctx.fillText("Joining Arch, Debian, Gentoo, Linux Mint & NixOS.", dlgX + 8, dlgY + 20);
        } else if (curEntry) {
          ctx.fillText(
            `C:\\DISTROS\\${curEntry.speakerLabel}> (${dialogueIdx + 1}/${map.dialogues.length})`,
            dlgX + 8,
            dlgY + 5
          );
          const nextY = drawWrappedText(curEntry.text, dlgX + 8, dlgY + 17, dlgW - 26, 11);
          if (Math.floor(now / 450) % 2 === 0) {
            ctx.fillRect(dlgX + 8, nextY - 9, 5, 8);
          }
        }

        // Плавне затемнення в чорний наприкінці
        if (fadeAlpha > 0) {
          ctx.fillStyle = `rgba(0, 0, 0, ${fadeAlpha.toFixed(3)})`;
          ctx.fillRect(0, 0, w, h);
        }

        if (this.isOpen) {
          this._raf = requestAnimationFrame(renderFrame);
        }
      };

      this._raf = requestAnimationFrame(renderFrame);
    },
  };
})();