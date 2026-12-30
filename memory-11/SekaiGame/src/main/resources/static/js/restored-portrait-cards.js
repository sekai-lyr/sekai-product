// Restored original card records with reviewed replacement illustrations.
export const RESTORED_PORTRAIT_CARDS = [
  {
    "id": "ygo_n_89631139",
    "name": "青眼白龙",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "light",
    "race": "dragon",
    "level": 8,
    "attack": 3000,
    "defense": 2500,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：破坏对方场上全部怪兽。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "destroyAllEnemyMonsters",
        "value": 0,
        "skillName": "毁灭的爆裂疾风弹",
        "skillLabel": "登场技",
        "description": "召唤成功时：破坏对方场上全部怪兽。",
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_89631139.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_46986414",
    "name": "黑魔导",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "dark",
    "race": "spellcaster",
    "level": 7,
    "attack": 2500,
    "defense": 2100,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：破坏对方场上全部魔法与陷阱卡。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "destroyAllEnemySpellTraps",
        "value": 0,
        "skillName": "黑·魔·导",
        "skillLabel": "登场技",
        "description": "召唤成功时：破坏对方场上全部魔法与陷阱卡。",
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_46986414.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_74677422",
    "name": "真红眼黑龙",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "dark",
    "race": "dragon",
    "level": 7,
    "attack": 2400,
    "defense": 2000,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：给予对方1200点伤害。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "directDamage",
        "value": 1200,
        "skillName": "黑炎弹",
        "skillLabel": "登场技",
        "description": "召唤成功时：给予对方1200点伤害。",
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_74677422.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_70781052",
    "name": "恶魔召唤",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "dark",
    "race": "fiend",
    "level": 6,
    "attack": 2500,
    "defense": 1200,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：对方全部怪兽攻击力下降700。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "debuffAllEnemyAttack",
        "value": 700,
        "skillName": "魔降雷",
        "skillLabel": "登场技",
        "description": "召唤成功时：对方全部怪兽攻击力下降700。",
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_70781052.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_91152256",
    "name": "精灵剑士",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "earth",
    "race": "warrior",
    "level": 4,
    "attack": 1400,
    "defense": 1200,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：己方场上每有1只怪兽，这张卡攻击力上升250。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "gainAttackByCount",
        "value": 250,
        "skillName": "剑舞连斩",
        "skillLabel": "登场技",
        "description": "召唤成功时：己方场上每有1只怪兽，这张卡攻击力上升250。",
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_91152256.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_15025844",
    "name": "神圣妖精",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "light",
    "race": "spellcaster",
    "level": 4,
    "attack": 800,
    "defense": 2000,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：回复900LP。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "healPlayer",
        "value": 900,
        "skillName": "圣泉祝福",
        "skillLabel": "登场技",
        "description": "召唤成功时：回复900LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_15025844.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_5053103",
    "name": "牛魔人",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "earth",
    "race": "beast_warrior",
    "level": 4,
    "attack": 1700,
    "defense": 1000,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：这张卡攻击力上升600。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "buffSelfAttack",
        "value": 600,
        "skillName": "巨斧粉碎",
        "skillLabel": "登场技",
        "description": "召唤成功时：这张卡攻击力上升600。",
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_5053103.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_32452818",
    "name": "海狸战士",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "earth",
    "race": "beast_warrior",
    "level": 4,
    "attack": 1200,
    "defense": 1500,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：这张卡守备力上升700。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "buffSelfDefense",
        "value": 700,
        "skillName": "筑坝壁垒",
        "skillLabel": "登场技",
        "description": "召唤成功时：这张卡守备力上升700。",
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_32452818.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_13039848",
    "name": "岩石巨兵",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "earth",
    "race": "rock",
    "level": 3,
    "attack": 1300,
    "defense": 2000,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：直到下个回合开始，这张卡不会成为对方效果的对象。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "targetProtect",
        "value": 0,
        "skillName": "磐岩壁障",
        "skillLabel": "登场技",
        "description": "召唤成功时：直到下个回合开始，这张卡不会成为对方效果的对象。",
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_13039848.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_76812113",
    "name": "鹰身女郎",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "wind",
    "race": "winged_beast",
    "level": 4,
    "attack": 1300,
    "defense": 1400,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：特殊召唤1只攻击力与守备力均为700的衍生物。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "tokenSummon",
        "value": 700,
        "skillName": "女郎幻影",
        "skillLabel": "登场技",
        "description": "召唤成功时：特殊召唤1只攻击力与守备力均为700的衍生物。",
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_76812113.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_97590747",
    "name": "灯之魔精",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "dark",
    "race": "fiend",
    "level": 4,
    "attack": 1800,
    "defense": 1000,
    "rarity": "N",
    "cost": 0,
    "description": "被破坏时：对方随机丢弃1张手牌。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onDestroyed",
        "type": "discardCards",
        "value": 1,
        "skillName": "鬼火惊扰",
        "skillLabel": "遗志技",
        "description": "被破坏时：对方随机丢弃1张手牌。",
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_97590747.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_23771716",
    "name": "七彩鱼",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "water",
    "race": "aqua",
    "level": 4,
    "attack": 1800,
    "defense": 800,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：对方攻击力最高的怪兽守备力下降600，守备力变为0则破坏。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "debuffEnemyDefense",
        "value": 600,
        "skillName": "虹鳞蚀甲",
        "skillLabel": "登场技",
        "description": "召唤成功时：对方攻击力最高的怪兽守备力下降600，守备力变为0则破坏。",
        "target": {
          "owner": "opponent",
          "zone": "monster",
          "selector": "highestAttack",
          "count": 1
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_23771716.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_85639257",
    "name": "水魔道士",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "water",
    "race": "spellcaster",
    "level": 4,
    "attack": 1200,
    "defense": 2000,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：将对方攻击力最高的怪兽暂时除外，回合结束时返回。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "temporaryBanish",
        "value": 0,
        "skillName": "水镜放逐",
        "skillLabel": "登场技",
        "description": "召唤成功时：将对方攻击力最高的怪兽暂时除外，回合结束时返回。",
        "target": {
          "owner": "opponent",
          "zone": "monster",
          "selector": "highestAttack",
          "count": 1
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_85639257.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_48305365",
    "name": "斧王",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "earth",
    "race": "warrior",
    "level": 4,
    "attack": 1700,
    "defense": 1150,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：对方攻击力最高的怪兽守备力下降500，自己回复实际减少的数值。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "damageAndHeal",
        "value": 500,
        "skillName": "血斧斩",
        "skillLabel": "登场技",
        "description": "召唤成功时：对方攻击力最高的怪兽守备力下降500，自己回复实际减少的数值。",
        "target": {
          "owner": "opponent",
          "zone": "monster",
          "selector": "highestAttack",
          "count": 1
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_48305365.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_69140098",
    "name": "双生精灵",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "earth",
    "race": "spellcaster",
    "level": 4,
    "attack": 1900,
    "defense": 900,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：从卡组将1只怪兽加入手牌。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "searchDeck",
        "value": 1,
        "skillName": "精灵引导",
        "skillLabel": "登场技",
        "description": "召唤成功时：从卡组将1只怪兽加入手牌。",
        "target": {
          "owner": "self",
          "zone": "deck",
          "filters": {
            "type": "monster"
          }
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_69140098.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_49881766",
    "name": "恶魔士兵",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "dark",
    "race": "fiend",
    "level": 4,
    "attack": 1900,
    "defense": 1500,
    "rarity": "N",
    "cost": 0,
    "description": "被破坏时：双方各受到400点伤害。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onDestroyed",
        "type": "damageBothPlayers",
        "value": 400,
        "skillName": "地狱契约",
        "skillLabel": "遗志技",
        "description": "被破坏时：双方各受到400点伤害。",
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_49881766.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_14898066",
    "name": "血腥魔兽人",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "dark",
    "race": "beast_warrior",
    "level": 4,
    "attack": 1900,
    "defense": 1200,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：从对方墓地除外最多2张卡。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "banishEnemyGraveyard",
        "value": 2,
        "skillName": "噬魂",
        "skillLabel": "登场技",
        "description": "召唤成功时：从对方墓地除外最多2张卡。",
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_14898066.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_11091375",
    "name": "蓝宝石龙",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "wind",
    "race": "dragon",
    "level": 4,
    "attack": 1900,
    "defense": 1600,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：将对方攻击力最高的怪兽返回手牌。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "returnToHand",
        "value": 1,
        "skillName": "宝石风暴",
        "skillLabel": "登场技",
        "description": "召唤成功时：将对方攻击力最高的怪兽返回手牌。",
        "target": {
          "owner": "opponent",
          "zone": "monster",
          "selector": "highestAttack",
          "count": 1
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_11091375.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_16587243",
    "name": "新虫",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "earth",
    "race": "insect",
    "level": 4,
    "attack": 1800,
    "defense": 1700,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：对方攻击力最高的怪兽攻击力下降600。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "debuffEnemyAttack",
        "value": 600,
        "skillName": "腐蚀粘液",
        "skillLabel": "登场技",
        "description": "召唤成功时：对方攻击力最高的怪兽攻击力下降600。",
        "target": {
          "owner": "opponent",
          "zone": "monster",
          "selector": "highestAttack",
          "count": 1
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_16587243.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_37265642",
    "name": "剑角龙",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "earth",
    "race": "beast",
    "level": 4,
    "attack": 1900,
    "defense": 500,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：破坏对方攻击力最低的怪兽。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "destroyTarget",
        "value": 0,
        "skillName": "三角突袭",
        "skillLabel": "登场技",
        "description": "召唤成功时：破坏对方攻击力最低的怪兽。",
        "target": {
          "owner": "opponent",
          "zone": "monster",
          "selector": "lowestAttack",
          "count": 1
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_37265642.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_7359741",
    "name": "机械猎手",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "dark",
    "race": "machine",
    "level": 4,
    "attack": 1850,
    "defense": 800,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：给予对方600点直接伤害。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "directAttackDamage",
        "value": 600,
        "skillName": "穿甲弹",
        "skillLabel": "登场技",
        "description": "召唤成功时：给予对方600点直接伤害。",
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_7359741.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_69247929",
    "name": "基因狼人",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "earth",
    "race": "beast_warrior",
    "level": 4,
    "attack": 2000,
    "defense": 100,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：己方攻击力最高的怪兽攻击力与守备力上升400。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "modifyStat",
        "value": 400,
        "skillName": "野性基因",
        "skillLabel": "登场技",
        "description": "召唤成功时：己方攻击力最高的怪兽攻击力与守备力上升400。",
        "target": {
          "owner": "self",
          "zone": "monster",
          "selector": "highestAttack",
          "count": 1
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_69247929.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_43096270",
    "name": "紫翠玉龙",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "light",
    "race": "dragon",
    "level": 4,
    "attack": 2000,
    "defense": 100,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：己方场上全部怪兽攻击力上升300。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "buffAllAlliesAttack",
        "value": 300,
        "skillName": "翠玉辉光",
        "skillLabel": "登场技",
        "description": "召唤成功时：己方场上全部怪兽攻击力上升300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_43096270.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_58831685",
    "name": "巨型红海蛇",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "water",
    "race": "aqua",
    "level": 4,
    "attack": 1800,
    "defense": 800,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：对方攻击力最高的怪兽本回合不能攻击。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "cannotAttack",
        "value": 1,
        "skillName": "深海缠绕",
        "skillLabel": "登场技",
        "description": "召唤成功时：对方攻击力最高的怪兽本回合不能攻击。",
        "target": {
          "owner": "opponent",
          "zone": "monster",
          "selector": "highestAttack",
          "count": 1
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_58831685.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_49003308",
    "name": "加加基哥",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "water",
    "race": "warrior",
    "level": 4,
    "attack": 1850,
    "defense": 1000,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：对方攻击力最低的怪兽攻击力下降400。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "debuffEnemyAttack",
        "value": 400,
        "skillName": "蛮力震慑",
        "skillLabel": "登场技",
        "description": "召唤成功时：对方攻击力最低的怪兽攻击力下降400。",
        "target": {
          "owner": "opponent",
          "zone": "monster",
          "selector": "lowestAttack",
          "count": 1
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_49003308.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_42071342",
    "name": "暗黑海龙兵",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "water",
    "race": "sea_serpent",
    "level": 4,
    "attack": 1800,
    "defense": 1500,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：破坏对方1张魔法或陷阱卡。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "destroySpellTrap",
        "value": 1,
        "skillName": "暗潮破阵",
        "skillLabel": "登场技",
        "description": "召唤成功时：破坏对方1张魔法或陷阱卡。",
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_42071342.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_30532390",
    "name": "天空侦察者",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "wind",
    "race": "winged_beast",
    "level": 4,
    "attack": 1800,
    "defense": 600,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：从卡组将1只光属性怪兽加入手牌。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "searchDeck",
        "value": 1,
        "skillName": "天眼侦察",
        "skillLabel": "登场技",
        "description": "召唤成功时：从卡组将1只光属性怪兽加入手牌。",
        "target": {
          "owner": "self",
          "zone": "deck",
          "filters": {
            "type": "monster",
            "attribute": [
              "light"
            ]
          }
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_30532390.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_66672569",
    "name": "龙之僵尸",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "dark",
    "race": "zombie",
    "level": 3,
    "attack": 1600,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "被破坏时：己方1只4星以下怪兽攻击力与守备力上升400。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onDestroyed",
        "type": "buffAllyOnDestroy",
        "value": 400,
        "skillName": "腐龙遗念",
        "skillLabel": "遗志技",
        "description": "被破坏时：己方1只4星以下怪兽攻击力与守备力上升400。",
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_66672569.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_20277860",
    "name": "铠武者僵尸",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "dark",
    "race": "zombie",
    "level": 3,
    "attack": 1500,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "被破坏时：回复600LP。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onDestroyed",
        "type": "healPlayer",
        "value": 600,
        "skillName": "不死执念",
        "skillLabel": "遗志技",
        "description": "被破坏时：回复600LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_20277860.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_92667214",
    "name": "小丑僵尸",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "dark",
    "race": "zombie",
    "level": 2,
    "attack": 1350,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：对方随机丢弃1张手牌。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "discardCards",
        "value": 1,
        "skillName": "惊悚戏法",
        "skillLabel": "登场技",
        "description": "召唤成功时：对方随机丢弃1张手牌。",
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_92667214.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_41392891",
    "name": "小恶魔",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "dark",
    "race": "fiend",
    "level": 4,
    "attack": 1300,
    "defense": 1400,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：己方有盖放的后场时守备力上升400，否则攻击力上升400。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "conditionalBuff",
        "value": 400,
        "skillName": "恶魔契约",
        "skillLabel": "登场技",
        "description": "召唤成功时：己方有盖放的后场时守备力上升400，否则攻击力上升400。",
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_41392891.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_90357090",
    "name": "银牙狼",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "earth",
    "race": "beast",
    "level": 3,
    "attack": 1200,
    "defense": 800,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：这张卡攻击力上升400。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "buffSelfAttack",
        "value": 400,
        "skillName": "银牙撕咬",
        "skillLabel": "登场技",
        "description": "召唤成功时：这张卡攻击力上升400。",
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_90357090.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_87796900",
    "name": "要塞守护翼龙",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "wind",
    "race": "dragon",
    "level": 4,
    "attack": 1400,
    "defense": 1200,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：本回合只要己方场上还有其他怪兽，对方就不能攻击这张卡。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "priorityTarget",
        "value": 0,
        "skillName": "要塞守护",
        "skillLabel": "登场技",
        "description": "召唤成功时：本回合只要己方场上还有其他怪兽，对方就不能攻击这张卡。",
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_87796900.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_28279543",
    "name": "诅咒之龙",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "dark",
    "race": "dragon",
    "level": 5,
    "attack": 2000,
    "defense": 1500,
    "rarity": "N",
    "cost": 0,
    "description": "被破坏时：给予对方600点伤害。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onDestroyed",
        "type": "directDamage",
        "value": 600,
        "skillName": "诅咒之焰",
        "skillLabel": "遗志技",
        "description": "被破坏时：给予对方600点伤害。",
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_28279543.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_6368038",
    "name": "暗黑骑士盖亚",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "earth",
    "race": "warrior",
    "level": 7,
    "attack": 2300,
    "defense": 2100,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：破坏对方攻击力最高的怪兽。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "destroyTarget",
        "value": 0,
        "skillName": "螺旋枪杀",
        "skillLabel": "登场技",
        "description": "召唤成功时：破坏对方攻击力最高的怪兽。",
        "target": {
          "owner": "opponent",
          "zone": "monster",
          "selector": "highestAttack",
          "count": 1
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_6368038.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_30113682",
    "name": "审判者",
    "series": "starter_ygo",
    "type": "monster",
    "attribute": "earth",
    "race": "warrior",
    "level": 6,
    "attack": 2200,
    "defense": 1500,
    "rarity": "N",
    "cost": 0,
    "description": "召唤成功时：本回合追加1次通常召唤。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onSummon",
        "type": "additionalNormalSummon",
        "value": 1,
        "skillName": "最终审判",
        "skillLabel": "登场技",
        "description": "召唤成功时：本回合追加1次通常召唤。",
        "oncePerTurn": true,
        "hardOncePerTurn": true
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_30113682.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_53129443",
    "name": "黑洞",
    "series": "starter_ygo",
    "type": "spell",
    "attribute": "light",
    "race": null,
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "破坏对方场上攻击力最高的1只怪兽。",
    "enabled": true,
    "effects": [
      {
        "trigger": "manual",
        "type": "destroyTarget",
        "value": 0,
        "description": "破坏对方场上攻击力最高的1只怪兽。",
        "target": {
          "owner": "opponent",
          "zone": "monster",
          "selector": "highestAttack",
          "count": 1
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_53129443.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_83764718",
    "name": "死者苏生",
    "series": "starter_ygo",
    "type": "spell",
    "attribute": "light",
    "race": null,
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "将自己墓地1只怪兽加入手牌。",
    "enabled": true,
    "effects": [
      {
        "trigger": "manual",
        "type": "recoverMonster",
        "value": 0,
        "description": "将自己墓地1只怪兽加入手牌。"
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_83764718.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_66788016",
    "name": "地裂",
    "series": "starter_ygo",
    "type": "spell",
    "attribute": "light",
    "race": null,
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "破坏对方场上攻击力最低的1只怪兽。",
    "enabled": true,
    "effects": [
      {
        "trigger": "manual",
        "type": "destroyTarget",
        "value": 0,
        "description": "破坏对方场上攻击力最低的1只怪兽。",
        "target": {
          "owner": "opponent",
          "zone": "monster",
          "selector": "lowestAttack",
          "count": 1
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_66788016.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_19159413",
    "name": "除魔",
    "series": "starter_ygo",
    "type": "spell",
    "attribute": "light",
    "race": null,
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "破坏对方场上1张魔法或陷阱卡。",
    "enabled": true,
    "effects": [
      {
        "trigger": "manual",
        "type": "destroySpellTrap",
        "value": 0,
        "description": "破坏对方场上1张魔法或陷阱卡。"
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_19159413.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_51482758",
    "name": "陷阱拆除",
    "series": "starter_ygo",
    "type": "spell",
    "attribute": "light",
    "race": null,
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "破坏对方场上1张盖放卡。",
    "enabled": true,
    "effects": [
      {
        "trigger": "manual",
        "type": "destroySpellTrap",
        "value": 0,
        "description": "破坏对方场上1张盖放卡。"
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_51482758.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_55144522",
    "name": "强欲之壶",
    "series": "starter_ygo",
    "type": "spell",
    "attribute": "light",
    "race": null,
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "抽2张卡。",
    "enabled": true,
    "effects": [
      {
        "trigger": "manual",
        "type": "drawCards",
        "value": 2,
        "description": "抽2张卡。"
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_55144522.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_79571449",
    "name": "天使的施舍",
    "series": "starter_ygo",
    "type": "spell",
    "attribute": "light",
    "race": null,
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "抽3张卡。",
    "enabled": true,
    "effects": [
      {
        "trigger": "manual",
        "type": "drawCards",
        "value": 3,
        "description": "抽3张卡。"
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_79571449.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_72302403",
    "name": "光之护封剑",
    "series": "starter_ygo",
    "type": "spell",
    "attribute": "light",
    "race": null,
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "对方攻击力最高的怪兽本回合不能攻击。",
    "enabled": true,
    "effects": [
      {
        "trigger": "manual",
        "type": "lockAttack",
        "value": 1,
        "description": "对方攻击力最高的怪兽本回合不能攻击。",
        "target": {
          "owner": "opponent",
          "zone": "monster",
          "selector": "highestAttack",
          "count": 1
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_72302403.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_4031928",
    "name": "心变",
    "series": "starter_ygo",
    "type": "spell",
    "attribute": "light",
    "race": null,
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "对方攻击力最高的怪兽攻击力下降500。",
    "enabled": true,
    "effects": [
      {
        "trigger": "manual",
        "type": "debuffEnemyAttack",
        "value": 500,
        "description": "对方攻击力最高的怪兽攻击力下降500。",
        "target": {
          "owner": "opponent",
          "zone": "monster",
          "selector": "highestAttack",
          "count": 1
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_4031928.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_19523799",
    "name": "火刑",
    "series": "starter_ygo",
    "type": "spell",
    "attribute": "light",
    "race": null,
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "给予对方500点伤害。",
    "enabled": true,
    "effects": [
      {
        "trigger": "manual",
        "type": "directDamage",
        "value": 500,
        "description": "给予对方500点伤害。"
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_19523799.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_84257639",
    "name": "治愈之神迪安·凯特",
    "series": "starter_ygo",
    "type": "spell",
    "attribute": "light",
    "race": null,
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "回复800LP。",
    "enabled": true,
    "effects": [
      {
        "trigger": "manual",
        "type": "healPlayer",
        "value": 800,
        "description": "回复800LP。"
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_84257639.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_25880422",
    "name": "守备封禁",
    "series": "starter_ygo",
    "type": "spell",
    "attribute": "light",
    "race": null,
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "对方守备力最高的怪兽守备力下降500。",
    "enabled": true,
    "effects": [
      {
        "trigger": "manual",
        "type": "debuffEnemyDefense",
        "value": 500,
        "description": "对方守备力最高的怪兽守备力下降500。",
        "target": {
          "owner": "opponent",
          "zone": "monster",
          "selector": "highestAttack",
          "count": 1
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_25880422.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_4206964",
    "name": "落穴",
    "series": "starter_ygo",
    "type": "trap",
    "attribute": "dark",
    "race": null,
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "对方攻击宣言时：破坏攻击怪兽。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onAttacked",
        "type": "destroyAttacker",
        "value": 0,
        "description": "对方攻击宣言时：破坏攻击怪兽。"
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "counter",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_4206964.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_44095762",
    "name": "神圣防护罩－反射镜力－",
    "series": "starter_ygo",
    "type": "trap",
    "attribute": "dark",
    "race": null,
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "对方攻击宣言时：那次攻击无效，并破坏对方全部攻击表示怪兽。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onAttacked",
        "type": "destroyAllAttackers",
        "value": 0,
        "description": "对方攻击宣言时：那次攻击无效，并破坏对方全部攻击表示怪兽。"
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "counter",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_44095762.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_12607053",
    "name": "和睦的使者",
    "series": "starter_ygo",
    "type": "trap",
    "attribute": "dark",
    "race": null,
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "对方攻击宣言时：本次伤害减少1000。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onAttacked",
        "type": "reduceDamage",
        "value": 1000,
        "description": "对方攻击宣言时：本次伤害减少1000。"
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "counter",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_12607053.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_17814387",
    "name": "援军",
    "series": "starter_ygo",
    "type": "trap",
    "attribute": "dark",
    "race": null,
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "受到攻击时：己方怪兽攻击力上升500。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onAttacked",
        "type": "buffSelfAttack",
        "value": 500,
        "description": "受到攻击时：己方怪兽攻击力上升500。"
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "counter",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_17814387.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_44209392",
    "name": "城壁",
    "series": "starter_ygo",
    "type": "trap",
    "attribute": "dark",
    "race": null,
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "受到攻击时：己方怪兽守备力上升500。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onAttacked",
        "type": "buffSelfDefense",
        "value": 500,
        "description": "受到攻击时：己方怪兽守备力上升500。"
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "counter",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_44209392.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_83887306",
    "name": "夹击",
    "series": "starter_ygo",
    "type": "trap",
    "attribute": "dark",
    "race": null,
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "对方攻击宣言时：那次攻击无效，并反击700点伤害。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onAttacked",
        "type": "counterAndDamage",
        "value": 700,
        "description": "对方攻击宣言时：那次攻击无效，并反击700点伤害。"
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "counter",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_83887306.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_80604091",
    "name": "血之代偿",
    "series": "starter_ygo",
    "type": "trap",
    "attribute": "dark",
    "race": null,
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "受到攻击时：回复500LP。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onAttacked",
        "type": "healPlayer",
        "value": 500,
        "description": "受到攻击时：回复500LP。"
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "counter",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_80604091.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_24068492",
    "name": "停战协定",
    "series": "starter_ygo",
    "type": "trap",
    "attribute": "dark",
    "race": null,
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "对方攻击宣言时：给予对方400点伤害。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onAttacked",
        "type": "directDamage",
        "value": 400,
        "description": "对方攻击宣言时：给予对方400点伤害。"
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "counter",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_24068492.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_77622396",
    "name": "反转陷阱",
    "series": "starter_ygo",
    "type": "trap",
    "attribute": "dark",
    "race": null,
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "对方攻击宣言时：本次伤害减少800。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onAttacked",
        "type": "reduceDamage",
        "value": 800,
        "description": "对方攻击宣言时：本次伤害减少800。"
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "counter",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_77622396.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_50045299",
    "name": "龙族封印之壶",
    "series": "starter_ygo",
    "type": "trap",
    "attribute": "dark",
    "race": null,
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "对方攻击宣言时：攻击怪兽本回合不能再次攻击。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onAttacked",
        "type": "cannotAttack",
        "value": 1,
        "description": "对方攻击宣言时：攻击怪兽本回合不能再次攻击。"
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "counter",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_50045299.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_96355986",
    "name": "魔法筒枪",
    "series": "starter_ygo",
    "type": "trap",
    "attribute": "dark",
    "race": null,
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "对方攻击宣言时：反射500点伤害。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onAttacked",
        "type": "reflectDamage",
        "value": 500,
        "description": "对方攻击宣言时：反射500点伤害。"
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "counter",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_96355986.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "ygo_n_77414722",
    "name": "魔法干扰阵",
    "series": "starter_ygo",
    "type": "trap",
    "attribute": "dark",
    "race": null,
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "N",
    "cost": 0,
    "description": "对方攻击宣言时：本次伤害减少1200。",
    "enabled": true,
    "effects": [
      {
        "trigger": "onAttacked",
        "type": "reduceDamage",
        "value": 1200,
        "description": "对方攻击宣言时：本次伤害减少1200。"
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "counter",
      "priority": 0
    },
    "image": "./assets/cards/restored-portraits/ygo_n_77414722.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_001",
    "name": "白庭双生·终幕",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "light",
    "race": "spellcaster",
    "level": 7,
    "attack": 2960,
    "defense": 2500,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "shelter",
        "trigger": "onSummon",
        "skillName": "圣域裁决·终幕",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 0
        }
      },
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "余响·构思",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "description": "【圣域裁决·终幕】通常召唤成功时，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效。\n【余响·构思】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:token M:exchange D:inherit => shelter",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "白庭双生·终幕",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_001.jpg",
      "motif": "终幕",
      "direction": "灵魂链接",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": "庇护 → 构思"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_001.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_002",
    "name": "粉樱星轨·弥音",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "wind",
    "race": "spellcaster",
    "level": 7,
    "attack": 2960,
    "defense": 2500,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "exchange",
        "trigger": "manual",
        "skillName": "弥音·交替",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己一只表侧怪兽返回手牌，再将手牌第一只4星以下怪兽特殊召唤为守备表示。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 4,
          "draw": 0
        }
      },
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "余响·蓄势",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 150
        }
      }
    ],
    "description": "【弥音·交替】主要阶段，同名此效果每回合1次：将自己一只表侧怪兽返回手牌，再将手牌第一只4星以下怪兽特殊召唤为守备表示。\n【余响·蓄势】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:scout M:charge M:burst => exchange",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "粉樱星轨·弥音",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_002.jpg",
      "motif": "弥音",
      "direction": "融合合体",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": "交替 → 蓄势"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_002.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_003",
    "name": "浊心斯卡蒂·深海夜宴",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "dark",
    "race": "spellcaster",
    "level": 7,
    "attack": 2960,
    "defense": 2500,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "exile",
        "trigger": "manual",
        "skillName": "深海潮歌·深海夜宴",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽送入异界区；1个结束阶段后回到场上（守备表示、攻击力下降300、效果封印1回合）。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "turns": 1,
          "penalty": 300,
          "self": false
        }
      },
      {
        "type": "themedAction",
        "action": "ward",
        "trigger": "manual",
        "skillName": "余响·守护",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        }
      }
    ],
    "description": "【深海潮歌·深海夜宴】主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽送入异界区；1个结束阶段后回到场上（守备表示、攻击力下降300、效果封印1回合）。\n【余响·守护】主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "M:exile => exile",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "浊心斯卡蒂·深海夜宴",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_003.jpg",
      "motif": "深海夜宴",
      "direction": "终局演出",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": " → 界限"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_003.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_004",
    "name": "曦火圣女·晨祷",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "fire",
    "race": "spellcaster",
    "level": 7,
    "attack": 2960,
    "defense": 2500,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "sanctuary",
        "trigger": "onSummon",
        "skillName": "圣域裁决·晨祷",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：将自己墓地最后1张卡除外；恢复1100LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "heal": 1100
        }
      },
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "manual",
        "skillName": "余响·寻找",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "description": "【圣域裁决·晨祷】通常召唤成功时，同名此效果每回合1次：将自己墓地最后1张卡除外；恢复1100LP。\n【余响·寻找】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:sanctuary M:purify D:inherit => sanctuary",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "曦火圣女·晨祷",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_004.jpg",
      "motif": "晨祷",
      "direction": "日夜循环",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "献祭祈愿 → 寻找伙伴"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_004.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_005",
    "name": "初音未来·星海镜音",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "water",
    "race": "spellcaster",
    "level": 7,
    "attack": 2960,
    "defense": 2500,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "onTurnEnd",
        "skillName": "未来音浪·星海镜音",
        "skillLabel": "结束阶段技",
        "description": "自己的结束阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升200；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 200
        }
      },
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "余响·构思",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "description": "【未来音浪·星海镜音】自己的结束阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升200；移除指示物时失去对应的提升。\n【余响·构思】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:study M:exchange E:chorus => charge",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "初音未来·星海镜音",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_005.jpg",
      "motif": "星海镜音",
      "direction": "蓄力咏唱",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": "蓄势 → 构思"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_005.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_006",
    "name": "浊心斯卡蒂·霜海凛冬",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "dark",
    "race": "spellcaster",
    "level": 7,
    "attack": 2960,
    "defense": 2500,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "freeze",
        "trigger": "onSummon",
        "skillName": "深海潮歌·霜海凛冬",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：支付600LP；将对方一只可取对象表侧怪兽变为守备表示，直到下个回合结束不能攻击或手动改变表示形式。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 0
        },
        "cost": {
          "type": "payLife",
          "value": 600
        }
      },
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "余响·蓄势",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 150
        }
      }
    ],
    "description": "【深海潮歌·霜海凛冬】通常召唤成功时，同名此效果每回合1次：支付600LP；将对方一只可取对象表侧怪兽变为守备表示，直到下个回合结束不能攻击或手动改变表示形式。\n【余响·蓄势】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "control",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:freeze M:recycle D:recover => freeze",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "浊心斯卡蒂·霜海凛冬",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_006.jpg",
      "motif": "霜海凛冬",
      "direction": "冰冻封锁",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "静止 → 蓄势"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_006.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_007",
    "name": "史尔特尔·熔核烈歌",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "fire",
    "race": "spellcaster",
    "level": 7,
    "attack": 2960,
    "defense": 2500,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "ignite",
        "trigger": "manual",
        "skillName": "莱万汀·熔核烈歌",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置3层灼烧；其控制者每个结束阶段受到400×层数伤害，随后层数-1（上限3层）。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "stacks": 3,
          "damage": 400
        }
      },
      {
        "type": "themedAction",
        "action": "ward",
        "trigger": "manual",
        "skillName": "余响·守护",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        }
      }
    ],
    "description": "【莱万汀·熔核烈歌】主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置3层灼烧；其控制者每个结束阶段受到400×层数伤害，随后层数-1（上限3层）。\n【余响·守护】主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "M:ignite => ignite",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "史尔特尔·熔核烈歌",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_007.jpg",
      "motif": "熔核烈歌",
      "direction": "献祭爆发",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": " → 界限"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_007.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_008",
    "name": "焰星旅者·可莉",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "fire",
    "race": "spellcaster",
    "level": 7,
    "attack": 2960,
    "defense": 2500,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "bomb",
        "trigger": "manual",
        "skillName": "轰轰火花·可莉",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置爆破标记；本回合结束时破坏该怪兽，提前离场则标记失效。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "damage": 0
        }
      },
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "manual",
        "skillName": "余响·寻找",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "description": "【轰轰火花·可莉】主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置爆破标记；本回合结束时破坏该怪兽，提前离场则标记失效。\n【余响·寻找】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:charge M:bomb M:burst => bomb",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "焰星旅者·可莉",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_008.jpg",
      "motif": "可莉",
      "direction": "炸弹延迟",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "引爆 → 寻找伙伴"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_008.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_009",
    "name": "青月人偶师·幽兰",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "water",
    "race": "spellcaster",
    "level": 7,
    "attack": 2960,
    "defense": 2500,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "token",
        "trigger": "onSummon",
        "skillName": "傀儡领域·幽兰",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：特殊召唤1只0攻1100守、1星的守备衍生物，不能作为上级召唤的祭品。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "attack": 0,
          "defense": 1100
        }
      },
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "余响·构思",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "description": "【傀儡领域·幽兰】通常召唤成功时，同名此效果每回合1次：特殊召唤1只0攻1100守、1星的守备衍生物，不能作为上级召唤的祭品。\n【余响·构思】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:token M:exchange D:recover => token",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "青月人偶师·幽兰",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_009.jpg",
      "motif": "幽兰",
      "direction": "分裂增殖",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": "替身 → 构思"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_009.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_010",
    "name": "御坂美琴·超电磁炮",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "light",
    "race": "spellcaster",
    "level": 7,
    "attack": 2640,
    "defense": 2820,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "railgun",
        "trigger": "manual",
        "skillName": "超电磁炮",
        "params": {
          "charges": 2,
          "cost": 700
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "skillLabel": "主动技",
        "description": "自己的主要阶段，同名此效果每回合1次：移除自身2个蓄力指示物及其对应攻击力提升，支付700LP；将对方一只可取对象表侧怪兽除外。"
      },
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "电荷积蓄",
        "params": {
          "amount": 200
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "skillLabel": "主动技",
        "description": "自己的主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升200；移除指示物时失去对应的提升。"
      }
    ],
    "description": "【超电磁炮】自己的主要阶段，同名此效果每回合1次：移除自身2个蓄力指示物及其对应攻击力提升，支付700LP；将对方一只可取对象表侧怪兽除外。\n【电荷积蓄】自己的主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升200；移除指示物时失去对应的提升。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "strategy-v1:picture_ssr7_010",
    "ruleTier": "SSR",
    "rulesVersion": "2026-10-strategy-v1",
    "designNotes": {
      "cardName": "御坂美琴·超电磁炮",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_010.jpg",
      "motif": "超电磁炮",
      "direction": "超载透支",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": "两次蓄力、700LP及对应攻击增益换取除外"
    },
    "member": null,
    "strategyDesign": {
      "role": "蓄力后的精准解场",
      "tradeoff": "两次蓄力、700LP及对应攻击增益换取除外",
      "counter": "蓄力完成前移除或封印，避免堆积单一大怪"
    },
    "image": "./assets/cards/restored-portraits/picture_ssr7_010.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_011",
    "name": "冰冠龙姬·苍鳞",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "water",
    "race": "spellcaster",
    "level": 7,
    "attack": 2650,
    "defense": 2810,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "freeze",
        "trigger": "onSummon",
        "skillName": "冰晶领域·苍鳞",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：支付600LP；将对方一只可取对象表侧怪兽变为守备表示，直到下个回合结束不能攻击或手动改变表示形式，其攻击力下降100。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 100
        },
        "cost": {
          "type": "payLife",
          "value": 600
        }
      },
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "余响·蓄势",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 150
        }
      }
    ],
    "description": "【冰晶领域·苍鳞】通常召唤成功时，同名此效果每回合1次：支付600LP；将对方一只可取对象表侧怪兽变为守备表示，直到下个回合结束不能攻击或手动改变表示形式，其攻击力下降100。\n【余响·蓄势】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "control",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:freeze M:ward D:inherit => freeze",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "冰冠龙姬·苍鳞",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_011.jpg",
      "motif": "苍鳞",
      "direction": "冰冻封锁",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "静止 → 蓄势"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_011.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_012",
    "name": "斯卡蒂·黑潮双刃",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "dark",
    "race": "spellcaster",
    "level": 7,
    "attack": 3050,
    "defense": 2410,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "深海潮歌·黑潮双刃",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升300；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        }
      },
      {
        "type": "themedAction",
        "action": "ward",
        "trigger": "manual",
        "skillName": "余响·守护",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        }
      }
    ],
    "description": "【深海潮歌·黑潮双刃】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升300；移除指示物时失去对应的提升。\n【余响·守护】主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:prepare M:twin D:recover => charge",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "斯卡蒂·黑潮双刃",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_012.jpg",
      "motif": "黑潮双刃",
      "direction": "装备成长",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": "蓄势 → 界限"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_012.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_013",
    "name": "能天使·红莲铳火",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "fire",
    "race": "spellcaster",
    "level": 7,
    "attack": 3050,
    "defense": 2410,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "bleed",
        "trigger": "manual",
        "skillName": "过载模式·红莲铳火",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置2层出血；出血怪兽每次参与战斗后，其控制者受到500×层数伤害，随后层数-1。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "stacks": 2,
          "damage": 500
        }
      },
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "manual",
        "skillName": "余响·寻找",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "description": "【过载模式·红莲铳火】主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置2层出血；出血怪兽每次参与战斗后，其控制者受到500×层数伤害，随后层数-1。\n【余响·寻找】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "M:bleed => bleed",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "能天使·红莲铳火",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_013.jpg",
      "motif": "红莲铳火",
      "direction": "灼烧爆发",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": " → 寻找伙伴"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_013.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_014",
    "name": "阿米娅·星屑天幕",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "light",
    "race": "spellcaster",
    "level": 7,
    "attack": 3050,
    "defense": 2410,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "curse",
        "trigger": "manual",
        "skillName": "奇美拉·星屑天幕",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽施加诅咒：其效果无效、不能作为上级召唤的祭品；被破坏时其控制者受到500×层数伤害。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "stacks": 2,
          "damage": 500
        }
      },
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "余响·构思",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "description": "【奇美拉·星屑天幕】主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽施加诅咒：其效果无效、不能作为上级召唤的祭品；被破坏时其控制者受到500×层数伤害。\n【余响·构思】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "M:curse => curse",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "阿米娅·星屑天幕",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_014.jpg",
      "motif": "星屑天幕",
      "direction": "指挥编队",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": " → 构思"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_014.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_015",
    "name": "煌·炎锯镇岳",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "earth",
    "race": "spellcaster",
    "level": 7,
    "attack": 3040,
    "defense": 2420,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "bleed",
        "trigger": "manual",
        "skillName": "沸腾爆裂·炎锯镇岳",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置1层出血；出血怪兽每次参与战斗后，其控制者受到700×层数伤害，随后层数-1。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "stacks": 1,
          "damage": 700
        }
      },
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "余响·蓄势",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 150
        }
      }
    ],
    "description": "【沸腾爆裂·炎锯镇岳】主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置1层出血；出血怪兽每次参与战斗后，其控制者受到700×层数伤害，随后层数-1。\n【余响·蓄势】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "M:bleed => bleed",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "煌·炎锯镇岳",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_015.jpg",
      "motif": "炎锯镇岳",
      "direction": "灼烧爆发",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": " → 蓄势"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_015.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_016",
    "name": "W·赤痕爆破",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "light",
    "race": "spellcaster",
    "level": 7,
    "attack": 3040,
    "defense": 2420,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "detonate",
        "trigger": "manual",
        "skillName": "D12·赤痕爆破",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置1层灼烧，然后立即引爆其身上全部灼烧层数：每层使其控制者受到750点伤害；若其带有剧毒，同时引爆剧毒：每层给对方全体表侧怪兽的守备力下降300，守备力变为0的破坏。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "stacks": 1,
          "damage": 750
        }
      },
      {
        "type": "themedAction",
        "action": "ward",
        "trigger": "manual",
        "skillName": "余响·守护",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        }
      }
    ],
    "description": "【D12·赤痕爆破】主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置1层灼烧，然后立即引爆其身上全部灼烧层数：每层使其控制者受到750点伤害；若其带有剧毒，同时引爆剧毒：每层给对方全体表侧怪兽的守备力下降300，守备力变为0的破坏。\n【余响·守护】主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "M:detonate => detonate",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "W·赤痕爆破",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_016.jpg",
      "motif": "赤痕爆破",
      "direction": "倒计时危机",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": " → 界限"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_016.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_018",
    "name": "天狼机巧·苍牙",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "dark",
    "race": "spellcaster",
    "level": 7,
    "attack": 2710,
    "defense": 2750,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "deploy",
        "trigger": "manual",
        "skillName": "傀儡领域·苍牙",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将手牌中第一只4星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 4,
          "heal": 0
        }
      },
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "余响·构思",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "description": "【傀儡领域·苍牙】主要阶段，同名此效果每回合1次：将手牌中第一只4星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效。\n【余响·构思】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:scout M:deploy D:inherit => deploy",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "天狼机巧·苍牙",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_018.jpg",
      "motif": "苍牙",
      "direction": "指挥编队",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.12,
      "resourcePlan": "登台 → 构思"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_018.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_019",
    "name": "圣辉裁决·金律",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "fire",
    "race": "spellcaster",
    "level": 7,
    "attack": 2720,
    "defense": 2740,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "scry",
        "trigger": "manual",
        "skillName": "圣域裁决·金律",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶3张卡，并按怪兽、魔法、陷阱的顺序重新排列在卡组顶。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 3
        }
      },
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "余响·蓄势",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 150
        }
      }
    ],
    "description": "【圣域裁决·金律】主要阶段，同名此效果每回合1次：展示卡组顶3张卡，并按怪兽、魔法、陷阱的顺序重新排列在卡组顶。\n【余响·蓄势】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:purify M:seal D:inherit => scry",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "圣辉裁决·金律",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_019.jpg",
      "motif": "金律",
      "direction": "弱点属性",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": "观星 → 蓄势"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_019.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_020",
    "name": "六花联奏·虹誓",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "water",
    "race": "spellcaster",
    "level": 7,
    "attack": 2720,
    "defense": 2740,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "chorus",
        "trigger": "onTurnEnd",
        "skillName": "虹誓·合奏",
        "skillLabel": "结束阶段技",
        "description": "自己的结束阶段，同名此效果每回合1次：自己场上有至少2种属性的表侧怪兽时，抽1张卡。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2,
          "draw": 1,
          "heal": 0
        }
      },
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "余响·蓄势",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 150
        }
      }
    ],
    "description": "【虹誓·合奏】自己的结束阶段，同名此效果每回合1次：自己场上有至少2种属性的表侧怪兽时，抽1张卡。\n【余响·蓄势】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:scout M:deploy E:chorus => chorus",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "六花联奏·虹誓",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_020.jpg",
      "motif": "虹誓",
      "direction": "乐队合奏",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": "合奏 → 蓄势"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_020.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_021",
    "name": "金羽龙骑·破晓",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "dark",
    "race": "spellcaster",
    "level": 7,
    "attack": 2730,
    "defense": 2730,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "pierce",
        "trigger": "manual",
        "skillName": "龙魂咆哮·破晓",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：自身本回合获得贯穿守备的战斗伤害。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 0
        }
      },
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "余响·构思",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "description": "【龙魂咆哮·破晓】主要阶段，同名此效果每回合1次：自身本回合获得贯穿守备的战斗伤害。\n【余响·构思】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:ward M:pierce D:inherit => pierce",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "金羽龙骑·破晓",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_021.jpg",
      "motif": "破晓",
      "direction": "日夜循环",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "贯穿 → 构思"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_021.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_022",
    "name": "白狐剑巫·千刃",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "fire",
    "race": "spellcaster",
    "level": 7,
    "attack": 2740,
    "defense": 2720,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "twin",
        "trigger": "manual",
        "skillName": "千刃·连击",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：支付600LP；自身本回合可以攻击2次。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "cost": 600
        }
      },
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "manual",
        "skillName": "余响·寻找",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "description": "【千刃·连击】主要阶段，同名此效果每回合1次：支付600LP；自身本回合可以攻击2次。\n【余响·寻找】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:purify M:twin D:recover => twin",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "白狐剑巫·千刃",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_022.jpg",
      "motif": "千刃",
      "direction": "连击追击",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.12,
      "resourcePlan": "连击 → 寻找伙伴"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_022.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_023",
    "name": "蓝发静默者·阶梯",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "fire",
    "race": "spellcaster",
    "level": 7,
    "attack": 3100,
    "defense": 2330,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "sleep",
        "trigger": "manual",
        "skillName": "阶梯·幻梦",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽变为里侧守备表示。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 0
        }
      },
      {
        "type": "themedAction",
        "action": "ward",
        "trigger": "manual",
        "skillName": "余响·守护",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        }
      }
    ],
    "description": "【阶梯·幻梦】主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽变为里侧守备表示。\n【余响·守护】主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "control",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:study M:sleep D:recover => sleep",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "蓝发静默者·阶梯",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_023.png",
      "motif": "阶梯",
      "direction": "手札伪装",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.12,
      "resourcePlan": "幻梦 → 界限"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_023.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_024",
    "name": "金庭歌者·夜曲",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "water",
    "race": "spellcaster",
    "level": 7,
    "attack": 3100,
    "defense": 2330,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "chorus",
        "trigger": "onTurnEnd",
        "skillName": "月影终式·夜曲",
        "skillLabel": "结束阶段技",
        "description": "自己的结束阶段，同名此效果每回合1次：自己场上有至少2种属性的表侧怪兽时，抽1张卡，并恢复350LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2,
          "draw": 1,
          "heal": 350
        }
      },
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "余响·蓄势",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 150
        }
      }
    ],
    "description": "【月影终式·夜曲】自己的结束阶段，同名此效果每回合1次：自己场上有至少2种属性的表侧怪兽时，抽1张卡，并恢复350LP。\n【余响·蓄势】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:recover M:recycle E:chorus => chorus",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "金庭歌者·夜曲",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_024.jpg",
      "motif": "夜曲",
      "direction": "日夜循环",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "合奏 → 蓄势"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_024.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_028",
    "name": "红棘圣女·荆冠",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "fire",
    "race": "spellcaster",
    "level": 7,
    "attack": 2800,
    "defense": 2660,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "poison",
        "trigger": "manual",
        "skillName": "圣域裁决·荆冠",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置毒印；本回合结束时，其控制者受到650伤害，并移除毒印。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "damage": 650
        }
      },
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "余响·蓄势",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 150
        }
      }
    ],
    "description": "【圣域裁决·荆冠】主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置毒印；本回合结束时，其控制者受到650伤害，并移除毒印。\n【余响·蓄势】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:shelter M:poison D:inherit => poison",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "红棘圣女·荆冠",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_028.jpg",
      "motif": "荆冠",
      "direction": "毒印控制",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.12,
      "resourcePlan": "毒蝶 → 蓄势"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_028.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_029",
    "name": "红棘圣女·终花",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "light",
    "race": "spellcaster",
    "level": 7,
    "attack": 2800,
    "defense": 2660,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "poison",
        "trigger": "manual",
        "skillName": "圣域裁决·终花",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置毒印；本回合结束时，其控制者受到550伤害，并移除毒印。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "damage": 550
        }
      },
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "余响·构思",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "description": "【圣域裁决·终花】主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置毒印；本回合结束时，其控制者受到550伤害，并移除毒印。\n【余响·构思】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:prepare M:poison D:revive => poison",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "红棘圣女·终花",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_029.jpg",
      "motif": "终花",
      "direction": "毒印控制",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.12,
      "resourcePlan": "毒蝶 → 构思"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_029.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_030",
    "name": "初音未来·晴空舞台",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "earth",
    "race": "spellcaster",
    "level": 7,
    "attack": 2810,
    "defense": 2650,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "chorus",
        "trigger": "onTurnEnd",
        "skillName": "未来音浪·晴空舞台",
        "skillLabel": "结束阶段技",
        "description": "自己的结束阶段，同名此效果每回合1次：自己场上有至少2种属性的表侧怪兽时，抽1张卡，并恢复650LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2,
          "draw": 1,
          "heal": 650
        }
      },
      {
        "type": "themedAction",
        "action": "ward",
        "trigger": "manual",
        "skillName": "余响·守护",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        }
      }
    ],
    "description": "【未来音浪·晴空舞台】自己的结束阶段，同名此效果每回合1次：自己场上有至少2种属性的表侧怪兽时，抽1张卡，并恢复650LP。\n【余响·守护】主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:deploy M:study E:chorus => chorus",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "初音未来·晴空舞台",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_030.jpg",
      "motif": "晴空舞台",
      "direction": "观众应援",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": "合奏 → 界限"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_030.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_032",
    "name": "若叶睦·沉默枷锁",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "wind",
    "race": "spellcaster",
    "level": 7,
    "attack": 2820,
    "defense": 2640,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "curse",
        "trigger": "onSummon",
        "skillName": "沉默琴弦·沉默枷锁",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：支付600LP；给对方一只可取对象表侧怪兽施加诅咒：其效果无效、不能作为上级召唤的祭品；被破坏时其控制者受到600×层数伤害。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "stacks": 1,
          "damage": 600
        },
        "cost": {
          "type": "payLife",
          "value": 600
        }
      },
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "余响·构思",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "description": "【沉默琴弦·沉默枷锁】通常召唤成功时，同名此效果每回合1次：支付600LP；给对方一只可取对象表侧怪兽施加诅咒：其效果无效、不能作为上级召唤的祭品；被破坏时其控制者受到600×层数伤害。\n【余响·构思】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:curse => curse",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "若叶睦·沉默枷锁",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_032.jpg",
      "motif": "沉默枷锁",
      "direction": "能力封印",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": " → 构思"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_032.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_037",
    "name": "蝴蝶忍·蝶舞清影",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "fire",
    "race": "spellcaster",
    "level": 7,
    "attack": 2880,
    "defense": 2580,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "poison",
        "trigger": "onSummon",
        "skillName": "虫之呼吸·毒刃·蝶舞清影",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：支付600LP；给对方一只可取对象表侧怪兽放置毒印；本回合结束时，其控制者受到800伤害，并移除毒印。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "damage": 800
        },
        "cost": {
          "type": "payLife",
          "value": 600
        }
      },
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "余响·蓄势",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 150
        }
      }
    ],
    "description": "【虫之呼吸·毒刃·蝶舞清影】通常召唤成功时，同名此效果每回合1次：支付600LP；给对方一只可取对象表侧怪兽放置毒印；本回合结束时，其控制者受到800伤害，并移除毒印。\n【余响·蓄势】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:poison M:sleep D:purify => poison",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "蝴蝶忍·蝶舞清影",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_037.jpg",
      "motif": "蝶舞清影",
      "direction": "毒印控制",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "毒蝶 → 蓄势"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_037.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_038",
    "name": "若叶睦·Mortis礼装",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "fire",
    "race": "spellcaster",
    "level": 7,
    "attack": 2880,
    "defense": 2580,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "burst",
        "trigger": "onSummon",
        "skillName": "沉默琴弦·Mortis礼装",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：支付800LP；将对方一只可取对象表侧怪兽除外。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "cost": 800
        }
      },
      {
        "type": "themedAction",
        "action": "ward",
        "trigger": "manual",
        "skillName": "余响·守护",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        }
      }
    ],
    "description": "【沉默琴弦·Mortis礼装】通常召唤成功时，同名此效果每回合1次：支付800LP；将对方一只可取对象表侧怪兽除外。\n【余响·守护】主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:ward M:seal D:recover => burst",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "若叶睦·Mortis礼装",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_038.jpg",
      "motif": "Mortis礼装",
      "direction": "变身解放",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": "解放 → 界限"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_038.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_042",
    "name": "长崎爽世·迷茫独白",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "dark",
    "race": "spellcaster",
    "level": 7,
    "attack": 2890,
    "defense": 2570,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "emotion",
        "trigger": "onSummon",
        "skillName": "迷茫独白·决意",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：抽1张卡；若自己LP不高于4000或墓地有至少5张卡，自身攻击力再永久上升400。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "lpThreshold": 4000,
          "graveyardCount": 5,
          "draw": 1,
          "amount": 400
        }
      },
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "余响·蓄势",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 150
        }
      }
    ],
    "description": "【迷茫独白·决意】通常召唤成功时，同名此效果每回合1次：抽1张卡；若自己LP不高于4000或墓地有至少5张卡，自身攻击力再永久上升400。\n【余响·蓄势】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:emotion => emotion",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "长崎爽世·迷茫独白",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_042.jpg",
      "motif": "迷茫独白",
      "direction": "情绪觉醒",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "情绪觉醒 → 蓄势"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_042.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_043",
    "name": "丰川祥子·雪夜独奏",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "fire",
    "race": "spellcaster",
    "level": 7,
    "attack": 2900,
    "defense": 2560,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "paralyze",
        "trigger": "onSummon",
        "skillName": "人偶键盘·雪夜独奏",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：支付600LP；将对方一只可取对象表侧怪兽麻痹：直到下个回合结束不能攻击或改变表示形式。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 1,
          "amount": 0,
          "gamble": false
        },
        "cost": {
          "type": "payLife",
          "value": 600
        }
      },
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "余响·构思",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "description": "【人偶键盘·雪夜独奏】通常召唤成功时，同名此效果每回合1次：支付600LP；将对方一只可取对象表侧怪兽麻痹：直到下个回合结束不能攻击或改变表示形式。\n【余响·构思】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:paralyze => paralyze",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "丰川祥子·雪夜独奏",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_043.jpg",
      "motif": "雪夜独奏",
      "direction": "日夜循环",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": " → 构思"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_043.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_046",
    "name": "山田凉·雨中独奏",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "light",
    "race": "spellcaster",
    "level": 7,
    "attack": 2970,
    "defense": 2490,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "prepare",
        "trigger": "onSummon",
        "skillName": "低音过载·雨中独奏",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：将卡组顶1张卡送入墓地。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 1
        }
      },
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "余响·蓄势",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 150
        }
      }
    ],
    "description": "【低音过载·雨中独奏】通常召唤成功时，同名此效果每回合1次：将卡组顶1张卡送入墓地。\n【余响·蓄势】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:prepare M:study D:recycle => prepare",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "山田凉·雨中独奏",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_046.jpg",
      "motif": "雨中独奏",
      "direction": "天气场景",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "积累记忆 → 蓄势"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_046.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_053",
    "name": "阿米娅·红线残响",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "fire",
    "race": "spellcaster",
    "level": 7,
    "attack": 2650,
    "defense": 2810,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "recall",
        "trigger": "manual",
        "skillName": "奇美拉·意志共鸣·红线残响",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己除外区最后1张卡加入手牌。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 1,
          "draw": 0,
          "heal": 0
        }
      },
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "manual",
        "skillName": "余响·寻找",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "description": "【奇美拉·意志共鸣·红线残响】主要阶段，同名此效果每回合1次：将自己除外区最后1张卡加入手牌。\n【余响·寻找】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:prepare M:recall D:inherit => recall",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "阿米娅·红线残响",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_053.png",
      "motif": "红线残响",
      "direction": "记忆碎片",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "越界归来 → 寻找伙伴"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_053.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_054",
    "name": "初音未来·水镜",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "water",
    "race": "spellcaster",
    "level": 7,
    "attack": 2660,
    "defense": 2800,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "sleep",
        "trigger": "onSummon",
        "skillName": "未来音浪·水镜",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：支付600LP；将对方一只可取对象表侧怪兽变为里侧守备表示，其守备力下降100。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 100
        },
        "cost": {
          "type": "payLife",
          "value": 600
        }
      },
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "余响·构思",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "description": "【未来音浪·水镜】通常召唤成功时，同名此效果每回合1次：支付600LP；将对方一只可取对象表侧怪兽变为里侧守备表示，其守备力下降100。\n【余响·构思】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "control",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:sleep M:recycle E:chorus => sleep",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "初音未来·水镜",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_054.png",
      "motif": "水镜",
      "direction": "反转控制",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "幻梦 → 构思"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_054.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_055",
    "name": "初音未来·花海共鸣",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "light",
    "race": "spellcaster",
    "level": 7,
    "attack": 3060,
    "defense": 2400,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "chorus",
        "trigger": "onTurnEnd",
        "skillName": "未来音浪·花海共鸣",
        "skillLabel": "结束阶段技",
        "description": "自己的结束阶段，同名此效果每回合1次：自己场上有至少2种属性的表侧怪兽时，抽2张卡，并恢复650LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2,
          "draw": 2,
          "heal": 650
        }
      },
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "余响·蓄势",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 150
        }
      }
    ],
    "description": "【未来音浪·花海共鸣】自己的结束阶段，同名此效果每回合1次：自己场上有至少2种属性的表侧怪兽时，抽2张卡，并恢复650LP。\n【余响·蓄势】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:token M:deploy E:chorus => chorus",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "初音未来·花海共鸣",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_055.png",
      "motif": "花海共鸣",
      "direction": "属性共鸣",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": "合奏 → 蓄势"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_055.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_056",
    "name": "初音未来·南瓜夜曲",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "water",
    "race": "spellcaster",
    "level": 7,
    "attack": 3050,
    "defense": 2410,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "scry",
        "trigger": "onSummon",
        "skillName": "未来音浪·南瓜夜曲",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：展示卡组顶4张卡，并按怪兽、魔法、陷阱的顺序重新排列在卡组顶。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 4
        }
      },
      {
        "type": "themedAction",
        "action": "ward",
        "trigger": "manual",
        "skillName": "余响·守护",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        }
      }
    ],
    "description": "【未来音浪·南瓜夜曲】通常召唤成功时，同名此效果每回合1次：展示卡组顶4张卡，并按怪兽、魔法、陷阱的顺序重新排列在卡组顶。\n【余响·守护】主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:ambush M:study D:recover => scry",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "初音未来·南瓜夜曲",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_056.png",
      "motif": "南瓜夜曲",
      "direction": "日夜循环",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": "观星 → 界限"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_056.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_057",
    "name": "初音未来·春日花冠",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "dark",
    "race": "spellcaster",
    "level": 7,
    "attack": 3050,
    "defense": 2410,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "recover",
        "trigger": "onSummon",
        "skillName": "未来音浪·春日花冠",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：将自己墓地最后1只4星以下怪兽加入手牌，然后抽1张卡。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 4,
          "count": 1,
          "draw": 1
        }
      },
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "manual",
        "skillName": "余响·寻找",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "description": "【未来音浪·春日花冠】通常召唤成功时，同名此效果每回合1次：将自己墓地最后1只4星以下怪兽加入手牌，然后抽1张卡。\n【余响·寻找】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:recover M:sanctuary E:chorus => recover",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "初音未来·春日花冠",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_057.png",
      "motif": "春日花冠",
      "direction": "墓地循环",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.12,
      "resourcePlan": "重逢 → 寻找伙伴"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_057.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_058",
    "name": "初音未来·星月花嫁",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "fire",
    "race": "spellcaster",
    "level": 7,
    "attack": 3050,
    "defense": 2410,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "onSummon",
        "skillName": "未来音浪·星月花嫁",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      },
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "余响·构思",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "description": "【未来音浪·星月花嫁】通常召唤成功时，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。\n【余响·构思】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:scout M:shelter E:chorus => scout",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "初音未来·星月花嫁",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_058.png",
      "motif": "星月花嫁",
      "direction": "预知观星",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "寻找伙伴 → 构思"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_058.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ssr7_059",
    "name": "阿米娅·苍银天穹",
    "series": "picture_ssr7",
    "type": "monster",
    "attribute": "light",
    "race": "spellcaster",
    "level": 7,
    "attack": 3050,
    "defense": 2410,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "ward",
        "trigger": "onSummon",
        "skillName": "奇美拉·意志共鸣·苍银天穹",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升100。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 100
        }
      },
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "余响·蓄势",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 150
        }
      }
    ],
    "description": "【奇美拉·意志共鸣·苍银天穹】通常召唤成功时，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升100。\n【余响·蓄势】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:ward M:purify D:inherit => ward",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "阿米娅·苍银天穹",
      "artwork": "./assets/cards/picture-ssr7/picture_ssr7_059.png",
      "motif": "苍银天穹",
      "direction": "现实侵蚀",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": "界限 → 蓄势"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ssr7_059.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_001",
    "name": "不灭钻石的意志",
    "series": "picture",
    "type": "spell",
    "attribute": "fire",
    "race": "warrior",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 1,
    "description": "【不灭钻石的意志·再演】主要阶段，同名此效果每回合1次：将自己墓地最后1只4星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效，并恢复300LP。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "revive",
        "trigger": "manual",
        "skillName": "不灭钻石的意志·再演",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己墓地最后1只4星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效，并恢复300LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 4,
          "count": 1,
          "heal": 300
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:revive M:shelter => revive",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "不灭钻石的意志",
      "artwork": "./assets/cards/picture-extension/picture_001.jpg",
      "motif": "不灭钻石的意志",
      "direction": "剧情章节",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "再演"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_001.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_002",
    "name": "黄金之风的觉悟",
    "series": "picture",
    "type": "spell",
    "attribute": "water",
    "race": "spellcaster",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 1,
    "description": "【黄金之风的觉悟·净化】主要阶段，同名此效果每回合1次：将对方墓地最后1张卡除外，并清除己方场上怪兽的全部异常状态。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "purify",
        "trigger": "manual",
        "skillName": "黄金之风的觉悟·净化",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将对方墓地最后1张卡除外，并清除己方场上怪兽的全部异常状态。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 1
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:purify M:recall => purify",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "黄金之风的觉悟",
      "artwork": "./assets/cards/picture-extension/picture_002.jpg",
      "motif": "黄金之风的觉悟",
      "direction": "天气场景",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "净化"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_002.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_003",
    "name": "乔斯达血脉",
    "series": "picture",
    "type": "spell",
    "attribute": "wind",
    "race": "beast",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 1,
    "description": "【乔斯达血脉·重逢】主要阶段，同名此效果每回合1次：将自己墓地最后2只4星以下怪兽加入手牌。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "recover",
        "trigger": "manual",
        "skillName": "乔斯达血脉·重逢",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己墓地最后2只4星以下怪兽加入手牌。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 4,
          "count": 2,
          "draw": 0
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:disarm M:recover => recover",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "乔斯达血脉",
      "artwork": "./assets/cards/picture-extension/picture_003.jpg",
      "motif": "乔斯达血脉",
      "direction": "家族血脉",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "重逢"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_003.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_004",
    "name": "幻影之血",
    "series": "picture",
    "type": "spell",
    "attribute": "earth",
    "race": "fiend",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 1,
    "description": "【幻影之血·献祭祈愿】主要阶段，同名此效果每回合1次：将自己墓地最后1张卡除外；恢复800LP。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "sanctuary",
        "trigger": "manual",
        "skillName": "幻影之血·献祭祈愿",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己墓地最后1张卡除外；恢复800LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "heal": 800
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:prepare M:sanctuary => sanctuary",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "幻影之血",
      "artwork": "./assets/cards/picture-extension/picture_004.jpg",
      "motif": "幻影之血",
      "direction": "治疗代价",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "献祭祈愿"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_004.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_005",
    "name": "群星的传承",
    "series": "picture",
    "type": "spell",
    "attribute": "light",
    "race": "fairy",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 1,
    "description": "【群星的传承·往复】主要阶段，同名此效果每回合1次：将自己墓地最后3张卡按原顺序放回卡组底，抽1张卡。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "recycle",
        "trigger": "manual",
        "skillName": "群星的传承·往复",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己墓地最后3张卡按原顺序放回卡组底，抽1张卡。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 3,
          "draw": 1
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:recycle M:scout => recycle",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "群星的传承",
      "artwork": "./assets/cards/picture-extension/picture_005.jpg",
      "motif": "群星的传承",
      "direction": "师徒传承",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "往复"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_005.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_006",
    "name": "乔乔福音·定助与透龙",
    "series": "picture",
    "type": "spell",
    "attribute": "dark",
    "race": "machine",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 1,
    "description": "【定助与透龙·拆解】主要阶段，同名此效果每回合1次：破坏对方后场最后1张盖放的魔法或陷阱。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "disarm",
        "trigger": "manual",
        "skillName": "定助与透龙·拆解",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：破坏对方后场最后1张盖放的魔法或陷阱。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 1,
          "heal": 0
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "control",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:disarm M:study => disarm",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "乔乔福音·定助与透龙",
      "artwork": "./assets/cards/picture-extension/picture_006.jpg",
      "motif": "定助与透龙",
      "direction": "阵营背叛",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "拆解"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_006.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_007",
    "name": "石之海的羁绊",
    "series": "picture",
    "type": "spell",
    "attribute": "fire",
    "race": "warrior",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 1,
    "description": "【石之海的羁绊·替身】主要阶段，同名此效果每回合1次：特殊召唤1只300攻900守、1星的守备衍生物，不能作为上级召唤的祭品。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "token",
        "trigger": "manual",
        "skillName": "石之海的羁绊·替身",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：特殊召唤1只300攻900守、1星的守备衍生物，不能作为上级召唤的祭品。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "attack": 300,
          "defense": 900
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:token M:exchange => token",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "石之海的羁绊",
      "artwork": "./assets/cards/picture-extension/picture_007.jpg",
      "motif": "石之海的羁绊",
      "direction": "羁绊联动",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "替身"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_007.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_008",
    "name": "飙马野郎",
    "series": "picture",
    "type": "spell",
    "attribute": "water",
    "race": "spellcaster",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 1,
    "description": "【飙马野郎·登台】主要阶段，同名此效果每回合1次：将手牌中第一只4星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效，并恢复600LP。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "deploy",
        "trigger": "manual",
        "skillName": "飙马野郎·登台",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将手牌中第一只4星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效，并恢复600LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 4,
          "heal": 600
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:deploy M:scout => deploy",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "飙马野郎",
      "artwork": "./assets/cards/picture-extension/picture_008.jpg",
      "motif": "飙马野郎",
      "direction": "指挥编队",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "登台"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_008.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_009",
    "name": "战斗潮流",
    "series": "picture",
    "type": "spell",
    "attribute": "wind",
    "race": "beast",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 1,
    "description": "【战斗潮流·下一句话】主要阶段，同名此效果每回合1次：抛硬币：正面则抽2张卡；反面则自己受到600伤害。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "gamble",
        "trigger": "manual",
        "skillName": "战斗潮流·下一句话",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：抛硬币：正面则抽2张卡；反面则自己受到600伤害。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "draw": 2,
          "tailsDamage": 600
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:gamble => gamble",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "战斗潮流",
      "artwork": "./assets/cards/picture-extension/picture_009.jpg",
      "motif": "战斗潮流",
      "direction": "硬币赌博",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "命运判定"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_009.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_010",
    "name": "星尘远征",
    "series": "picture",
    "type": "spell",
    "attribute": "earth",
    "race": "fiend",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 1,
    "description": "【星尘远征·拆解】主要阶段，同名此效果每回合1次：破坏对方后场最后1张盖放的魔法或陷阱，并恢复300LP。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "disarm",
        "trigger": "manual",
        "skillName": "星尘远征·拆解",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：破坏对方后场最后1张盖放的魔法或陷阱，并恢复300LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 1,
          "heal": 300
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "control",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:disarm M:purify => disarm",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "星尘远征",
      "artwork": "./assets/cards/picture-extension/picture_010.jpg",
      "motif": "星尘远征",
      "direction": "预知观星",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "拆解"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_010.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_011",
    "name": "空条承太郎·白金之星",
    "series": "picture",
    "type": "monster",
    "attribute": "light",
    "race": "fairy",
    "level": 5,
    "attack": 2310,
    "defense": 2290,
    "rarity": "SSR",
    "cost": 3,
    "description": "【白金之星·世界】主要阶段，同名此效果每回合1次：支付1000LP，展开领域「白金之星·世界」：直到对方回合结束，对方全部怪兽不能攻击。\n【余响·蓄势】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "domain",
        "trigger": "manual",
        "skillName": "白金之星·世界",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：支付1000LP，展开领域「白金之星·世界」：直到对方回合结束，对方全部怪兽不能攻击。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "field": "za_warudo",
          "cost": 1000
        }
      },
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "余响·蓄势",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 150
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "M:domain => domain",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "空条承太郎·白金之星",
      "artwork": "./assets/cards/picture-extension/picture_011.jpg",
      "motif": "白金之星",
      "direction": "宿敌对决",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": " → 蓄势"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_011.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_012",
    "name": "吉良吉影·杀手皇后",
    "series": "picture",
    "type": "monster",
    "attribute": "dark",
    "race": "machine",
    "level": 5,
    "attack": 2310,
    "defense": 2290,
    "rarity": "SSR",
    "cost": 3,
    "description": "【第一炸弹】主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置1层灼烧，然后立即引爆其身上全部灼烧层数：每层使其控制者受到800点伤害；若其带有剧毒，同时引爆剧毒：每层给对方全体表侧怪兽的守备力下降300，守备力变为0的破坏。\n【余响·构思】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "detonate",
        "trigger": "manual",
        "skillName": "第一炸弹",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置1层灼烧，然后立即引爆其身上全部灼烧层数：每层使其控制者受到800点伤害；若其带有剧毒，同时引爆剧毒：每层给对方全体表侧怪兽的守备力下降300，守备力变为0的破坏。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "stacks": 1,
          "damage": 800
        }
      },
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "余响·构思",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "M:detonate => detonate",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "吉良吉影·杀手皇后",
      "artwork": "./assets/cards/picture-extension/picture_012.jpg",
      "motif": "杀手皇后",
      "direction": "炸弹延迟",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": " → 构思"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_012.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_013",
    "name": "迪亚哥·THE WORLD",
    "series": "picture",
    "type": "monster",
    "attribute": "fire",
    "race": "warrior",
    "level": 5,
    "attack": 2410,
    "defense": 2190,
    "rarity": "SSR",
    "cost": 3,
    "description": "【世界·时停突袭·THE WORLD】主要阶段，同名此效果每回合1次：对方全部表侧怪兽麻痹：直到下个回合结束不能攻击或改变表示形式。\n【余响·寻找】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "paralyze",
        "trigger": "manual",
        "skillName": "世界·时停突袭·THE WORLD",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：对方全部表侧怪兽麻痹：直到下个回合结束不能攻击或改变表示形式。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": "all",
          "amount": 0,
          "gamble": false
        }
      },
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "manual",
        "skillName": "余响·寻找",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "M:paralyze => paralyze",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "迪亚哥·THE WORLD",
      "artwork": "./assets/cards/picture-extension/picture_013.jpg",
      "motif": "THE WORLD",
      "direction": "时间操控",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": " → 寻找伙伴"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_013.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_014",
    "name": "盖多·米斯达·性感手枪",
    "series": "picture",
    "type": "monster",
    "attribute": "water",
    "race": "spellcaster",
    "level": 5,
    "attack": 2410,
    "defense": 2190,
    "rarity": "SSR",
    "cost": 3,
    "description": "【性感手枪·弹道折射】主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置3层出血；出血怪兽每次参与战斗后，其控制者受到300×层数伤害，随后层数-1。\n【余响·守护】主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "bleed",
        "trigger": "manual",
        "skillName": "性感手枪·弹道折射",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置3层出血；出血怪兽每次参与战斗后，其控制者受到300×层数伤害，随后层数-1。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "stacks": 3,
          "damage": 300
        }
      },
      {
        "type": "themedAction",
        "action": "ward",
        "trigger": "manual",
        "skillName": "余响·守护",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "M:bleed => bleed",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "盖多·米斯达·性感手枪",
      "artwork": "./assets/cards/picture-extension/picture_014.jpg",
      "motif": "性感手枪",
      "direction": "标记追猎",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.12,
      "resourcePlan": " → 界限"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_014.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_015",
    "name": "露西·钢铁蔷薇",
    "series": "picture",
    "type": "monster",
    "attribute": "wind",
    "race": "beast",
    "level": 8,
    "attack": 2970,
    "defense": 2920,
    "rarity": "SSR",
    "cost": 6,
    "description": "【钢铁蔷薇】通常召唤成功时，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升200。\n【余响·蓄势】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "ward",
        "trigger": "onSummon",
        "skillName": "钢铁蔷薇",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升200。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 200
        }
      },
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "余响·蓄势",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 150
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:ward M:ambush D:inherit => ward",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "露西·钢铁蔷薇",
      "artwork": "./assets/cards/picture-extension/picture_015.jpg",
      "motif": "钢铁蔷薇",
      "direction": "闪避残影",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.12,
      "resourcePlan": "界限 → 蓄势"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_015.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_016",
    "name": "赫特·潘兹·奶油启动器",
    "series": "picture",
    "type": "monster",
    "attribute": "earth",
    "race": "fiend",
    "level": 8,
    "attack": 2970,
    "defense": 2920,
    "rarity": "SSR",
    "cost": 6,
    "description": "【奶油启动器】主要阶段，同名此效果每回合1次：将自己墓地最后1张卡除外；恢复1350LP。\n【余响·构思】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "sanctuary",
        "trigger": "manual",
        "skillName": "奶油启动器",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己墓地最后1张卡除外；恢复1350LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "heal": 1350
        }
      },
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "余响·构思",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:shelter M:sanctuary D:recover => sanctuary",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "赫特·潘兹·奶油启动器",
      "artwork": "./assets/cards/picture-extension/picture_016.jpg",
      "motif": "奶油启动器",
      "direction": "治疗代价",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.12,
      "resourcePlan": "献祭祈愿 → 构思"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_016.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_017",
    "name": "迪亚哥·骇人恶兽",
    "series": "picture",
    "type": "monster",
    "attribute": "light",
    "race": "fairy",
    "level": 8,
    "attack": 2970,
    "defense": 2920,
    "rarity": "SSR",
    "cost": 6,
    "description": "【恐龙化】通常召唤成功时，同名此效果每回合1次：特殊召唤1只550攻900守、1星的守备衍生物，不能作为上级召唤的祭品。\n【余响·寻找】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "token",
        "trigger": "onSummon",
        "skillName": "恐龙化",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：特殊召唤1只550攻900守、1星的守备衍生物，不能作为上级召唤的祭品。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "attack": 550,
          "defense": 900
        }
      },
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "manual",
        "skillName": "余响·寻找",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:token M:devour D:inherit => token",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "迪亚哥·骇人恶兽",
      "artwork": "./assets/cards/picture-extension/picture_017.jpg",
      "motif": "骇人恶兽",
      "direction": "召唤替身",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": "替身 → 寻找伙伴"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_017.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_018",
    "name": "法尼·瓦伦泰·爱之列车",
    "series": "picture",
    "type": "monster",
    "attribute": "dark",
    "race": "machine",
    "level": 8,
    "attack": 3080,
    "defense": 2810,
    "rarity": "SSR",
    "cost": 6,
    "description": "【D4C·爱之列车】主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽送入异界区；2个结束阶段后回到场上（守备表示、攻击力下降500、效果封印1回合）。\n【余响·守护】主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "exile",
        "trigger": "manual",
        "skillName": "D4C·爱之列车",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽送入异界区；2个结束阶段后回到场上（守备表示、攻击力下降500、效果封印1回合）。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "turns": 2,
          "penalty": 500,
          "self": false
        }
      },
      {
        "type": "themedAction",
        "action": "ward",
        "trigger": "manual",
        "skillName": "余响·守护",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "M:exile => exile",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "法尼·瓦伦泰·爱之列车",
      "artwork": "./assets/cards/picture-extension/picture_018.jpg",
      "motif": "爱之列车",
      "direction": "反转控制",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": " → 界限"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_018.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_019",
    "name": "灶门炭治郎·火之神神乐",
    "series": "picture",
    "type": "monster",
    "attribute": "fire",
    "race": "warrior",
    "level": 4,
    "attack": 1910,
    "defense": 1705,
    "rarity": "SR",
    "cost": 1,
    "description": "【火之神神乐】主要阶段，同名此效果每回合1次：自身本回合获得贯穿守备的战斗伤害，其攻击力上升300。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "pierce",
        "trigger": "manual",
        "skillName": "火之神神乐",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：自身本回合获得贯穿守备的战斗伤害，其攻击力上升300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:charge M:pierce => pierce",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "灶门炭治郎·火之神神乐",
      "artwork": "./assets/cards/picture-extension/picture_019.jpg",
      "motif": "火之神神乐",
      "direction": "家族血脉",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "贯穿"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_019.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_020",
    "name": "伊黑小芭内·蛇之呼吸",
    "series": "picture",
    "type": "monster",
    "attribute": "water",
    "race": "spellcaster",
    "level": 4,
    "attack": 1810,
    "defense": 1800,
    "rarity": "SR",
    "cost": 1,
    "description": "【蛇之呼吸·委蛇斩】主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置2层出血；出血怪兽每次参与战斗后，其控制者受到400×层数伤害，随后层数-1。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "bleed",
        "trigger": "manual",
        "skillName": "蛇之呼吸·委蛇斩",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置2层出血；出血怪兽每次参与战斗后，其控制者受到400×层数伤害，随后层数-1。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "stacks": 2,
          "damage": 400
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "M:bleed => bleed",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "伊黑小芭内·蛇之呼吸",
      "artwork": "./assets/cards/picture-extension/picture_020.jpg",
      "motif": "蛇之呼吸",
      "direction": "标记追猎",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": ""
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_020.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_021",
    "name": "我妻善逸·霹雳一闪",
    "series": "picture",
    "type": "monster",
    "attribute": "light",
    "race": "beast",
    "level": 4,
    "attack": 1810,
    "defense": 1800,
    "rarity": "SR",
    "cost": 1,
    "description": "【一闪蓄势】自己的主要阶段，同名此效果每回合1次：自身尚未攻击时：没有蓄力则获得1个蓄力指示物并放弃本回合攻击；已有蓄力则移除1个并支付400LP，本回合可攻击2次。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "tempoStrike",
        "trigger": "manual",
        "skillName": "一闪蓄势",
        "params": {
          "cost": 400
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "skillLabel": "主动技",
        "description": "自己的主要阶段，同名此效果每回合1次：自身尚未攻击时：没有蓄力则获得1个蓄力指示物并放弃本回合攻击；已有蓄力则移除1个并支付400LP，本回合可攻击2次。"
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "strategy-v1:picture_ex_021",
    "ruleTier": "SR",
    "rulesVersion": "2026-10-strategy-v1",
    "designNotes": {
      "cardName": "我妻善逸·霹雳一闪",
      "artwork": "./assets/cards/picture-extension/picture_021.jpg",
      "motif": "霹雳一闪",
      "direction": "超载透支",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "蓄力回合放弃攻击，释放需支付400LP"
    },
    "member": null,
    "strategyDesign": {
      "role": "准备一回合后连续攻击",
      "tradeoff": "蓄力回合放弃攻击，释放需支付400LP",
      "counter": "在准备回合移除、冻结或封印它"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_021.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_022",
    "name": "甘露寺蜜璃·恋之呼吸",
    "series": "picture",
    "type": "monster",
    "attribute": "earth",
    "race": "fiend",
    "level": 4,
    "attack": 1830,
    "defense": 1810,
    "rarity": "SR",
    "cost": 1,
    "description": "【恋之呼吸·初恋战栗】通常召唤成功时，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升300。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "shelter",
        "trigger": "onSummon",
        "skillName": "恋之呼吸·初恋战栗",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:shelter M:deploy => shelter",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "甘露寺蜜璃·恋之呼吸",
      "artwork": "./assets/cards/picture-extension/picture_022.jpg",
      "motif": "恋之呼吸",
      "direction": "援护替伤",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "庇护"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_022.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_023",
    "name": "悲鸣屿行冥·岩之呼吸",
    "series": "picture",
    "type": "monster",
    "attribute": "earth",
    "race": "fairy",
    "level": 4,
    "attack": 1910,
    "defense": 1700,
    "rarity": "SR",
    "cost": 1,
    "description": "【岩之呼吸·巨岩贯穿】通常召唤成功时，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升400。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "shelter",
        "trigger": "onSummon",
        "skillName": "岩之呼吸·巨岩贯穿",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升400。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 400
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:shelter M:purify => shelter",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "悲鸣屿行冥·岩之呼吸",
      "artwork": "./assets/cards/picture-extension/picture_023.jpg",
      "motif": "岩之呼吸",
      "direction": "援护替伤",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "庇护"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_023.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_024",
    "name": "蝴蝶忍·蝶之舞",
    "series": "picture",
    "type": "monster",
    "attribute": "wind",
    "race": "machine",
    "level": 4,
    "attack": 1910,
    "defense": 1705,
    "rarity": "SR",
    "cost": 1,
    "description": "【虫之呼吸·毒刃·蝶之舞】通常召唤成功时，同名此效果每回合1次：支付500LP；给对方一只可取对象表侧怪兽放置毒印；本回合结束时，其控制者受到400伤害，并移除毒印。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "poison",
        "trigger": "onSummon",
        "skillName": "虫之呼吸·毒刃·蝶之舞",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：支付500LP；给对方一只可取对象表侧怪兽放置毒印；本回合结束时，其控制者受到400伤害，并移除毒印。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "damage": 400
        },
        "cost": {
          "type": "payLife",
          "value": 500
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:poison M:study => poison",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "蝴蝶忍·蝶之舞",
      "artwork": "./assets/cards/picture-extension/picture_024.jpg",
      "motif": "蝶之舞",
      "direction": "毒印控制",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "毒蝶"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_024.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_025",
    "name": "富冈义勇·水之呼吸",
    "series": "picture",
    "type": "monster",
    "attribute": "water",
    "race": "warrior",
    "level": 4,
    "attack": 1810,
    "defense": 1800,
    "rarity": "SR",
    "cost": 1,
    "description": "【水之呼吸·水车】主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽变为守备表示，直到下个回合结束不能攻击或手动改变表示形式，其攻击力下降200。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "freeze",
        "trigger": "manual",
        "skillName": "水之呼吸·水车",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽变为守备表示，直到下个回合结束不能攻击或手动改变表示形式，其攻击力下降200。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 200
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "control",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:shelter M:freeze => freeze",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "富冈义勇·水之呼吸",
      "artwork": "./assets/cards/picture-extension/picture_025.jpg",
      "motif": "水之呼吸",
      "direction": "天气场景",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "静止"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_025.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_026",
    "name": "不死川实弥·旋风斩",
    "series": "picture",
    "type": "monster",
    "attribute": "wind",
    "race": "spellcaster",
    "level": 4,
    "attack": 1810,
    "defense": 1800,
    "rarity": "SR",
    "cost": 1,
    "description": "【风之呼吸·黑风烟岚·旋风斩】主要阶段，同名此效果每回合1次：自身本回合获得贯穿守备的战斗伤害，其攻击力上升400。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "pierce",
        "trigger": "manual",
        "skillName": "风之呼吸·黑风烟岚·旋风斩",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：自身本回合获得贯穿守备的战斗伤害，其攻击力上升400。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 400
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:scout M:pierce => pierce",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "不死川实弥·旋风斩",
      "artwork": "./assets/cards/picture-extension/picture_026.jpg",
      "motif": "旋风斩",
      "direction": "天气场景",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "贯穿"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_026.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_027",
    "name": "灶门祢豆子·爆血",
    "series": "picture",
    "type": "monster",
    "attribute": "fire",
    "race": "beast",
    "level": 4,
    "attack": 1900,
    "defense": 1810,
    "rarity": "SR",
    "cost": 1,
    "description": "【爆血引燃】自己的主要阶段，同名此效果每回合1次：移除对方一只可取对象表侧怪兽的全部灼烧；每层给予其控制者600伤害。不添加新灼烧，目标没有灼烧时不能发动。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "combust",
        "trigger": "manual",
        "skillName": "爆血引燃",
        "params": {
          "damage": 600
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "skillLabel": "主动技",
        "description": "自己的主要阶段，同名此效果每回合1次：移除对方一只可取对象表侧怪兽的全部灼烧；每层给予其控制者600伤害。不添加新灼烧，目标没有灼烧时不能发动。"
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "strategy-v1:picture_ex_027",
    "ruleTier": "SR",
    "rulesVersion": "2026-10-strategy-v1",
    "designNotes": {
      "cardName": "灶门祢豆子·爆血",
      "artwork": "./assets/cards/picture-extension/picture_027.jpg",
      "motif": "爆血",
      "direction": "家族血脉",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "不能自行点燃，移除层数后不再持续灼烧"
    },
    "member": null,
    "strategyDesign": {
      "role": "消耗灼烧立即引爆",
      "tradeoff": "不能自行点燃，移除层数后不再持续灼烧",
      "counter": "提前净化或让带标记怪兽离场"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_027.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_028",
    "name": "时透无一郎·霞之呼吸",
    "series": "picture",
    "type": "monster",
    "attribute": "wind",
    "race": "fiend",
    "level": 4,
    "attack": 1910,
    "defense": 1700,
    "rarity": "SR",
    "cost": 1,
    "description": "【霞之呼吸·八重霞】主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽变为里侧守备表示，其守备力下降200。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "sleep",
        "trigger": "manual",
        "skillName": "霞之呼吸·八重霞",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽变为里侧守备表示，其守备力下降200。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 200
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "control",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:ward M:sleep => sleep",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "时透无一郎·霞之呼吸",
      "artwork": "./assets/cards/picture-extension/picture_028.jpg",
      "motif": "霞之呼吸",
      "direction": "天气场景",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "幻梦"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_028.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_029",
    "name": "嘴平伊之助·兽之呼吸",
    "series": "picture",
    "type": "monster",
    "attribute": "light",
    "race": "fairy",
    "level": 4,
    "attack": 1910,
    "defense": 1705,
    "rarity": "SR",
    "cost": 1,
    "description": "【兽之呼吸·乱裂】主要阶段，同名此效果每回合1次：支付400LP；自身本回合可以攻击2次。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "twin",
        "trigger": "manual",
        "skillName": "兽之呼吸·乱裂",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：支付400LP；自身本回合可以攻击2次。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "cost": 400
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:scout M:twin => twin",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "嘴平伊之助·兽之呼吸",
      "artwork": "./assets/cards/picture-extension/picture_029.jpg",
      "motif": "兽之呼吸",
      "direction": "连击追击",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "连击"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_029.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_030",
    "name": "炼狱杏寿郎·炎之呼吸",
    "series": "picture",
    "type": "monster",
    "attribute": "fire",
    "race": "machine",
    "level": 4,
    "attack": 2000,
    "defense": 1800,
    "rarity": "SR",
    "cost": 1,
    "description": "【炎之点燃】自己的主要阶段，同名此效果每回合1次：支付400LP；给对方一只可取对象表侧怪兽放置2层灼烧；其控制者每个结束阶段受到250×层数伤害，随后层数-1（上限3层）。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "ignite",
        "trigger": "manual",
        "skillName": "炎之点燃",
        "params": {
          "stacks": 2,
          "damage": 250
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "skillLabel": "主动技",
        "cost": {
          "type": "payLife",
          "value": 400
        },
        "description": "自己的主要阶段，同名此效果每回合1次：支付400LP；给对方一只可取对象表侧怪兽放置2层灼烧；其控制者每个结束阶段受到250×层数伤害，随后层数-1（上限3层）。"
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "strategy-v1:picture_ex_030",
    "ruleTier": "SR",
    "rulesVersion": "2026-10-strategy-v1",
    "designNotes": {
      "cardName": "炼狱杏寿郎·炎之呼吸",
      "artwork": "./assets/cards/picture-extension/picture_030.jpg",
      "motif": "炎之呼吸",
      "direction": "灼烧爆发",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "主动支付400LP点燃，需要留场与引爆角色配合"
    },
    "member": null,
    "strategyDesign": {
      "role": "提供引爆前置灼烧",
      "tradeoff": "主动支付400LP点燃，需要留场与引爆角色配合",
      "counter": "净化、回手或作为祭品离场清除灼烧"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_030.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_031",
    "name": "不死川实弥·风之呼吸",
    "series": "picture",
    "type": "monster",
    "attribute": "wind",
    "race": "warrior",
    "level": 4,
    "attack": 1810,
    "defense": 1800,
    "rarity": "SR",
    "cost": 1,
    "description": "【风之呼吸·尘旋风】主要阶段，同名此效果每回合1次：自身本回合获得贯穿守备的战斗伤害，其攻击力上升500。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "pierce",
        "trigger": "manual",
        "skillName": "风之呼吸·尘旋风",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：自身本回合获得贯穿守备的战斗伤害，其攻击力上升500。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 500
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:purify M:pierce => pierce",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "不死川实弥·风之呼吸",
      "artwork": "./assets/cards/picture-extension/picture_031.jpg",
      "motif": "风之呼吸",
      "direction": "天气场景",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "贯穿"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_031.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_032",
    "name": "宇髓天元·音之呼吸",
    "series": "picture",
    "type": "monster",
    "attribute": "water",
    "race": "spellcaster",
    "level": 4,
    "attack": 1830,
    "defense": 1810,
    "rarity": "SR",
    "cost": 1,
    "description": "【音律蓄势】自己的主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升250；移除指示物时失去对应的提升。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "音律蓄势",
        "params": {
          "amount": 250
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "skillLabel": "主动技",
        "description": "自己的主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升250；移除指示物时失去对应的提升。"
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "strategy-v1:picture_ex_032",
    "ruleTier": "SR",
    "rulesVersion": "2026-10-strategy-v1",
    "designNotes": {
      "cardName": "宇髓天元·音之呼吸",
      "artwork": "./assets/cards/picture-extension/picture_032.jpg",
      "motif": "音之呼吸",
      "direction": "蓄力咏唱",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "强化需要留场多个回合"
    },
    "member": null,
    "strategyDesign": {
      "role": "持续蓄力的前排",
      "tradeoff": "强化需要留场多个回合",
      "counter": "回手或除外重置累积优势"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_032.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_033",
    "name": "富冈义勇·水柱",
    "series": "picture",
    "type": "monster",
    "attribute": "water",
    "race": "beast",
    "level": 5,
    "attack": 2110,
    "defense": 1890,
    "rarity": "SR",
    "cost": 2,
    "description": "【水之呼吸·水刃·水柱】通常召唤成功时，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升500。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "shelter",
        "trigger": "onSummon",
        "skillName": "水之呼吸·水刃·水柱",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升500。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 500
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:freeze M:shelter => shelter",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "富冈义勇·水柱",
      "artwork": "./assets/cards/picture-extension/picture_033.jpg",
      "motif": "水柱",
      "direction": "完美格挡",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "庇护"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_033.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_034",
    "name": "伊黑小芭内·蛇柱",
    "series": "picture",
    "type": "monster",
    "attribute": "earth",
    "race": "fiend",
    "level": 5,
    "attack": 2110,
    "defense": 1890,
    "rarity": "SR",
    "cost": 2,
    "description": "【蛇之呼吸·蜿蜒蛇行·蛇柱】主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置毒印；本回合结束时，其控制者受到850伤害，并移除毒印。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "poison",
        "trigger": "manual",
        "skillName": "蛇之呼吸·蜿蜒蛇行·蛇柱",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置毒印；本回合结束时，其控制者受到850伤害，并移除毒印。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "damage": 850
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:ward M:poison => poison",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "伊黑小芭内·蛇柱",
      "artwork": "./assets/cards/picture-extension/picture_034.jpg",
      "motif": "蛇柱",
      "direction": "毒印控制",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "毒蝶"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_034.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_035",
    "name": "炼狱杏寿郎·炎柱",
    "series": "picture",
    "type": "monster",
    "attribute": "fire",
    "race": "fairy",
    "level": 5,
    "attack": 2010,
    "defense": 1990,
    "rarity": "SR",
    "cost": 2,
    "description": "【炎之呼吸·炼狱·炎柱】通常召唤成功时，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升600。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "shelter",
        "trigger": "onSummon",
        "skillName": "炎之呼吸·炼狱·炎柱",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升600。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 600
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:shelter M:pierce => shelter",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "炼狱杏寿郎·炎柱",
      "artwork": "./assets/cards/picture-extension/picture_035.jpg",
      "motif": "炎柱",
      "direction": "灼烧爆发",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "庇护"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_035.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_036",
    "name": "时透无一郎·月下霞",
    "series": "picture",
    "type": "monster",
    "attribute": "wind",
    "race": "machine",
    "level": 5,
    "attack": 2010,
    "defense": 1990,
    "rarity": "SR",
    "cost": 2,
    "description": "【霞之呼吸·胧·月下霞】通常召唤成功时，同名此效果每回合1次：支付500LP；将对方一只可取对象表侧怪兽变为里侧守备表示，其守备力下降300。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "sleep",
        "trigger": "onSummon",
        "skillName": "霞之呼吸·胧·月下霞",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：支付500LP；将对方一只可取对象表侧怪兽变为里侧守备表示，其守备力下降300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        },
        "cost": {
          "type": "payLife",
          "value": 500
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "control",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:sleep M:ward => sleep",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "时透无一郎·月下霞",
      "artwork": "./assets/cards/picture-extension/picture_036.jpg",
      "motif": "月下霞",
      "direction": "预知观星",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "幻梦"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_036.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_037",
    "name": "蝴蝶忍·紫藤毒",
    "series": "picture",
    "type": "monster",
    "attribute": "wind",
    "race": "warrior",
    "level": 5,
    "attack": 2020,
    "defense": 1990,
    "rarity": "SR",
    "cost": 2,
    "description": "【紫藤毒刺】自己的主要阶段，同名此效果每回合1次：支付400LP；给对方一只可取对象表侧怪兽放置1层剧毒（上限3层）；剧毒怪兽的控制者每个结束阶段受到250×层数伤害，且其所有回复减半；剧毒不会自然消失。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "venom",
        "trigger": "manual",
        "skillName": "紫藤毒刺",
        "params": {
          "stacks": 1,
          "damage": 250
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "skillLabel": "主动技",
        "cost": {
          "type": "payLife",
          "value": 400
        },
        "description": "自己的主要阶段，同名此效果每回合1次：支付400LP；给对方一只可取对象表侧怪兽放置1层剧毒（上限3层）；剧毒怪兽的控制者每个结束阶段受到250×层数伤害，且其所有回复减半；剧毒不会自然消失。"
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "strategy-v1:picture_ex_037",
    "ruleTier": "SR",
    "rulesVersion": "2026-10-strategy-v1",
    "designNotes": {
      "cardName": "蝴蝶忍·紫藤毒",
      "artwork": "./assets/cards/picture-extension/picture_037.jpg",
      "motif": "紫藤毒",
      "direction": "毒印控制",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "上级召唤及400LP换取一层剧毒"
    },
    "member": null,
    "strategyDesign": {
      "role": "持续消耗与抑制回复",
      "tradeoff": "上级召唤及400LP换取一层剧毒",
      "counter": "净化或移除中毒怪兽，避免拖延"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_037.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_038",
    "name": "甘露寺蜜璃·恋柱",
    "series": "picture",
    "type": "monster",
    "attribute": "water",
    "race": "spellcaster",
    "level": 5,
    "attack": 2110,
    "defense": 1890,
    "rarity": "SR",
    "cost": 2,
    "description": "【恋之呼吸·猫足恋风·恋柱】通常召唤成功时，同名此效果每回合1次：将自己墓地最后2只4星以下怪兽加入手牌，然后抽1张卡。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "recover",
        "trigger": "onSummon",
        "skillName": "恋之呼吸·猫足恋风·恋柱",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：将自己墓地最后2只4星以下怪兽加入手牌，然后抽1张卡。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 4,
          "count": 2,
          "draw": 1
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:recover M:shelter => recover",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "甘露寺蜜璃·恋柱",
      "artwork": "./assets/cards/picture-extension/picture_038.jpg",
      "motif": "恋柱",
      "direction": "墓地循环",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "重逢"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_038.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_039",
    "name": "宇髓天元·谱面完成",
    "series": "picture",
    "type": "monster",
    "attribute": "wind",
    "race": "beast",
    "level": 5,
    "attack": 2110,
    "defense": 1890,
    "rarity": "SR",
    "cost": 2,
    "description": "【音之呼吸·谱面斩·谱面完成】主要阶段，同名此效果每回合1次：随机展示对方1张手牌；若对方手牌不足则全部展示。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "recon",
        "trigger": "manual",
        "skillName": "音之呼吸·谱面斩·谱面完成",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：随机展示对方1张手牌；若对方手牌不足则全部展示。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 1
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:charge M:burst => recon",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "宇髓天元·谱面完成",
      "artwork": "./assets/cards/picture-extension/picture_039.jpg",
      "motif": "谱面完成",
      "direction": "弱点识破",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "洞察"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_039.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_040",
    "name": "不死川实弥·稀血",
    "series": "picture",
    "type": "monster",
    "attribute": "wind",
    "race": "fiend",
    "level": 5,
    "attack": 2010,
    "defense": 1990,
    "rarity": "SR",
    "cost": 2,
    "description": "【风之呼吸·黑风烟岚·稀血】主要阶段，同名此效果每回合1次：将自己墓地最后1张卡除外；恢复1400LP。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "sanctuary",
        "trigger": "manual",
        "skillName": "风之呼吸·黑风烟岚·稀血",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己墓地最后1张卡除外；恢复1400LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "heal": 1400
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:prepare M:sanctuary => sanctuary",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "不死川实弥·稀血",
      "artwork": "./assets/cards/picture-extension/picture_040.jpg",
      "motif": "稀血",
      "direction": "治疗代价",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "献祭祈愿"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_040.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_041",
    "name": "悲鸣屿行冥·南无阿弥陀佛",
    "series": "picture",
    "type": "monster",
    "attribute": "earth",
    "race": "fairy",
    "level": 5,
    "attack": 2010,
    "defense": 1990,
    "rarity": "SR",
    "cost": 2,
    "description": "【岩之呼吸·巨岩贯穿·南无阿弥陀佛】通常召唤成功时，同名此效果每回合1次：将对方墓地最后2张卡除外，并清除己方场上怪兽的全部异常状态。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "purify",
        "trigger": "onSummon",
        "skillName": "岩之呼吸·巨岩贯穿·南无阿弥陀佛",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：将对方墓地最后2张卡除外，并清除己方场上怪兽的全部异常状态。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:purify D:inherit => purify",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "悲鸣屿行冥·南无阿弥陀佛",
      "artwork": "./assets/cards/picture-extension/picture_041.jpg",
      "motif": "南无阿弥陀佛",
      "direction": "净化祈愿",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "净化"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_041.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_042",
    "name": "猗窝座·破坏杀",
    "series": "picture",
    "type": "monster",
    "attribute": "dark",
    "race": "machine",
    "level": 6,
    "attack": 2220,
    "defense": 2170,
    "rarity": "SR",
    "cost": 3,
    "description": "【破坏杀·灭式】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "破坏杀·灭式",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 150
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:charge M:devour => charge",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "猗窝座·破坏杀",
      "artwork": "./assets/cards/picture-extension/picture_042.jpg",
      "motif": "破坏杀",
      "direction": "胜负执念",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "蓄势"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_042.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_043",
    "name": "富冈义勇·水面斩",
    "series": "picture",
    "type": "monster",
    "attribute": "water",
    "race": "warrior",
    "level": 6,
    "attack": 2310,
    "defense": 2080,
    "rarity": "SR",
    "cost": 3,
    "description": "【水之呼吸·水刃·水面斩】主要阶段，同名此效果每回合1次：自身本回合获得贯穿守备的战斗伤害，其攻击力上升600。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "pierce",
        "trigger": "manual",
        "skillName": "水之呼吸·水刃·水面斩",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：自身本回合获得贯穿守备的战斗伤害，其攻击力上升600。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 600
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:freeze M:pierce => pierce",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "富冈义勇·水面斩",
      "artwork": "./assets/cards/picture-extension/picture_043.jpg",
      "motif": "水面斩",
      "direction": "天气场景",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "贯穿"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_043.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_044",
    "name": "继国缘一·日之呼吸",
    "series": "picture",
    "type": "monster",
    "attribute": "fire",
    "race": "spellcaster",
    "level": 6,
    "attack": 2310,
    "defense": 2080,
    "rarity": "SR",
    "cost": 3,
    "description": "【日之呼吸·十三之型】主要阶段，同名此效果每回合1次：对方一只可取对象表侧怪兽效果无效，直到本回合结束。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "seal",
        "trigger": "manual",
        "skillName": "日之呼吸·十三之型",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：对方一只可取对象表侧怪兽效果无效，直到本回合结束。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 0
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "control",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:purify M:seal => seal",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "继国缘一·日之呼吸",
      "artwork": "./assets/cards/picture-extension/picture_044.jpg",
      "motif": "日之呼吸",
      "direction": "能力封印",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "封印"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_044.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_045",
    "name": "甘露寺蜜璃·猫足恋风",
    "series": "picture",
    "type": "monster",
    "attribute": "wind",
    "race": "beast",
    "level": 6,
    "attack": 2210,
    "defense": 2180,
    "rarity": "SR",
    "cost": 3,
    "description": "【恋之呼吸·猫足恋风】通常召唤成功时，同名此效果每回合1次：展示卡组顶3张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "onSummon",
        "skillName": "恋之呼吸·猫足恋风",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：展示卡组顶3张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 3
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:scout M:exchange => scout",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "甘露寺蜜璃·猫足恋风",
      "artwork": "./assets/cards/picture-extension/picture_045.jpg",
      "motif": "猫足恋风",
      "direction": "天气场景",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "寻找伙伴"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_045.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_046",
    "name": "蝴蝶忍·蜈蚣之舞",
    "series": "picture",
    "type": "monster",
    "attribute": "wind",
    "race": "fiend",
    "level": 6,
    "attack": 2210,
    "defense": 2180,
    "rarity": "SR",
    "cost": 3,
    "description": "【虫之呼吸·毒刃·蜈蚣之舞】通常召唤成功时，同名此效果每回合1次：支付500LP；给对方一只可取对象表侧怪兽放置毒印；本回合结束时，其控制者受到450伤害，并移除毒印。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "poison",
        "trigger": "onSummon",
        "skillName": "虫之呼吸·毒刃·蜈蚣之舞",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：支付500LP；给对方一只可取对象表侧怪兽放置毒印；本回合结束时，其控制者受到450伤害，并移除毒印。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "damage": 450
        },
        "cost": {
          "type": "payLife",
          "value": 500
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:poison M:twin => poison",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "蝴蝶忍·蜈蚣之舞",
      "artwork": "./assets/cards/picture-extension/picture_046.jpg",
      "motif": "蜈蚣之舞",
      "direction": "毒印控制",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "毒蝶"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_046.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_047",
    "name": "宇髓天元·双刀爆裂",
    "series": "picture",
    "type": "monster",
    "attribute": "light",
    "race": "fairy",
    "level": 6,
    "attack": 2220,
    "defense": 2170,
    "rarity": "SR",
    "cost": 3,
    "description": "【音之呼吸·谱面斩·双刀爆裂】主要阶段，同名此效果每回合1次：支付800LP；自身本回合可以攻击2次。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "twin",
        "trigger": "manual",
        "skillName": "音之呼吸·谱面斩·双刀爆裂",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：支付800LP；自身本回合可以攻击2次。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "cost": 800
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:charge M:bomb => twin",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "宇髓天元·双刀爆裂",
      "artwork": "./assets/cards/picture-extension/picture_047.jpg",
      "motif": "双刀爆裂",
      "direction": "武器切换",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "连击"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_047.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_048",
    "name": "我妻善逸·火雷神",
    "series": "picture",
    "type": "monster",
    "attribute": "light",
    "race": "machine",
    "level": 6,
    "attack": 2310,
    "defense": 2080,
    "rarity": "SR",
    "cost": 3,
    "description": "【霹雳一闪·火雷神】主要阶段，同名此效果每回合1次：抛硬币：正面则麻痹对方一只可取对象表侧怪兽（直到下个回合结束不能攻击或改变表示形式）；反面则其攻击力下降600直到回合结束。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "paralyze",
        "trigger": "manual",
        "skillName": "霹雳一闪·火雷神",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：抛硬币：正面则麻痹对方一只可取对象表侧怪兽（直到下个回合结束不能攻击或改变表示形式）；反面则其攻击力下降600直到回合结束。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "gamble": true,
          "amount": 600
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "M:paralyze => paralyze",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "我妻善逸·火雷神",
      "artwork": "./assets/cards/picture-extension/picture_048.jpg",
      "motif": "火雷神",
      "direction": "灼烧爆发",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": ""
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_048.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_049",
    "name": "时透无一郎·胧",
    "series": "picture",
    "type": "monster",
    "attribute": "wind",
    "race": "warrior",
    "level": 6,
    "attack": 2310,
    "defense": 2080,
    "rarity": "SR",
    "cost": 3,
    "description": "【霞之呼吸·胧】通常召唤成功时，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "ward",
        "trigger": "onSummon",
        "skillName": "霞之呼吸·胧",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:sleep M:exchange => ward",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "时透无一郎·胧",
      "artwork": "./assets/cards/picture-extension/picture_049.jpg",
      "motif": "胧",
      "direction": "闪避残影",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "界限"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_049.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_050",
    "name": "炼狱杏寿郎·奥义玖之型",
    "series": "picture",
    "type": "monster",
    "attribute": "fire",
    "race": "spellcaster",
    "level": 6,
    "attack": 2210,
    "defense": 2180,
    "rarity": "SR",
    "cost": 3,
    "description": "【炎之呼吸·炼狱·奥义玖之型】通常召唤成功时，同名此效果每回合1次：自身本回合获得贯穿守备的战斗伤害，其攻击力上升700。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "pierce",
        "trigger": "onSummon",
        "skillName": "炎之呼吸·炼狱·奥义玖之型",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：自身本回合获得贯穿守备的战斗伤害，其攻击力上升700。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 700
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:pierce M:charge => pierce",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "炼狱杏寿郎·奥义玖之型",
      "artwork": "./assets/cards/picture-extension/picture_050.jpg",
      "motif": "奥义玖之型",
      "direction": "死亡遗言",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "贯穿"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_050.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_051",
    "name": "嘴平伊之助·空间感知",
    "series": "picture",
    "type": "monster",
    "attribute": "wind",
    "race": "beast",
    "level": 6,
    "attack": 2210,
    "defense": 2180,
    "rarity": "SR",
    "cost": 3,
    "description": "【兽之呼吸·空间感知】通常召唤成功时，同名此效果每回合1次：随机展示对方2张手牌；若对方手牌不足则全部展示。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "recon",
        "trigger": "onSummon",
        "skillName": "兽之呼吸·空间感知",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：随机展示对方2张手牌；若对方手牌不足则全部展示。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:recon => recon",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "嘴平伊之助·空间感知",
      "artwork": "./assets/cards/picture-extension/picture_051.jpg",
      "motif": "空间感知",
      "direction": "弱点识破",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "洞察"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_051.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_052",
    "name": "悲鸣屿行冥·岩躯",
    "series": "picture",
    "type": "monster",
    "attribute": "earth",
    "race": "fiend",
    "level": 6,
    "attack": 2220,
    "defense": 2170,
    "rarity": "SR",
    "cost": 3,
    "description": "【岩之呼吸·巨岩贯穿·岩躯】通常召唤成功时，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升700。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "shelter",
        "trigger": "onSummon",
        "skillName": "岩之呼吸·巨岩贯穿·岩躯",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升700。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 700
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:shelter M:ward => shelter",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "悲鸣屿行冥·岩躯",
      "artwork": "./assets/cards/picture-extension/picture_052.jpg",
      "motif": "岩躯",
      "direction": "耐性适应",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "庇护"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_052.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_053",
    "name": "伊黑小芭内·月夜蛇行",
    "series": "picture",
    "type": "monster",
    "attribute": "light",
    "race": "fairy",
    "level": 6,
    "attack": 2310,
    "defense": 2080,
    "rarity": "SR",
    "cost": 3,
    "description": "【蛇之呼吸·蜿蜒蛇行·月夜蛇行】通常召唤成功时，同名此效果每回合1次：支付500LP；将对方一只可取对象表侧怪兽变为里侧守备表示，其守备力下降400。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "sleep",
        "trigger": "onSummon",
        "skillName": "蛇之呼吸·蜿蜒蛇行·月夜蛇行",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：支付500LP；将对方一只可取对象表侧怪兽变为里侧守备表示，其守备力下降400。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 400
        },
        "cost": {
          "type": "payLife",
          "value": 500
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "control",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:sleep M:poison => sleep",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "伊黑小芭内·月夜蛇行",
      "artwork": "./assets/cards/picture-extension/picture_053.jpg",
      "motif": "月夜蛇行",
      "direction": "日夜循环",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "幻梦"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_053.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_054",
    "name": "炼狱杏寿郎·炎心",
    "series": "picture",
    "type": "monster",
    "attribute": "fire",
    "race": "machine",
    "level": 6,
    "attack": 2310,
    "defense": 2080,
    "rarity": "SR",
    "cost": 3,
    "description": "【炎之呼吸·炼狱·炎心】通常召唤成功时，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升400；移除指示物时失去对应的提升。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "onSummon",
        "skillName": "炎之呼吸·炼狱·炎心",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升400；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 400
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:charge D:recover => charge",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "炼狱杏寿郎·炎心",
      "artwork": "./assets/cards/picture-extension/picture_054.jpg",
      "motif": "炎心",
      "direction": "能量资源",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "蓄势"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_054.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_055",
    "name": "童磨·寒夜莲华",
    "series": "picture",
    "type": "monster",
    "attribute": "dark",
    "race": "warrior",
    "level": 7,
    "attack": 2410,
    "defense": 2370,
    "rarity": "SR",
    "cost": 4,
    "description": "【血鬼术·寒烈白姬·寒夜莲华】通常召唤成功时，同名此效果每回合1次：支付500LP；将对方一只可取对象表侧怪兽变为守备表示，直到下个回合结束不能攻击或手动改变表示形式，其攻击力下降300。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "freeze",
        "trigger": "onSummon",
        "skillName": "血鬼术·寒烈白姬·寒夜莲华",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：支付500LP；将对方一只可取对象表侧怪兽变为守备表示，直到下个回合结束不能攻击或手动改变表示形式，其攻击力下降300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        },
        "cost": {
          "type": "payLife",
          "value": 500
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "control",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "S:freeze M:poison => freeze",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "童磨·寒夜莲华",
      "artwork": "./assets/cards/picture-extension/picture_055.jpg",
      "motif": "寒夜莲华",
      "direction": "冰冻封锁",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "静止"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_055.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_059",
    "name": "嘴平伊之助·兽牙乱舞",
    "series": "picture",
    "type": "monster",
    "attribute": "light",
    "race": "fairy",
    "level": 7,
    "attack": 2510,
    "defense": 2270,
    "rarity": "SR",
    "cost": 4,
    "description": "【兽之呼吸·乱裂·兽牙乱舞】主要阶段，同名此效果每回合1次：支付450LP；自身本回合可以攻击2次。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "twin",
        "trigger": "manual",
        "skillName": "兽之呼吸·乱裂·兽牙乱舞",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：支付450LP；自身本回合可以攻击2次。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "cost": 450
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "S:prepare M:twin => twin",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "嘴平伊之助·兽牙乱舞",
      "artwork": "./assets/cards/picture-extension/picture_059.jpg",
      "motif": "兽牙乱舞",
      "direction": "连击追击",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "连击"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_059.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_060",
    "name": "灶门炭治郎·水火轮转",
    "series": "picture",
    "type": "monster",
    "attribute": "fire",
    "race": "machine",
    "level": 7,
    "attack": 2410,
    "defense": 2370,
    "rarity": "SR",
    "cost": 4,
    "description": "【火之神神乐·水火轮转】主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置2层灼烧，然后立即引爆其身上全部灼烧层数：每层使其控制者受到700点伤害；若其带有剧毒，同时引爆剧毒：每层给对方全体表侧怪兽的守备力下降300，守备力变为0的破坏。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "detonate",
        "trigger": "manual",
        "skillName": "火之神神乐·水火轮转",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置2层灼烧，然后立即引爆其身上全部灼烧层数：每层使其控制者受到700点伤害；若其带有剧毒，同时引爆剧毒：每层给对方全体表侧怪兽的守备力下降300，守备力变为0的破坏。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "stacks": 2,
          "damage": 700
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "S:prepare M:recycle => detonate",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "灶门炭治郎·水火轮转",
      "artwork": "./assets/cards/picture-extension/picture_060.jpg",
      "motif": "水火轮转",
      "direction": "连锁反应",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": ""
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_060.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_061",
    "name": "悲鸣屿行冥·石肤",
    "series": "picture",
    "type": "monster",
    "attribute": "earth",
    "race": "warrior",
    "level": 7,
    "attack": 2410,
    "defense": 2370,
    "rarity": "SR",
    "cost": 4,
    "description": "【岩之呼吸·巨岩贯穿·石肤】通常召唤成功时，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升400。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "ward",
        "trigger": "onSummon",
        "skillName": "岩之呼吸·巨岩贯穿·石肤",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升400。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 400
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "S:shelter D:inherit => ward",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "悲鸣屿行冥·石肤",
      "artwork": "./assets/cards/picture-extension/picture_061.jpg",
      "motif": "石肤",
      "direction": "耐性适应",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "界限"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_061.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_064",
    "name": "甘露寺蜜璃·摇曳恋情",
    "series": "picture",
    "type": "monster",
    "attribute": "earth",
    "race": "fiend",
    "level": 7,
    "attack": 2510,
    "defense": 2270,
    "rarity": "SR",
    "cost": 4,
    "description": "【恋之呼吸·猫足恋风·摇曳恋情】通常召唤成功时，同名此效果每回合1次：将自己墓地最后1只3星以下怪兽加入手牌。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "recover",
        "trigger": "onSummon",
        "skillName": "恋之呼吸·猫足恋风·摇曳恋情",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：将自己墓地最后1只3星以下怪兽加入手牌。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 3,
          "count": 1,
          "draw": 0
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "S:recover M:deploy => recover",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "甘露寺蜜璃·摇曳恋情",
      "artwork": "./assets/cards/picture-extension/picture_064.jpg",
      "motif": "摇曳恋情",
      "direction": "墓地循环",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "重逢"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_064.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_066",
    "name": "时透无一郎·水月霞",
    "series": "picture",
    "type": "monster",
    "attribute": "wind",
    "race": "machine",
    "level": 7,
    "attack": 2410,
    "defense": 2370,
    "rarity": "SR",
    "cost": 4,
    "description": "【霞之呼吸·胧·水月霞】通常召唤成功时，同名此效果每回合1次：支付500LP；将对方一只可取对象表侧怪兽变为里侧守备表示，其守备力下降500。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "sleep",
        "trigger": "onSummon",
        "skillName": "霞之呼吸·胧·水月霞",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：支付500LP；将对方一只可取对象表侧怪兽变为里侧守备表示，其守备力下降500。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 500
        },
        "cost": {
          "type": "payLife",
          "value": 500
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "control",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "S:sleep M:study => sleep",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "时透无一郎·水月霞",
      "artwork": "./assets/cards/picture-extension/picture_066.jpg",
      "motif": "水月霞",
      "direction": "预知观星",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "幻梦"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_066.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_067",
    "name": "宇髓天元·爆音斩",
    "series": "picture",
    "type": "monster",
    "attribute": "fire",
    "race": "warrior",
    "level": 7,
    "attack": 2420,
    "defense": 2360,
    "rarity": "SR",
    "cost": 4,
    "description": "【音之呼吸·谱面斩·爆音斩】主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置爆破标记；本回合结束时给予其控制者100伤害并破坏该怪兽，提前离场则标记失效。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "bomb",
        "trigger": "manual",
        "skillName": "音之呼吸·谱面斩·爆音斩",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置爆破标记；本回合结束时给予其控制者100伤害并破坏该怪兽，提前离场则标记失效。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "damage": 100
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "S:ambush M:bomb => bomb",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "宇髓天元·爆音斩",
      "artwork": "./assets/cards/picture-extension/picture_067.jpg",
      "motif": "爆音斩",
      "direction": "炸弹延迟",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "引爆"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_067.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_068",
    "name": "黑死牟·月虹",
    "series": "picture",
    "type": "monster",
    "attribute": "dark",
    "race": "spellcaster",
    "level": 7,
    "attack": 2510,
    "defense": 2270,
    "rarity": "SR",
    "cost": 4,
    "description": "【月之呼吸·月虹】主要阶段，同名此效果每回合1次：自身本回合获得贯穿守备的战斗伤害，其攻击力上升800。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "pierce",
        "trigger": "manual",
        "skillName": "月之呼吸·月虹",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：自身本回合获得贯穿守备的战斗伤害，其攻击力上升800。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 800
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "E:charge M:burst => pierce",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "黑死牟·月虹",
      "artwork": "./assets/cards/picture-extension/picture_068.jpg",
      "motif": "月虹",
      "direction": "破防处决",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "贯穿"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_068.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_069",
    "name": "伊黑小芭内·蜿蜒蛇行",
    "series": "picture",
    "type": "monster",
    "attribute": "wind",
    "race": "beast",
    "level": 7,
    "attack": 2510,
    "defense": 2270,
    "rarity": "SR",
    "cost": 4,
    "description": "【蛇之呼吸·蜿蜒蛇行】通常召唤成功时，同名此效果每回合1次：支付500LP；对方一只可取对象表侧怪兽效果无效，直到本回合结束，其攻击力下降100。",
    "enabled": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "seal",
        "trigger": "onSummon",
        "skillName": "蛇之呼吸·蜿蜒蛇行",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：支付500LP；对方一只可取对象表侧怪兽效果无效，直到本回合结束，其攻击力下降100。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 100
        },
        "cost": {
          "type": "payLife",
          "value": 500
        }
      }
    ],
    "lore": "",
    "aiHints": {
      "role": "control",
      "priority": 0
    },
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "S:seal M:sleep => seal",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "伊黑小芭内·蜿蜒蛇行",
      "artwork": "./assets/cards/picture-extension/picture_069.jpg",
      "motif": "蜿蜒蛇行",
      "direction": "能力封印",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "封印"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/picture_ex_069.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_071",
    "name": "矿洞小鼠",
    "series": "picture",
    "member": null,
    "race": "machine",
    "type": "monster",
    "attribute": "fire",
    "level": 2,
    "attack": 875,
    "defense": 1000,
    "rarity": "N",
    "cost": 1,
    "description": "【矿洞小鼠·传承】被破坏送入墓地时，同名此效果每回合1次：自己被破坏送入墓地后，将卡组第一只与自身同属性的3星以下怪兽加入手牌。",
    "effects": [
      {
        "type": "themedAction",
        "action": "inherit",
        "trigger": "onDestroyed",
        "skillName": "矿洞小鼠·传承",
        "skillLabel": "遗志技",
        "description": "被破坏送入墓地时，同名此效果每回合1次：自己被破坏送入墓地后，将卡组第一只与自身同属性的3星以下怪兽加入手牌。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 3
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "n"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 34
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 0,
    "ruleSignature": "D:inherit => inherit",
    "ruleTier": "N",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "矿洞小鼠",
      "artwork": "./assets/cards/picture-extension/picture_071.webp",
      "motif": "矿洞小鼠",
      "direction": "死亡遗言",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 0.78,
      "resourcePlan": "传承"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_071.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_072",
    "name": "菜月昴·死亡回归",
    "series": "picture",
    "member": null,
    "race": "beast",
    "type": "monster",
    "attribute": "earth",
    "level": 4,
    "attack": 1760,
    "defense": 1850,
    "rarity": "SR",
    "cost": 3,
    "description": "【死亡回归】被破坏送入墓地时，同名此效果每回合1次：支付800LP，改为进入异界区；下一个自己的结束阶段以守备表示回到场上（攻击力下降500，可累计）、效果封印1回合。",
    "effects": [
      {
        "type": "themedAction",
        "action": "exile",
        "trigger": "onDestroyed",
        "skillName": "死亡回归",
        "skillLabel": "遗志技",
        "description": "被破坏送入墓地时，同名此效果每回合1次：支付800LP，改为进入异界区；下一个自己的结束阶段以守备表示回到场上（攻击力下降500，可累计）、效果封印1回合。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "turns": 1,
          "penalty": 500,
          "self": true
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "sr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 60
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "D:exile => exile",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "菜月昴·死亡回归",
      "artwork": "./assets/cards/picture-extension/picture_072.jpg",
      "motif": "死亡回归",
      "direction": "死亡回归",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": ""
    },
    "image": "./assets/cards/restored-portraits/picture_ex_072.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_073",
    "name": "白眼·回天",
    "series": "picture",
    "member": null,
    "race": "spellcaster",
    "type": "monster",
    "attribute": "light",
    "level": 4,
    "attack": 1880,
    "defense": 1730,
    "rarity": "SR",
    "cost": 3,
    "description": "【白眼·洞察】通常召唤成功时，同名此效果每回合1次：随机展示对方3张手牌；若对方手牌不足则全部展示。",
    "effects": [
      {
        "type": "themedAction",
        "action": "recon",
        "trigger": "onSummon",
        "skillName": "白眼·洞察",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：随机展示对方3张手牌；若对方手牌不足则全部展示。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 3
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "sr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 60
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:recon => recon",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "白眼·回天",
      "artwork": "./assets/cards/picture-extension/picture_073.jpg",
      "motif": "回天",
      "direction": "情报侦察",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "洞察"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_073.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_074",
    "name": "宇智波鼬·须佐鸦影",
    "series": "picture",
    "member": null,
    "race": "warrior",
    "type": "monster",
    "attribute": "wind",
    "level": 4,
    "attack": 1880,
    "defense": 1730,
    "rarity": "SR",
    "cost": 3,
    "description": "【写轮眼·看破】主要阶段，同名此效果每回合1次：随机展示对方4张手牌；若对方手牌不足则全部展示。",
    "effects": [
      {
        "type": "themedAction",
        "action": "recon",
        "trigger": "manual",
        "skillName": "写轮眼·看破",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：随机展示对方4张手牌；若对方手牌不足则全部展示。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 4
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "sr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 60
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "M:recon => recon",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "宇智波鼬·须佐鸦影",
      "artwork": "./assets/cards/picture-extension/picture_074.jpg",
      "motif": "须佐鸦影",
      "direction": "情报档案",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "洞察"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_074.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_075",
    "name": "佩恩·神罗天征",
    "series": "picture",
    "member": null,
    "race": "fairy",
    "type": "monster",
    "attribute": "water",
    "level": 4,
    "attack": 1750,
    "defense": 1860,
    "rarity": "SR",
    "cost": 3,
    "description": "【神罗天征】主要阶段，同名此效果每回合1次：将自己一只表侧怪兽返回手牌，再将手牌第一只3星以下怪兽特殊召唤为守备表示。",
    "effects": [
      {
        "type": "themedAction",
        "action": "exchange",
        "trigger": "manual",
        "skillName": "神罗天征",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己一只表侧怪兽返回手牌，再将手牌第一只3星以下怪兽特殊召唤为守备表示。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 3,
          "draw": 0
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "sr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 60
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:charge M:timeStop => exchange",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "佩恩·神罗天征",
      "artwork": "./assets/cards/picture-extension/picture_075.jpg",
      "motif": "神罗天征",
      "direction": "空间置换",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "交替"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_075.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_076",
    "name": "二代火影·水遁",
    "series": "picture",
    "member": null,
    "race": "fiend",
    "type": "monster",
    "attribute": "dark",
    "level": 4,
    "attack": 1760,
    "defense": 1850,
    "rarity": "SR",
    "cost": 3,
    "description": "【水遁·水龙弹】通常召唤成功时，同名此效果每回合1次：将卡组顶3张卡送入墓地。",
    "effects": [
      {
        "type": "themedAction",
        "action": "prepare",
        "trigger": "onSummon",
        "skillName": "水遁·水龙弹",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：将卡组顶3张卡送入墓地。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 3
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "sr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 60
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:prepare M:revive => prepare",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "二代火影·水遁",
      "artwork": "./assets/cards/picture-extension/picture_076.jpg",
      "motif": "水遁",
      "direction": "灼烧爆发",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "积累记忆"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_076.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_077",
    "name": "宇智波佐助·须佐能乎",
    "series": "picture",
    "member": null,
    "race": "machine",
    "type": "monster",
    "attribute": "fire",
    "level": 4,
    "attack": 1760,
    "defense": 1850,
    "rarity": "SR",
    "cost": 3,
    "description": "【须佐能乎·天照斩】通常召唤成功时，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升800。",
    "effects": [
      {
        "type": "themedAction",
        "action": "shelter",
        "trigger": "onSummon",
        "skillName": "须佐能乎·天照斩",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升800。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 800
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "sr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 60
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:token M:shelter => shelter",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "宇智波佐助·须佐能乎",
      "artwork": "./assets/cards/picture-extension/picture_077.jpg",
      "motif": "须佐能乎",
      "direction": "援护替伤",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "庇护"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_077.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_078",
    "name": "旗木卡卡西·雷切",
    "series": "picture",
    "member": null,
    "race": "beast",
    "type": "monster",
    "attribute": "earth",
    "level": 4,
    "attack": 1880,
    "defense": 1730,
    "rarity": "SR",
    "cost": 3,
    "description": "【雷切】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "effects": [
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "雷切",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "sr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 60
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:seal M:pierce => study",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "旗木卡卡西·雷切",
      "artwork": "./assets/cards/picture-extension/picture_078.jpg",
      "motif": "雷切",
      "direction": "复制模仿",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "构思"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_078.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_079",
    "name": "千手纲手·怪力",
    "series": "picture",
    "member": null,
    "race": "spellcaster",
    "type": "monster",
    "attribute": "light",
    "level": 4,
    "attack": 1880,
    "defense": 1730,
    "rarity": "SR",
    "cost": 3,
    "description": "【百豪怪力】主要阶段，同名此效果每回合1次：自身本回合获得贯穿守备的战斗伤害，其攻击力上升900。",
    "effects": [
      {
        "type": "themedAction",
        "action": "pierce",
        "trigger": "manual",
        "skillName": "百豪怪力",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：自身本回合获得贯穿守备的战斗伤害，其攻击力上升900。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 900
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "sr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 60
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:sanctuary M:pierce => pierce",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "千手纲手·怪力",
      "artwork": "./assets/cards/picture-extension/picture_079.jpg",
      "motif": "怪力",
      "direction": "连击追击",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "贯穿"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_079.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_080",
    "name": "朝比奈真冬·雨夜狙击",
    "series": "picture",
    "member": "mafuyu",
    "race": "warrior",
    "type": "monster",
    "attribute": "wind",
    "level": 5,
    "attack": 1960,
    "defense": 2040,
    "rarity": "SR",
    "cost": 3,
    "description": "【无声终曲·雨夜狙击】主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置爆破标记；本回合结束时给予其控制者200伤害并破坏该怪兽，提前离场则标记失效。",
    "effects": [
      {
        "type": "themedAction",
        "action": "bomb",
        "trigger": "manual",
        "skillName": "无声终曲·雨夜狙击",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置爆破标记；本回合结束时给予其控制者200伤害并破坏该怪兽，提前离场则标记失效。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "damage": 200
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "sr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 61
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:study M:bomb => bomb",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "朝比奈真冬·雨夜狙击",
      "artwork": "./assets/cards/picture-extension/picture_080.jpg",
      "motif": "雨夜狙击",
      "direction": "身份隐藏",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "引爆"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_080.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_081",
    "name": "波风水门·九喇嘛连结",
    "series": "picture",
    "member": null,
    "race": "fairy",
    "type": "monster",
    "attribute": "water",
    "level": 6,
    "attack": 2160,
    "defense": 2230,
    "rarity": "SR",
    "cost": 4,
    "description": "【飞雷神现身·九喇嘛连结】通常召唤成功时，同名此效果每回合1次：特殊召唤1只700攻700守、1星的守备衍生物，不能作为上级召唤的祭品。",
    "effects": [
      {
        "type": "themedAction",
        "action": "token",
        "trigger": "onSummon",
        "skillName": "飞雷神现身·九喇嘛连结",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：特殊召唤1只700攻700守、1星的守备衍生物，不能作为上级召唤的祭品。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "attack": 700,
          "defense": 700
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "sr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 62
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:token M:exchange => token",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "波风水门·九喇嘛连结",
      "artwork": "./assets/cards/picture-extension/picture_081.jpg",
      "motif": "九喇嘛连结",
      "direction": "天气场景",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "替身"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_081.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_082",
    "name": "辉夜·橙梦舞台",
    "series": "picture",
    "member": null,
    "race": "fiend",
    "type": "monster",
    "attribute": "dark",
    "level": 2,
    "attack": 1590,
    "defense": 1720,
    "rarity": "SSR",
    "cost": 3,
    "description": "【月面舞台·橙梦舞台】自己的结束阶段，同名此效果每回合1次：自己场上有至少3种属性的表侧怪兽时，抽1张卡。\n【余响·蓄势】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
    "effects": [
      {
        "type": "themedAction",
        "action": "chorus",
        "trigger": "onTurnEnd",
        "skillName": "月面舞台·橙梦舞台",
        "skillLabel": "结束阶段技",
        "description": "自己的结束阶段，同名此效果每回合1次：自己场上有至少3种属性的表侧怪兽时，抽1张卡。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 3,
          "draw": 1,
          "heal": 0
        }
      },
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "余响·蓄势",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 150
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ssr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 70
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:token M:study E:chorus => chorus",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "辉夜·橙梦舞台",
      "artwork": "./assets/cards/picture-extension/picture_082.jpg",
      "motif": "橙梦舞台",
      "direction": "梦境入侵",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "合奏 → 蓄势"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_082.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_083",
    "name": "月见八千代·海月幻梦",
    "series": "picture",
    "member": null,
    "race": "machine",
    "type": "monster",
    "attribute": "fire",
    "level": 2,
    "attack": 1720,
    "defense": 1590,
    "rarity": "SSR",
    "cost": 3,
    "description": "【月见神乐·海月幻梦】通常召唤成功时，同名此效果每回合1次：支付600LP；将对方一只可取对象表侧怪兽变为里侧守备表示，其守备力下降650。\n【余响·守护】主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
    "effects": [
      {
        "type": "themedAction",
        "action": "sleep",
        "trigger": "onSummon",
        "skillName": "月见神乐·海月幻梦",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：支付600LP；将对方一只可取对象表侧怪兽变为里侧守备表示，其守备力下降650。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 650
        },
        "cost": {
          "type": "payLife",
          "value": 600
        }
      },
      {
        "type": "themedAction",
        "action": "ward",
        "trigger": "manual",
        "skillName": "余响·守护",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ssr"
    ],
    "aiHints": {
      "role": "control",
      "priority": 70
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:sleep M:recall E:chorus => sleep",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "月见八千代·海月幻梦",
      "artwork": "./assets/cards/picture-extension/picture_083.jpg",
      "motif": "海月幻梦",
      "direction": "梦境入侵",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": "幻梦 → 界限"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_083.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_084",
    "name": "酒寄彩叶·青瓷流云",
    "series": "picture",
    "member": null,
    "race": "beast",
    "type": "monster",
    "attribute": "earth",
    "level": 2,
    "attack": 1720,
    "defense": 1590,
    "rarity": "SSR",
    "cost": 3,
    "description": "【流云协奏】自己的结束阶段，同名此效果每回合1次：自己场上有至少3种属性的表侧怪兽时，抽1张卡，并恢复350LP。\n【青瓷寻伴】自己的主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张4星以下怪兽加入手牌，其余按原顺序放回卡组底。",
    "effects": [
      {
        "type": "themedAction",
        "action": "chorus",
        "trigger": "onTurnEnd",
        "skillName": "流云协奏",
        "params": {
          "count": 3,
          "draw": 1,
          "heal": 350
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "skillLabel": "结束阶段技",
        "description": "自己的结束阶段，同名此效果每回合1次：自己场上有至少3种属性的表侧怪兽时，抽1张卡，并恢复350LP。"
      },
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "manual",
        "skillName": "青瓷寻伴",
        "params": {
          "count": 2,
          "limit": 4
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "skillLabel": "主动技",
        "description": "自己的主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张4星以下怪兽加入手牌，其余按原顺序放回卡组底。"
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ssr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 70
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "strategy-v2:picture_ex_084",
    "ruleTier": "SSR",
    "rulesVersion": "2026-10-strategy-v2",
    "designNotes": {
      "cardName": "酒寄彩叶·青瓷流云",
      "artwork": "./assets/cards/picture-extension/picture_084.jpg",
      "motif": "青瓷流云",
      "direction": "天气场景",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "只看顶2张且只取4星以下；结束补给需要3种属性"
    },
    "strategyDesign": {
      "role": "低星检索与多属性协奏",
      "tradeoff": "只看顶2张且只取4星以下；结束补给需要3种属性",
      "counter": "拆掉不同属性队友，压制检索者",
      "adaptation": "以流云与合奏意象设计寻找伙伴；不视为原著能力复现",
      "sourceVerified": false
    },
    "image": "./assets/cards/restored-portraits/picture_ex_084.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_085",
    "name": "朝比奈真冬·静默旋律",
    "series": "picture",
    "member": "mafuyu",
    "race": "spellcaster",
    "type": "monster",
    "attribute": "light",
    "level": 3,
    "attack": 1810,
    "defense": 1930,
    "rarity": "SSR",
    "cost": 4,
    "description": "【静默旋律·自我寻找】通常召唤成功时，同名此效果每回合1次：抽2张卡；若自己LP不高于2500或墓地有至少8张卡，自身攻击力再永久上升700。\n【余响·构思】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "effects": [
      {
        "type": "themedAction",
        "action": "emotion",
        "trigger": "onSummon",
        "skillName": "静默旋律·自我寻找",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：抽2张卡；若自己LP不高于2500或墓地有至少8张卡，自身攻击力再永久上升700。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "lpThreshold": 2500,
          "graveyardCount": 8,
          "draw": 2,
          "amount": 700
        }
      },
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "余响·构思",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ssr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 71
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:emotion => emotion",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "朝比奈真冬·静默旋律",
      "artwork": "./assets/cards/picture-extension/picture_085.jpg",
      "motif": "静默旋律",
      "direction": "情绪觉醒",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": "情绪觉醒 → 构思"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_085.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_086",
    "name": "宵崎奏·雪原白夜",
    "series": "picture",
    "member": "kanade",
    "race": "warrior",
    "type": "monster",
    "attribute": "wind",
    "level": 3,
    "attack": 1810,
    "defense": 1930,
    "rarity": "SSR",
    "cost": 4,
    "description": "【白夜安魂】通常召唤成功时，同名此效果每回合1次：将自己墓地最后1张卡除外；恢复1800LP。\n【雪原澄音】自己的主要阶段，同名此效果每回合1次：支付400LP；将对方墓地最后1张卡除外，并清除己方场上怪兽的全部异常状态。",
    "effects": [
      {
        "type": "themedAction",
        "action": "sanctuary",
        "trigger": "onSummon",
        "skillName": "白夜安魂",
        "params": {
          "heal": 1800
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：将自己墓地最后1张卡除外；恢复1800LP。"
      },
      {
        "type": "themedAction",
        "action": "purify",
        "trigger": "manual",
        "skillName": "雪原澄音",
        "params": {
          "count": 1
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "skillLabel": "主动技",
        "cost": {
          "type": "payLife",
          "value": 400
        },
        "description": "自己的主要阶段，同名此效果每回合1次：支付400LP；将对方墓地最后1张卡除外，并清除己方场上怪兽的全部异常状态。"
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ssr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 71
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "strategy-v2:picture_ex_086",
    "ruleTier": "SSR",
    "rulesVersion": "2026-10-strategy-v2",
    "designNotes": {
      "cardName": "宵崎奏·雪原白夜",
      "artwork": "./assets/cards/picture-extension/picture_086.jpg",
      "motif": "雪原白夜",
      "direction": "治疗代价",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": "恢复消耗己方墓地；净化支付400LP，不能无限免费解状态"
    },
    "strategyDesign": {
      "role": "恢复与净化支援",
      "tradeoff": "恢复消耗己方墓地；净化支付400LP，不能无限免费解状态",
      "counter": "清理己方墓地、效果封印或持续消耗LP",
      "adaptation": "以雪原白夜的安抚意象设计净化，替代与支援定位无关的蓄力；项目机制改编",
      "sourceVerified": false
    },
    "image": "./assets/cards/restored-portraits/picture_ex_086.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_087",
    "name": "东云绘名·迷途画境",
    "series": "picture",
    "member": "ena",
    "race": "fairy",
    "type": "monster",
    "attribute": "water",
    "level": 3,
    "attack": 1820,
    "defense": 1920,
    "rarity": "SSR",
    "cost": 4,
    "description": "【迷途画境·执笔】通常召唤成功时，同名此效果每回合1次：抽1张卡；若自己LP不高于4500或墓地有至少6张卡，自身攻击力再永久上升500。\n【余响·守护】主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
    "effects": [
      {
        "type": "themedAction",
        "action": "emotion",
        "trigger": "onSummon",
        "skillName": "迷途画境·执笔",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：抽1张卡；若自己LP不高于4500或墓地有至少6张卡，自身攻击力再永久上升500。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "lpThreshold": 4500,
          "graveyardCount": 6,
          "draw": 1,
          "amount": 500
        }
      },
      {
        "type": "themedAction",
        "action": "ward",
        "trigger": "manual",
        "skillName": "余响·守护",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ssr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 71
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:emotion => emotion",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "东云绘名·迷途画境",
      "artwork": "./assets/cards/picture-extension/picture_087.jpg",
      "motif": "迷途画境",
      "direction": "天气场景",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "情绪觉醒 → 界限"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_087.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_088",
    "name": "丰川祥子·蓝蔷薇",
    "series": "picture",
    "member": null,
    "race": "fiend",
    "type": "monster",
    "attribute": "dark",
    "level": 3,
    "attack": 1940,
    "defense": 1800,
    "rarity": "SSR",
    "cost": 4,
    "description": "【人偶键盘·蓝蔷薇】通常召唤成功时，同名此效果每回合1次：展示卡组顶3张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。\n【余响·寻找】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "effects": [
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "onSummon",
        "skillName": "人偶键盘·蓝蔷薇",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：展示卡组顶3张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 3
        }
      },
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "manual",
        "skillName": "余响·寻找",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ssr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 71
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:study M:deploy E:chorus => study",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "丰川祥子·蓝蔷薇",
      "artwork": "./assets/cards/picture-extension/picture_088.jpg",
      "motif": "蓝蔷薇",
      "direction": "复制模仿",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.12,
      "resourcePlan": "构思 → 寻找伙伴"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_088.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_089",
    "name": "晓山瑞希·粉黛之心",
    "series": "picture",
    "member": "mizuki",
    "race": "machine",
    "type": "monster",
    "attribute": "fire",
    "level": 3,
    "attack": 1940,
    "defense": 1800,
    "rarity": "SSR",
    "cost": 4,
    "description": "【粉黛之心·真我】通常召唤成功时，同名此效果每回合1次：抽2张卡；若自己LP不高于3200或墓地有至少5张卡，自身攻击力再永久上升400。\n【余响·构思】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "effects": [
      {
        "type": "themedAction",
        "action": "emotion",
        "trigger": "onSummon",
        "skillName": "粉黛之心·真我",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：抽2张卡；若自己LP不高于3200或墓地有至少5张卡，自身攻击力再永久上升400。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "lpThreshold": 3200,
          "graveyardCount": 5,
          "draw": 2,
          "amount": 400
        }
      },
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "余响·构思",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ssr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 71
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 3,
    "ruleSignature": "S:emotion => emotion",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "晓山瑞希·粉黛之心",
      "artwork": "./assets/cards/picture-extension/picture_089.jpg",
      "motif": "粉黛之心",
      "direction": "情绪觉醒",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "情绪觉醒 → 构思"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_089.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_090",
    "name": "津岛善子·堕天使夜羽",
    "series": "picture",
    "member": null,
    "race": "beast",
    "type": "monster",
    "attribute": "earth",
    "level": 4,
    "attack": 2030,
    "defense": 2140,
    "rarity": "SSR",
    "cost": 4,
    "description": "【堕天使召来·堕天使夜羽】主要阶段，同名此效果每回合1次：支付500LP；将对方一只可取对象表侧怪兽除外。\n【余响·构思】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "effects": [
      {
        "type": "themedAction",
        "action": "burst",
        "trigger": "manual",
        "skillName": "堕天使召来·堕天使夜羽",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：支付500LP；将对方一只可取对象表侧怪兽除外。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "cost": 500
        }
      },
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "余响·构思",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ssr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 72
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "S:charge M:burst D:purify => burst",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "津岛善子·堕天使夜羽",
      "artwork": "./assets/cards/picture-extension/picture_090.jpg",
      "motif": "堕天使夜羽",
      "direction": "日夜循环",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "解放 → 构思"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_090.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_091",
    "name": "若叶睦·水墨午后",
    "series": "picture",
    "member": null,
    "race": "spellcaster",
    "type": "monster",
    "attribute": "light",
    "level": 4,
    "attack": 2040,
    "defense": 2130,
    "rarity": "SSR",
    "cost": 4,
    "description": "【沉默琴弦·水墨午后】通常召唤成功时，同名此效果每回合1次：将卡组顶4张卡送入墓地。\n【余响·蓄势】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
    "effects": [
      {
        "type": "themedAction",
        "action": "prepare",
        "trigger": "onSummon",
        "skillName": "沉默琴弦·水墨午后",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：将卡组顶4张卡送入墓地。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 4
        }
      },
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "余响·蓄势",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 150
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ssr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 72
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "S:prepare M:sleep D:recover => prepare",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "若叶睦·水墨午后",
      "artwork": "./assets/cards/picture-extension/picture_091.jpg",
      "motif": "水墨午后",
      "direction": "天气场景",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "积累记忆 → 蓄势"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_091.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_092",
    "name": "露帕·金叶跃动",
    "series": "picture",
    "member": null,
    "race": "warrior",
    "type": "monster",
    "attribute": "wind",
    "level": 4,
    "attack": 2040,
    "defense": 2130,
    "rarity": "SSR",
    "cost": 4,
    "description": "【静默低音·金叶跃动】通常召唤成功时，同名此效果每回合1次：展示卡组顶4张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。\n【余响·守护】主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
    "effects": [
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "onSummon",
        "skillName": "静默低音·金叶跃动",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：展示卡组顶4张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 4
        }
      },
      {
        "type": "themedAction",
        "action": "ward",
        "trigger": "manual",
        "skillName": "余响·守护",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ssr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 72
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "S:scout M:exchange D:inherit => scout",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "露帕·金叶跃动",
      "artwork": "./assets/cards/picture-extension/picture_092.jpg",
      "motif": "金叶跃动",
      "direction": "情报侦察",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.12,
      "resourcePlan": "寻找伙伴 → 界限"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_092.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_093",
    "name": "海老塚智·绯线独奏",
    "series": "picture",
    "member": null,
    "race": "fairy",
    "type": "monster",
    "attribute": "water",
    "level": 4,
    "attack": 2050,
    "defense": 2000,
    "rarity": "SSR",
    "cost": 4,
    "description": "【智性键盘·绯线独奏】通常召唤成功时，同名此效果每回合1次：展示卡组顶4张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。\n【余响·寻找】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "effects": [
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "onSummon",
        "skillName": "智性键盘·绯线独奏",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：展示卡组顶4张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 4
        }
      },
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "manual",
        "skillName": "余响·寻找",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ssr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 72
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "S:study M:recycle E:chorus => study",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "海老塚智·绯线独奏",
      "artwork": "./assets/cards/picture-extension/picture_093.jpg",
      "motif": "绯线独奏",
      "direction": "天气场景",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "构思 → 寻找伙伴"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_093.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_094",
    "name": "井芹仁菜·碧空旋律",
    "series": "picture",
    "member": null,
    "race": "fiend",
    "type": "monster",
    "attribute": "dark",
    "level": 4,
    "attack": 1850,
    "defense": 2000,
    "rarity": "SSR",
    "cost": 4,
    "description": "【舞台接力】自己的主要阶段，同名此效果每回合1次：自己场上有至少2种属性的表侧怪兽且自身尚未攻击时，将自身改为守备表示并放弃本回合攻击；将自己墓地最后1只其他怪兽放回卡组底，然后抽1张卡。\n【主唱的决意】自己的主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升150。",
    "effects": [
      {
        "type": "themedAction",
        "action": "ensemble",
        "trigger": "manual",
        "skillName": "舞台接力",
        "params": {
          "count": 2,
          "draw": 1
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "skillLabel": "主动技",
        "description": "自己的主要阶段，同名此效果每回合1次：自己场上有至少2种属性的表侧怪兽且自身尚未攻击时，将自身改为守备表示并放弃本回合攻击；将自己墓地最后1只其他怪兽放回卡组底，然后抽1张卡。"
      },
      {
        "type": "themedAction",
        "action": "ward",
        "trigger": "manual",
        "skillName": "主唱的决意",
        "params": {
          "amount": 150
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "skillLabel": "主动技",
        "description": "自己的主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升150。"
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ssr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 72
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "strategy-v1:picture_ex_094",
    "ruleTier": "SSR",
    "rulesVersion": "2026-10-strategy-v1",
    "designNotes": {
      "cardName": "井芹仁菜·碧空旋律",
      "artwork": "./assets/cards/picture-extension/picture_094.jpg",
      "motif": "碧空旋律",
      "direction": "观众应援",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "需要墓地怪兽和两种属性，发动后转守备并放弃攻击"
    },
    "strategyDesign": {
      "role": "用攻击机会换取续航",
      "tradeoff": "需要墓地怪兽和两种属性，发动后转守备并放弃攻击",
      "counter": "清理墓地或拆掉不同属性队友"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_094.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_095",
    "name": "河原木桃香·海风浅笑",
    "series": "picture",
    "member": null,
    "race": "machine",
    "type": "monster",
    "attribute": "fire",
    "level": 4,
    "attack": 1850,
    "defense": 2140,
    "rarity": "SSR",
    "cost": 4,
    "description": "【吉他伴奏】通常召唤成功时，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升150。\n【失真蓄音】自己的主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
    "effects": [
      {
        "type": "themedAction",
        "action": "shelter",
        "trigger": "onSummon",
        "skillName": "吉他伴奏",
        "params": {
          "amount": 150
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升150。"
      },
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "失真蓄音",
        "params": {
          "amount": 150
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "skillLabel": "主动技",
        "description": "自己的主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。"
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ssr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 72
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "strategy-v1:picture_ex_095",
    "ruleTier": "SSR",
    "rulesVersion": "2026-10-strategy-v1",
    "designNotes": {
      "cardName": "河原木桃香·海风浅笑",
      "artwork": "./assets/cards/picture-extension/picture_095.jpg",
      "motif": "海风浅笑",
      "direction": "天气场景",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "不能单卡提供高额攻击提升"
    },
    "strategyDesign": {
      "role": "保护乐队与维持火属性",
      "tradeoff": "不能单卡提供高额攻击提升",
      "counter": "以回手、除外或效果无效突破保护"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_095.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_096",
    "name": "RUPA·坠空追风",
    "series": "picture",
    "member": null,
    "race": "beast",
    "type": "monster",
    "attribute": "earth",
    "level": 4,
    "attack": 2040,
    "defense": 2130,
    "rarity": "SSR",
    "cost": 4,
    "description": "【静默低音·坠空追风】通常召唤成功时，同名此效果每回合1次：展示卡组顶5张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。\n【余响·守护】主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
    "effects": [
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "onSummon",
        "skillName": "静默低音·坠空追风",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：展示卡组顶5张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 5
        }
      },
      {
        "type": "themedAction",
        "action": "ward",
        "trigger": "manual",
        "skillName": "余响·守护",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ssr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 72
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "S:scout M:deploy D:recall => scout",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "RUPA·坠空追风",
      "artwork": "./assets/cards/picture-extension/picture_096.jpg",
      "motif": "坠空追风",
      "direction": "天气场景",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "寻找伙伴 → 界限"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_096.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_097",
    "name": "若叶睦·素描沉思",
    "series": "picture",
    "member": null,
    "race": "spellcaster",
    "type": "monster",
    "attribute": "light",
    "level": 4,
    "attack": 2040,
    "defense": 2130,
    "rarity": "SSR",
    "cost": 4,
    "description": "【沉默琴弦·素描沉思】通常召唤成功时，同名此效果每回合1次：展示卡组顶5张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。\n【余响·寻找】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "effects": [
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "onSummon",
        "skillName": "沉默琴弦·素描沉思",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：展示卡组顶5张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 5
        }
      },
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "manual",
        "skillName": "余响·寻找",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ssr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 72
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "S:study M:prepare D:recover => study",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "若叶睦·素描沉思",
      "artwork": "./assets/cards/picture-extension/picture_097.jpg",
      "motif": "素描沉思",
      "direction": "复制模仿",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.12,
      "resourcePlan": "构思 → 寻找伙伴"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_097.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_098",
    "name": "安和昴·深海蓝影",
    "series": "picture",
    "member": null,
    "race": "warrior",
    "type": "monster",
    "attribute": "wind",
    "level": 4,
    "attack": 2050,
    "defense": 2000,
    "rarity": "SSR",
    "cost": 4,
    "description": "【昴星鼓阵·深海蓝影】主要阶段，同名此效果每回合1次：将自己墓地最后2只4星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效。\n【余响·守护】主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
    "effects": [
      {
        "type": "themedAction",
        "action": "revive",
        "trigger": "manual",
        "skillName": "昴星鼓阵·深海蓝影",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己墓地最后2只4星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 4,
          "count": 2,
          "heal": 0
        }
      },
      {
        "type": "themedAction",
        "action": "ward",
        "trigger": "manual",
        "skillName": "余响·守护",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ssr"
    ],
    "aiHints": {
      "role": "support",
      "priority": 72
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "S:prepare M:revive D:study => revive",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "安和昴·深海蓝影",
      "artwork": "./assets/cards/picture-extension/picture_098.jpg",
      "motif": "深海蓝影",
      "direction": "天气场景",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "再演 → 界限"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_098.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_099",
    "name": "奥泽美咲·暖窗时光",
    "series": "picture",
    "member": null,
    "race": "fairy",
    "type": "monster",
    "attribute": "water",
    "level": 4,
    "attack": 2050,
    "defense": 2000,
    "rarity": "SSR",
    "cost": 4,
    "description": "【米歇尔节拍·暖窗时光】通常召唤成功时，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升1050。\n【余响·蓄势】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
    "effects": [
      {
        "type": "themedAction",
        "action": "shelter",
        "trigger": "onSummon",
        "skillName": "米歇尔节拍·暖窗时光",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升1050。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 1050
        }
      },
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "余响·蓄势",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 150
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ssr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 72
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "S:shelter M:recover D:recycle => shelter",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "奥泽美咲·暖窗时光",
      "artwork": "./assets/cards/picture-extension/picture_099.jpg",
      "motif": "暖窗时光",
      "direction": "时间轴行动",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "庇护 → 蓄势"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_099.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_100",
    "name": "晓山瑞希·缤纷节拍",
    "series": "picture",
    "member": "mizuki",
    "race": "fiend",
    "type": "monster",
    "attribute": "dark",
    "level": 5,
    "attack": 2260,
    "defense": 2340,
    "rarity": "SSR",
    "cost": 4,
    "description": "【缤纷幻境·缤纷节拍】自己的结束阶段，同名此效果每回合1次：自己场上有至少3种属性的表侧怪兽时，抽2张卡。\n【余响·构思】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "effects": [
      {
        "type": "themedAction",
        "action": "chorus",
        "trigger": "onTurnEnd",
        "skillName": "缤纷幻境·缤纷节拍",
        "skillLabel": "结束阶段技",
        "description": "自己的结束阶段，同名此效果每回合1次：自己场上有至少3种属性的表侧怪兽时，抽2张卡。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 3,
          "draw": 2,
          "heal": 0
        }
      },
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "余响·构思",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ssr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 73
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "S:token M:exchange E:chorus => chorus",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "晓山瑞希·缤纷节拍",
      "artwork": "./assets/cards/picture-extension/picture_100.jpg",
      "motif": "缤纷节拍",
      "direction": "乐队合奏",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.12,
      "resourcePlan": "合奏 → 构思"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_100.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_101",
    "name": "初音未来·深海回响",
    "series": "picture",
    "member": null,
    "race": "machine",
    "type": "monster",
    "attribute": "fire",
    "level": 6,
    "attack": 2480,
    "defense": 2550,
    "rarity": "SSR",
    "cost": 5,
    "description": "【未来音浪·深海回响】自己的结束阶段，同名此效果每回合1次：将自己墓地最后2只4星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效，并恢复350LP。\n【余响·寻找】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "effects": [
      {
        "type": "themedAction",
        "action": "revive",
        "trigger": "onTurnEnd",
        "skillName": "未来音浪·深海回响",
        "skillLabel": "结束阶段技",
        "description": "自己的结束阶段，同名此效果每回合1次：将自己墓地最后2只4星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效，并恢复350LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 4,
          "count": 2,
          "heal": 350
        }
      },
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "manual",
        "skillName": "余响·寻找",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ssr"
    ],
    "aiHints": {
      "role": "support",
      "priority": 74
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "S:prepare M:recycle E:chorus => revive",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "初音未来·深海回响",
      "artwork": "./assets/cards/picture-extension/picture_101.jpg",
      "motif": "深海回响",
      "direction": "舞台返场",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": "再演 → 寻找伙伴"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_101.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_102",
    "name": "暗影·原子裁决",
    "series": "picture",
    "member": null,
    "race": "beast",
    "type": "monster",
    "attribute": "earth",
    "level": 8,
    "attack": 2940,
    "defense": 2950,
    "rarity": "SSR",
    "cost": 5,
    "description": "【暗影终焉·原子裁决】主要阶段，同名此效果每回合1次：将自己一只表侧怪兽返回手牌，再将手牌第一只3星以下怪兽特殊召唤为守备表示，然后抽1张卡。\n【余响·守护】主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
    "effects": [
      {
        "type": "themedAction",
        "action": "exchange",
        "trigger": "manual",
        "skillName": "暗影终焉·原子裁决",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己一只表侧怪兽返回手牌，再将手牌第一只3星以下怪兽特殊召唤为守备表示，然后抽1张卡。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 3,
          "draw": 1
        }
      },
      {
        "type": "themedAction",
        "action": "ward",
        "trigger": "manual",
        "skillName": "余响·守护",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ssr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 76
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:charge M:burst D:bomb => exchange",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "暗影·原子裁决",
      "artwork": "./assets/cards/picture-extension/picture_102.jpg",
      "motif": "原子裁决",
      "direction": "技能树抉择",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": "交替 → 界限"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_102.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_103",
    "name": "暗影·终焉权能",
    "series": "picture",
    "member": null,
    "race": "spellcaster",
    "type": "monster",
    "attribute": "light",
    "level": 8,
    "attack": 3060,
    "defense": 2830,
    "rarity": "SSR",
    "cost": 5,
    "description": "【暗影终焉·终焉权能】主要阶段，同名此效果每回合1次：抽2张卡；若自己LP不高于2800或墓地有至少7张卡，自身攻击力再永久上升600。\n【余响·蓄势】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
    "effects": [
      {
        "type": "themedAction",
        "action": "emotion",
        "trigger": "manual",
        "skillName": "暗影终焉·终焉权能",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：抽2张卡；若自己LP不高于2800或墓地有至少7张卡，自身攻击力再永久上升600。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "lpThreshold": 2800,
          "graveyardCount": 7,
          "draw": 2,
          "amount": 600
        }
      },
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "余响·蓄势",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 150
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ssr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 76
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:prepare M:bomb D:revive => emotion",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "暗影·终焉权能",
      "artwork": "./assets/cards/picture-extension/picture_103.jpg",
      "motif": "终焉权能",
      "direction": "多阶段Boss",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": "情绪觉醒 → 蓄势"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_103.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_104",
    "name": "黑化阿尔托莉雅·暗夜血刃",
    "series": "picture",
    "member": null,
    "race": "warrior",
    "type": "monster",
    "attribute": "wind",
    "level": 6,
    "attack": 2600,
    "defense": 2800,
    "rarity": "UR",
    "cost": 6,
    "description": "【血刃绽放·暗夜血刃】主要阶段，同名此效果每回合1次：将自己一只表侧怪兽返回手牌，再将手牌第一只5星以下怪兽特殊召唤为守备表示。\n【余响·构思】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "effects": [
      {
        "type": "themedAction",
        "action": "exchange",
        "trigger": "manual",
        "skillName": "血刃绽放·暗夜血刃",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己一只表侧怪兽返回手牌，再将手牌第一只5星以下怪兽特殊召唤为守备表示。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 5,
          "draw": 0
        }
      },
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "余响·构思",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ur"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 86
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:charge M:burst D:inherit => exchange",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "黑化阿尔托莉雅·暗夜血刃",
      "artwork": "./assets/cards/picture-extension/picture_104.jpg",
      "motif": "暗夜血刃",
      "direction": "善恶抉择",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.25,
      "resourcePlan": "交替 → 构思"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_104.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_105",
    "name": "黑化阿尔托莉雅·绯狱复仇",
    "series": "picture",
    "member": null,
    "race": "fairy",
    "type": "monster",
    "attribute": "water",
    "level": 6,
    "attack": 2600,
    "defense": 2800,
    "rarity": "UR",
    "cost": 6,
    "description": "【绯狱锁链·绯狱复仇】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升650；移除指示物时失去对应的提升。\n【余响·寻找】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "effects": [
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "绯狱锁链·绯狱复仇",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升650；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 650
        }
      },
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "manual",
        "skillName": "余响·寻找",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ur"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 86
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:prepare M:burst E:charge => charge",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "黑化阿尔托莉雅·绯狱复仇",
      "artwork": "./assets/cards/picture-extension/picture_105.jpg",
      "motif": "绯狱复仇",
      "direction": "复仇执念",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.25,
      "resourcePlan": "蓄势 → 寻找伙伴"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_105.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_106",
    "name": "阿尔托莉雅·黄昏断罪",
    "series": "picture",
    "member": null,
    "race": "fiend",
    "type": "monster",
    "attribute": "dark",
    "level": 6,
    "attack": 2600,
    "defense": 2800,
    "rarity": "UR",
    "cost": 6,
    "description": "【黄昏断罪】主要阶段，同名此效果每回合1次：自身本回合获得贯穿守备的战斗伤害，其攻击力上升1250。\n【余响·守护】主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
    "effects": [
      {
        "type": "themedAction",
        "action": "pierce",
        "trigger": "manual",
        "skillName": "黄昏断罪",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：自身本回合获得贯穿守备的战斗伤害，其攻击力上升1250。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 1250
        }
      },
      {
        "type": "themedAction",
        "action": "ward",
        "trigger": "manual",
        "skillName": "余响·守护",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ur"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 86
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:purify M:pierce E:charge => pierce",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "阿尔托莉雅·黄昏断罪",
      "artwork": "./assets/cards/picture-extension/picture_106.jpg",
      "motif": "黄昏断罪",
      "direction": "日夜循环",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.25,
      "resourcePlan": "贯穿 → 界限"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_106.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_107",
    "name": "初音未来·苍穹音浪",
    "series": "picture",
    "member": null,
    "race": "machine",
    "type": "monster",
    "attribute": "fire",
    "level": 6,
    "attack": 2600,
    "defense": 2800,
    "rarity": "UR",
    "cost": 6,
    "description": "【未来音浪·苍穹音浪】主要阶段，同名此效果每回合1次：支付600LP，展开领域「苍穹音浪」：直到对方回合结束，己方场上怪兽攻击力+500、对方场上怪兽攻击力-500。\n【余响·蓄势】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
    "effects": [
      {
        "type": "themedAction",
        "action": "domain",
        "trigger": "manual",
        "skillName": "未来音浪·苍穹音浪",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：支付600LP，展开领域「苍穹音浪」：直到对方回合结束，己方场上怪兽攻击力+500、对方场上怪兽攻击力-500。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "field": "ongaku",
          "cost": 600
        }
      },
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "余响·蓄势",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 150
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ur"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 86
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "M:domain => domain",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "初音未来·苍穹音浪",
      "artwork": "./assets/cards/picture-extension/picture_107.jpg",
      "motif": "苍穹音浪",
      "direction": "观众应援",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.25,
      "resourcePlan": " → 蓄势"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_107.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_108",
    "name": "青春教室的约定",
    "series": "picture",
    "member": null,
    "race": "beast",
    "type": "spell",
    "attribute": "earth",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 2,
    "description": "【青春教室的约定·登台】主要阶段，同名此效果每回合1次：将手牌中第一只3星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效。",
    "effects": [
      {
        "type": "themedAction",
        "action": "deploy",
        "trigger": "manual",
        "skillName": "青春教室的约定·登台",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将手牌中第一只3星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 3,
          "heal": 0
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "sr"
    ],
    "aiHints": {
      "role": "support",
      "priority": 56
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "ruleSignature": "M:disarm M:deploy => deploy",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "青春教室的约定",
      "artwork": "./assets/cards/picture-extension/picture_108.jpg",
      "motif": "青春教室的约定",
      "direction": "指挥编队",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "登台"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_108.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_109",
    "name": "古见同学的勇气",
    "series": "picture",
    "member": null,
    "race": "spellcaster",
    "type": "spell",
    "attribute": "light",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 2,
    "description": "【古见同学的勇气·构思】主要阶段，同名此效果每回合1次：展示卡组顶6张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "effects": [
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "古见同学的勇气·构思",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶6张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 6
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "sr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 56
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "ruleSignature": "M:study M:shelter => study",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "古见同学的勇气",
      "artwork": "./assets/cards/picture-extension/picture_109.jpg",
      "motif": "古见同学的勇气",
      "direction": "复制模仿",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "构思"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_109.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_110",
    "name": "从零开始的羁绊",
    "series": "picture",
    "member": null,
    "race": "warrior",
    "type": "spell",
    "attribute": "wind",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 2,
    "description": "【从零开始的羁绊·再演】主要阶段，同名此效果每回合1次：将自己墓地最后1只3星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效。",
    "effects": [
      {
        "type": "themedAction",
        "action": "revive",
        "trigger": "manual",
        "skillName": "从零开始的羁绊·再演",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己墓地最后1只3星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 3,
          "count": 1,
          "heal": 0
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "sr"
    ],
    "aiHints": {
      "role": "support",
      "priority": 56
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "ruleSignature": "M:recover M:revive => revive",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "从零开始的羁绊",
      "artwork": "./assets/cards/picture-extension/picture_110.jpg",
      "motif": "从零开始的羁绊",
      "direction": "营救任务",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "再演"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_110.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_111",
    "name": "雪乃与八幡的并肩",
    "series": "picture",
    "member": null,
    "race": "fairy",
    "type": "spell",
    "attribute": "water",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 2,
    "description": "【雪乃与八幡的并肩·登台】主要阶段，同名此效果每回合1次：将手牌中第一只3星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效，并恢复300LP。",
    "effects": [
      {
        "type": "themedAction",
        "action": "deploy",
        "trigger": "manual",
        "skillName": "雪乃与八幡的并肩·登台",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将手牌中第一只3星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效，并恢复300LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 3,
          "heal": 300
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "sr"
    ],
    "aiHints": {
      "role": "support",
      "priority": 56
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "ruleSignature": "M:deploy M:chorus => deploy",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "雪乃与八幡的并肩",
      "artwork": "./assets/cards/picture-extension/picture_111.jpg",
      "motif": "雪乃与八幡的并肩",
      "direction": "羁绊联动",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "登台"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_111.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_114",
    "name": "山田杏奈的放学后",
    "series": "picture",
    "member": null,
    "race": "beast",
    "type": "spell",
    "attribute": "earth",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 2,
    "description": "【山田杏奈的放学后·构思】主要阶段，同名此效果每回合1次：展示卡组顶7张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "effects": [
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "山田杏奈的放学后·构思",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶7张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 7
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "sr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 56
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "ruleSignature": "M:study M:recover => study",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "山田杏奈的放学后",
      "artwork": "./assets/cards/picture-extension/picture_114.jpg",
      "motif": "山田杏奈的放学后",
      "direction": "复制模仿",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "构思"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_114.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_115",
    "name": "加藤惠的温柔时光",
    "series": "picture",
    "member": null,
    "race": "spellcaster",
    "type": "spell",
    "attribute": "light",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 2,
    "description": "【加藤惠的温柔时光·拆解】主要阶段，同名此效果每回合1次：破坏对方后场最后2张盖放的魔法或陷阱，并恢复300LP。",
    "effects": [
      {
        "type": "themedAction",
        "action": "disarm",
        "trigger": "manual",
        "skillName": "加藤惠的温柔时光·拆解",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：破坏对方后场最后2张盖放的魔法或陷阱，并恢复300LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2,
          "heal": 300
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "sr"
    ],
    "aiHints": {
      "role": "control",
      "priority": 56
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "ruleSignature": "M:disarm M:recycle => disarm",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "加藤惠的温柔时光",
      "artwork": "./assets/cards/picture-extension/picture_115.jpg",
      "motif": "加藤惠的温柔时光",
      "direction": "时间轴行动",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "拆解"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_115.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_116",
    "name": "友利奈绪的悸动",
    "series": "picture",
    "member": null,
    "race": "warrior",
    "type": "spell",
    "attribute": "wind",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 2,
    "description": "【友利奈绪的悸动·幻梦】主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽变为里侧守备表示，其守备力下降700。",
    "effects": [
      {
        "type": "themedAction",
        "action": "sleep",
        "trigger": "manual",
        "skillName": "友利奈绪的悸动·幻梦",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽变为里侧守备表示，其守备力下降700。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 700
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "sr"
    ],
    "aiHints": {
      "role": "control",
      "priority": 56
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "ruleSignature": "M:sleep M:recall => sleep",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "友利奈绪的悸动",
      "artwork": "./assets/cards/picture-extension/picture_116.jpg",
      "motif": "友利奈绪的悸动",
      "direction": "手札伪装",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "幻梦"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_116.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_117",
    "name": "高木同学的恶作剧",
    "series": "picture",
    "member": null,
    "race": "fairy",
    "type": "spell",
    "attribute": "water",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 2,
    "description": "【高木同学的恶作剧·猜心】主要阶段，同名此效果每回合1次：宣言“魔法”，随机展示对方1张手牌；猜中则抽1张卡，猜错则对方回复400LP。",
    "effects": [
      {
        "type": "themedAction",
        "action": "mindgame",
        "trigger": "manual",
        "skillName": "高木同学的恶作剧·猜心",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：宣言“魔法”，随机展示对方1张手牌；猜中则抽1张卡，猜错则对方回复400LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "declaredType": "spell",
          "draw": 1,
          "missHeal": 400
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "sr"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 56
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "ruleSignature": "M:mindgame => mindgame",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "高木同学的恶作剧",
      "artwork": "./assets/cards/picture-extension/picture_117.jpg",
      "motif": "高木同学的恶作剧",
      "direction": "手札伪装",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "心理战"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_117.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_118",
    "name": "世界线的粉色奇迹",
    "series": "picture",
    "member": null,
    "race": "fiend",
    "type": "spell",
    "attribute": "dark",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "UR",
    "cost": 4,
    "description": "【世界线的粉色奇迹·观星】主要阶段，同名此效果每回合1次：展示卡组顶5张卡，并按怪兽、魔法、陷阱的顺序重新排列在卡组顶。",
    "effects": [
      {
        "type": "themedAction",
        "action": "scry",
        "trigger": "manual",
        "skillName": "世界线的粉色奇迹·观星",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶5张卡，并按怪兽、魔法、陷阱的顺序重新排列在卡组顶。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 5
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ur"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 80
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "ruleSignature": "M:recall M:revive M:shelter => scry",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "世界线的粉色奇迹",
      "artwork": "./assets/cards/picture-extension/picture_118.jpg",
      "motif": "世界线的粉色奇迹",
      "direction": "时间轴行动",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.25,
      "resourcePlan": "观星"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_118.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "picture_ex_119",
    "name": "从零开始的异世界祝福",
    "series": "picture",
    "member": null,
    "race": "machine",
    "type": "spell",
    "attribute": "fire",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "UR",
    "cost": 4,
    "description": "【从零开始的异世界祝福·往复】主要阶段，同名此效果每回合1次：将自己墓地最后2张卡按原顺序放回卡组底，抽1张卡。",
    "effects": [
      {
        "type": "themedAction",
        "action": "recycle",
        "trigger": "manual",
        "skillName": "从零开始的异世界祝福·往复",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己墓地最后2张卡按原顺序放回卡组底，抽1张卡。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2,
          "draw": 1
        }
      }
    ],
    "tags": [
      "picture",
      "advanced",
      "ur"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 80
    },
    "enabled": true,
    "lore": "",
    "isFieldSpell": false,
    "ruleSignature": "M:recycle M:recover M:deploy => recycle",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "从零开始的异世界祝福",
      "artwork": "./assets/cards/picture-extension/picture_119.jpg",
      "motif": "从零开始的异世界祝福",
      "direction": "存档读档",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.25,
      "resourcePlan": "往复"
    },
    "image": "./assets/cards/restored-portraits/picture_ex_119.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "water_008",
    "name": "里间雨",
    "type": "monster",
    "attribute": "water",
    "race": "warrior",
    "level": 4,
    "attack": 1700,
    "defense": 1400,
    "rarity": "R",
    "effects": [
      {
        "type": "themedAction",
        "action": "shelter",
        "trigger": "manual",
        "skillName": "雨幕庇护",
        "params": {
          "amount": 200
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "skillLabel": "主动技",
        "description": "自己的主要阶段，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升200。"
      }
    ],
    "description": "【雨幕庇护】自己的主要阶段，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升200。",
    "series": "nightcord",
    "tags": [
      "protect",
      "redirect",
      "bounce"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 60
    },
    "lore": "",
    "enabled": true,
    "isFieldSpell": false,
    "duelPowerTier": 2,
    "ruleSignature": "strategy-v1:water_008",
    "ruleTier": "R",
    "rulesVersion": "2026-10-strategy-v1",
    "designNotes": {
      "cardName": "里间雨",
      "artwork": "./assets/cards/monsters/R/4星/里间雨.jpg",
      "motif": "里间雨",
      "direction": "天气场景",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 0.88,
      "resourcePlan": "需要保留场上怪兽，保护不阻止回手与除外"
    },
    "member": "group",
    "strategyDesign": {
      "role": "保护展开",
      "tradeoff": "需要保留场上怪兽，保护不阻止回手与除外",
      "counter": "绕过破坏保护或先处理保护者"
    },
    "image": "./assets/cards/restored-portraits/water_008.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "water_010",
    "name": "山田凉",
    "type": "monster",
    "attribute": "water",
    "race": "warrior",
    "level": 4,
    "attack": 1900,
    "defense": 1730,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "onSummon",
        "skillName": "低音寻谱",
        "params": {
          "count": 2
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。"
      },
      {
        "type": "themedAction",
        "action": "chorus",
        "trigger": "onTurnEnd",
        "skillName": "低音合奏",
        "params": {
          "count": 2,
          "draw": 1,
          "heal": 0
        },
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "skillLabel": "结束阶段技",
        "description": "自己的结束阶段，同名此效果每回合1次：自己场上有至少2种属性的表侧怪兽时，抽1张卡。"
      }
    ],
    "description": "【低音寻谱】通常召唤成功时，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。\n【低音合奏】自己的结束阶段，同名此效果每回合1次：自己场上有至少2种属性的表侧怪兽时，抽1张卡。",
    "series": "nightcord",
    "tags": [
      "recycle",
      "fusion"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 72
    },
    "lore": "",
    "enabled": true,
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "strategy-v1:water_010",
    "ruleTier": "SSR",
    "rulesVersion": "2026-10-strategy-v1",
    "designNotes": {
      "cardName": "山田凉",
      "artwork": "./assets/cards/monsters/SSR/4星/山田凉.jpg",
      "motif": "山田凉",
      "direction": "复制模仿",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.12,
      "resourcePlan": "后续抽卡须维持不同属性队友"
    },
    "member": "group",
    "strategyDesign": {
      "role": "贝斯补给与多属性合奏",
      "tradeoff": "后续抽卡须维持不同属性队友",
      "counter": "破坏多属性场面，切断结束阶段补给"
    },
    "image": "./assets/cards/restored-portraits/water_010.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "water_011",
    "name": "青蓝妆者",
    "type": "monster",
    "attribute": "water",
    "race": "spellcaster",
    "level": 4,
    "attack": 2050,
    "defense": 1950,
    "rarity": "SSR",
    "effects": [
      {
        "type": "themedAction",
        "action": "exchange",
        "trigger": "manual",
        "skillName": "青蓝妆彩·青蓝妆者",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己一只表侧怪兽返回手牌，再将手牌第一只5星以下怪兽特殊召唤为守备表示，然后抽1张卡。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 5,
          "draw": 1
        }
      },
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "余响·构思",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "description": "【青蓝妆彩·青蓝妆者】主要阶段，同名此效果每回合1次：将自己一只表侧怪兽返回手牌，再将手牌第一只5星以下怪兽特殊召唤为守备表示，然后抽1张卡。\n【余响·构思】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "series": "nightcord",
    "tags": [
      "search",
      "spell"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 68
    },
    "lore": "",
    "enabled": true,
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "S:sleep M:exchange D:study => exchange",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "青蓝妆者",
      "artwork": "./assets/cards/monsters/SSR/4星/青蓝妆者.jpg",
      "motif": "青蓝妆者",
      "direction": "契约交换",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.12,
      "resourcePlan": "交替 → 构思"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/water_011.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "dark_006",
    "name": "朝比奈真冬",
    "type": "monster",
    "attribute": "dark",
    "race": "spellcaster",
    "level": 4,
    "attack": 2100,
    "defense": 2300,
    "rarity": "UR",
    "effects": [
      {
        "type": "themedAction",
        "action": "seal",
        "trigger": "onSummon",
        "skillName": "无声终曲·朝比奈真冬",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：支付700LP；对方一只可取对象表侧怪兽效果无效，直到本回合结束，其攻击力下降400。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 400
        },
        "cost": {
          "type": "payLife",
          "value": 700
        }
      },
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "manual",
        "skillName": "余响·寻找",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "description": "【无声终曲·朝比奈真冬】通常召唤成功时，同名此效果每回合1次：支付700LP；对方一只可取对象表侧怪兽效果无效，直到本回合结束，其攻击力下降400。\n【余响·寻找】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "series": "nightcord",
    "tags": [
      "control",
      "disable"
    ],
    "aiHints": {
      "role": "control",
      "priority": 75
    },
    "lore": "",
    "enabled": true,
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:seal M:sleep E:charge => seal",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "朝比奈真冬",
      "artwork": "./assets/cards/monsters/UR/4星/朝比奈真冬.jpg",
      "motif": "朝比奈真冬",
      "direction": "能力封印",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.25,
      "resourcePlan": "封印 → 寻找伙伴"
    },
    "member": "mafuyu",
    "image": "./assets/cards/restored-portraits/dark_006.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "nc_sp_ur_001",
    "name": "八千年的思念",
    "series": "nightcord",
    "member": "group",
    "type": "spell",
    "attribute": "dark",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "UR",
    "cost": 5,
    "effects": [
      {
        "type": "themedAction",
        "action": "recall",
        "trigger": "manual",
        "skillName": "八千年的思念·越界归来",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己除外区最后1张卡加入手牌，并恢复400LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 1,
          "draw": 0,
          "heal": 400
        }
      }
    ],
    "description": "【八千年的思念·越界归来】主要阶段，同名此效果每回合1次：将自己除外区最后1张卡加入手牌，并恢复400LP。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:prepare M:recall M:recover => recall",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "八千年的思念",
      "artwork": "./assets/cards/spells/ur/8千年的思念.jpg",
      "motif": "八千年的思念",
      "direction": "记忆碎片",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.25,
      "resourcePlan": "越界归来"
    },
    "image": "./assets/cards/restored-portraits/nc_sp_ur_001.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "nc_sp_ur_002",
    "name": "薄采序奏",
    "series": "nightcord",
    "member": "group",
    "type": "spell",
    "attribute": "dark",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "UR",
    "cost": 4,
    "effects": [
      {
        "type": "themedAction",
        "action": "chorus",
        "trigger": "manual",
        "skillName": "薄采序奏·合奏",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：自己场上有至少3种属性的表侧怪兽时，抽3张卡，并恢复400LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 3,
          "draw": 3,
          "heal": 400
        }
      }
    ],
    "description": "【薄采序奏·合奏】主要阶段，同名此效果每回合1次：自己场上有至少3种属性的表侧怪兽时，抽3张卡，并恢复400LP。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:scout M:deploy M:chorus => chorus",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "薄采序奏",
      "artwork": "./assets/cards/spells/ur/薄采序奏.jpg",
      "motif": "薄采序奏",
      "direction": "乐队合奏",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.25,
      "resourcePlan": "合奏"
    },
    "image": "./assets/cards/restored-portraits/nc_sp_ur_002.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "nc_sp_ur_003",
    "name": "不登校的未来",
    "series": "nightcord",
    "member": "group",
    "type": "spell",
    "attribute": "dark",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "UR",
    "cost": 3,
    "effects": [
      {
        "type": "themedAction",
        "action": "sleep",
        "trigger": "manual",
        "skillName": "不登校的未来·幻梦",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽变为里侧守备表示，其守备力下降1000。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 1000
        }
      }
    ],
    "description": "【不登校的未来·幻梦】主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽变为里侧守备表示，其守备力下降1000。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "control",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:sleep M:exchange M:study => sleep",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "不登校的未来",
      "artwork": "./assets/cards/spells/ur/不登校的未来.jpg",
      "motif": "不登校的未来",
      "direction": "手札伪装",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.25,
      "resourcePlan": "幻梦"
    },
    "image": "./assets/cards/restored-portraits/nc_sp_ur_003.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "nc_sp_ur_004",
    "name": "放学后的茶会",
    "series": "nightcord",
    "member": "group",
    "type": "spell",
    "attribute": "dark",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "UR",
    "cost": 3,
    "effects": [
      {
        "type": "themedAction",
        "action": "recover",
        "trigger": "manual",
        "skillName": "放学后的茶会·重逢",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己墓地最后2只3星以下怪兽加入手牌。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 3,
          "count": 2,
          "draw": 0
        }
      }
    ],
    "description": "【放学后的茶会·重逢】主要阶段，同名此效果每回合1次：将自己墓地最后2只3星以下怪兽加入手牌。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:recover M:sanctuary M:shelter => recover",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "放学后的茶会",
      "artwork": "./assets/cards/spells/ur/放学后的茶会.jpg",
      "motif": "放学后的茶会",
      "direction": "墓地循环",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.25,
      "resourcePlan": "重逢"
    },
    "image": "./assets/cards/restored-portraits/nc_sp_ur_004.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "nc_sp_ur_005",
    "name": "碎穹",
    "series": "nightcord",
    "member": "group",
    "type": "spell",
    "attribute": "dark",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "UR",
    "cost": 6,
    "effects": [
      {
        "type": "themedAction",
        "action": "bomb",
        "trigger": "manual",
        "skillName": "碎穹·引爆",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：支付500LP；给对方一只可取对象表侧怪兽放置爆破标记；本回合结束时给予其控制者400伤害并破坏该怪兽，提前离场则标记失效。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "damage": 400
        },
        "cost": {
          "type": "payLife",
          "value": 500
        }
      }
    ],
    "description": "【碎穹·引爆】主要阶段，同名此效果每回合1次：支付500LP；给对方一只可取对象表侧怪兽放置爆破标记；本回合结束时给予其控制者400伤害并破坏该怪兽，提前离场则标记失效。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:prepare M:bomb M:purify => bomb",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "碎穹",
      "artwork": "./assets/cards/spells/ur/碎穹.jpg",
      "motif": "碎穹",
      "direction": "倒计时危机",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.25,
      "resourcePlan": "引爆"
    },
    "image": "./assets/cards/restored-portraits/nc_sp_ur_005.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "nc_sp_ur_006",
    "name": "有刺无刺",
    "series": "nightcord",
    "member": "group",
    "type": "spell",
    "attribute": "dark",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "UR",
    "cost": 4,
    "effects": [
      {
        "type": "themedAction",
        "action": "chorus",
        "trigger": "manual",
        "skillName": "有刺无刺·合奏",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：自己场上有至少3种属性的表侧怪兽时，抽3张卡，并恢复750LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 3,
          "draw": 3,
          "heal": 750
        }
      }
    ],
    "description": "【有刺无刺·合奏】主要阶段，同名此效果每回合1次：自己场上有至少3种属性的表侧怪兽时，抽3张卡，并恢复750LP。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:purify M:deploy M:chorus => chorus",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "有刺无刺",
      "artwork": "./assets/cards/spells/ur/有刺无刺.jpg",
      "motif": "有刺无刺",
      "direction": "乐队合奏",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.25,
      "resourcePlan": "合奏"
    },
    "image": "./assets/cards/restored-portraits/nc_sp_ur_006.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "nc_sp_ur_007",
    "name": "社恐的焦虑",
    "series": "nightcord",
    "member": "group",
    "type": "spell",
    "attribute": "dark",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "UR",
    "cost": 4,
    "effects": [
      {
        "type": "themedAction",
        "action": "sleep",
        "trigger": "manual",
        "skillName": "社恐的焦虑·幻梦",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽变为里侧守备表示，其守备力下降1150。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 1150
        }
      }
    ],
    "description": "【社恐的焦虑·幻梦】主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽变为里侧守备表示，其守备力下降1150。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "control",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:sleep M:study M:shelter => sleep",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "社恐的焦虑",
      "artwork": "./assets/cards/spells/ur/社恐的焦虑.jpg",
      "motif": "社恐的焦虑",
      "direction": "情绪觉醒",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.25,
      "resourcePlan": "幻梦"
    },
    "image": "./assets/cards/restored-portraits/nc_sp_ur_007.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "nc_sp_ur_008",
    "name": "月下传讯",
    "series": "nightcord",
    "member": "group",
    "type": "spell",
    "attribute": "dark",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "UR",
    "cost": 4,
    "effects": [
      {
        "type": "themedAction",
        "action": "ambush",
        "trigger": "manual",
        "skillName": "月下传讯·伏线",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己墓地最后1张陷阱盖放到后场，本回合不能发动。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 1
        }
      }
    ],
    "description": "【月下传讯·伏线】主要阶段，同名此效果每回合1次：将自己墓地最后1张陷阱盖放到后场，本回合不能发动。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:prepare M:recover M:ambush => ambush",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "月下传讯",
      "artwork": "./assets/cards/spells/ur/月下传讯.jpg",
      "motif": "月下传讯",
      "direction": "预知观星",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.25,
      "resourcePlan": "伏线"
    },
    "image": "./assets/cards/restored-portraits/nc_sp_ur_008.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "nc_sp_ur_009",
    "name": "最好的伙伴",
    "series": "nightcord",
    "member": "group",
    "type": "spell",
    "attribute": "dark",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "UR",
    "cost": 5,
    "effects": [
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "manual",
        "skillName": "最好的伙伴·寻找伙伴",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶6张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 6
        }
      }
    ],
    "description": "【最好的伙伴·寻找伙伴】主要阶段，同名此效果每回合1次：展示卡组顶6张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:scout M:deploy M:shelter => scout",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "最好的伙伴",
      "artwork": "./assets/cards/spells/ur/最好的伙伴.jpg",
      "motif": "最好的伙伴",
      "direction": "羁绊联动",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.25,
      "resourcePlan": "寻找伙伴"
    },
    "image": "./assets/cards/restored-portraits/nc_sp_ur_009.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "nc_sp_ur_010",
    "name": "游戏王座",
    "series": "nightcord",
    "member": "group",
    "type": "spell",
    "attribute": "dark",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "UR",
    "cost": 4,
    "effects": [
      {
        "type": "themedAction",
        "action": "dice",
        "trigger": "manual",
        "skillName": "游戏王座·命运骰",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：掷1枚六面骰：1点时自己受到700伤害；2～3点时回复500LP；4～5点时抽1张卡；6点时抽2张卡。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "selfDamage": 700,
          "heal": 500,
          "highDraw": 1,
          "jackpotDraw": 2
        }
      }
    ],
    "description": "【游戏王座·命运骰】主要阶段，同名此效果每回合1次：掷1枚六面骰：1点时自己受到700伤害；2～3点时回复500LP；4～5点时抽1张卡；6点时抽2张卡。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:dice => dice",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "游戏王座",
      "artwork": "./assets/cards/spells/ur/游戏王座.jpg",
      "motif": "游戏王座",
      "direction": "骰子命运",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.25,
      "resourcePlan": "命运骰"
    },
    "image": "./assets/cards/restored-portraits/nc_sp_ur_010.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "nc_sp_ur_012",
    "name": "寄往遥远彼岸的信",
    "series": "nightcord",
    "member": "group",
    "type": "spell",
    "attribute": "dark",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "UR",
    "cost": 5,
    "isFieldSpell": false,
    "effects": [
      {
        "type": "themedAction",
        "action": "recall",
        "trigger": "manual",
        "skillName": "寄往遥远彼岸的信·越界归来",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：支付300LP；将自己除外区最后1张卡加入手牌，然后抽1张卡。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 1,
          "draw": 1,
          "heal": 0
        },
        "cost": {
          "type": "payLife",
          "value": 300
        }
      }
    ],
    "description": "【寄往遥远彼岸的信·越界归来】主要阶段，同名此效果每回合1次：支付300LP；将自己除外区最后1张卡加入手牌，然后抽1张卡。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "ruleSignature": "M:prepare M:recall M:study => recall",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "寄往遥远彼岸的信",
      "artwork": "./assets/cards/spells/ur/寄往遥远彼岸的信.jpg",
      "motif": "寄往遥远彼岸的信",
      "direction": "记忆碎片",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.25,
      "resourcePlan": "越界归来"
    },
    "image": "./assets/cards/restored-portraits/nc_sp_ur_012.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "nc_sp_ur_011",
    "name": "浅海浮汐",
    "series": "nightcord",
    "member": "group",
    "type": "spell",
    "attribute": "water",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "UR",
    "cost": 4,
    "isFieldSpell": false,
    "fieldSpellType": "ocean_scene",
    "effects": [
      {
        "type": "themedAction",
        "action": "freeze",
        "trigger": "manual",
        "skillName": "浅海浮汐·静止",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽变为守备表示，直到下个回合结束不能攻击或手动改变表示形式，其攻击力下降500。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 500
        }
      }
    ],
    "description": "【浅海浮汐·静止】主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽变为守备表示，直到下个回合结束不能攻击或手动改变表示形式，其攻击力下降500。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "control",
      "priority": 0
    },
    "ruleSignature": "M:freeze M:recover M:recycle => freeze",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "浅海浮汐",
      "artwork": "./assets/cards/spells/ur/浅海浮汐.jpg",
      "motif": "浅海浮汐",
      "direction": "天气场景",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.25,
      "resourcePlan": "静止"
    },
    "image": "./assets/cards/restored-portraits/nc_sp_ur_011.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "nc_sp_ss_002",
    "name": "夏风石阶的挚友茶会",
    "series": "nightcord",
    "member": "group",
    "type": "spell",
    "attribute": "light",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SSR",
    "cost": 3,
    "effects": [
      {
        "type": "themedAction",
        "action": "recover",
        "trigger": "manual",
        "skillName": "夏风石阶的挚友茶会·重逢",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己墓地最后2只3星以下怪兽加入手牌，然后抽1张卡。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 3,
          "count": 2,
          "draw": 1
        }
      }
    ],
    "description": "【夏风石阶的挚友茶会·重逢】主要阶段，同名此效果每回合1次：将自己墓地最后2只3星以下怪兽加入手牌，然后抽1张卡。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:recover M:sanctuary => recover",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "夏风石阶的挚友茶会",
      "artwork": "./assets/cards/spells/ssr/夏风石阶的挚友茶会.jpg",
      "motif": "夏风石阶的挚友茶会",
      "direction": "天气场景",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "重逢"
    },
    "image": "./assets/cards/restored-portraits/nc_sp_ss_002.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "nc_tr_001",
    "name": "暮雨长街的独行",
    "series": "nightcord",
    "member": "group",
    "type": "trap",
    "attribute": "dark",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "UR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "onCardDestroyed",
        "skillName": "暮雨长街的独行·构思",
        "skillLabel": "墓地陷阱",
        "description": "场上的卡被破坏送入墓地时，同名此效果每回合1次：展示卡组顶10张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 10
        }
      }
    ],
    "description": "【暮雨长街的独行·构思】场上的卡被破坏送入墓地时，同名此效果每回合1次：展示卡组顶10张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:study M:recover M:sanctuary => study",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "暮雨长街的独行",
      "artwork": "./assets/cards/traps/ur/暮雨长街的独行.jpg",
      "motif": "暮雨长街的独行",
      "direction": "天气场景",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.25,
      "resourcePlan": "构思"
    },
    "image": "./assets/cards/restored-portraits/nc_tr_001.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "nc_tr_002",
    "name": "寒岭汤泉的憩息",
    "series": "nightcord",
    "member": "group",
    "type": "trap",
    "attribute": "light",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "UR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "recall",
        "trigger": "onCardDestroyed",
        "skillName": "寒岭汤泉的憩息·越界归来",
        "skillLabel": "墓地陷阱",
        "description": "场上的卡被破坏送入墓地时，同名此效果每回合1次：将自己除外区最后1张卡加入手牌，然后抽1张卡，并恢复400LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 1,
          "draw": 1,
          "heal": 400
        }
      }
    ],
    "description": "【寒岭汤泉的憩息·越界归来】场上的卡被破坏送入墓地时，同名此效果每回合1次：将自己除外区最后1张卡加入手牌，然后抽1张卡，并恢复400LP。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:purify M:recall M:study => recall",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "寒岭汤泉的憩息",
      "artwork": "./assets/cards/traps/ur/寒岭汤泉的憩息.jpg",
      "motif": "寒岭汤泉的憩息",
      "direction": "冰冻封锁",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.25,
      "resourcePlan": "越界归来"
    },
    "image": "./assets/cards/restored-portraits/nc_tr_002.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "nc_tr_003",
    "name": "澄湖栈桥的余晖",
    "series": "nightcord",
    "member": "group",
    "type": "trap",
    "attribute": "water",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "UR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "recover",
        "trigger": "onCardDestroyed",
        "skillName": "澄湖栈桥的余晖·重逢",
        "skillLabel": "墓地陷阱",
        "description": "场上的卡被破坏送入墓地时，同名此效果每回合1次：将自己墓地最后1只5星以下怪兽加入手牌。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 5,
          "count": 1,
          "draw": 0
        }
      }
    ],
    "description": "【澄湖栈桥的余晖·重逢】场上的卡被破坏送入墓地时，同名此效果每回合1次：将自己墓地最后1只5星以下怪兽加入手牌。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:recover M:recall M:recycle => recover",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "澄湖栈桥的余晖",
      "artwork": "./assets/cards/traps/ur/澄湖栈桥的余晖.jpg",
      "motif": "澄湖栈桥的余晖",
      "direction": "天气场景",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.25,
      "resourcePlan": "重逢"
    },
    "image": "./assets/cards/restored-portraits/nc_tr_003.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "nc_tr_004",
    "name": "夏空校舍的流云",
    "series": "nightcord",
    "member": "group",
    "type": "trap",
    "attribute": "wind",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "UR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "onOpponentEffect",
        "skillName": "夏空校舍的流云·寻找伙伴",
        "skillLabel": "效果陷阱",
        "description": "对方发动怪兽效果时，同名此效果每回合1次：展示卡组顶7张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 7
        }
      }
    ],
    "description": "【夏空校舍的流云·寻找伙伴】对方发动怪兽效果时，同名此效果每回合1次：展示卡组顶7张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:scout M:study M:purify => scout",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "夏空校舍的流云",
      "artwork": "./assets/cards/traps/ur/夏空校舍的流云.jpg",
      "motif": "夏空校舍的流云",
      "direction": "天气场景",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.25,
      "resourcePlan": "寻找伙伴"
    },
    "image": "./assets/cards/restored-portraits/nc_tr_004.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "nc_tr_005",
    "name": "星降神篱的祈愿",
    "series": "nightcord",
    "member": "group",
    "type": "trap",
    "attribute": "light",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "UR",
    "cost": 0,
    "isCounterTrap": true,
    "effects": [
      {
        "type": "themedAction",
        "action": "sanctuary",
        "trigger": "onCardDestroyed",
        "skillName": "星降神篱的祈愿·献祭祈愿",
        "skillLabel": "墓地陷阱",
        "description": "场上的卡被破坏送入墓地时，同名此效果每回合1次：将自己墓地最后1张卡除外；恢复2050LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "heal": 2050
        }
      }
    ],
    "description": "【星降神篱的祈愿·献祭祈愿】场上的卡被破坏送入墓地时，同名此效果每回合1次：将自己墓地最后1张卡除外；恢复2050LP。",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:purify M:shelter M:sanctuary => sanctuary",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "星降神篱的祈愿",
      "artwork": "./assets/cards/traps/ur/星降神篱的祈愿.jpg",
      "motif": "星降神篱的祈愿",
      "direction": "召唤仪式",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.25,
      "resourcePlan": "献祭祈愿"
    },
    "image": "./assets/cards/restored-portraits/nc_tr_005.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "Night Dance",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_008",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "chorus",
        "trigger": "manual",
        "skillName": "Night Dance·合奏",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：自己场上有至少4种属性的表侧怪兽时，抽1张卡，并恢复300LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 4,
          "draw": 1,
          "heal": 300
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【Night Dance·合奏】主要阶段，同名此效果每回合1次：自己场上有至少4种属性的表侧怪兽时，抽1张卡，并恢复300LP。",
    "ruleSignature": "M:exchange M:chorus => chorus",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "Night Dance",
      "artwork": "./assets/cards/imported/008.jpg",
      "motif": "Night Dance",
      "direction": "乐队合奏",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "合奏"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_008.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "裁布牵情",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_009",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "exchange",
        "trigger": "manual",
        "skillName": "裁布牵情·交替",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己一只表侧怪兽返回手牌，再将手牌第一只6星以下怪兽特殊召唤为守备表示。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 6,
          "draw": 0
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【裁布牵情·交替】主要阶段，同名此效果每回合1次：将自己一只表侧怪兽返回手牌，再将手牌第一只6星以下怪兽特殊召唤为守备表示。",
    "ruleSignature": "M:exchange M:recover => exchange",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "裁布牵情",
      "artwork": "./assets/cards/imported/009.jpg",
      "motif": "裁布牵情",
      "direction": "契约交换",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "交替"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_009.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "怪异诡缘",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_010",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "purify",
        "trigger": "manual",
        "skillName": "怪异诡缘·净化",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将对方墓地最后3张卡除外，并清除己方场上怪兽的全部异常状态。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 3
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【怪异诡缘·净化】主要阶段，同名此效果每回合1次：将对方墓地最后3张卡除外，并清除己方场上怪兽的全部异常状态。",
    "ruleSignature": "M:purify M:sleep => purify",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "怪异诡缘",
      "artwork": "./assets/cards/imported/010.jpg",
      "motif": "怪异诡缘",
      "direction": "净化祈愿",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "净化"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_010.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "家隅旧契",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_011",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "recover",
        "trigger": "manual",
        "skillName": "家隅旧契·重逢",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己墓地最后1只5星以下怪兽加入手牌，然后抽1张卡。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 5,
          "count": 1,
          "draw": 1
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【家隅旧契·重逢】主要阶段，同名此效果每回合1次：将自己墓地最后1只5星以下怪兽加入手牌，然后抽1张卡。",
    "ruleSignature": "M:recover M:ambush => recover",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "家隅旧契",
      "artwork": "./assets/cards/imported/011.jpg",
      "motif": "家隅旧契",
      "direction": "记忆碎片",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "重逢"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_011.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "借晚风缔结的青涩誓约",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_012",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "manual",
        "skillName": "借晚风缔结的青涩誓约·寻找伙伴",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶8张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 8
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【借晚风缔结的青涩誓约·寻找伙伴】主要阶段，同名此效果每回合1次：展示卡组顶8张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "ruleSignature": "M:scout M:exchange => scout",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "借晚风缔结的青涩誓约",
      "artwork": "./assets/cards/imported/012.jpg",
      "motif": "借晚风缔结的青涩誓约",
      "direction": "羁绊联动",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "寻找伙伴"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_012.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "旧街巷连通现实与加速世界的路途",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_013",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "scry",
        "trigger": "manual",
        "skillName": "旧街巷连通现实与加速世界的路途·观星",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶6张卡，并按怪兽、魔法、陷阱的顺序重新排列在卡组顶。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 6
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【旧街巷连通现实与加速世界的路途·观星】主要阶段，同名此效果每回合1次：展示卡组顶6张卡，并按怪兽、魔法、陷阱的顺序重新排列在卡组顶。",
    "ruleSignature": "M:study M:deploy => scry",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "旧街巷连通现实与加速世界的路途",
      "artwork": "./assets/cards/imported/013.jpg",
      "motif": "旧街巷连通现实与加速世界的路途",
      "direction": "平行世界",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "观星"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_013.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "跨越世界线的羁绊",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_014",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "scry",
        "trigger": "manual",
        "skillName": "跨越世界线的羁绊·观星",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶7张卡，并按怪兽、魔法、陷阱的顺序重新排列在卡组顶。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 7
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【跨越世界线的羁绊·观星】主要阶段，同名此效果每回合1次：展示卡组顶7张卡，并按怪兽、魔法、陷阱的顺序重新排列在卡组顶。",
    "ruleSignature": "M:recall M:exchange => scry",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "跨越世界线的羁绊",
      "artwork": "./assets/cards/imported/014.jpg",
      "motif": "跨越世界线的羁绊",
      "direction": "因果改写",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "观星"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_014.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "跨越虚幻病症的相守誓约",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_015",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "control",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "sleep",
        "trigger": "manual",
        "skillName": "跨越虚幻病症的相守誓约·幻梦",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽变为里侧守备表示，其守备力下降1300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 1300
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【跨越虚幻病症的相守誓约·幻梦】主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽变为里侧守备表示，其守备力下降1300。",
    "ruleSignature": "M:sleep M:shelter => sleep",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "跨越虚幻病症的相守誓约",
      "artwork": "./assets/cards/imported/015.jpg",
      "motif": "跨越虚幻病症的相守誓约",
      "direction": "平行世界",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "幻梦"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_015.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "蓝海起航的海贼盟约",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_016",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "deploy",
        "trigger": "manual",
        "skillName": "蓝海起航的海贼盟约·登台",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将手牌中第一只3星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效，并恢复600LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 3,
          "heal": 600
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【蓝海起航的海贼盟约·登台】主要阶段，同名此效果每回合1次：将手牌中第一只3星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效，并恢复600LP。",
    "ruleSignature": "M:deploy M:recall => deploy",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "蓝海起航的海贼盟约",
      "artwork": "./assets/cards/imported/016.jpg",
      "motif": "蓝海起航的海贼盟约",
      "direction": "羁绊联动",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "登台"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_016.jpg",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "利刃与性命立下的逃亡誓约",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_017",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "shelter",
        "trigger": "manual",
        "skillName": "利刃与性命立下的逃亡誓约·庇护",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升1100。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 1100
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【利刃与性命立下的逃亡誓约·庇护】主要阶段，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升1100。",
    "ruleSignature": "M:exchange M:purify => shelter",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "利刃与性命立下的逃亡誓约",
      "artwork": "./assets/cards/imported/017.jpg",
      "motif": "利刃与性命立下的逃亡誓约",
      "direction": "护送任务",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "庇护"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_017.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "恋爱头脑战开幕",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_018",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "mindgame",
        "trigger": "manual",
        "skillName": "恋爱头脑战·先手宣言",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：宣言“陷阱”，随机展示对方1张手牌；猜中则抽2张卡，猜错则对方回复600LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "declaredType": "trap",
          "draw": 2,
          "missHeal": 600
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【恋爱头脑战·先手宣言】主要阶段，同名此效果每回合1次：宣言“陷阱”，随机展示对方1张手牌；猜中则抽2张卡，猜错则对方回复600LP。",
    "ruleSignature": "M:mindgame => mindgame",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "恋爱头脑战开幕",
      "artwork": "./assets/cards/imported/018.jpg",
      "motif": "恋爱头脑战开幕",
      "direction": "心理博弈",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "心理战"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_018.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "落晖下的信约归途",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_019",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "recover",
        "trigger": "manual",
        "skillName": "落晖下的信约归途·重逢",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己墓地最后2只5星以下怪兽加入手牌。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 5,
          "count": 2,
          "draw": 0
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【落晖下的信约归途·重逢】主要阶段，同名此效果每回合1次：将自己墓地最后2只5星以下怪兽加入手牌。",
    "ruleSignature": "M:recover M:recycle => recover",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "落晖下的信约归途",
      "artwork": "./assets/cards/imported/019.jpg",
      "motif": "落晖下的信约归途",
      "direction": "舞台返场",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "重逢"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_019.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "暮街火契",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_020",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "prepare",
        "trigger": "manual",
        "skillName": "暮街火契·积累记忆",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将卡组顶5张卡送入墓地。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 5
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【暮街火契·积累记忆】主要阶段，同名此效果每回合1次：将卡组顶5张卡送入墓地。",
    "ruleSignature": "M:prepare M:bomb => prepare",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "暮街火契",
      "artwork": "./assets/cards/imported/020.jpg",
      "motif": "暮街火契",
      "direction": "灼烧爆发",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "积累记忆"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_020.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "扭曲青春中寻得真心的相守誓约",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_021",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "recover",
        "trigger": "manual",
        "skillName": "扭曲青春中寻得真心的相守誓约·重逢",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己墓地最后2只5星以下怪兽加入手牌，然后抽1张卡。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 5,
          "count": 2,
          "draw": 1
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【扭曲青春中寻得真心的相守誓约·重逢】主要阶段，同名此效果每回合1次：将自己墓地最后2只5星以下怪兽加入手牌，然后抽1张卡。",
    "ruleSignature": "M:recover M:study => recover",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "扭曲青春中寻得真心的相守誓约",
      "artwork": "./assets/cards/imported/021.jpg",
      "motif": "扭曲青春中寻得真心的相守誓约",
      "direction": "羁绊联动",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "重逢"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_021.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "暖阳坡道上的再度相识",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_022",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "recall",
        "trigger": "manual",
        "skillName": "暖阳坡道上的再度相识·越界归来",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己除外区最后2张卡加入手牌。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2,
          "draw": 0,
          "heal": 0
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【暖阳坡道上的再度相识·越界归来】主要阶段，同名此效果每回合1次：将自己除外区最后2张卡加入手牌。",
    "ruleSignature": "M:recall M:deploy => recall",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "暖阳坡道上的再度相识",
      "artwork": "./assets/cards/imported/022.jpg",
      "motif": "暖阳坡道上的再度相识",
      "direction": "墓地循环",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "越界归来"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_022.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "女友不止这么可爱",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_023",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "shelter",
        "trigger": "manual",
        "skillName": "女友不止这么可爱·庇护",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升1150。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 1150
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【女友不止这么可爱·庇护】主要阶段，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升1150。",
    "ruleSignature": "M:shelter M:exchange => shelter",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "女友不止这么可爱",
      "artwork": "./assets/cards/imported/023.jpg",
      "motif": "女友不止这么可爱",
      "direction": "援护替伤",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "庇护"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_023.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "青春期综合征的相守誓约",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_024",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "recall",
        "trigger": "manual",
        "skillName": "青春期综合征的相守誓约·越界归来",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己除外区最后2张卡加入手牌，并恢复300LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2,
          "draw": 0,
          "heal": 300
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【青春期综合征的相守誓约·越界归来】主要阶段，同名此效果每回合1次：将自己除外区最后2张卡加入手牌，并恢复300LP。",
    "ruleSignature": "M:recall M:shelter => recall",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "青春期综合征的相守誓约",
      "artwork": "./assets/cards/imported/024.jpg",
      "motif": "青春期综合征的相守誓约",
      "direction": "羁绊联动",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "越界归来"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_024.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "青涩情愫",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_025",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "manual",
        "skillName": "青涩情愫·寻找伙伴",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶9张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 9
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【青涩情愫·寻找伙伴】主要阶段，同名此效果每回合1次：展示卡组顶9张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "ruleSignature": "M:scout M:shelter => scout",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "青涩情愫",
      "artwork": "./assets/cards/imported/025.jpg",
      "motif": "青涩情愫",
      "direction": "情报侦察",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "寻找伙伴"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_025.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "数码邀约",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_026",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "token",
        "trigger": "manual",
        "skillName": "数码邀约·替身",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：特殊召唤1只900攻600守、1星的守备衍生物，不能作为上级召唤的祭品。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "attack": 900,
          "defense": 600
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【数码邀约·替身】主要阶段，同名此效果每回合1次：特殊召唤1只900攻600守、1星的守备衍生物，不能作为上级召唤的祭品。",
    "ruleSignature": "M:study M:token => token",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "数码邀约",
      "artwork": "./assets/cards/imported/026.jpg",
      "motif": "数码邀约",
      "direction": "召唤替身",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "替身"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_026.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "双剑盟约",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_027",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "deploy",
        "trigger": "manual",
        "skillName": "双剑盟约·登台",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将手牌中第一只5星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 5,
          "heal": 0
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【双剑盟约·登台】主要阶段，同名此效果每回合1次：将手牌中第一只5星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效。",
    "ruleSignature": "M:deploy M:purify => deploy",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "双剑盟约",
      "artwork": "./assets/cards/imported/027.jpg",
      "motif": "双剑盟约",
      "direction": "羁绊联动",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "登台"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_027.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "碎光偕行",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_028",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "purify",
        "trigger": "manual",
        "skillName": "碎光偕行·净化",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将对方墓地最后4张卡除外，并清除己方场上怪兽的全部异常状态。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 4
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【碎光偕行·净化】主要阶段，同名此效果每回合1次：将对方墓地最后4张卡除外，并清除己方场上怪兽的全部异常状态。",
    "ruleSignature": "M:purify M:recover => purify",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "碎光偕行",
      "artwork": "./assets/cards/imported/028.jpg",
      "motif": "碎光偕行",
      "direction": "净化祈愿",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "净化"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_028.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "托付一生的婚姻誓约",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_029",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "recover",
        "trigger": "manual",
        "skillName": "托付一生的婚姻誓约·重逢",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己墓地最后1只2星以下怪兽加入手牌。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 2,
          "count": 1,
          "draw": 0
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【托付一生的婚姻誓约·重逢】主要阶段，同名此效果每回合1次：将自己墓地最后1只2星以下怪兽加入手牌。",
    "ruleSignature": "M:recover M:shelter => recover",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "托付一生的婚姻誓约",
      "artwork": "./assets/cards/imported/029.jpg",
      "motif": "托付一生的婚姻誓约",
      "direction": "羁绊联动",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "重逢"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_029.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "嬉闹之中的倾心誓约",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_030",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "嬉闹之中的倾心誓约·构思",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶11张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 11
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【嬉闹之中的倾心誓约·构思】主要阶段，同名此效果每回合1次：展示卡组顶11张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "ruleSignature": "M:study M:exchange => study",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "嬉闹之中的倾心誓约",
      "artwork": "./assets/cards/imported/030.jpg",
      "motif": "嬉闹之中的倾心誓约",
      "direction": "羁绊联动",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "构思"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_030.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "戏语藏情",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_031",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "mindgame",
        "trigger": "manual",
        "skillName": "戏语藏情·心理战",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：宣言“怪兽”，随机展示对方1张手牌；猜中则抽2张卡，猜错则对方回复800LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "declaredType": "monster",
          "draw": 2,
          "missHeal": 800
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【戏语藏情·心理战】主要阶段，同名此效果每回合1次：宣言“怪兽”，随机展示对方1张手牌；猜中则抽2张卡，猜错则对方回复800LP。",
    "ruleSignature": "M:ambush M:study => mindgame",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "戏语藏情",
      "artwork": "./assets/cards/imported/031.jpg",
      "motif": "戏语藏情",
      "direction": "台词回应",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "心理战"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_031.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "狭路心契",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_032",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "exchange",
        "trigger": "manual",
        "skillName": "狭路心契·交替",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己一只表侧怪兽返回手牌，再将手牌第一只7星以下怪兽特殊召唤为守备表示，然后抽1张卡。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 7,
          "draw": 1
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【狭路心契·交替】主要阶段，同名此效果每回合1次：将自己一只表侧怪兽返回手牌，再将手牌第一只7星以下怪兽特殊召唤为守备表示，然后抽1张卡。",
    "ruleSignature": "M:exchange M:seal => exchange",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "狭路心契",
      "artwork": "./assets/cards/imported/032.jpg",
      "motif": "狭路心契",
      "direction": "灵魂链接",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "交替"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_032.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "邪眼心诺",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_033",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "control",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "seal",
        "trigger": "manual",
        "skillName": "邪眼心诺·封印",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：对方一只可取对象表侧怪兽效果无效，直到本回合结束，其攻击力下降450。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 450
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【邪眼心诺·封印】主要阶段，同名此效果每回合1次：对方一只可取对象表侧怪兽效果无效，直到本回合结束，其攻击力下降450。",
    "ruleSignature": "M:seal M:shelter => seal",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "邪眼心诺",
      "artwork": "./assets/cards/imported/033.jpg",
      "motif": "邪眼心诺",
      "direction": "情绪觉醒",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "封印"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_033.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "墟野集结",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_034",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "revive",
        "trigger": "manual",
        "skillName": "墟野集结·再演",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己墓地最后2只3星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 3,
          "count": 2,
          "heal": 0
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【墟野集结·再演】主要阶段，同名此效果每回合1次：将自己墓地最后2只3星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效。",
    "ruleSignature": "M:revive M:purify => revive",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "墟野集结",
      "artwork": "./assets/cards/imported/034.jpg",
      "motif": "墟野集结",
      "direction": "死亡回归",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "再演"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_034.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "雪径执手",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_035",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "control",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "freeze",
        "trigger": "manual",
        "skillName": "雪径执手·静止",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽变为守备表示，直到下个回合结束不能攻击或手动改变表示形式，其攻击力下降550。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 550
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【雪径执手·静止】主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽变为守备表示，直到下个回合结束不能攻击或手动改变表示形式，其攻击力下降550。",
    "ruleSignature": "M:freeze M:recover => freeze",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "雪径执手",
      "artwork": "./assets/cards/imported/035.jpg",
      "motif": "雪径执手",
      "direction": "冰冻封锁",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "静止"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_035.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "血绊之契",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_036",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "sanctuary",
        "trigger": "manual",
        "skillName": "血绊之契·献祭祈愿",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己墓地最后1张卡除外；恢复1700LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "heal": 1700
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【血绊之契·献祭祈愿】主要阶段，同名此效果每回合1次：将自己墓地最后1张卡除外；恢复1700LP。",
    "ruleSignature": "M:sanctuary M:revive => sanctuary",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "血绊之契",
      "artwork": "./assets/cards/imported/036.jpg",
      "motif": "血绊之契",
      "direction": "治疗代价",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "献祭祈愿"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_036.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "熏香花朵凌然绽放",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_037",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "recycle",
        "trigger": "manual",
        "skillName": "熏香花朵凌然绽放·往复",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己墓地最后4张卡按原顺序放回卡组底，抽1张卡。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 4,
          "draw": 1
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【熏香花朵凌然绽放·往复】主要阶段，同名此效果每回合1次：将自己墓地最后4张卡按原顺序放回卡组底，抽1张卡。",
    "ruleSignature": "M:recycle M:shelter => recycle",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "熏香花朵凌然绽放",
      "artwork": "./assets/cards/imported/037.jpg",
      "motif": "熏香花朵凌然绽放",
      "direction": "墓地循环",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "往复"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_037.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "檐下和鸣",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_038",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "recover",
        "trigger": "manual",
        "skillName": "檐下和鸣·重逢",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己墓地最后1只2星以下怪兽加入手牌，然后抽1张卡。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 2,
          "count": 1,
          "draw": 1
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【檐下和鸣·重逢】主要阶段，同名此效果每回合1次：将自己墓地最后1只2星以下怪兽加入手牌，然后抽1张卡。",
    "ruleSignature": "M:recover M:chorus => recover",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "檐下和鸣",
      "artwork": "./assets/cards/imported/038.jpg",
      "motif": "檐下和鸣",
      "direction": "墓地循环",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "重逢"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_038.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "檐下糯缘",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_039",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "token",
        "trigger": "manual",
        "skillName": "檐下糯缘·替身",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：特殊召唤1只1100攻500守、1星的守备衍生物，不能作为上级召唤的祭品。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "attack": 1100,
          "defense": 500
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【檐下糯缘·替身】主要阶段，同名此效果每回合1次：特殊召唤1只1100攻500守、1星的守备衍生物，不能作为上级召唤的祭品。",
    "ruleSignature": "M:token M:shelter => token",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "檐下糯缘",
      "artwork": "./assets/cards/imported/039.jpg",
      "motif": "檐下糯缘",
      "direction": "召唤替身",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "替身"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_039.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "以乐曲镌刻的青春邀约",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_040",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "manual",
        "skillName": "以乐曲镌刻的青春邀约·寻找伙伴",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶10张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 10
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【以乐曲镌刻的青春邀约·寻找伙伴】主要阶段，同名此效果每回合1次：展示卡组顶10张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "ruleSignature": "M:scout M:chorus => scout",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "以乐曲镌刻的青春邀约",
      "artwork": "./assets/cards/imported/040.jpg",
      "motif": "以乐曲镌刻的青春邀约",
      "direction": "观众应援",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "寻找伙伴"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_040.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "以彭格列之焰起誓的家族盟约",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_041",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "deploy",
        "trigger": "manual",
        "skillName": "以彭格列之焰起誓的家族盟约·登台",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将手牌中第一只5星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效，并恢复300LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 5,
          "heal": 300
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【以彭格列之焰起誓的家族盟约·登台】主要阶段，同名此效果每回合1次：将手牌中第一只5星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效，并恢复300LP。",
    "ruleSignature": "M:deploy M:ambush => deploy",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "以彭格列之焰起誓的家族盟约",
      "artwork": "./assets/cards/imported/041.jpg",
      "motif": "以彭格列之焰起誓的家族盟约",
      "direction": "羁绊联动",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "登台"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_041.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "以青春执笔的相逢誓约",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_042",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "以青春执笔的相逢誓约·构思",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶12张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 12
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【以青春执笔的相逢誓约·构思】主要阶段，同名此效果每回合1次：展示卡组顶12张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "ruleSignature": "M:study M:scout => study",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "以青春执笔的相逢誓约",
      "artwork": "./assets/cards/imported/042.jpg",
      "motif": "以青春执笔的相逢誓约",
      "direction": "羁绊联动",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "构思"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_042.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "樱下相邀",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_043",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "manual",
        "skillName": "樱下相邀·寻找伙伴",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶11张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 11
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【樱下相邀·寻找伙伴】主要阶段，同名此效果每回合1次：展示卡组顶11张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "ruleSignature": "M:scout M:recall => scout",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "樱下相邀",
      "artwork": "./assets/cards/imported/043.jpg",
      "motif": "樱下相邀",
      "direction": "情报侦察",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "寻找伙伴"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_043.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "游缘升契",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_044",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "dice",
        "trigger": "manual",
        "skillName": "游缘升契·命运骰",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：掷1枚六面骰：1点时自己受到600伤害；2～3点时回复700LP；4～5点时抽1张卡；6点时抽2张卡。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "selfDamage": 600,
          "heal": 700,
          "highDraw": 1,
          "jackpotDraw": 2
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【游缘升契·命运骰】主要阶段，同名此效果每回合1次：掷1枚六面骰：1点时自己受到600伤害；2～3点时回复700LP；4～5点时抽1张卡；6点时抽2张卡。",
    "ruleSignature": "M:dice => dice",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "游缘升契",
      "artwork": "./assets/cards/imported/044.jpg",
      "motif": "游缘升契",
      "direction": "骰子命运",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "命运骰"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_044.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "有限时光里缔结的永恒回忆",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_045",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "prepare",
        "trigger": "manual",
        "skillName": "有限时光里缔结的永恒回忆·积累记忆",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将卡组顶6张卡送入墓地。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 6
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【有限时光里缔结的永恒回忆·积累记忆】主要阶段，同名此效果每回合1次：将卡组顶6张卡送入墓地。",
    "ruleSignature": "M:prepare M:recycle => prepare",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "有限时光里缔结的永恒回忆",
      "artwork": "./assets/cards/imported/045.jpg",
      "motif": "有限时光里缔结的永恒回忆",
      "direction": "记忆碎片",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "积累记忆"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_045.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "于黄昏废墟缔结的弑恶之誓",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_046",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "purify",
        "trigger": "manual",
        "skillName": "于黄昏废墟缔结的弑恶之誓·净化",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将对方墓地最后5张卡除外，并清除己方场上怪兽的全部异常状态。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 5
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【于黄昏废墟缔结的弑恶之誓·净化】主要阶段，同名此效果每回合1次：将对方墓地最后5张卡除外，并清除己方场上怪兽的全部异常状态。",
    "ruleSignature": "M:purify M:ambush => purify",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "于黄昏废墟缔结的弑恶之誓",
      "artwork": "./assets/cards/imported/046.jpg",
      "motif": "于黄昏废墟缔结的弑恶之誓",
      "direction": "日夜循环",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "净化"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_046.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "于终末黄昏寻求新生的誓约",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_047",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "revive",
        "trigger": "manual",
        "skillName": "于终末黄昏寻求新生的誓约·再演",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己墓地最后2只3星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效，并恢复300LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 3,
          "count": 2,
          "heal": 300
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【于终末黄昏寻求新生的誓约·再演】主要阶段，同名此效果每回合1次：将自己墓地最后2只3星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效，并恢复300LP。",
    "ruleSignature": "M:revive M:sanctuary => revive",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "于终末黄昏寻求新生的誓约",
      "artwork": "./assets/cards/imported/047.jpg",
      "motif": "于终末黄昏寻求新生的誓约",
      "direction": "日夜循环",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "再演"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_047.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "御主与从者的盟约",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_048",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "exchange",
        "trigger": "manual",
        "skillName": "御主与从者的盟约·交替",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己一只表侧怪兽返回手牌，再将手牌第一只8星以下怪兽特殊召唤为守备表示。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 8,
          "draw": 0
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【御主与从者的盟约·交替】主要阶段，同名此效果每回合1次：将自己一只表侧怪兽返回手牌，再将手牌第一只8星以下怪兽特殊召唤为守备表示。",
    "ruleSignature": "M:deploy M:sanctuary => exchange",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "御主与从者的盟约",
      "artwork": "./assets/cards/imported/048.jpg",
      "motif": "御主与从者的盟约",
      "direction": "契约交换",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1,
      "resourcePlan": "交替"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_048.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "众伴同旅",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_049",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "token",
        "trigger": "manual",
        "skillName": "众伴同旅·替身",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：特殊召唤1只1300攻400守、1星的守备衍生物，不能作为上级召唤的祭品。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "attack": 1300,
          "defense": 400
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【众伴同旅·替身】主要阶段，同名此效果每回合1次：特殊召唤1只1300攻400守、1星的守备衍生物，不能作为上级召唤的祭品。",
    "ruleSignature": "M:token M:chorus => token",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "众伴同旅",
      "artwork": "./assets/cards/imported/049.jpg",
      "motif": "众伴同旅",
      "direction": "羁绊联动",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "替身"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_049.jpg",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "追寻归属的羁绊誓约",
    "type": "spell",
    "rarity": "SR",
    "level": 0,
    "id": "gallery_spell_050",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 2,
    "tags": [
      "gallery",
      "spell",
      "SR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "recall",
        "trigger": "manual",
        "skillName": "追寻归属的羁绊誓约·越界归来",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己除外区最后2张卡加入手牌，然后抽1张卡。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2,
          "draw": 1,
          "heal": 0
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【追寻归属的羁绊誓约·越界归来】主要阶段，同名此效果每回合1次：将自己除外区最后2张卡加入手牌，然后抽1张卡。",
    "ruleSignature": "M:recall M:recover => recall",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "追寻归属的羁绊誓约",
      "artwork": "./assets/cards/imported/050.jpg",
      "motif": "追寻归属的羁绊誓约",
      "direction": "羁绊联动",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "越界归来"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_050.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "草野闲奏",
    "type": "spell",
    "rarity": "UR",
    "level": 0,
    "id": "gallery_spell_058",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 4,
    "tags": [
      "gallery",
      "spell",
      "UR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "recover",
        "trigger": "manual",
        "skillName": "草野闲奏·重逢",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己墓地最后2只2星以下怪兽加入手牌。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 2,
          "count": 2,
          "draw": 0
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【草野闲奏·重逢】主要阶段，同名此效果每回合1次：将自己墓地最后2只2星以下怪兽加入手牌。",
    "ruleSignature": "M:recover M:deploy M:chorus => recover",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "草野闲奏",
      "artwork": "./assets/cards/imported/069.jpg",
      "motif": "草野闲奏",
      "direction": "墓地循环",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.25,
      "resourcePlan": "重逢"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_058.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "街角的温柔日常",
    "type": "spell",
    "rarity": "UR",
    "level": 0,
    "id": "gallery_spell_061",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 4,
    "tags": [
      "gallery",
      "spell",
      "UR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "recover",
        "trigger": "manual",
        "skillName": "街角的温柔日常·重逢",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己墓地最后2只2星以下怪兽加入手牌，然后抽1张卡。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 2,
          "count": 2,
          "draw": 1
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【街角的温柔日常·重逢】主要阶段，同名此效果每回合1次：将自己墓地最后2只2星以下怪兽加入手牌，然后抽1张卡。",
    "ruleSignature": "M:recover M:recycle M:shelter => recover",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "街角的温柔日常",
      "artwork": "./assets/cards/imported/063.jpg",
      "motif": "街角的温柔日常",
      "direction": "墓地循环",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.25,
      "resourcePlan": "重逢"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_061.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "涟声合奏",
    "type": "spell",
    "rarity": "UR",
    "level": 0,
    "id": "gallery_spell_062",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 4,
    "tags": [
      "gallery",
      "spell",
      "UR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "chorus",
        "trigger": "manual",
        "skillName": "涟声合奏·合奏",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：自己场上有至少4种属性的表侧怪兽时，抽2张卡，并恢复750LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 4,
          "draw": 2,
          "heal": 750
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【涟声合奏·合奏】主要阶段，同名此效果每回合1次：自己场上有至少4种属性的表侧怪兽时，抽2张卡，并恢复750LP。",
    "ruleSignature": "M:prepare M:revive M:chorus => chorus",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "涟声合奏",
      "artwork": "./assets/cards/imported/064.jpg",
      "motif": "涟声合奏",
      "direction": "观众应援",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.25,
      "resourcePlan": "合奏"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_062.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "心印同框·八千年的契约",
    "type": "spell",
    "rarity": "UR",
    "level": 0,
    "id": "gallery_spell_066",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 4,
    "tags": [
      "gallery",
      "spell",
      "UR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "recall",
        "trigger": "manual",
        "skillName": "八千年的契约·越界归来",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：支付600LP；将自己除外区最后2张卡加入手牌，然后抽1张卡，并恢复400LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2,
          "draw": 1,
          "heal": 400
        },
        "cost": {
          "type": "payLife",
          "value": 600
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【八千年的契约·越界归来】主要阶段，同名此效果每回合1次：支付600LP；将自己除外区最后2张卡加入手牌，然后抽1张卡，并恢复400LP。",
    "ruleSignature": "M:recall M:recover M:deploy => recall",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "心印同框·八千年的契约",
      "artwork": "./assets/cards/imported/068.jpg",
      "motif": "八千年的契约",
      "direction": "羁绊联动",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.25,
      "resourcePlan": "越界归来"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_066.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "星轨重逢·胜利之誓",
    "type": "spell",
    "rarity": "UR",
    "level": 0,
    "id": "gallery_spell_067",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 4,
    "tags": [
      "gallery",
      "spell",
      "UR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "chorus",
        "trigger": "manual",
        "skillName": "胜利之誓·合奏",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：自己场上有至少4种属性的表侧怪兽时，抽3张卡。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 4,
          "draw": 3,
          "heal": 0
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【胜利之誓·合奏】主要阶段，同名此效果每回合1次：自己场上有至少4种属性的表侧怪兽时，抽3张卡。",
    "ruleSignature": "M:scout M:deploy M:purify => chorus",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "星轨重逢·胜利之誓",
      "artwork": "./assets/cards/imported/060.jpg",
      "motif": "胜利之誓",
      "direction": "条件胜利",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.25,
      "resourcePlan": "合奏"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_067.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "星界瞬刻",
    "type": "spell",
    "rarity": "UR",
    "level": 0,
    "id": "gallery_spell_068",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 4,
    "tags": [
      "gallery",
      "spell",
      "UR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "scry",
        "trigger": "manual",
        "skillName": "星界瞬刻·未来观测",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶8张卡，并按怪兽、魔法、陷阱的顺序重新排列在卡组顶。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 8
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【星界瞬刻·未来观测】主要阶段，同名此效果每回合1次：展示卡组顶8张卡，并按怪兽、魔法、陷阱的顺序重新排列在卡组顶。",
    "ruleSignature": "M:scry => scry",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "星界瞬刻",
      "artwork": "./assets/cards/imported/070.jpg",
      "motif": "星界瞬刻",
      "direction": "时间轴行动",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.25,
      "resourcePlan": "观星"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_068.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "异世残绪",
    "type": "spell",
    "rarity": "UR",
    "level": 0,
    "id": "gallery_spell_069",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 4,
    "tags": [
      "gallery",
      "spell",
      "UR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "recall",
        "trigger": "manual",
        "skillName": "异世残绪·越界归来",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：支付800LP；将自己除外区最后3张卡加入手牌。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 3,
          "draw": 0,
          "heal": 0
        },
        "cost": {
          "type": "payLife",
          "value": 800
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【异世残绪·越界归来】主要阶段，同名此效果每回合1次：支付800LP；将自己除外区最后3张卡加入手牌。",
    "ruleSignature": "M:prepare M:recall M:revive => recall",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "异世残绪",
      "artwork": "./assets/cards/imported/071.jpg",
      "motif": "异世残绪",
      "direction": "墓地循环",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.25,
      "resourcePlan": "越界归来"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_069.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "name": "樱时之契·和服共舞",
    "type": "spell",
    "rarity": "UR",
    "level": 0,
    "id": "gallery_spell_070",
    "series": "nightcord",
    "attribute": "none",
    "attack": 0,
    "defense": 0,
    "cost": 4,
    "tags": [
      "gallery",
      "spell",
      "UR"
    ],
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "effects": [
      {
        "type": "themedAction",
        "action": "chorus",
        "trigger": "manual",
        "skillName": "和服共舞·合奏",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：自己场上有至少4种属性的表侧怪兽时，抽3张卡，并恢复400LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 4,
          "draw": 3,
          "heal": 400
        }
      }
    ],
    "isFieldSpell": false,
    "description": "【和服共舞·合奏】主要阶段，同名此效果每回合1次：自己场上有至少4种属性的表侧怪兽时，抽3张卡，并恢复400LP。",
    "ruleSignature": "M:exchange M:shelter M:chorus => chorus",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "樱时之契·和服共舞",
      "artwork": "./assets/cards/imported/072.jpg",
      "motif": "和服共舞",
      "direction": "乐队合奏",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.25,
      "resourcePlan": "合奏"
    },
    "member": "group",
    "image": "./assets/cards/restored-portraits/gallery_spell_070.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_monster_001",
    "name": "真冬",
    "series": "source_archive",
    "type": "monster",
    "attribute": "water",
    "level": 3,
    "attack": 1280,
    "defense": 1380,
    "rarity": "R",
    "cost": 0,
    "race": "spellcaster",
    "effects": [
      {
        "type": "themedAction",
        "action": "seal",
        "trigger": "manual",
        "skillName": "无声终曲·真冬",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：对方一只可取对象表侧怪兽效果无效，直到本回合结束，其攻击力下降500。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 500
        }
      }
    ],
    "description": "【无声终曲·真冬】主要阶段，同名此效果每回合1次：对方一只可取对象表侧怪兽效果无效，直到本回合结束，其攻击力下降500。",
    "tags": [
      "source-archive",
      "monster",
      "R",
      "unique-1"
    ],
    "aiHints": {
      "role": "control",
      "priority": 45
    },
    "lore": "源自原始卡图《真冬.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "duelPowerTier": 1,
    "ruleSignature": "M:seal => seal",
    "ruleTier": "R",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "真冬",
      "artwork": "./assets/cards/complete/source_monster_001.jpg",
      "motif": "真冬",
      "direction": "能力封印",
      "source": "源自原始卡图《真冬.jpg》的正式可玩卡牌。",
      "evidence": "既有技能语义映射",
      "rarityBudget": 0.88,
      "resourcePlan": "封印"
    },
    "member": "mafuyu",
    "image": "./assets/cards/restored-portraits/source_monster_001.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_monster_002",
    "name": "白羽静梦",
    "series": "source_archive",
    "type": "monster",
    "attribute": "wind",
    "level": 4,
    "attack": 1430,
    "defense": 1550,
    "rarity": "R",
    "cost": 0,
    "race": "warrior",
    "effects": [
      {
        "type": "themedAction",
        "action": "sleep",
        "trigger": "manual",
        "skillName": "白羽梦境·白羽静梦",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽变为里侧守备表示，其守备力下降900。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 900
        }
      }
    ],
    "description": "【白羽梦境·白羽静梦】主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽变为里侧守备表示，其守备力下降900。",
    "tags": [
      "source-archive",
      "monster",
      "R",
      "unique-2"
    ],
    "aiHints": {
      "role": "control",
      "priority": 46
    },
    "lore": "源自原始卡图《2EC2D8F78A52459FBF5E2F886DA80EE8.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "duelPowerTier": 2,
    "ruleSignature": "M:sleep => sleep",
    "ruleTier": "R",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "白羽静梦",
      "artwork": "./assets/cards/complete/source_monster_002.jpg",
      "motif": "白羽静梦",
      "direction": "梦境入侵",
      "source": "源自原始卡图《2EC2D8F78A52459FBF5E2F886DA80EE8.jpg》的正式可玩卡牌。",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 0.88,
      "resourcePlan": "幻梦"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_monster_002.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_monster_003",
    "name": "祥子",
    "series": "source_archive",
    "type": "monster",
    "attribute": "light",
    "level": 4,
    "attack": 1430,
    "defense": 1550,
    "rarity": "R",
    "cost": 0,
    "race": "fairy",
    "effects": [
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "manual",
        "skillName": "人偶钢琴·祥子",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶12张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 12
        }
      }
    ],
    "description": "【人偶钢琴·祥子】主要阶段，同名此效果每回合1次：展示卡组顶12张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "tags": [
      "source-archive",
      "monster",
      "R",
      "unique-3"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 47
    },
    "lore": "源自原始卡图《祥子.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "duelPowerTier": 2,
    "ruleSignature": "M:scout => scout",
    "ruleTier": "R",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "祥子",
      "artwork": "./assets/cards/complete/source_monster_003.jpg",
      "motif": "祥子",
      "direction": "情报侦察",
      "source": "源自原始卡图《祥子.jpg》的正式可玩卡牌。",
      "evidence": "既有技能语义映射",
      "rarityBudget": 0.88,
      "resourcePlan": "寻找伙伴"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_monster_003.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_monster_004",
    "name": "蕾塞·雨夜引魂",
    "series": "source_archive",
    "type": "monster",
    "attribute": "dark",
    "level": 5,
    "attack": 2520,
    "defense": 2080,
    "rarity": "SSR",
    "cost": 0,
    "race": "fiend",
    "effects": [
      {
        "type": "themedAction",
        "action": "bomb",
        "trigger": "manual",
        "skillName": "引魂夜行·雨夜引魂",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置爆破标记；本回合结束时给予其控制者450伤害并破坏该怪兽，提前离场则标记失效。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "damage": 450
        }
      },
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "余响·蓄势",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 150
        }
      }
    ],
    "description": "【引魂夜行·雨夜引魂】主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置爆破标记；本回合结束时给予其控制者450伤害并破坏该怪兽，提前离场则标记失效。\n【余响·蓄势】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
    "tags": [
      "source-archive",
      "monster",
      "SSR",
      "unique-4"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 48
    },
    "lore": "源自原始卡图《2FBAB8BA00B513659F6A751E4C9973D1.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "S:prepare M:bomb D:returnSelf => bomb",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "蕾塞·雨夜引魂",
      "artwork": "./assets/cards/complete/source_monster_004.jpg",
      "motif": "雨夜引魂",
      "direction": "标记追猎",
      "source": "源自原始卡图《2FBAB8BA00B513659F6A751E4C9973D1.jpg》的正式可玩卡牌。",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": "引爆 → 蓄势"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_monster_004.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_monster_005",
    "name": "绯线誓约·青叶",
    "series": "source_archive",
    "type": "monster",
    "attribute": "fire",
    "level": 5,
    "attack": 2330,
    "defense": 2270,
    "rarity": "SSR",
    "cost": 0,
    "race": "dragon",
    "effects": [
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "onSummon",
        "skillName": "绯线蔷薇·青叶",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：展示卡组顶13张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 13
        }
      },
      {
        "type": "themedAction",
        "action": "ward",
        "trigger": "manual",
        "skillName": "余响·守护",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        }
      }
    ],
    "description": "【绯线蔷薇·青叶】通常召唤成功时，同名此效果每回合1次：展示卡组顶13张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。\n【余响·守护】主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
    "tags": [
      "source-archive",
      "monster",
      "SSR",
      "unique-5"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 49
    },
    "lore": "源自原始卡图《30B07C9EC5AF838E9C56F7B7DD9CE32F.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "S:scout M:shelter D:inherit => scout",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "绯线誓约·青叶",
      "artwork": "./assets/cards/complete/source_monster_005.jpg",
      "motif": "青叶",
      "direction": "羁绊联动",
      "source": "源自原始卡图《30B07C9EC5AF838E9C56F7B7DD9CE32F.jpg》的正式可玩卡牌。",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "寻找伙伴 → 界限"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_monster_005.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_monster_006",
    "name": "绯线誓约·棕羽",
    "series": "source_archive",
    "type": "monster",
    "attribute": "earth",
    "level": 5,
    "attack": 2320,
    "defense": 2280,
    "rarity": "SSR",
    "cost": 0,
    "race": "psychic",
    "effects": [
      {
        "type": "themedAction",
        "action": "shelter",
        "trigger": "onSummon",
        "skillName": "绯线羽阵·棕羽",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升1300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 1300
        }
      },
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "manual",
        "skillName": "余响·寻找",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "description": "【绯线羽阵·棕羽】通常召唤成功时，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升1300。\n【余响·寻找】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "tags": [
      "source-archive",
      "monster",
      "SSR",
      "unique-6"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 50
    },
    "lore": "源自原始卡图《55B36C8B2F51158925660FA041276B90.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "S:shelter M:deploy D:recover => shelter",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "绯线誓约·棕羽",
      "artwork": "./assets/cards/complete/source_monster_006.jpg",
      "motif": "棕羽",
      "direction": "羁绊联动",
      "source": "源自原始卡图《55B36C8B2F51158925660FA041276B90.jpg》的正式可玩卡牌。",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "庇护 → 寻找伙伴"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_monster_006.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_monster_007",
    "name": "绯线誓约·金瞳",
    "series": "source_archive",
    "type": "monster",
    "attribute": "water",
    "level": 5,
    "attack": 2470,
    "defense": 2130,
    "rarity": "SSR",
    "cost": 0,
    "race": "spellcaster",
    "effects": [
      {
        "type": "themedAction",
        "action": "seal",
        "trigger": "manual",
        "skillName": "绯线魔眼·金瞳",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：对方一只可取对象表侧怪兽效果无效，直到本回合结束，其攻击力下降650。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 650
        }
      },
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "余响·构思",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "description": "【绯线魔眼·金瞳】主要阶段，同名此效果每回合1次：对方一只可取对象表侧怪兽效果无效，直到本回合结束，其攻击力下降650。\n【余响·构思】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "tags": [
      "source-archive",
      "monster",
      "SSR",
      "unique-7"
    ],
    "aiHints": {
      "role": "control",
      "priority": 51
    },
    "lore": "源自原始卡图《F932DED255F60A233A5727BB55A77714.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "S:study M:seal D:recall => seal",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "绯线誓约·金瞳",
      "artwork": "./assets/cards/complete/source_monster_007.jpg",
      "motif": "金瞳",
      "direction": "羁绊联动",
      "source": "源自原始卡图《F932DED255F60A233A5727BB55A77714.jpg》的正式可玩卡牌。",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "封印 → 构思"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_monster_007.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_monster_008",
    "name": "两面宿傩·狱纹",
    "series": "source_archive",
    "type": "monster",
    "attribute": "wind",
    "level": 6,
    "attack": 2550,
    "defense": 2350,
    "rarity": "SSR",
    "cost": 0,
    "race": "warrior",
    "effects": [
      {
        "type": "themedAction",
        "action": "curse",
        "trigger": "manual",
        "skillName": "解·空间斩·狱纹",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽施加诅咒：其效果无效、不能作为上级召唤的祭品；被破坏时其控制者受到800×层数伤害。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "stacks": 1,
          "damage": 800
        }
      },
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "余响·蓄势",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 150
        }
      }
    ],
    "description": "【解·空间斩·狱纹】主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽施加诅咒：其效果无效、不能作为上级召唤的祭品；被破坏时其控制者受到800×层数伤害。\n【余响·蓄势】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
    "tags": [
      "source-archive",
      "monster",
      "SSR",
      "unique-8"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 52
    },
    "lore": "源自原始卡图《4FA8E2A5E8F3BBD68EF7187AA4F0F927.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "M:curse => curse",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "两面宿傩·狱纹",
      "artwork": "./assets/cards/complete/source_monster_008.jpg",
      "motif": "狱纹",
      "direction": "能力夺取",
      "source": "源自原始卡图《4FA8E2A5E8F3BBD68EF7187AA4F0F927.jpg》的正式可玩卡牌。",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": " → 蓄势"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_monster_008.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_monster_009",
    "name": "五条悟·苍瞳",
    "series": "source_archive",
    "type": "monster",
    "attribute": "light",
    "level": 6,
    "attack": 2490,
    "defense": 2540,
    "rarity": "SSR",
    "cost": 0,
    "race": "fairy",
    "effects": [
      {
        "type": "themedAction",
        "action": "scry",
        "trigger": "onSummon",
        "skillName": "六眼·苍瞳观测",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：展示卡组顶9张卡，并按怪兽、魔法、陷阱的顺序重新排列在卡组顶。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 9
        }
      },
      {
        "type": "themedAction",
        "action": "ward",
        "trigger": "manual",
        "skillName": "余响·守护",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        }
      }
    ],
    "description": "【六眼·苍瞳观测】通常召唤成功时，同名此效果每回合1次：展示卡组顶9张卡，并按怪兽、魔法、陷阱的顺序重新排列在卡组顶。\n【余响·守护】主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
    "tags": [
      "source-archive",
      "monster",
      "SSR",
      "unique-9"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 53
    },
    "lore": "源自原始卡图《B25E3F6A81B98412D0E005D7FDF5F06D.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "S:scry => scry",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "五条悟·苍瞳",
      "artwork": "./assets/cards/complete/source_monster_009.jpg",
      "motif": "苍瞳",
      "direction": "预知观星",
      "source": "源自原始卡图《B25E3F6A81B98412D0E005D7FDF5F06D.jpg》的正式可玩卡牌。",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": "观星 → 界限"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_monster_009.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_monster_010",
    "name": "五条悟·无下限",
    "series": "source_archive",
    "type": "monster",
    "attribute": "dark",
    "level": 6,
    "attack": 2550,
    "defense": 2380,
    "rarity": "SSR",
    "cost": 0,
    "race": "fiend",
    "effects": [
      {
        "type": "themedAction",
        "action": "infinity",
        "trigger": "onSummon",
        "skillName": "无下限",
        "skillLabel": "登场技",
        "description": "通常召唤成功时，同名此效果每回合1次：直到下个回合结束，自身不会成为对方效果的对象，且受到的战斗伤害减少1000。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "reduce": 1000
        }
      },
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "余响·构思",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "description": "【无下限】通常召唤成功时，同名此效果每回合1次：直到下个回合结束，自身不会成为对方效果的对象，且受到的战斗伤害减少1000。\n【余响·构思】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "tags": [
      "source-archive",
      "monster",
      "SSR",
      "unique-10"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 54
    },
    "lore": "源自原始卡图《DBBEB50C7B2AF71DD38F76D7E80EFDD5.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "duelPowerTier": 4,
    "ruleSignature": "S:infinity => infinity",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "五条悟·无下限",
      "artwork": "./assets/cards/complete/source_monster_010.jpg",
      "motif": "无下限",
      "direction": "护盾反击",
      "source": "源自原始卡图《DBBEB50C7B2AF71DD38F76D7E80EFDD5.jpg》的正式可玩卡牌。",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": " → 构思"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_monster_010.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_monster_012",
    "name": "两面宿傩·伏魔御厨子",
    "series": "source_archive",
    "type": "monster",
    "attribute": "earth",
    "level": 8,
    "attack": 3060,
    "defense": 2830,
    "rarity": "SSR",
    "cost": 0,
    "race": "psychic",
    "effects": [
      {
        "type": "themedAction",
        "action": "bleed",
        "trigger": "manual",
        "skillName": "伏魔御厨子·解",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置2层出血；出血怪兽每次参与战斗后，其控制者受到600×层数伤害，随后层数-1。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "stacks": 2,
          "damage": 600
        }
      },
      {
        "type": "themedAction",
        "action": "ward",
        "trigger": "manual",
        "skillName": "余响·守护",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        }
      }
    ],
    "description": "【伏魔御厨子·解】主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置2层出血；出血怪兽每次参与战斗后，其控制者受到600×层数伤害，随后层数-1。\n【余响·守护】主要阶段，同名此效果每回合1次：自身直到下个回合结束不能成为效果对象，其守备力上升300。",
    "tags": [
      "source-archive",
      "monster",
      "SSR",
      "unique-12"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 56
    },
    "lore": "源自原始卡图《38EC61DEF1338450BE6EEE6E8C1C1A7D.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "M:bleed => bleed",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "两面宿傩·伏魔御厨子",
      "artwork": "./assets/cards/complete/source_monster_012.jpg",
      "motif": "伏魔御厨子",
      "direction": "标记追猎",
      "source": "源自原始卡图《38EC61DEF1338450BE6EEE6E8C1C1A7D.jpg》的正式可玩卡牌。",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.12,
      "resourcePlan": " → 界限"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_monster_012.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_monster_017",
    "name": "咒灵武者·赤影",
    "series": "source_archive",
    "type": "monster",
    "attribute": "fire",
    "level": 8,
    "attack": 2970,
    "defense": 2920,
    "rarity": "SSR",
    "cost": 0,
    "race": "dragon",
    "effects": [
      {
        "type": "themedAction",
        "action": "revive",
        "trigger": "manual",
        "skillName": "咒刃赤影",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己墓地最后1只5星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 5,
          "count": 1,
          "heal": 0
        }
      },
      {
        "type": "themedAction",
        "action": "charge",
        "trigger": "manual",
        "skillName": "余响·蓄势",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 150
        }
      }
    ],
    "description": "【咒刃赤影】主要阶段，同名此效果每回合1次：将自己墓地最后1只5星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效。\n【余响·蓄势】主要阶段，同名此效果每回合1次：自身获得1个蓄力指示物（最多3个），攻击力上升150；移除指示物时失去对应的提升。",
    "tags": [
      "source-archive",
      "monster",
      "SSR",
      "unique-17"
    ],
    "aiHints": {
      "role": "support",
      "priority": 61
    },
    "lore": "源自原始卡图《C4FC3980048C599F5A3F3DF6C5BDA58E.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "duelPowerTier": 5,
    "ruleSignature": "S:prepare M:revive D:purify => revive",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "咒灵武者·赤影",
      "artwork": "./assets/cards/complete/source_monster_017.jpg",
      "motif": "赤影",
      "direction": "死亡回归",
      "source": "源自原始卡图《C4FC3980048C599F5A3F3DF6C5BDA58E.jpg》的正式可玩卡牌。",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.12,
      "resourcePlan": "再演 → 蓄势"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_monster_017.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_monster_018",
    "name": "白绫神姬·天仪",
    "series": "source_archive",
    "type": "monster",
    "attribute": "earth",
    "level": 10,
    "attack": 3200,
    "defense": 3400,
    "rarity": "UR",
    "cost": 0,
    "race": "psychic",
    "effects": [
      {
        "type": "themedAction",
        "action": "recall",
        "trigger": "manual",
        "skillName": "神仪白绫·天仪",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己除外区最后3张卡加入手牌，并恢复400LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 3,
          "draw": 0,
          "heal": 400
        }
      },
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "manual",
        "skillName": "余响·构思",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "description": "【神仪白绫·天仪】主要阶段，同名此效果每回合1次：将自己除外区最后3张卡加入手牌，并恢复400LP。\n【余响·构思】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "tags": [
      "source-archive",
      "monster",
      "UR",
      "unique-18"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 62
    },
    "lore": "源自原始卡图《BE95BE37198D56064087E1C81D4DA33A.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "duelPowerTier": 7,
    "ruleSignature": "S:purify M:recall E:charge => recall",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "白绫神姬·天仪",
      "artwork": "./assets/cards/complete/source_monster_018.jpg",
      "motif": "天仪",
      "direction": "墓地循环",
      "source": "源自原始卡图《BE95BE37198D56064087E1C81D4DA33A.jpg》的正式可玩卡牌。",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.25,
      "resourcePlan": "越界归来 → 构思"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_monster_018.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_monster_019",
    "name": "黄昏孤影·终焉",
    "series": "source_archive",
    "type": "monster",
    "attribute": "water",
    "level": 10,
    "attack": 3200,
    "defense": 3400,
    "rarity": "UR",
    "cost": 0,
    "race": "spellcaster",
    "effects": [
      {
        "type": "themedAction",
        "action": "detonate",
        "trigger": "manual",
        "skillName": "暗影终焉",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置2层灼烧，然后立即引爆其身上全部灼烧层数：每层使其控制者受到800点伤害；若其带有剧毒，同时引爆剧毒：每层给对方全体表侧怪兽的守备力下降300，守备力变为0的破坏。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "stacks": 2,
          "damage": 800
        }
      },
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "manual",
        "skillName": "余响·寻找",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "description": "【暗影终焉】主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置2层灼烧，然后立即引爆其身上全部灼烧层数：每层使其控制者受到800点伤害；若其带有剧毒，同时引爆剧毒：每层给对方全体表侧怪兽的守备力下降300，守备力变为0的破坏。\n【余响·寻找】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "tags": [
      "source-archive",
      "monster",
      "UR",
      "unique-19"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 63
    },
    "lore": "源自原始卡图《CAE305E96597AF4D96A131CA3BD37667.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "duelPowerTier": 7,
    "ruleSignature": "S:prepare M:devour E:charge => detonate",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "黄昏孤影·终焉",
      "artwork": "./assets/cards/complete/source_monster_019.jpg",
      "motif": "终焉",
      "direction": "部位破坏",
      "source": "源自原始卡图《CAE305E96597AF4D96A131CA3BD37667.jpg》的正式可玩卡牌。",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.25,
      "resourcePlan": " → 寻找伙伴"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_monster_019.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_monster_020",
    "name": "虚拟歌姬·初音未来",
    "series": "source_archive",
    "type": "monster",
    "attribute": "wind",
    "level": 10,
    "attack": 3200,
    "defense": 3400,
    "rarity": "UR",
    "cost": 0,
    "race": "warrior",
    "effects": [
      {
        "type": "themedAction",
        "action": "chorus",
        "trigger": "onTurnEnd",
        "skillName": "未来音浪·初音未来",
        "skillLabel": "结束阶段技",
        "description": "自己的结束阶段，同名此效果每回合1次：自己场上有至少4种属性的表侧怪兽时，抽3张卡，并恢复750LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 4,
          "draw": 3,
          "heal": 750
        }
      },
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "manual",
        "skillName": "余响·寻找",
        "skillLabel": "辅助技",
        "description": "主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2
        }
      }
    ],
    "description": "【未来音浪·初音未来】自己的结束阶段，同名此效果每回合1次：自己场上有至少4种属性的表侧怪兽时，抽3张卡，并恢复750LP。\n【余响·寻找】主要阶段，同名此效果每回合1次：展示卡组顶2张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "tags": [
      "source-archive",
      "monster",
      "UR",
      "unique-20"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 64
    },
    "lore": "源自原始卡图《ED1A2666F3F2900BDB316584BA7DCCAD.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "duelPowerTier": 7,
    "ruleSignature": "S:scout M:recycle E:chorus => chorus",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "虚拟歌姬·初音未来",
      "artwork": "./assets/cards/complete/source_monster_020.jpg",
      "motif": "初音未来",
      "direction": "终局演出",
      "source": "源自原始卡图《ED1A2666F3F2900BDB316584BA7DCCAD.jpg》的正式可玩卡牌。",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.25,
      "resourcePlan": "合奏 → 寻找伙伴"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_monster_020.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_spell_021",
    "name": "冰原双天鹅的星咏",
    "series": "source_archive",
    "type": "spell",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "UR",
    "cost": 4,
    "effects": [
      {
        "type": "themedAction",
        "action": "freeze",
        "trigger": "manual",
        "skillName": "冰原双天鹅的星咏·静止",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽变为守备表示，直到下个回合结束不能攻击或手动改变表示形式，其攻击力下降750。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 750
        }
      }
    ],
    "description": "【冰原双天鹅的星咏·静止】主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽变为守备表示，直到下个回合结束不能攻击或手动改变表示形式，其攻击力下降750。",
    "tags": [
      "source-archive",
      "spell",
      "UR",
      "unique-21"
    ],
    "aiHints": {
      "role": "control",
      "priority": 65
    },
    "lore": "源自原始卡图《冰原双天鹅的星咏.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:freeze M:recover M:chorus => freeze",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "冰原双天鹅的星咏",
      "artwork": "./assets/cards/complete/source_spell_021.jpg",
      "motif": "冰原双天鹅的星咏",
      "direction": "天气场景",
      "source": "源自原始卡图《冰原双天鹅的星咏.jpg》的正式可玩卡牌。",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.25,
      "resourcePlan": "静止"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_spell_021.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_spell_022",
    "name": "杖与剑的契约",
    "series": "source_archive",
    "type": "spell",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "UR",
    "cost": 4,
    "effects": [
      {
        "type": "themedAction",
        "action": "deploy",
        "trigger": "manual",
        "skillName": "杖与剑的契约·登台",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将手牌中第一只5星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效，并恢复750LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 5,
          "heal": 750
        }
      }
    ],
    "description": "【杖与剑的契约·登台】主要阶段，同名此效果每回合1次：将手牌中第一只5星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效，并恢复750LP。",
    "tags": [
      "source-archive",
      "spell",
      "UR",
      "unique-22"
    ],
    "aiHints": {
      "role": "support",
      "priority": 66
    },
    "lore": "源自原始卡图《杖与剑的契约.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:study M:deploy M:shelter => deploy",
    "ruleTier": "UR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "杖与剑的契约",
      "artwork": "./assets/cards/complete/source_spell_022.jpg",
      "motif": "杖与剑的契约",
      "direction": "羁绊联动",
      "source": "源自原始卡图《杖与剑的契约.jpg》的正式可玩卡牌。",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.25,
      "resourcePlan": "登台"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_spell_022.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_023",
    "name": "翡翠峰嶺の雲霧結界",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "intercept",
        "trigger": "onAttacked",
        "skillName": "翡翠峰嶺の雲霧結界·阻断",
        "skillLabel": "攻击陷阱",
        "description": "对方攻击宣言时，同名此效果每回合1次：这次攻击无效。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {}
      }
    ],
    "description": "【翡翠峰嶺の雲霧結界·阻断】对方攻击宣言时，同名此效果每回合1次：这次攻击无效。",
    "tags": [
      "source-archive",
      "trap",
      "SR",
      "unique-23"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 67
    },
    "lore": "源自原始卡图《翡翠峰嶺の雲霧結界.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:intercept M:sleep => intercept",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "翡翠峰嶺の雲霧結界",
      "artwork": "./assets/cards/complete/source_trap_023.jpg",
      "motif": "翡翠峰嶺の雲霧結界",
      "direction": "护盾反击",
      "source": "源自原始卡图《翡翠峰嶺の雲霧結界.jpg》的正式可玩卡牌。",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "阻断"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_023.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_024",
    "name": "富士桜花の結界",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "rescue",
        "trigger": "onAttacked",
        "skillName": "富士桜花の結界·救援",
        "skillLabel": "攻击陷阱",
        "description": "对方攻击宣言时，同名此效果每回合1次：这次攻击无效；将自己墓地最后一只4星以下怪兽加入手牌。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {}
      }
    ],
    "description": "【富士桜花の結界·救援】对方攻击宣言时，同名此效果每回合1次：这次攻击无效；将自己墓地最后一只4星以下怪兽加入手牌。",
    "tags": [
      "source-archive",
      "trap",
      "SR",
      "unique-24"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 68
    },
    "lore": "源自原始卡图《富士桜花の結界.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:rescue M:shelter => rescue",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "富士桜花の結界",
      "artwork": "./assets/cards/complete/source_trap_024.jpg",
      "motif": "富士桜花の結界",
      "direction": "援护替伤",
      "source": "源自原始卡图《富士桜花の結界.jpg》的正式可玩卡牌。",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "救援"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_024.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_025",
    "name": "花燈橋の夜桜結界",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "mirror",
        "trigger": "onAttacked",
        "skillName": "花燈橋の夜桜結界·映照",
        "skillLabel": "攻击陷阱",
        "description": "对方攻击宣言时，同名此效果每回合1次：这次攻击无效；将攻击怪兽变为守备表示。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 0
        }
      }
    ],
    "description": "【花燈橋の夜桜結界·映照】对方攻击宣言时，同名此效果每回合1次：这次攻击无效；将攻击怪兽变为守备表示。",
    "tags": [
      "source-archive",
      "trap",
      "SR",
      "unique-25"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 69
    },
    "lore": "源自原始卡图《花燈橋の夜桜結界.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:mirror M:recover => mirror",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "花燈橋の夜桜結界",
      "artwork": "./assets/cards/complete/source_trap_025.jpg",
      "motif": "花燈橋の夜桜結界",
      "direction": "日夜循环",
      "source": "源自原始卡图《花燈橋の夜桜結界.jpg》的正式可玩卡牌。",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "映照"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_025.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_026",
    "name": "花園涼亭の星夜結界",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "seal",
        "trigger": "onOpponentEffect",
        "skillName": "花園涼亭の星夜結界·封印",
        "skillLabel": "效果陷阱",
        "description": "对方发动怪兽效果时，同名此效果每回合1次：对方一只可取对象表侧怪兽效果无效，直到本回合结束，其攻击力下降700。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 700
        }
      }
    ],
    "description": "【花園涼亭の星夜結界·封印】对方发动怪兽效果时，同名此效果每回合1次：对方一只可取对象表侧怪兽效果无效，直到本回合结束，其攻击力下降700。",
    "tags": [
      "source-archive",
      "trap",
      "SR",
      "unique-26"
    ],
    "aiHints": {
      "role": "control",
      "priority": 70
    },
    "lore": "源自原始卡图《花園涼亭の星夜結界.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:seal M:study => seal",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "花園涼亭の星夜結界",
      "artwork": "./assets/cards/complete/source_trap_026.jpg",
      "motif": "花園涼亭の星夜結界",
      "direction": "日夜循环",
      "source": "源自原始卡图《花園涼亭の星夜結界.jpg》的正式可玩卡牌。",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "封印"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_026.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_027",
    "name": "神社参道の花灯結界",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "seal",
        "trigger": "onOpponentEffect",
        "skillName": "神社参道の花灯結界·封印",
        "skillLabel": "效果陷阱",
        "description": "对方发动怪兽效果时，同名此效果每回合1次：对方一只可取对象表侧怪兽效果无效，直到本回合结束，其攻击力下降800。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 800
        }
      }
    ],
    "description": "【神社参道の花灯結界·封印】对方发动怪兽效果时，同名此效果每回合1次：对方一只可取对象表侧怪兽效果无效，直到本回合结束，其攻击力下降800。",
    "tags": [
      "source-archive",
      "trap",
      "SR",
      "unique-27"
    ],
    "aiHints": {
      "role": "control",
      "priority": 71
    },
    "lore": "源自原始卡图《神社参道の花灯結界.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:seal M:purify => seal",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "神社参道の花灯結界",
      "artwork": "./assets/cards/complete/source_trap_027.jpg",
      "motif": "神社参道の花灯結界",
      "direction": "能力封印",
      "source": "源自原始卡图《神社参道の花灯結界.jpg》的正式可玩卡牌。",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1,
      "resourcePlan": "封印"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_027.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_028",
    "name": "水鏡湖畔の桜花結界",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "reversal",
        "trigger": "onAttacked",
        "skillName": "水鏡湖畔の桜花結界·反转",
        "skillLabel": "攻击陷阱",
        "description": "对方攻击宣言时，同名此效果每回合1次：这次攻击无效；将攻击怪兽的攻击力与守备力交换，直到回合结束。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {}
      }
    ],
    "description": "【水鏡湖畔の桜花結界·反转】对方攻击宣言时，同名此效果每回合1次：这次攻击无效；将攻击怪兽的攻击力与守备力交换，直到回合结束。",
    "tags": [
      "source-archive",
      "trap",
      "SR",
      "unique-28"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 72
    },
    "lore": "源自原始卡图《水鏡湖畔の桜花結界.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:reversal M:recover => reversal",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "水鏡湖畔の桜花結界",
      "artwork": "./assets/cards/complete/source_trap_028.jpg",
      "motif": "水鏡湖畔の桜花結界",
      "direction": "天气场景",
      "source": "源自原始卡图《水鏡湖畔の桜花結界.jpg》的正式可玩卡牌。",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "反转"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_028.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_029",
    "name": "索道黄昏の都市結界",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "retreat",
        "trigger": "onAttacked",
        "skillName": "索道黄昏の都市結界·撤离",
        "skillLabel": "攻击陷阱",
        "description": "对方攻击宣言时，同名此效果每回合1次：这次攻击无效；将自己攻击力最低的表侧怪兽返回手牌。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {}
      }
    ],
    "description": "【索道黄昏の都市結界·撤离】对方攻击宣言时，同名此效果每回合1次：这次攻击无效；将自己攻击力最低的表侧怪兽返回手牌。",
    "tags": [
      "source-archive",
      "trap",
      "SR",
      "unique-29"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 73
    },
    "lore": "源自原始卡图《索道黄昏の都市結界.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:retreat M:scout => retreat",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "索道黄昏の都市結界",
      "artwork": "./assets/cards/complete/source_trap_029.jpg",
      "motif": "索道黄昏の都市結界",
      "direction": "日夜循环",
      "source": "源自原始卡图《索道黄昏の都市結界.jpg》的正式可玩卡牌。",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "撤离"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_029.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_030",
    "name": "夕映雪嶺の紅葉結界",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "purify",
        "trigger": "onCardDestroyed",
        "skillName": "夕映雪嶺の紅葉結界·净化",
        "skillLabel": "墓地陷阱",
        "description": "场上的卡被破坏送入墓地时，同名此效果每回合1次：将对方墓地最后6张卡除外，并清除己方场上怪兽的全部异常状态。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 6
        }
      }
    ],
    "description": "【夕映雪嶺の紅葉結界·净化】场上的卡被破坏送入墓地时，同名此效果每回合1次：将对方墓地最后6张卡除外，并清除己方场上怪兽的全部异常状态。",
    "tags": [
      "source-archive",
      "trap",
      "SR",
      "unique-30"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 74
    },
    "lore": "源自原始卡图《夕映雪嶺の紅葉結界.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:purify M:recycle => purify",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "夕映雪嶺の紅葉結界",
      "artwork": "./assets/cards/complete/source_trap_030.jpg",
      "motif": "夕映雪嶺の紅葉結界",
      "direction": "冰冻封锁",
      "source": "源自原始卡图《夕映雪嶺の紅葉結界.jpg》的正式可玩卡牌。",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "净化"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_030.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_031",
    "name": "雪林曙光の結界",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "onOpponentSpell",
        "skillName": "雪林曙光の結界·寻找伙伴",
        "skillLabel": "魔法陷阱",
        "description": "对方发动魔法时，同名此效果每回合1次：展示卡组顶14张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 14
        }
      }
    ],
    "description": "【雪林曙光の結界·寻找伙伴】对方发动魔法时，同名此效果每回合1次：展示卡组顶14张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "tags": [
      "source-archive",
      "trap",
      "SR",
      "unique-31"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 75
    },
    "lore": "源自原始卡图《雪林曙光の結界.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:scout M:ambush => scout",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "雪林曙光の結界",
      "artwork": "./assets/cards/complete/source_trap_031.jpg",
      "motif": "雪林曙光の結界",
      "direction": "冰冻封锁",
      "source": "源自原始卡图《雪林曙光の結界.jpg》的正式可玩卡牌。",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "寻找伙伴"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_031.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_032",
    "name": "雪嶺白嶽の凍結結界",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "mirror",
        "trigger": "onAttacked",
        "skillName": "雪嶺白嶽の凍結結界·映照",
        "skillLabel": "攻击陷阱",
        "description": "对方攻击宣言时，同名此效果每回合1次：这次攻击无效；将攻击怪兽变为守备表示，其攻击力下降300。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 300
        }
      }
    ],
    "description": "【雪嶺白嶽の凍結結界·映照】对方攻击宣言时，同名此效果每回合1次：这次攻击无效；将攻击怪兽变为守备表示，其攻击力下降300。",
    "tags": [
      "source-archive",
      "trap",
      "SR",
      "unique-32"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 76
    },
    "lore": "源自原始卡图《雪嶺白嶽の凍結結界.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:mirror M:freeze => mirror",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "雪嶺白嶽の凍結結界",
      "artwork": "./assets/cards/complete/source_trap_032.jpg",
      "motif": "雪嶺白嶽の凍結結界",
      "direction": "冰冻封锁",
      "source": "源自原始卡图《雪嶺白嶽の凍結結界.jpg》的正式可玩卡牌。",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "映照"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_032.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_033",
    "name": "夜桜涼亭の花吹雪結界",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "poison",
        "trigger": "onOpponentSummon",
        "skillName": "夜桜涼亭の花吹雪結界·毒蝶",
        "skillLabel": "召唤陷阱",
        "description": "对方召唤怪兽时，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置毒印；本回合结束时，其控制者受到900伤害，并移除毒印。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "damage": 900
        }
      }
    ],
    "description": "【夜桜涼亭の花吹雪結界·毒蝶】对方召唤怪兽时，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置毒印；本回合结束时，其控制者受到900伤害，并移除毒印。",
    "tags": [
      "source-archive",
      "trap",
      "SR",
      "unique-33"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 77
    },
    "lore": "源自原始卡图《夜桜涼亭の花吹雪結界.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:poison M:recycle => poison",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "夜桜涼亭の花吹雪結界",
      "artwork": "./assets/cards/complete/source_trap_033.jpg",
      "motif": "夜桜涼亭の花吹雪結界",
      "direction": "日夜循环",
      "source": "源自原始卡图《夜桜涼亭の花吹雪結界.jpg》的正式可玩卡牌。",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "毒蝶"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_033.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_034",
    "name": "夜桜神籠の灯火結界",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "onOpponentSpell",
        "skillName": "夜桜神籠の灯火結界·构思",
        "skillLabel": "魔法陷阱",
        "description": "对方发动魔法时，同名此效果每回合1次：展示卡组顶13张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 13
        }
      }
    ],
    "description": "【夜桜神籠の灯火結界·构思】对方发动魔法时，同名此效果每回合1次：展示卡组顶13张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "tags": [
      "source-archive",
      "trap",
      "SR",
      "unique-34"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 78
    },
    "lore": "源自原始卡图《夜桜神籠の灯火結界.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:study M:ambush => study",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "夜桜神籠の灯火結界",
      "artwork": "./assets/cards/complete/source_trap_034.jpg",
      "motif": "夜桜神籠の灯火結界",
      "direction": "日夜循环",
      "source": "源自原始卡图《夜桜神籠の灯火結界.jpg》的正式可玩卡牌。",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "构思"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_034.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_035",
    "name": "桜花結界の春霞神殿",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "onAttacked",
        "skillName": "桜花結界の春霞神殿·构思",
        "skillLabel": "攻击陷阱",
        "description": "对方攻击宣言时，同名此效果每回合1次：展示卡组顶14张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 14
        }
      }
    ],
    "description": "【桜花結界の春霞神殿·构思】对方攻击宣言时，同名此效果每回合1次：展示卡组顶14张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "tags": [
      "source-archive",
      "trap",
      "SR",
      "unique-35"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 79
    },
    "lore": "源自原始卡图《桜花結界の春霞神殿.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:study M:scout => study",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "桜花結界の春霞神殿",
      "artwork": "./assets/cards/complete/source_trap_035.jpg",
      "motif": "桜花結界の春霞神殿",
      "direction": "天气场景",
      "source": "源自原始卡图《桜花結界の春霞神殿.jpg》的正式可玩卡牌。",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "构思"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_035.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_036",
    "name": "月光水鏡の幽玄結界",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "reprisal",
        "trigger": "onAttacked",
        "skillName": "月光水鏡の幽玄結界·追偿",
        "skillLabel": "攻击陷阱",
        "description": "对方攻击宣言时，同名此效果每回合1次：这次攻击无效；给攻击怪兽放置毒印，本回合结束时其控制者受到600伤害。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {}
      }
    ],
    "description": "【月光水鏡の幽玄結界·追偿】对方攻击宣言时，同名此效果每回合1次：这次攻击无效；给攻击怪兽放置毒印，本回合结束时其控制者受到600伤害。",
    "tags": [
      "source-archive",
      "trap",
      "SR",
      "unique-36"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 80
    },
    "lore": "源自原始卡图《月光水鏡の幽玄結界.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:reprisal M:purify => reprisal",
    "ruleTier": "SR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "月光水鏡の幽玄結界",
      "artwork": "./assets/cards/complete/source_trap_036.jpg",
      "motif": "月光水鏡の幽玄結界",
      "direction": "预知观星",
      "source": "源自原始卡图《月光水鏡の幽玄結界.jpg》的正式可玩卡牌。",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1,
      "resourcePlan": "追偿"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_036.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_037",
    "name": "百体地蔵的净罪之光",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SSR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "seal",
        "trigger": "onOpponentEffect",
        "skillName": "百体地蔵的净罪之光·封印",
        "skillLabel": "效果陷阱",
        "description": "对方发动怪兽效果时，同名此效果每回合1次：对方一只可取对象表侧怪兽效果无效，直到本回合结束，其攻击力下降950。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 950
        }
      }
    ],
    "description": "【百体地蔵的净罪之光·封印】对方发动怪兽效果时，同名此效果每回合1次：对方一只可取对象表侧怪兽效果无效，直到本回合结束，其攻击力下降950。",
    "tags": [
      "source-archive",
      "trap",
      "SSR",
      "unique-37"
    ],
    "aiHints": {
      "role": "control",
      "priority": 81
    },
    "lore": "源自原始卡图《百体地蔵的净罪之光.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:purify M:seal M:study => seal",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "百体地蔵的净罪之光",
      "artwork": "./assets/cards/complete/source_trap_037.jpg",
      "motif": "百体地蔵的净罪之光",
      "direction": "能力封印",
      "source": "源自原始卡图《百体地蔵的净罪之光.jpg》的正式可玩卡牌。",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.12,
      "resourcePlan": "封印"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_037.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_038",
    "name": "本町通尽头的灵峰",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SSR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "seal",
        "trigger": "onOpponentEffect",
        "skillName": "本町通尽头的灵峰·封印",
        "skillLabel": "效果陷阱",
        "description": "对方发动怪兽效果时，同名此效果每回合1次：对方一只可取对象表侧怪兽效果无效，直到本回合结束，其攻击力下降1000。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 1000
        }
      }
    ],
    "description": "【本町通尽头的灵峰·封印】对方发动怪兽效果时，同名此效果每回合1次：对方一只可取对象表侧怪兽效果无效，直到本回合结束，其攻击力下降1000。",
    "tags": [
      "source-archive",
      "trap",
      "SSR",
      "unique-38"
    ],
    "aiHints": {
      "role": "control",
      "priority": 82
    },
    "lore": "源自原始卡图《本町通尽头的灵峰.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:seal M:shelter M:recover => seal",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "本町通尽头的灵峰",
      "artwork": "./assets/cards/complete/source_trap_038.jpg",
      "motif": "本町通尽头的灵峰",
      "direction": "能力封印",
      "source": "源自原始卡图《本町通尽头的灵峰.jpg》的正式可玩卡牌。",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.12,
      "resourcePlan": "封印"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_038.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_039",
    "name": "翠林水车的清流结界",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SSR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "study",
        "trigger": "onOpponentSummon",
        "skillName": "翠林水车的清流结界·构思",
        "skillLabel": "召唤陷阱",
        "description": "对方召唤怪兽时，同名此效果每回合1次：展示卡组顶15张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 15
        }
      }
    ],
    "description": "【翠林水车的清流结界·构思】对方召唤怪兽时，同名此效果每回合1次：展示卡组顶15张卡，将其中1张魔法加入手牌，其余按原顺序放回卡组底。",
    "tags": [
      "source-archive",
      "trap",
      "SSR",
      "unique-39"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 83
    },
    "lore": "源自原始卡图《翠林水车的清流结界.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:study M:recycle M:recall => study",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "翠林水车的清流结界",
      "artwork": "./assets/cards/complete/source_trap_039.jpg",
      "motif": "翠林水车的清流结界",
      "direction": "天气场景",
      "source": "源自原始卡图《翠林水车的清流结界.jpg》的正式可玩卡牌。",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "构思"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_039.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_040",
    "name": "稻荷神域的千本鸟居",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SSR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "seal",
        "trigger": "onOpponentEffect",
        "skillName": "稻荷神域的千本鸟居·封印",
        "skillLabel": "效果陷阱",
        "description": "对方发动怪兽效果时，同名此效果每回合1次：对方一只可取对象表侧怪兽效果无效，直到本回合结束，其攻击力下降1050。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 1050
        }
      }
    ],
    "description": "【稻荷神域的千本鸟居·封印】对方发动怪兽效果时，同名此效果每回合1次：对方一只可取对象表侧怪兽效果无效，直到本回合结束，其攻击力下降1050。",
    "tags": [
      "source-archive",
      "trap",
      "SSR",
      "unique-40"
    ],
    "aiHints": {
      "role": "control",
      "priority": 84
    },
    "lore": "源自原始卡图《稻荷神域的千本鸟居.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:seal M:purify M:sanctuary => seal",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "稻荷神域的千本鸟居",
      "artwork": "./assets/cards/complete/source_trap_040.jpg",
      "motif": "稻荷神域的千本鸟居",
      "direction": "地形领域",
      "source": "源自原始卡图《稻荷神域的千本鸟居.jpg》的正式可玩卡牌。",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": "封印"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_040.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_041",
    "name": "富士灵峰的湖畔守望",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SSR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "shelter",
        "trigger": "onAttacked",
        "skillName": "富士灵峰的湖畔守望·庇护",
        "skillLabel": "攻击陷阱",
        "description": "对方攻击宣言时，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升1350。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 1350
        }
      }
    ],
    "description": "【富士灵峰的湖畔守望·庇护】对方攻击宣言时，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升1350。",
    "tags": [
      "source-archive",
      "trap",
      "SSR",
      "unique-41"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 85
    },
    "lore": "源自原始卡图《富士灵峰的湖畔守望.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:shelter M:sanctuary M:recover => shelter",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "富士灵峰的湖畔守望",
      "artwork": "./assets/cards/complete/source_trap_041.jpg",
      "motif": "富士灵峰的湖畔守望",
      "direction": "护送任务",
      "source": "源自原始卡图《富士灵峰的湖畔守望.jpg》的正式可玩卡牌。",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "庇护"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_041.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_042",
    "name": "古都暗影的五重封印",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SSR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "seal",
        "trigger": "onOpponentEffect",
        "skillName": "古都暗影的五重封印·封印",
        "skillLabel": "效果陷阱",
        "description": "对方发动怪兽效果时，同名此效果每回合1次：对方一只可取对象表侧怪兽效果无效，直到本回合结束，其攻击力下降1100。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 1100
        }
      }
    ],
    "description": "【古都暗影的五重封印·封印】对方发动怪兽效果时，同名此效果每回合1次：对方一只可取对象表侧怪兽效果无效，直到本回合结束，其攻击力下降1100。",
    "tags": [
      "source-archive",
      "trap",
      "SSR",
      "unique-42"
    ],
    "aiHints": {
      "role": "control",
      "priority": 86
    },
    "lore": "源自原始卡图《古都暗影的五重封印.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:seal M:purify M:recycle => seal",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "古都暗影的五重封印",
      "artwork": "./assets/cards/complete/source_trap_042.jpg",
      "motif": "古都暗影的五重封印",
      "direction": "捕获封印",
      "source": "源自原始卡图《古都暗影的五重封印.jpg》的正式可玩卡牌。",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": "封印"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_042.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_043",
    "name": "古都塔影的黄昏小路",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SSR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "sanctuary",
        "trigger": "onCardDestroyed",
        "skillName": "古都塔影的黄昏小路·献祭祈愿",
        "skillLabel": "墓地陷阱",
        "description": "场上的卡被破坏送入墓地时，同名此效果每回合1次：将自己墓地最后1张卡除外；恢复1950LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "heal": 1950
        }
      }
    ],
    "description": "【古都塔影的黄昏小路·献祭祈愿】场上的卡被破坏送入墓地时，同名此效果每回合1次：将自己墓地最后1张卡除外；恢复1950LP。",
    "tags": [
      "source-archive",
      "trap",
      "SSR",
      "unique-43"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 87
    },
    "lore": "源自原始卡图《古都塔影的黄昏小路.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:sanctuary M:recover M:recycle => sanctuary",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "古都塔影的黄昏小路",
      "artwork": "./assets/cards/complete/source_trap_043.jpg",
      "motif": "古都塔影的黄昏小路",
      "direction": "日夜循环",
      "source": "源自原始卡图《古都塔影的黄昏小路.jpg》的正式可玩卡牌。",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "献祭祈愿"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_043.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_044",
    "name": "古寺五重的黄昏钟声",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SSR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "purify",
        "trigger": "onCardDestroyed",
        "skillName": "古寺五重的黄昏钟声·净化",
        "skillLabel": "墓地陷阱",
        "description": "场上的卡被破坏送入墓地时，同名此效果每回合1次：将对方墓地最后7张卡除外，并清除己方场上怪兽的全部异常状态。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 7
        }
      }
    ],
    "description": "【古寺五重的黄昏钟声·净化】场上的卡被破坏送入墓地时，同名此效果每回合1次：将对方墓地最后7张卡除外，并清除己方场上怪兽的全部异常状态。",
    "tags": [
      "source-archive",
      "trap",
      "SSR",
      "unique-44"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 88
    },
    "lore": "源自原始卡图《古寺五重的黄昏钟声.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:purify M:recycle M:study => purify",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "古寺五重的黄昏钟声",
      "artwork": "./assets/cards/complete/source_trap_044.jpg",
      "motif": "古寺五重的黄昏钟声",
      "direction": "条件胜利",
      "source": "源自原始卡图《古寺五重的黄昏钟声.jpg》的正式可玩卡牌。",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "净化"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_044.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_045",
    "name": "海中鸟居的神域结界",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SSR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "recover",
        "trigger": "onCardDestroyed",
        "skillName": "海中鸟居的神域结界·重逢",
        "skillLabel": "墓地陷阱",
        "description": "场上的卡被破坏送入墓地时，同名此效果每回合1次：将自己墓地最后1只6星以下怪兽加入手牌。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 6,
          "count": 1,
          "draw": 0
        }
      }
    ],
    "description": "【海中鸟居的神域结界·重逢】场上的卡被破坏送入墓地时，同名此效果每回合1次：将自己墓地最后1只6星以下怪兽加入手牌。",
    "tags": [
      "source-archive",
      "trap",
      "SSR",
      "unique-45"
    ],
    "aiHints": {
      "role": "support",
      "priority": 89
    },
    "lore": "源自原始卡图《海中鸟居的神域结界.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:recover M:recall M:sanctuary => recover",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "海中鸟居的神域结界",
      "artwork": "./assets/cards/complete/source_trap_045.jpg",
      "motif": "海中鸟居的神域结界",
      "direction": "天气场景",
      "source": "源自原始卡图《海中鸟居的神域结界.jpg》的正式可玩卡牌。",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "重逢"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_045.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_046",
    "name": "水田镜天的云映结界",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SSR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "scout",
        "trigger": "onOpponentSpell",
        "skillName": "水田镜天的云映结界·寻找伙伴",
        "skillLabel": "魔法陷阱",
        "description": "对方发动魔法时，同名此效果每回合1次：展示卡组顶15张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 15
        }
      }
    ],
    "description": "【水田镜天的云映结界·寻找伙伴】对方发动魔法时，同名此效果每回合1次：展示卡组顶15张卡，将其中1张怪兽加入手牌，其余按原顺序放回卡组底。",
    "tags": [
      "source-archive",
      "trap",
      "SSR",
      "unique-46"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 90
    },
    "lore": "源自原始卡图《水田镜天的云映结界.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:scout M:study M:ambush => scout",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "水田镜天的云映结界",
      "artwork": "./assets/cards/complete/source_trap_046.jpg",
      "motif": "水田镜天的云映结界",
      "direction": "反转控制",
      "source": "源自原始卡图《水田镜天的云映结界.jpg》的正式可玩卡牌。",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "寻找伙伴"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_046.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_047",
    "name": "雪灵峰下的驿站",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SSR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "shelter",
        "trigger": "onAttacked",
        "skillName": "雪灵峰下的驿站·庇护",
        "skillLabel": "攻击陷阱",
        "description": "对方攻击宣言时，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升1400。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 1400
        }
      }
    ],
    "description": "【雪灵峰下的驿站·庇护】对方攻击宣言时，同名此效果每回合1次：自己一只表侧怪兽获得1次破坏替代：将其改为守备表示，直到下个回合结束有效，其攻击力上升1400。",
    "tags": [
      "source-archive",
      "trap",
      "SSR",
      "unique-47"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 91
    },
    "lore": "源自原始卡图《雪灵峰下的驿站.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:shelter M:recover M:study => shelter",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "雪灵峰下的驿站",
      "artwork": "./assets/cards/complete/source_trap_047.jpg",
      "motif": "雪灵峰下的驿站",
      "direction": "冰冻封锁",
      "source": "源自原始卡图《雪灵峰下的驿站.jpg》的正式可玩卡牌。",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "庇护"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_047.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_048",
    "name": "岩间清瀑的结界之水",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SSR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "purify",
        "trigger": "onCardDestroyed",
        "skillName": "岩间清瀑的结界之水·净化",
        "skillLabel": "墓地陷阱",
        "description": "场上的卡被破坏送入墓地时，同名此效果每回合1次：将对方墓地最后8张卡除外，并清除己方场上怪兽的全部异常状态。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 8
        }
      }
    ],
    "description": "【岩间清瀑的结界之水·净化】场上的卡被破坏送入墓地时，同名此效果每回合1次：将对方墓地最后8张卡除外，并清除己方场上怪兽的全部异常状态。",
    "tags": [
      "source-archive",
      "trap",
      "SSR",
      "unique-48"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 92
    },
    "lore": "源自原始卡图《岩间清瀑的结界之水.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:purify M:sanctuary M:chorus => purify",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "岩间清瀑的结界之水",
      "artwork": "./assets/cards/complete/source_trap_048.jpg",
      "motif": "岩间清瀑的结界之水",
      "direction": "天气场景",
      "source": "源自原始卡图《岩间清瀑的结界之水.jpg》的正式可玩卡牌。",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "净化"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_048.png",
    "illustrationVersion": "restored-20261207"
  },
  {
    "id": "source_trap_049",
    "name": "夜樱灯笼的幽冥引路",
    "series": "source_archive",
    "type": "trap",
    "attribute": "none",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SSR",
    "cost": 0,
    "effects": [
      {
        "type": "themedAction",
        "action": "bomb",
        "trigger": "onOpponentSummon",
        "skillName": "夜樱灯笼的幽冥引路·引爆",
        "skillLabel": "召唤陷阱",
        "description": "对方召唤怪兽时，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置爆破标记；本回合结束时给予其控制者550伤害并破坏该怪兽，提前离场则标记失效。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "damage": 550
        }
      }
    ],
    "description": "【夜樱灯笼的幽冥引路·引爆】对方召唤怪兽时，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置爆破标记；本回合结束时给予其控制者550伤害并破坏该怪兽，提前离场则标记失效。",
    "tags": [
      "source-archive",
      "trap",
      "SSR",
      "unique-49"
    ],
    "aiHints": {
      "role": "attacker",
      "priority": 93
    },
    "lore": "源自原始卡图《夜樱灯笼的幽冥引路.jpg》的正式可玩卡牌。",
    "enabled": true,
    "isFieldSpell": false,
    "ruleSignature": "M:bomb M:recover M:purify => bomb",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "夜樱灯笼的幽冥引路",
      "artwork": "./assets/cards/complete/source_trap_049.jpg",
      "motif": "夜樱灯笼的幽冥引路",
      "direction": "日夜循环",
      "source": "源自原始卡图《夜樱灯笼的幽冥引路.jpg》的正式可玩卡牌。",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "引爆"
    },
    "member": null,
    "image": "./assets/cards/restored-portraits/source_trap_049.png",
    "illustrationVersion": "restored-20261207"
  }
];
