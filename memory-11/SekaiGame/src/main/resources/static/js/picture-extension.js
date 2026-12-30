// Portrait-only catalog, audited against the 2:3 poster format.
export const PICTURE_EXTENSION_CARDS = [
  {
    "id": "picture_ex_056",
    "name": "猗窝座·罗针",
    "series": "picture",
    "type": "monster",
    "attribute": "dark",
    "race": "spellcaster",
    "level": 7,
    "attack": 2360,
    "defense": 2315,
    "rarity": "SR",
    "cost": 4,
    "description": "【猗窝座·罗针】召唤成功时，自身攻击力上升460。",
    "image": "./assets/cards/picture-extension/picture_056.jpg",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "buffSelfAttack",
        "value": 460,
        "description": "【猗窝座·罗针】召唤成功时，自身攻击力上升460。"
      }
    ]
  },
  {
    "id": "picture_ex_057",
    "name": "蝴蝶忍·蝶影毒刃",
    "series": "picture",
    "type": "monster",
    "attribute": "wind",
    "race": "beast",
    "level": 7,
    "attack": 2400,
    "defense": 2350,
    "rarity": "SR",
    "cost": 4,
    "description": "【蝴蝶忍·蝶影毒刃】召唤成功时，对方攻击力最高的怪兽下降445。",
    "image": "./assets/cards/picture-extension/picture_057.jpg",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "debuffEnemyAttack",
        "value": 445,
        "description": "【蝴蝶忍·蝶影毒刃】召唤成功时，对方攻击力最高的怪兽下降445。"
      }
    ]
  },
  {
    "id": "picture_ex_058",
    "name": "不死川实弥·黑风烟岚",
    "series": "picture",
    "type": "monster",
    "attribute": "wind",
    "race": "fiend",
    "level": 7,
    "attack": 2440,
    "defense": 2210,
    "rarity": "SR",
    "cost": 4,
    "description": "【不死川实弥·黑风烟岚】召唤成功时，对方攻击力最高的怪兽下降450。",
    "image": "./assets/cards/picture-extension/picture_058.jpg",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "debuffEnemyAttack",
        "value": 450,
        "description": "【不死川实弥·黑风烟岚】召唤成功时，对方攻击力最高的怪兽下降450。"
      }
    ]
  },
  {
    "id": "picture_ex_062",
    "name": "富冈义勇·生生流转",
    "series": "picture",
    "type": "monster",
    "attribute": "water",
    "race": "spellcaster",
    "level": 7,
    "attack": 2400,
    "defense": 2350,
    "rarity": "SR",
    "cost": 4,
    "description": "【富冈义勇·生生流转】召唤成功时，自身守备力上升500。",
    "image": "./assets/cards/picture-extension/picture_062.jpg",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "buffSelfDefense",
        "value": 500,
        "description": "【富冈义勇·生生流转】召唤成功时，自身守备力上升500。"
      }
    ]
  },
  {
    "id": "picture_ex_063",
    "name": "炼狱杏寿郎·炼狱",
    "series": "picture",
    "type": "monster",
    "attribute": "fire",
    "race": "beast",
    "level": 7,
    "attack": 2440,
    "defense": 2210,
    "rarity": "SR",
    "cost": 4,
    "description": "【炼狱杏寿郎·炼狱】召唤成功时，自身攻击力上升495。",
    "image": "./assets/cards/picture-extension/picture_063.jpg",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "buffSelfAttack",
        "value": 495,
        "description": "【炼狱杏寿郎·炼狱】召唤成功时，自身攻击力上升495。"
      }
    ]
  },
  {
    "id": "picture_ex_065",
    "name": "灶门炭十郎·赤月神乐",
    "series": "picture",
    "type": "monster",
    "attribute": "dark",
    "race": "fairy",
    "level": 7,
    "attack": 2320,
    "defense": 2280,
    "rarity": "SR",
    "cost": 4,
    "description": "【灶门炭十郎·赤月神乐】召唤成功时，对方攻击力最高的怪兽下降485。",
    "image": "./assets/cards/picture-extension/picture_065.jpg",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "debuffEnemyAttack",
        "value": 485,
        "description": "【灶门炭十郎·赤月神乐】召唤成功时，对方攻击力最高的怪兽下降485。"
      }
    ]
  },
  {
    "id": "picture_ex_070",
    "name": "我妻善逸·雷霆万钧",
    "series": "picture",
    "type": "monster",
    "attribute": "light",
    "race": "fiend",
    "level": 7,
    "attack": 2320,
    "defense": 2280,
    "rarity": "SR",
    "cost": 4,
    "description": "【我妻善逸·雷霆万钧】召唤成功时，自身攻击力上升530。",
    "image": "./assets/cards/picture-extension/picture_070.jpg",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "buffSelfAttack",
        "value": 530,
        "description": "【我妻善逸·雷霆万钧】召唤成功时，自身攻击力上升530。"
      }
    ]
  },
  {
    "id": "picture_ex_112",
    "name": "邪王真眼的宣言",
    "series": "picture",
    "member": null,
    "race": "fiend",
    "type": "spell",
    "attribute": "dark",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 2,
    "description": "【邪王真眼的宣言】选择对方1只怪兽返回持有者手牌。 【邪王真眼的宣言】回复2520LP。",
    "effects": [
      {
        "trigger": "manual",
        "type": "returnToHand",
        "value": 0,
        "description": "【邪王真眼的宣言】选择对方1只怪兽返回持有者手牌。"
      },
      {
        "trigger": "manual",
        "type": "healPlayer",
        "value": 2520,
        "description": "【邪王真眼的宣言】回复2520LP。"
      }
    ],
    "image": "./assets/cards/picture-extension/picture_112.jpg",
    "tags": [
      "picture",
      "advanced",
      "sr"
    ],
    "aiHints": {
      "role": "balanced",
      "priority": 56
    },
    "enabled": true
  },
  {
    "id": "picture_ex_113",
    "name": "喜多川海梦的笑容",
    "series": "picture",
    "member": null,
    "race": "machine",
    "type": "spell",
    "attribute": "fire",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 2,
    "description": "【喜多川海梦的笑容】给予对方2096点伤害。 【喜多川海梦的笑容】对方全部表侧怪兽攻击力下降1423。",
    "effects": [
      {
        "trigger": "manual",
        "type": "directDamage",
        "value": 2096,
        "description": "【喜多川海梦的笑容】给予对方2096点伤害。"
      },
      {
        "trigger": "manual",
        "type": "debuffAllEnemyAttack",
        "value": 1423,
        "description": "【喜多川海梦的笑容】对方全部表侧怪兽攻击力下降1423。"
      }
    ],
    "image": "./assets/cards/picture-extension/picture_113.jpg",
    "tags": [
      "picture",
      "advanced",
      "sr"
    ],
    "aiHints": {
      "role": "balanced",
      "priority": 56
    },
    "enabled": true
  }
];
