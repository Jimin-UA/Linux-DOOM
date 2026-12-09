window.MAPS = window.MAPS || {};

window.MAPS.map1 = {
  id: "map1",
  name: "E1M1: MICROSOFT HQ — RECEPTION",
  music: "audio/bgm.wav",
  floorTex: 12,   // шахова плитка холу
  ceilingTex: 13, // офісні лампи
  nextMap: "map2",

  // 22x22: вхід -> рецепція -> коридор із засідкою -> центральний атріум з колонами -> шлюз виходу
  grid: [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 10, 0, 0, 0, 1, 0, 9, 0, 0, 0, 9, 0, 1, 0, 8, 0, 0, 8, 0, 1],
    [1, 0, 0, 0, 0, 0, 6, 0, 0, 0, 0, 0, 0, 0, 6, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1],
    [1, 1, 1, 6, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 1, 1, 6, 1, 1, 1, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 2, 2, 0, 2, 2, 0, 0, 0, 0, 0, 0, 2, 2, 0, 2, 2, 0, 5, 0, 1],
    [1, 0, 2, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 2, 0, 5, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 3, 0, 0, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 8, 0, 0, 0, 0, 0, 3, 0, 0, 3, 0, 0, 0, 0, 0, 0, 8, 0, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 1, 1, 1, 6, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 6, 1, 1, 1, 1, 1],
    [1, 0, 0, 0, 0, 0, 1, 0, 4, 0, 0, 4, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 5, 0, 5, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 3, 0, 0, 3, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 5, 0, 5, 0, 1, 0, 4, 0, 0, 4, 0, 0, 1, 0, 3, 0, 0, 3, 0, 1],
    [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 5, 6, 5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  ],

  spawn: {
    x: 9.5,
    y: 2.5,
    angle: 0.25,
  },

  // Вихідний шлюз у наступний сектор (відкриється, коли всі вороги зачищені)
  exitDoor: {
    x: 10.5,
    y: 18.6,
    nextMap: "map2",
  },

  // Гарячі процесори AMD Athlon замість вибухових бочок Doom!
  barrels: [
    { id: "ath_1", x: 10.5, y: 3.2, hp: 15, exploded: false },  // у холі рецепції
    { id: "ath_2", x: 4.5, y: 9.8, hp: 15, exploded: false },   // ліве крило атріуму
    { id: "ath_3", x: 16.5, y: 9.8, hp: 15, exploded: false },  // праве крило атріуму
    { id: "ath_4", x: 10.5, y: 11.2, hp: 15, exploded: false }, // центр атріуму
    { id: "ath_5", x: 3.5, y: 16.0, hp: 15, exploded: false },  // кімната охорони
    { id: "ath_6", x: 10.5, y: 16.5, hp: 15, exploded: false }, // перед вихідним шлюзом
  ],

  // Аптечки, диски Arch та флешки Ventoy розкладені по маршруту
  pickups: [
    { id: "arch_1", type: "arch_ammo", x: 5.2, y: 1.5, amount: 12, collected: false },
    { id: "ventoy_1", type: "ventoy_ammo", x: 8.0, y: 4.2, amount: 4, collected: false },
    { id: "arch_2", type: "arch_ammo", x: 18.5, y: 2.5, amount: 16, collected: false },
    { id: "arch_3", type: "arch_ammo", x: 10.5, y: 7.5, amount: 15, collected: false },
    { id: "ventoy_2", type: "ventoy_ammo", x: 2.0, y: 12.0, amount: 5, collected: false },
    { id: "arch_4", type: "arch_ammo", x: 19.5, y: 12.0, amount: 18, collected: false },
    { id: "arch_5", type: "arch_ammo", x: 2.0, y: 16.0, amount: 20, collected: false },
    { id: "ventoy_3", type: "ventoy_ammo", x: 18.5, y: 16.0, amount: 6, collected: false },
  ],

  // 14 ворогів із різними ролями:
  // ubuntu — швидкий рашер, bill — дальній стрілець BSOD-сферами, tpm — важкий танк
  enemies: [
    // 1. Перша перевірка на рецепції (поруч з ath_1)
    { id: "e1", type: "ubuntu", role: "rusher", textureKey: "ubuntu", x: 10.2, y: 2.4, hp: 35, speed: 1.75 },
    { id: "e2", type: "ubuntu", role: "rusher", textureKey: "ubuntu", x: 11.4, y: 3.8, hp: 35, speed: 1.8 },

    // 2. Праве крило рецепції — перший стрілець Bill
    { id: "e3", type: "bill", role: "ranged", textureKey: "bill", x: 18.5, y: 3.5, hp: 55, speed: 1.15 },

    // 3. Коридор переходу — засідка
    { id: "e4", type: "ubuntu", role: "rusher", textureKey: "ubuntu", x: 9.5, y: 6.5, hp: 40, speed: 1.85 },
    { id: "e5", type: "ubuntu", role: "rusher", textureKey: "ubuntu", x: 11.5, y: 6.5, hp: 40, speed: 1.85 },

    // 4. Центральний атріум — комбінована сутичка (танки TPM + стрільці Bill + рашери)
    { id: "e6", type: "tpm", role: "tank", textureKey: "tpm", x: 4.8, y: 10.5, hp: 105, speed: 0.92 },
    { id: "e7", type: "bill", role: "ranged", textureKey: "bill", x: 7.5, y: 11.8, hp: 60, speed: 1.2 },
    { id: "e8", type: "bill", role: "ranged", textureKey: "bill", x: 13.5, y: 11.8, hp: 60, speed: 1.2 },
    { id: "e9", type: "tpm", role: "tank", textureKey: "tpm", x: 16.2, y: 10.5, hp: 105, speed: 0.92 },
    { id: "e10", type: "ubuntu", role: "rusher", textureKey: "ubuntu", x: 10.5, y: 12.2, hp: 40, speed: 1.9 },

    // 5. Південний сектор перед виходом — фінальна зачистка входу
    { id: "e11", type: "tpm", role: "tank", textureKey: "tpm", x: 9.2, y: 16.2, hp: 115, speed: 0.95 },
    { id: "e12", type: "bill", role: "ranged", textureKey: "bill", x: 11.8, y: 16.8, hp: 65, speed: 1.25 },
    { id: "e13", type: "ubuntu", role: "rusher", textureKey: "ubuntu", x: 4.5, y: 16.5, hp: 40, speed: 1.85 },
    { id: "e14", type: "ubuntu", role: "rusher", textureKey: "ubuntu", x: 17.5, y: 16.5, hp: 40, speed: 1.85 },
  ],
};