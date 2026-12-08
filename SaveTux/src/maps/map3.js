window.MAPS = window.MAPS || {};

window.MAPS.map3 = {
  id: "map3",
  name: "E1M3: KERNEL PANIC CITADEL",
  music: "audio/map3_bgm.wav",
  floorTex: 12,
  ceilingTex: 13,

  // Прапорці лише для цієї фінальної арени
  allowTuxWeapon: true,
  bossArena: true,
  windowsErrorEvents: true,

  spawn: { x: 2.5, y: 11.0, angle: 0 },

  // 22x22: вхідний шлюз зліва -> подвійний бар'єр -> центральна арена боса з обхідними галереями та боковими нішами
  grid: [
    [3, 3, 3, 3, 3, 5, 5, 8, 8, 5, 5, 8, 8, 5, 5, 8, 8, 5, 5, 3, 3, 3],
    [3, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 3, 3],
    [3, 3, 0, 0, 9, 0, 0, 0, 7, 0, 0, 0, 0, 7, 0, 0, 0, 9, 0, 0, 3, 3],
    [3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3],
    [3, 0, 9, 0, 5, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 5, 0, 9, 0, 3],
    [4, 0, 0, 0, 5, 0, 0, 0, 8, 0, 0, 0, 0, 8, 0, 0, 0, 5, 0, 0, 0, 8],
    [4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 8],
    [4, 4, 4, 4, 0, 0, 7, 0, 0, 0, 0, 0, 0, 0, 0, 7, 0, 0, 4, 4, 4, 8],
    [10, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 0, 0, 8],
    [4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 8],
    [4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9],
    [4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9],
    [4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 8],
    [10, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 0, 0, 8],
    [4, 4, 4, 4, 0, 0, 7, 0, 0, 0, 0, 0, 0, 0, 0, 7, 0, 0, 4, 4, 4, 8],
    [4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 8],
    [4, 0, 0, 0, 5, 0, 0, 0, 8, 0, 0, 0, 0, 8, 0, 0, 0, 5, 0, 0, 0, 8],
    [3, 0, 9, 0, 5, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 5, 0, 9, 0, 3],
    [3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3],
    [3, 3, 0, 0, 9, 0, 0, 0, 7, 0, 0, 0, 0, 7, 0, 0, 0, 9, 0, 0, 3, 3],
    [3, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 3, 3],
    [3, 3, 3, 3, 3, 5, 5, 8, 8, 5, 5, 8, 8, 5, 5, 8, 8, 5, 5, 3, 3, 3],
  ],

  enemies: [
    {
      id: "bill_boss_final",
      type: "bill_giant",
      role: "ranged",
      textureKey: "bill",
      isGiant: true,
      isBoss: true,
      x: 15.5,
      y: 11.0,
      hp: 750,
      maxHp: 750,
      speed: 1.65,
      damage: 18,
    },
    // Початкова охорона ядра по флангах
    { id: "m3_guard_1", type: "tpm", role: "tank", textureKey: "tpm", x: 11.5, y: 6.5, hp: 140, speed: 1.15 },
    { id: "m3_guard_2", type: "tpm", role: "tank", textureKey: "tpm", x: 11.5, y: 15.5, hp: 140, speed: 1.15 },
    { id: "m3_guard_3", type: "ubuntu", role: "rusher", textureKey: "ubuntu", x: 13.5, y: 8.5, hp: 65, speed: 2.25 },
    { id: "m3_guard_4", type: "ubuntu", role: "rusher", textureKey: "ubuntu", x: 13.5, y: 13.5, hp: 65, speed: 2.25 },
  ],

  pickups: [
    // Аптечки MX-4 у кутових бастіонах та бічних галереях
    { id: "m3_mx4_1", type: "medkit_mx4", textureKey: "mx4", x: 2.2, y: 5.5, amount: 30, collected: false },
    { id: "m3_mx4_2", type: "medkit_mx4", textureKey: "mx4", x: 2.2, y: 16.5, amount: 30, collected: false },
    { id: "m3_mx4_3", type: "medkit_mx4", textureKey: "mx4", x: 11.0, y: 1.8, amount: 30, collected: false },
    { id: "m3_mx4_4", type: "medkit_mx4", textureKey: "mx4", x: 11.0, y: 20.2, amount: 30, collected: false },
    { id: "m3_mx4_5", type: "medkit_mx4", textureKey: "mx4", x: 19.8, y: 5.5, amount: 30, collected: false },
    { id: "m3_mx4_6", type: "medkit_mx4", textureKey: "mx4", x: 19.8, y: 16.5, amount: 30, collected: false },

    // Боєзапас Arch та Ventoy для контролю спавну кріпів
    { id: "m3_ventoy_1", type: "ventoy_ammo", x: 5.5, y: 8.5, amount: 6, collected: false },
    { id: "m3_ventoy_2", type: "ventoy_ammo", x: 5.5, y: 13.5, amount: 6, collected: false },
    { id: "m3_ventoy_3", type: "ventoy_ammo", x: 16.5, y: 3.5, amount: 6, collected: false },
    { id: "m3_ventoy_4", type: "ventoy_ammo", x: 16.5, y: 18.5, amount: 6, collected: false },

    { id: "m3_arch_1", type: "arch_ammo", x: 4.5, y: 2.5, amount: 24, collected: false },
    { id: "m3_arch_2", type: "arch_ammo", x: 4.5, y: 19.5, amount: 24, collected: false },
    { id: "m3_arch_3", type: "arch_ammo", x: 18.5, y: 9.0, amount: 24, collected: false },
    { id: "m3_arch_4", type: "arch_ammo", x: 18.5, y: 13.0, amount: 24, collected: false },
  ],

  barrels: [
    // Бочки Athlon біля колон та центрального проходу для масового підриву мобів
    { id: "m3_ath_1", x: 8.5, y: 8.5, hp: 20, exploded: false },
    { id: "m3_ath_2", x: 8.5, y: 13.5, hp: 20, exploded: false },
    { id: "m3_ath_3", x: 11.0, y: 11.0, hp: 20, exploded: false },
    { id: "m3_ath_4", x: 14.0, y: 6.5, hp: 20, exploded: false },
    { id: "m3_ath_5", x: 14.0, y: 15.5, hp: 20, exploded: false },
    { id: "m3_ath_6", x: 17.5, y: 11.0, hp: 20, exploded: false },
  ],
};