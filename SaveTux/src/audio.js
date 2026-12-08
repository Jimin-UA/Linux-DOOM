(function () {
  const FILES = {
    thinkpad_throw: "audio/thinkpad_throw.wav",
    arch_throw: "audio/arch_throw.wav",
    tux_throw: "audio/tux_throw.wav",
    tux_split: "audio/tux_split.wav",
    explosion: "audio/explosion.wav",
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
      if (this.bgmAudio) {
        if (this.muted) {
          this.bgmAudio.pause();
        } else {
          this.bgmAudio.play().catch(() => {});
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
  };
})();