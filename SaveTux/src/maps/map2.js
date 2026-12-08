window.MAPS = window.MAPS || {};

window.MAPS.map2 = {
  id: "map2",
  name: "E1M2: MICROSOFT HQ — SERVER FLOOR",
  music: "audio/bgm_dark.wav",
  floorTex: 11,   // офісне покриття / темна підлога
  ceilingTex: 13, // офісні лампи
  nextMap: "map3",

  // 24x24: лівий офіс з кабінками -> коридор -> велика серверна -> вихідний шлюз
  grid: [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 1],
    [1, 0, 9, 0, 9, 0, 1, 0, 8, 0, 8, 0, 1, 7, 0, 0, 0, 7, 0, 0, 0, 10, 0, 1],
    [1, 0, 0, 0, 0, 0, 6, 0, 0, 0, 0, 0, 6, 7, 0, 7, 0, 7, 0, 7, 7, 0, 0, 1],
    [1, 0, 2, 0, 2, 0, 1, 0, 0, 0, 0, 0, 1, 7, 0, 7, 0, 0, 0, 7, 0, 0, 0, 1],
    [1, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 7, 0, 7, 7, 7, 0, 7, 0, 8, 0, 1],
    [1, 1, 1, 6, 1, 1, 1, 0, 0, 0, 0, 0, 0, 6, 0, 0, 0, 0, 0, 6, 0, 0, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 3, 0, 3, 0, 0, 7, 0, 7, 0, 7, 0, 7, 0, 0, 0, 1],
    [1, 0, 8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 7, 0, 7, 0, 7, 0, 7, 7, 7, 0, 1],
    [1, 0, 0, 0, 4, 0, 4, 0, 0, 0, 0, 0, 0, 7, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 3, 0, 3, 0, 0, 7, 7, 7, 0, 7, 7, 7, 0, 5, 0, 1],
    [1, 0, 2, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 7, 0, 5, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 7, 7, 7, 6, 7, 7, 7, 0, 0, 0, 1],
    [1, 1, 1, 1, 6, 1, 1, 0, 3, 0, 3, 0, 0, 7, 0, 0, 0, 0, 0, 0, 0, 8, 0, 1],
    [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 7, 0, 7, 0, 7, 7, 7, 0, 0, 0, 1],
    [1, 0, 5, 0, 5, 0, 1, 0, 4, 0, 4, 0, 0, 7, 0, 7, 0, 0, 0, 7, 7, 7, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 6, 0, 7, 7, 7, 0, 0, 0, 0, 0, 1],
    [1, 0, 5, 0, 5, 0, 1, 0, 0, 0, 0, 0, 0, 7, 0, 0, 0, 0, 0, 7, 0, 3, 0, 1],
    [1, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 7, 7, 7, 0, 7, 7, 7, 0, 3, 0, 1],
    [1, 0, 8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 0, 0, 4, 0, 4, 0, 5, 6, 5, 0, 0, 7, 0, 7, 0, 7, 0, 7, 7, 6, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 7, 0, 7, 0, 7, 0, 0, 0, 0, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 7, 0, 0, 0, 0, 0, 7, 0, 0, 0, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  ],

  spawn: {
    x: 3.5,
    y: 2.2,
    angle: 0.15,
  },

  // Спеціальний комп'ютер у серверній кімнаті (одноразовий квест на [E])
  questPoint: {
    id: "server_patch_terminal",
    x: 21.2,
    y: 2.3,
    radius: 1.35,
    music: "audio/quest_dark.wav",
    title: "MS CORE SERVER // OVERRIDE TERMINAL",
    desc: "Серверна під охороною Telemetry та BSOD-демонів. Виконай патч ядра і відключи автооновлення:",
  },

  exitDoor: {
    x: 21.2,
    y: 21.5,
    nextMap: "map3",
  },

  barrels: [
    { id: "ath2_1", x: 9.5, y: 3.5, hp: 15, exploded: false },
    { id: "ath2_2", x: 9.5, y: 9.5, hp: 15, exploded: false },
    { id: "ath2_3", x: 15.5, y: 9.5, hp: 15, exploded: false },
    { id: "ath2_4", x: 16.5, y: 15.5, hp: 15, exploded: false },
    { id: "ath2_5", x: 9.5, y: 17.5, hp: 15, exploded: false },
    { id: "ath2_6", x: 19.5, y: 20.5, hp: 15, exploded: false },
  ],

  // Аптечки MX-4 рідкісні — всього 2 штуки на всю мапу (по +30% HP)
  pickups: [
    { id: "mx4_1", type: "medkit_mx4", textureKey: "mx4", x: 11.2, y: 8.2, amount: 30, collected: false },
    { id: "mx4_2", type: "medkit_mx4", textureKey: "mx4", x: 16.2, y: 16.2, amount: 30, collected: false },

    { id: "arch2_1", type: "arch_ammo", x: 4.5, y: 3.5, amount: 18, collected: false },
    { id: "ventoy2_1", type: "ventoy_ammo", x: 8.2, y: 2.2, amount: 5, collected: false },
    { id: "arch2_2", type: "arch_ammo", x: 10.5, y: 11.5, amount: 22, collected: false },
    { id: "ventoy2_2", type: "ventoy_ammo", x: 14.5, y: 4.5, amount: 6, collected: false },
    { id: "arch2_3", type: "arch_ammo", x: 17.5, y: 11.5, amount: 24, collected: false },
    { id: "ventoy2_3", type: "ventoy_ammo", x: 18.5, y: 18.5, amount: 6, collected: false },
  ],

  // 20 сильніших ворогів: більше HP та вища швидкість/дамага порівняно з map1
  enemies: [
    { id: "m2_e1", type: "ubuntu", role: "rusher", textureKey: "ubuntu", x: 9.2, y: 2.6, hp: 55, speed: 2.05 },
    { id: "m2_e2", type: "ubuntu", role: "rusher", textureKey: "ubuntu", x: 10.8, y: 3.8, hp: 55, speed: 2.05 },
    { id: "m2_e3", type: "bill", role: "ranged", textureKey: "bill", x: 11.5, y: 2.2, hp: 85, speed: 1.35 },

    { id: "m2_e4", type: "tpm", role: "tank", textureKey: "tpm", x: 8.5, y: 8.5, hp: 155, speed: 1.05 },
    { id: "m2_e5", type: "tpm", role: "tank", textureKey: "tpm", x: 11.2, y: 9.2, hp: 155, speed: 1.05 },
    { id: "m2_e6", type: "bill", role: "ranged", textureKey: "bill", x: 7.5, y: 11.2, hp: 90, speed: 1.4 },
    { id: "m2_e7", type: "bill", role: "ranged", textureKey: "bill", x: 11.8, y: 11.2, hp: 90, speed: 1.4 },
    { id: "m2_e8", type: "ubuntu", role: "rusher", textureKey: "ubuntu", x: 9.8, y: 10.8, hp: 60, speed: 2.15 },

    { id: "m2_e9", type: "tpm", role: "tank", textureKey: "tpm", x: 4.5, y: 15.5, hp: 165, speed: 1.08 },
    { id: "m2_e10", type: "bill", role: "ranged", textureKey: "bill", x: 3.2, y: 17.5, hp: 95, speed: 1.4 },
    { id: "m2_e11", type: "ubuntu", role: "rusher", textureKey: "ubuntu", x: 8.5, y: 16.5, hp: 60, speed: 2.15 },
    { id: "m2_e12", type: "ubuntu", role: "rusher", textureKey: "ubuntu", x: 11.2, y: 16.5, hp: 60, speed: 2.15 },

    // Серверна та підходи до спецтерміналу
    { id: "m2_e13", type: "tpm", role: "tank", textureKey: "tpm", x: 14.5, y: 8.5, hp: 175, speed: 1.1 },
    { id: "m2_e14", type: "bill", role: "ranged", textureKey: "bill", x: 16.5, y: 3.5, hp: 100, speed: 1.45 },
    { id: "m2_e15", type: "bill", role: "ranged", textureKey: "bill", x: 18.5, y: 4.2, hp: 105, speed: 1.45 },
    { id: "m2_e16", type: "ubuntu", role: "rusher", textureKey: "ubuntu", x: 18.2, y: 2.4, hp: 65, speed: 2.2 },
    { id: "m2_e17", type: "tpm", role: "tank", textureKey: "tpm", x: 16.2, y: 14.8, hp: 180, speed: 1.1 },
    { id: "m2_e18", type: "bill", role: "ranged", textureKey: "bill", x: 18.2, y: 15.8, hp: 105, speed: 1.45 },
    { id: "m2_e19", type: "tpm", role: "tank", textureKey: "tpm", x: 19.5, y: 21.2, hp: 190, speed: 1.12 },
    { id: "m2_e20", type: "ubuntu", role: "rusher", textureKey: "ubuntu", x: 21.5, y: 19.5, hp: 65, speed: 2.2 },
  ],
};