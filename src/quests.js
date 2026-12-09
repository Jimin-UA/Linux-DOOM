(function () {
  window.QUEST_SCENES = window.QUEST_SCENES || {};
  const loadedScripts = new Set();
  const loadingPromises = new Map();

  window.registerQuestScene = function (id, scene) {
    if (!id || !scene) return;
    window.QUEST_SCENES[id] = scene;
  };

  function loadQuestScript(src) {
    if (loadedScripts.has(src)) return Promise.resolve();
    if (loadingPromises.has(src)) return loadingPromises.get(src);

    const p = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = () => {
        loadedScripts.add(src);
        loadingPromises.delete(src);
        resolve();
      };
      s.onerror = () => {
        loadingPromises.delete(src);
        reject(new Error(`Failed to load quest scene: ${src}`));
      };
      document.head.appendChild(s);
    });

    loadingPromises.set(src, p);
    return p;
  }

  window.Quests = {
    isActive: false,
    passed: false,
    completed: false,
    _activeScene: null,
    _nearHintShown: false,

    reset(map) {
      if (this._activeScene && typeof this._activeScene.unmount === "function") {
        try {
          this._activeScene.unmount();
        } catch (_) {}
      }
      this._activeScene = null;
      this.isActive = false;
      this.passed = false;
      this.completed = false;
      this._nearHintShown = false;

      if (map) {
        map.questPassed = false;
        map.questCompleted = false;
      }
      const modal = document.getElementById("quest-modal");
      if (modal) modal.classList.remove("active");
    },

    update(map, player, enemies, onMessage) {
      if (!map || !map.questPoint || this.isActive) return;
      if (this.completed || map.questCompleted) return;

      const d = Math.hypot(player.x - map.questPoint.x, player.y - map.questPoint.y);
      const rad = map.questPoint.radius || 1.4;
      if (d <= rad && !this._nearHintShown) {
        this._nearHintShown = true;
        if (onMessage) onMessage("SERVER TERMINAL: PRESS [E]");
      } else if (d > rad + 0.4) {
        this._nearHintShown = false;
      }
    },

    async tryOpen(map, player, audio, onDone) {
      if (this.isActive || !map || !map.questPoint) return false;
      if (this.completed || map.questCompleted) return false;

      const d = Math.hypot(player.x - map.questPoint.x, player.y - map.questPoint.y);
      const rad = map.questPoint.radius || 1.45;
      if (d > rad) return false;

      const qp = map.questPoint;
      const questId = qp.id || "default_quest";
      const scriptSrc = qp.script || `src/quests/${questId}.js`;

      if (!window.QUEST_SCENES[questId]) {
        try {
          await loadQuestScript(scriptSrc);
        } catch (err) {
          console.error(err);
          return false;
        }
      }

      const scene = window.QUEST_SCENES[questId];
      if (!scene || typeof scene.mount !== "function") {
        console.error(`Quest scene "${questId}" has no mount() method`);
        return false;
      }

      this.isActive = true;
      this._activeScene = scene;

      const modal = document.getElementById("quest-modal");
      const titleEl = document.getElementById("quest-title");
      const descEl = document.getElementById("quest-desc");
      const bodyEl = document.getElementById("quest-body");

      if (titleEl) titleEl.textContent = qp.title || "SERVER TERMINAL";
      if (descEl) descEl.textContent = qp.desc || "";
      if (bodyEl) bodyEl.innerHTML = "";

      const finish = (didPass) => {
        if (!this.isActive) return;
        if (this._activeScene && typeof this._activeScene.unmount === "function") {
          try {
            this._activeScene.unmount();
          } catch (_) {}
        }
        this._activeScene = null;
        this.isActive = false;
        this.completed = true;
        this.passed = Boolean(didPass);

        if (map) {
          map.questCompleted = true;
          map.questPassed = this.passed;
        }
        if (player) player.questPassed = this.passed;
        if (modal) modal.classList.remove("active");

        if (audio && typeof audio.stopQuestMusicAndResumeMap === "function") {
          audio.stopQuestMusicAndResumeMap();
        }
        if (onDone) onDone(this.passed);
      };

      if (audio && qp.music && typeof audio.playQuestMusic === "function") {
        audio.playQuestMusic(qp.music);
      }

      if (modal) modal.classList.add("active");
      if (document.pointerLockElement) {
        try {
          document.exitPointerLock();
        } catch (_) {}
      }

      scene.mount({
        container: bodyEl,
        titleEl,
        descEl,
        map,
        player,
        audio,
        finish,
      });

      return true;
    },
    async openById(questId, player, audio, onDone) {
      if (this.isActive || !questId) return false;

      const scriptSrc = `src/quests/${questId}.js`;
      if (!window.QUEST_SCENES[questId]) {
        try {
          await loadQuestScript(scriptSrc);
        } catch (err) {
          console.error(err);
          return false;
        }
      }

      const scene = window.QUEST_SCENES[questId];
      if (!scene || typeof scene.mount !== "function") return false;

      this.isActive = true;
      this._activeScene = scene;

      const modal = document.getElementById("quest-modal");
      const titleEl = document.getElementById("quest-title");
      const descEl = document.getElementById("quest-desc");
      const bodyEl = document.getElementById("quest-body");
      if (bodyEl) bodyEl.innerHTML = "";

      const finish = (didPass) => {
        if (!this.isActive) return;
        if (this._activeScene && typeof this._activeScene.unmount === "function") {
          try {
            this._activeScene.unmount();
          } catch (_) {}
        }
        this._activeScene = null;
        this.isActive = false;

        if (window.Enemies) {
          window.Enemies.activeError = null;
        }

        // Якщо не встиг за 5 сек — додатковий урон від BSOD
        if (!didPass && player && typeof player.takeDamage === "function") {
          player.takeDamage(20);
        }

        if (modal) modal.classList.remove("active");
        if (onDone) onDone(Boolean(didPass));
      };

      if (modal) modal.classList.add("active");
      if (document.pointerLockElement) {
        try {
          document.exitPointerLock();
        } catch (_) {}
      }

      scene.mount({
        container: bodyEl,
        titleEl,
        descEl,
        player,
        audio,
        finish,
      });

      return true;
    },

  };
})();