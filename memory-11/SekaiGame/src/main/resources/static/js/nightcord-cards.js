// Portrait-only catalog, audited against the 2:3 poster format.
export const ANIME_CARDS = [
  {
    "id": "nc_sp_ss_001",
    "name": "畸变DNA",
    "series": "nightcord",
    "member": "group",
    "type": "spell",
    "attribute": "dark",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SSR",
    "cost": 4,
    "effects": [
      {
        "type": "themedAction",
        "action": "venom",
        "trigger": "manual",
        "skillName": "畸变DNA·undefined",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置2层剧毒（上限3层）；剧毒怪兽的控制者每个结束阶段受到450×层数伤害，且其所有回复减半；剧毒不会自然消失。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "stacks": 2,
          "damage": 450
        }
      }
    ],
    "description": "【畸变DNA·undefined】主要阶段，同名此效果每回合1次：给对方一只可取对象表侧怪兽放置2层剧毒（上限3层）；剧毒怪兽的控制者每个结束阶段受到450×层数伤害，且其所有回复减半；剧毒不会自然消失。",
    "image": "./assets/cards/spells/ssr/畸变DNA.jpg",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:prepare M:exchange => venom",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "畸变DNA",
      "artwork": "./assets/cards/spells/ssr/畸变DNA.jpg",
      "motif": "畸变DNA",
      "direction": "感染扩散",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": ""
    }
  },
  {
    "id": "nc_sp_ss_003",
    "name": "夜刻萦音的永续热忱",
    "series": "nightcord",
    "member": "group",
    "type": "spell",
    "attribute": "light",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SSR",
    "cost": 4,
    "effects": [
      {
        "type": "themedAction",
        "action": "recycle",
        "trigger": "manual",
        "skillName": "夜刻萦音的永续热忱·往复",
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
    "description": "【夜刻萦音的永续热忱·往复】主要阶段，同名此效果每回合1次：将自己墓地最后3张卡按原顺序放回卡组底，抽1张卡。",
    "image": "./assets/cards/spells/ssr/夜刻萦音的永续热忱.jpg",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:recycle M:ambush => recycle",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "夜刻萦音的永续热忱",
      "artwork": "./assets/cards/spells/ssr/夜刻萦音的永续热忱.jpg",
      "motif": "夜刻萦音的永续热忱",
      "direction": "日夜循环",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "卡名与场景意象映射",
      "rarityBudget": 1.12,
      "resourcePlan": "往复"
    }
  },
  {
    "id": "nc_sp_ss_004",
    "name": "幽蝶旧画的沉郁祈愿",
    "series": "nightcord",
    "member": "group",
    "type": "spell",
    "attribute": "dark",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SSR",
    "cost": 5,
    "effects": [
      {
        "type": "themedAction",
        "action": "revive",
        "trigger": "manual",
        "skillName": "幽蝶旧画的沉郁祈愿·再演",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将自己墓地最后1只4星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "limit": 4,
          "count": 1,
          "heal": 0
        }
      }
    ],
    "description": "【幽蝶旧画的沉郁祈愿·再演】主要阶段，同名此效果每回合1次：将自己墓地最后1只4星以下怪兽特殊召唤为守备表示，其效果直到回合结束无效。",
    "image": "./assets/cards/spells/ssr/幽蝶旧画的沉郁祈愿.jpg",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "support",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:prepare M:revive => revive",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "幽蝶旧画的沉郁祈愿",
      "artwork": "./assets/cards/spells/ssr/幽蝶旧画的沉郁祈愿.jpg",
      "motif": "幽蝶旧画的沉郁祈愿",
      "direction": "情绪传染",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "角色/招式专属映射",
      "rarityBudget": 1.12,
      "resourcePlan": "再演"
    }
  },
  {
    "id": "nc_sp_ss_005",
    "name": "奏响点亮天空",
    "series": "nightcord",
    "member": "group",
    "type": "spell",
    "attribute": "light",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SSR",
    "cost": 4,
    "effects": [
      {
        "type": "themedAction",
        "action": "chorus",
        "trigger": "manual",
        "skillName": "奏响点亮天空·合奏",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：自己场上有至少2种属性的表侧怪兽时，抽1张卡，并恢复650LP。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "count": 2,
          "draw": 1,
          "heal": 650
        }
      }
    ],
    "description": "【奏响点亮天空·合奏】主要阶段，同名此效果每回合1次：自己场上有至少2种属性的表侧怪兽时，抽1张卡，并恢复650LP。",
    "image": "./assets/cards/spells/ssr/奏响点亮天空.jpg",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "attacker",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:recycle M:chorus => chorus",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "奏响点亮天空",
      "artwork": "./assets/cards/spells/ssr/奏响点亮天空.jpg",
      "motif": "奏响点亮天空",
      "direction": "乐队合奏",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.12,
      "resourcePlan": "合奏"
    }
  },
  {
    "id": "nc_sp_ss_006",
    "name": "沉睡的蓝调",
    "series": "nightcord",
    "member": "group",
    "type": "spell",
    "attribute": "water",
    "level": 0,
    "attack": 0,
    "defense": 0,
    "rarity": "SSR",
    "cost": 4,
    "effects": [
      {
        "type": "themedAction",
        "action": "sleep",
        "trigger": "manual",
        "skillName": "沉睡的蓝调·幻梦",
        "skillLabel": "主动技",
        "description": "主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽变为里侧守备表示，其守备力下降200。",
        "oncePerTurn": true,
        "hardOncePerTurn": true,
        "params": {
          "amount": 200
        }
      }
    ],
    "description": "【沉睡的蓝调·幻梦】主要阶段，同名此效果每回合1次：将对方一只可取对象表侧怪兽变为里侧守备表示，其守备力下降200。",
    "image": "./assets/cards/spells/ssr/沉睡的蓝调.jpg",
    "enabled": true,
    "lore": "",
    "aiHints": {
      "role": "control",
      "priority": 0
    },
    "isFieldSpell": false,
    "ruleSignature": "M:sleep M:study => sleep",
    "ruleTier": "SSR",
    "rulesVersion": "2026-09-anime-directions-v5",
    "designNotes": {
      "cardName": "沉睡的蓝调",
      "artwork": "./assets/cards/spells/ssr/沉睡的蓝调.jpg",
      "motif": "沉睡的蓝调",
      "direction": "手札伪装",
      "source": "依据本项目卡名、卡面主题与原作角色资料设计；不是原作台词或技能的逐字复制",
      "evidence": "既有技能语义映射",
      "rarityBudget": 1.12,
      "resourcePlan": "幻梦"
    }
  }
];

export const ANIME_RARITY_COUNTS = {"N":0,"R":0,"SR":0,"SSR":5,"UR":0};
