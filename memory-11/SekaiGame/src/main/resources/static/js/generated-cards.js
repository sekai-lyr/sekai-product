// Portrait-only catalog, audited against the 2:3 poster format.
export const GENERATED_CARDS = [
  {
    "id": "source_monster_011",
    "name": "五条悟·苍天觉醒",
    "series": "source_archive",
    "type": "monster",
    "attribute": "fire",
    "level": 8,
    "attack": 2730,
    "defense": 2500,
    "rarity": "SSR",
    "cost": 0,
    "race": "dragon",
    "image": "./assets/cards/complete/source_monster_011.jpg",
    "effects": [
      {
        "trigger": "onSummon",
        "type": "debuffEnemyAttack",
        "value": 600,
        "target": {
          "owner": "opponent",
          "zone": "monster",
          "selector": "lowestAttack",
          "count": 1
        },
        "description": "召唤成功时：对方攻击力最高的怪兽攻击力下降600。"
      },
      {
        "trigger": "onDestroyed",
        "type": "healPlayer",
        "value": 1000,
        "description": "被破坏时：恢复1000LP。"
      },
      {
        "trigger": "onSummon",
        "type": "debuffAllEnemyAttack",
        "value": 500,
        "description": "高级召唤成功时：对方全部怪兽攻击力下降500。"
      }
    ],
    "description": "召唤成功时：对方攻击力最高的怪兽攻击力下降600。\n被破坏时：恢复1000LP。\n高级召唤成功时：对方全部怪兽攻击力下降500。",
    "tags": [
      "source-archive",
      "monster",
      "SSR",
      "unique-11"
    ],
    "aiHints": {
      "role": "control",
      "priority": 55
    },
    "lore": "源自原始卡图《196BCD56CD1047F3D16087352C385661.jpg》的正式可玩卡牌。",
    "enabled": true
  },
  {
    "id": "source_monster_013",
    "name": "五条悟·虚式茈",
    "series": "source_archive",
    "type": "monster",
    "attribute": "water",
    "level": 8,
    "attack": 2550,
    "defense": 2400,
    "rarity": "SSR",
    "cost": 0,
    "race": "spellcaster",
    "image": "./assets/cards/complete/source_monster_013.jpg",
    "effects": [
      {
        "trigger": "onSummon",
        "type": "drawCards",
        "value": 1,
        "description": "召唤成功时：抽1张卡。"
      },
      {
        "trigger": "manual",
        "type": "buffSelfAttack",
        "value": 390,
        "description": "1回合1次：自身攻击力再上升390。"
      },
      {
        "trigger": "onSummon",
        "type": "debuffAllEnemyAttack",
        "value": 540,
        "description": "高级召唤成功时：对方全部怪兽攻击力下降540。"
      }
    ],
    "description": "召唤成功时：抽1张卡。\n1回合1次：自身攻击力再上升390。\n高级召唤成功时：对方全部怪兽攻击力下降540。",
    "tags": [
      "source-archive",
      "monster",
      "SSR",
      "unique-13"
    ],
    "aiHints": {
      "role": "control",
      "priority": 57
    },
    "lore": "源自原始卡图《4B58C805A0A7834F845D60C4D0CF2D52.jpg》的正式可玩卡牌。",
    "enabled": true
  },
  {
    "id": "source_monster_014",
    "name": "宿傩·炎矢",
    "series": "source_archive",
    "type": "monster",
    "attribute": "wind",
    "level": 8,
    "attack": 2640,
    "defense": 2500,
    "rarity": "SSR",
    "cost": 0,
    "race": "warrior",
    "image": "./assets/cards/complete/source_monster_014.jpg",
    "effects": [
      {
        "trigger": "manual",
        "type": "conditionalBuff",
        "value": 600,
        "description": "1回合1次：根据己方后场状态提升自身攻击力或守备力600。"
      },
      {
        "trigger": "onDestroyed",
        "type": "drawCards",
        "value": 1,
        "description": "被破坏时：抽1张卡。"
      },
      {
        "trigger": "onSummon",
        "type": "debuffAllEnemyAttack",
        "value": 560,
        "description": "高级召唤成功时：对方全部怪兽攻击力下降560。"
      }
    ],
    "description": "1回合1次：根据己方后场状态提升自身攻击力或守备力600。\n被破坏时：抽1张卡。\n高级召唤成功时：对方全部怪兽攻击力下降560。",
    "tags": [
      "source-archive",
      "monster",
      "SSR",
      "unique-14"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 58
    },
    "lore": "源自原始卡图《80CF40F691B5D3CC02F8839A1F9C4323.jpg》的正式可玩卡牌。",
    "enabled": true
  },
  {
    "id": "source_monster_015",
    "name": "五条悟·无量空处",
    "series": "source_archive",
    "type": "monster",
    "attribute": "light",
    "level": 8,
    "attack": 2730,
    "defense": 2600,
    "rarity": "SSR",
    "cost": 0,
    "race": "fairy",
    "image": "./assets/cards/complete/source_monster_015.jpg",
    "effects": [
      {
        "trigger": "manual",
        "type": "discardToDisableAttack",
        "value": 1,
        "target": {
          "owner": "opponent",
          "zone": "monster",
          "selector": "lowestAttack",
          "count": 1
        },
        "description": "1回合1次：舍弃1张手牌，使对方1只怪兽本回合不能攻击。"
      },
      {
        "trigger": "onDestroyed",
        "type": "healPlayer",
        "value": 1120,
        "description": "被破坏时：恢复1120LP。"
      },
      {
        "trigger": "onSummon",
        "type": "debuffAllEnemyAttack",
        "value": 580,
        "description": "高级召唤成功时：对方全部怪兽攻击力下降580。"
      }
    ],
    "description": "1回合1次：舍弃1张手牌，使对方1只怪兽本回合不能攻击。\n被破坏时：恢复1120LP。\n高级召唤成功时：对方全部怪兽攻击力下降580。",
    "tags": [
      "source-archive",
      "monster",
      "SSR",
      "unique-15"
    ],
    "aiHints": {
      "role": "control",
      "priority": 59
    },
    "lore": "源自原始卡图《83AEAFD50D1D2EAE388DB2AAB4E2BE07.jpg》的正式可玩卡牌。",
    "enabled": true
  },
  {
    "id": "source_monster_016",
    "name": "五条悟·天上天下",
    "series": "source_archive",
    "type": "monster",
    "attribute": "dark",
    "level": 8,
    "attack": 2820,
    "defense": 2400,
    "rarity": "SSR",
    "cost": 0,
    "race": "fiend",
    "image": "./assets/cards/complete/source_monster_016.jpg",
    "effects": [
      {
        "trigger": "onSummon",
        "type": "directDamage",
        "value": 950,
        "description": "召唤成功时：给予对方950点伤害。"
      },
      {
        "trigger": "manual",
        "type": "targetProtect",
        "value": 0,
        "description": "1回合1次：本回合不成为对方效果对象。"
      },
      {
        "trigger": "onSummon",
        "type": "debuffAllEnemyAttack",
        "value": 600,
        "description": "高级召唤成功时：对方全部怪兽攻击力下降600。"
      }
    ],
    "description": "召唤成功时：给予对方950点伤害。\n1回合1次：本回合不成为对方效果对象。\n高级召唤成功时：对方全部怪兽攻击力下降600。",
    "tags": [
      "source-archive",
      "monster",
      "SSR",
      "unique-16"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 60
    },
    "lore": "源自原始卡图《A57D6D2AE4AD06B8EEF629CEC8461AD5.jpg》的正式可玩卡牌。",
    "enabled": true
  },
  {
    "id": "source_trap_050",
    "name": "樱花光隙的幻惑结界",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SSR",
    "cost": 0,
    "image": "./assets/cards/complete/source_trap_050.jpg",
    "effects": [
      {
        "trigger": "onAttacked",
        "type": "destroyAttacker",
        "value": 50,
        "description": "对方攻击宣言时发动：破坏攻击怪兽，那次攻击无效。"
      }
    ],
    "description": "对方攻击宣言时发动：破坏攻击怪兽，那次攻击无效。",
    "tags": [
      "source-archive",
      "trap",
      "SSR",
      "unique-50"
    ],
    "aiHints": {
      "role": "control",
      "priority": 94
    },
    "lore": "源自原始卡图《樱花光隙的幻惑结界.jpg》的正式可玩卡牌。",
    "enabled": true
  }
];
