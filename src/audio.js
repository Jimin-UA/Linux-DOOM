(function () {
  const FILES = {
    thinkpad_throw: "audio/thinkpad_throw.wav",
    arch_throw: "audio/arch_throw.wav",
    tux_throw: "audio/tux_throw.wav",
    tux_split: "audio/tux_split.wav",
    explosion: "audio/explosion.wav",
    open_door: "audio/open-door.wav",
    heal: "audio/heal.wav",
    pickup: "audio/pickup.wav",
    hit: "audio/hit.wav",
    bgm: "audio/bgm.wav",
  };

  window.GameAudio = {
    buffers: {},
    bgmAudio: null,
    muted: false,

    init() {
      for (const [key, path] of Object.entries(FILES)) {
        if (key === "bgm") {
          const el = new Audio(path);
          el.loop = true;
          el.volume = 0.25;
          this.bgmAudio = el;
          continue;
        }
        const a = new Audio(path);
        a.preload = "auto";
        a.volume = 0.45;
        this.buffers[key] = a;
      }
    },

    play(key) {
      if (this.muted) return;
      const base = this.buffers[key];
      if (!base) return;
      const clone = base.cloneNode();
      clone.volume = base.volume;
      clone.play().catch(() => {});
    },

    startMusic() {
      if (this.muted || !this.bgmAudio) return;
      this.bgmAudio.play().catch(() => {});
    },

    toggleMusic() {
      this.muted = !this.muted;
      const activeTrack =
        this._creditsAudio && !this._creditsAudio.ended ? this._creditsAudio : this.bgmAudio;
      if (activeTrack) {
        if (this.muted) {
          activeTrack.pause();
        } else {
          activeTrack.play().catch(() => {});
        }
      }
    },
    playMapMusic(musicPath) {
      if (!musicPath) return;
      if (!this.bgmAudio) {
        this.bgmAudio = new Audio(musicPath);
        this.bgmAudio.loop = true;
        this.bgmAudio.volume = 0.25;
      } else if (!this.bgmAudio.src.endsWith(musicPath)) {
        this.bgmAudio.pause();
        this.bgmAudio.src = musicPath;
      }
      if (!this.muted) {
        this.bgmAudio.play().catch(() => {});
      }
    },

    playQuestMusic(questMusicPath) {
      if (this.bgmAudio) this.bgmAudio.pause();
      if (!questMusicPath) return;
      if (!this._questAudio) {
        this._questAudio = new Audio();
        this._questAudio.loop = true;
        this._questAudio.volume = 0.3;
      }
      this._questAudio.src = questMusicPath;
      if (!this.muted) {
        this._questAudio.play().catch(() => {});
      }
    },

    stopQuestMusicAndResumeMap() {
      if (this._questAudio) {
        this._questAudio.pause();
      }
      if (!this.muted && this.bgmAudio) {
        this.bgmAudio.play().catch(() => {});
      }
    },

    playCreditsMusic(path) {
      const trackSrc = typeof path === "string" && path.trim() ? path : "audio/credits_bgm.wav";
      if (this.bgmAudio) {
        this.bgmAudio.pause();
        this.bgmAudio.currentTime = 0;
      }
      if (this._questAudio) {
        this._questAudio.pause();
      }
      if (!this._creditsAudio) {
        this._creditsAudio = new Audio(trackSrc);
        this._creditsAudio.loop = true;
        this._creditsAudio.volume = 0.42;
      } else {
        this._creditsAudio.pause();
        this._creditsAudio.currentTime = 0;
        if (!this._creditsAudio.src.endsWith(trackSrc)) {
          this._creditsAudio.src = trackSrc;
        }
      }
      if (!this.muted) {
        this._creditsAudio.play().catch(() => {});
      }
    },

    stopCreditsMusic() {
      if (this._creditsAudio) {
        this._creditsAudio.pause();
        this._creditsAudio.currentTime = 0;
        this._creditsAudio = null;
      }
    },

    playPrologMusic(path) {
      const trackSrc = typeof path === "string" && path.trim() ? path : "audio/prolog_quake.wav";
      if (this.bgmAudio) {
        this.bgmAudio.pause();
        this.bgmAudio.currentTime = 0;
      }
      if (this._questAudio) {
        this._questAudio.pause();
      }
      if (!this._prologAudio) {
        this._prologAudio = new Audio(trackSrc);
        this._prologAudio.loop = true;
        this._prologAudio.volume = 0.55;
      } else {
        this._prologAudio.pause();
        this._prologAudio.currentTime = 0;
        if (!this._prologAudio.src.endsWith(trackSrc)) {
          this._prologAudio.src = trackSrc;
        }
      }
      if (!this.muted) {
        this._prologAudio.play().catch(() => {});
      }
    },

    stopPrologMusic() {
      if (this._prologAudio) {
        this._prologAudio.pause();
        this._prologAudio.currentTime = 0;
      }
    },
  };
})();