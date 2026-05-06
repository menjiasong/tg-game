# Duelyst 素材清单

> 总计 6,185 文件 · 623 MB · CC0 开源可商用  
> 路径: `d:/w/duelyst-assets/app/resources/`

---

## 一、角色单位 (1,392 文件)

### 1.1 战斗单位 — 693 个角色
每个角色 = `.png` spritesheet (1024×1024) + `.plist` 帧数据。  
每种角色含 **6 种动画**：`breathing` / `idle` / `attack` / `run` / `death` / `hit`

| 阵营 | 前缀 | 数量 | 风格 | 适合 |
|------|------|------|------|------|
| F1 Lyonar | `f1_` | 60 | 圣骑士/狮鹫/圣光 | 我方前排 |
| F2 Songhai | `f2_` | 58 | 忍者/武士/东方龙 | 刺客型英雄 |
| F3 Vetruvian | `f3_` | 61 | 埃及/沙漠/机械 | 远程/法师 |
| F4 Abyssian | `f4_` | 58 | 暗影/恶魔/亡灵 | 怪物/敌方 |
| F5 Magmar | `f5_` | 59 | 野兽/恐龙/巨兽 | 怪物/BOSS |
| F6 Vanar | `f6_` | 70 | 冰霜/狼/雪怪 | 冰系主题 |
| Neutral | `neutral_` | **277** | 通用角色 (人形/兽形/机械) | **最大素材库** |
| Boss | `boss_` | 50 | BOSS 级大型角色 | BOSS 怪物 |

**已使用的单位 (MVP):**

| 游戏角色 | 素材名 | 阵营 |
|----------|--------|------|
| 铁卫 (坦克) | `f1_ironcliffeguardian` | F1 |
| 剑士 | `neutral_abjudicator` | Neutral |
| 射手 | `neutral_arrowwhistler` | Neutral |
| 法师 | `neutral_aethermaster` | Neutral |
| 小鬼 | `f5_minibeast` | F5 |
| 猎犬 | `neutral_beastphasehound` | Neutral |
| BOSS | `boss_andromeda` | Boss |

### 1.2 将领/英雄头像 (124 文件)
位于 `generals/` — 每个阵营 3 个将领 + BOSS 将领
- 棋盘立绘: `general_f1.png` 等
- 头像: `general_portrait_image_f1.png` 等
- 头像边框: `general_portrait_border.png`

### 1.3 单位 GIF — 69 个
位于 `unit_gifs/` — 精选单位 breathing 动画，Boss 44个+各阵营

---

## 二、场景/背景 (128 文件)

位于 `scenes/`

### 可用完整场景 (背景+中景+前景):

| 场景名 | 文件数 | 特点 |
|--------|--------|------|
| **frostfire** | 18 | 冰火交融, 灯笼, 柱子, 暗夜 | ✅ 已用 |
| **magaari_ember_highlands** | 14 | 火焰高地, 光柱, 树 |
| **obsidian_woods** | 10 | 黑曜石森林, 悬崖, 光柱 |
| **shimzar** | 18 | 丛林, 瀑布, 光粒子 |
| **vetruvian** | 16 | 沙漠城市, 灯光, 沙尘 |

### 战斗地图 (位于 `maps/`)

| 地图 | 包含图层 |
|------|----------|
| battlemap0 | background + middleground + 2前景 |
| battlemap1 | background + middleground |
| battlemap2 | background + middleground + 2前景 |
| **battlemap3** | background + middleground + 前景 | ✅ 当前使用 |
| battlemap4 | background + middleground + 2前景 |
| battlemap5 | background(jpg) + middleground + 2前景 |
| battlemap6 | middleground only |
| battlemap7 | background + middleground + 前景 |
| abyssian | background + midground + 裂缝 + 河流 |
| redrock | background + midground + 前景 + 发光 |
| shimzar | background + midground + 前景 |
| vanar | background + midground |

---

## 三、特效 FX (418 文件)

位于 `fx/` — 每组 = `.plist` + `.png`

### 按用途分类：

| 类别 | 数量 | 推荐使用 | 文件名示例 |
|------|------|----------|-----------|
| **命中火花** | 16 | ✅ 已用 | `fx_collisionsparkred` — 红火花 |
| | | | `fx_bigfirehitspark` — 大火花 |
| | | | `fx_impactred/green/blue` — 彩色冲击 |
| **斩击/近战** | 12 | 近战英雄攻击 | `fx_clawslash` `fx_fireslash` `fx_bladestorm` |
| **爆炸** | 14 | BOSS技能/死亡 | `fx_blood_explosion` `fx_explosionblue` |
| **火焰** | 26 | 火焰主题 | `fx_firetornado` `fx_flamesphere` |
| **传送门** | 22 | ✅ 可替换传送门 | `fx_sandportal` `fx_teleportpurpleorb` `fx_teleportrecallred` |
| **增益/光环** | 15 | BUFF 技能 | `fx_buff` `fx_heal` `fx_attackplus` `fx_defense` |
| **血液/暗影** | 14 | 暗黑主题 | `fx_shadowcreep` `fx_bloodground` `fx_doom` |
| **弹射/光束** | 17 | 远程弹道 | `fx_beamlaser` `fx_chainlightning` `fx_plasma` |
| **溶解/烟雾** | 12 | 死亡消散 | `fx_disintegrate` `fx_smoke` `fx_damagedecal` |
| **土/水/自然** | 14 | 场景特效 | `fx_bluewatersplash` `fx_roots` `fx_bouldersphere` |
| **召唤** | 6 | 部署特效 | `fx_summonlegendary` `fx_carddraw` |
| **漩涡/龙卷** | 12 | 技能特效 | `fx_tornadoswirl` `fx_vortexswirl` |
| **冰冻** | 2 | 冰系减速 | `fx_frozen` `fx_f6_flashfreeze` |
| **电击** | 4 | 雷电技能 | `fx_electrical` `fx_redlightning` |

### 组合推荐 (塔防用途):

| 游戏效果 | 可用 FX 组合 |
|----------|-------------|
| 远程箭矢命中 | `fx_collisionsparkred` + `fx_impact` |
| 火焰技能 | `fx_firetornado` + `fx_flamesphere` |
| 冰霜减速 | `fx_frozen` + `fx_f6_flashfreeze` |
| 暗影技能 | `fx_shadowcreep` + `fx_f4_shadownova` |
| 雷击技能 | `fx_chainlightning` + `fx_redlightning` |
| BOSS 死亡 | `fx_blood_explosion` + `fx_disintegrate` |
| 怪物出生 | `fx_sandportal` + `fx_summonlegendary` |
| 治疗绿光 | `fx_heal` + `fx_f1_circlelife` |
| 增益 BUFF | `fx_buff` + `fx_attackplus` |
| 眩晕/控制 | `fx_distortion_hex_shield` + `fx_ringswirl` |

---

## 四、粒子系统 (145 文件)

位于 `particles/` — 每个 = `.plist` 配置 + 可选 `.png`

### 环境粒子：
| 类型 | 文件 | 用途 |
|------|------|------|
| 雪花 | `snow.plist` + PNG | 冰原场景 |
| 雨水 | `rain.plist` + PNG | 雨景 |
| 花瓣 | `petals_001-003.plist` | 森林场景 |
| 灰烬 | `ash.plist` | 火山场景 |
| 飞鸟 | `bird_001-006.plist` | 野外场景 |
| 云 | `cloud_001-007.plist` | 天空 |
| 气泡 | `bubble_constant.plist` | 水下/沼泽 |

### 战斗粒子：
| 类型 | 文件 | 用途 |
|------|------|------|
| 火焰爆炸 | `fireexplosion.plist` | 技能命中 |
| 溶解消散 | `unit_dissolve.plist` | 怪物死亡 |
| 传送光球 | `teleport_ball.plist` | 出怪传送门 |
| 力场护盾 | `force_field_*.plist` | 护盾效果 |
| 法术漩涡 | `manaswirl.plist` | 技能施放 |
| 选择指示 | `dotselectunit.plist` | 选中单位高亮 |
| 攻击有效 | `dotvalidattack.plist` | 可攻击提示 |

---

## 五、地板/格子 (72 文件)

位于 `tiles/`

| 类别 | 文件 | 用途 |
|------|------|------|
| **地板砖** | `tile_board.png` (@2x) | ✅ 已用 — 格子地板 |
| 网格线 | `tile_grid.png` (@2x) | 格子网格 |
| 悬停高亮 | `tile_hover.png` (@2x) | 悬停效果 |
| 选中发光 | `tile_glow.png` | 选中发光 |
| 大型砖 | `tile_large.png` (@2x) | 大型格子 |
| 攻击指示 | `tile_attack.png` | 攻击范围显示 |
| **出生点** | `tile_spawn.png` | ✅ 已用 — 传送门 |
| 法术指示 | `tile_spell.png` | 法术落点 |
| 目标指示 | `tile_target.png` | 目标标记 |
| 墙壁 | `tile_wall.png` | 障碍物 |
| 宝箱 | `item_treasurechest.png` | 宝箱 |

### 合并格子 (多格选中):
- `tile_merged_hover_0/01/0123/03/013` — 各种形状的合并高亮 (L型, T型, 直线)
- `tile_merged_large_*` — 大型版

### 路径指示:
- `tile_path_move_straight/corner/start/end` — 移动路径指示
- `tile_path_attack.png` — 攻击路径

---

## 六、音频

### 6.1 音效 SFX — 671 个 (.m4a)

| 类别 | 数量 | 文件名模式 |
|------|------|-----------|
| 单位攻击 | ~250 | `sfx_{faction}_{unit}_attack_swing/impact.m4a` |
| 单位受伤 | | `sfx_{faction}_{unit}_hit.m4a` |
| 单位死亡 | | `sfx_{faction}_{unit}_death.m4a` |
| 技能音效 | ~60 | `sfx_spell_{name}.m4a` |
| UI 音效 | ~28 | `sfx_ui_*.m4a` |
| 部署音效 | ~5 | `sfx_unit_deploy*.m4a` |
| 播报员 | 17 | `sfx_announcer_*.m4a` |
| 胜利 | 5 | `sfx_victory_*.m4a` |

### 6.2 音乐 BGM — 22 首 (.m4a)

| 曲目 | 适用场景 |
|------|----------|
| `mainmenu_v2c_looping.m4a` | 主菜单 |
| `music_playmode.m4a` | 战斗 |
| `music_collection.m4a` | 图鉴/卡牌收藏 |
| `music_battlemap01/02.m4a` | 战斗地图 |
| `music_battlemap_abyssian.m4a` | 深渊地图 |
| `music_battlemap_songhai.m4a` | 东方地图 |
| `music_battlemap_vanar.m4a` | 冰原地图 |
| `music_battlemap_vetruv.m4a` | 沙漠地图 |
| `music_battlemap_bluemonolith.m4a` | 蓝色石碑 |
| `music_battlemap_duskfall.m4a` | 黄昏 |
| `music_battlemap_firesofvictory.m4a` | 胜利之火 |
| `music_battlemap_morinkhur.m4a` | 莫林克 |
| `music_battlemap_risensun2.m4a` | 日出 |
| `music_challengemode.m4a` | 挑战模式 |
| `music_gauntlet.m4a` | 竞技场 |
| `music_tutorial.m4a` | 教学关 |
| `music_codex.m4a` | 图鉴 |

---

## 七、UI 素材 (307 文件)

位于 `ui/`

| 类别 | 数量 | 包含 |
|------|------|------|
| 按钮 | 70+ | 返回/确认/取消/回合结束/主次按钮 |
| 图标 | 30+ | 攻击/生命/法力/治疗/金币 |
| 框架面板 | 20+ | 模态框/任务框/底部栏/计时器 |
| 卡牌UI | 10+ | 卡牌背景/禁用/高亮/替换/沉默 |
| 通知 | 10+ | 挑战/回合/任务 |
| 鼠标指针 | 7 | 辅助/攻击/移动/选牌/禁用 |
| 目标环 | 4 | 敌方/友方 |
| 品牌 | 6 | Duelyst 标志/预加载 |
| 奖励 | 32 | 宝箱/金币/灵魂/赛季 (ui/rewards/) |
| 稀有度 | 10 | 普通/史诗/传说/Mythron |
| 头像 | 256 | 玩家头像 (profile_icons/) |

---

## 八、图标 (746 文件)

位于 `icons/` — 277 个单位图标 + 57 个神器图标 + 24 个法术图标

可用于：卡牌图标、技能图标、HUD 图标

---

## 九、其他可用素材

| 目录 | 内容 | 用途 |
|------|------|------|
| `crests/` (32) | 阵营徽章 | 关卡旗帜/阵营标识 |
| `runes/` (23) | 符文特效 | 技能符文/增益特效 |
| `ribbons/` (14) | 冠军绶带 | 胜利装饰 |
| `emotes/` (520) | 表情动画 | 社交/反馈 |
| `card_backgrounds/` (138) | 卡牌背景 | 卡牌UI |
| `fonts/` (31) | 游戏字体 | UI文字 |
| `modifiers/` (30) | 效果叠加层 | BUFF/DEBUFF图标 |
| `decals/` (16) | 印记/贴花 | 地面标记 |
| `prismatic/` (13) | 幻彩效果 | SSR/传说特效 |
| `noise.png` (2) | 噪点纹理 | 画面质感 |

---

## 十、素材总量统计

| 大类别 | 文件数 | 可用于塔防的 |
|--------|--------|-------------|
| 角色单位 | 1,392 | **693 个角色**可选 |
| 特效 FX | 418 | **200+ 组**战斗特效 |
| 粒子 | 145 | **50+ 种**环境/战斗粒子 |
| 场景地图 | 207 | **12 套**完整场景 |
| 地板格子 | 72 | 全套地板/指示/路径 |
| 音频 | 693 | **22 首 BGM + 671 个 SFX** |
| UI | 307 | 全套 UI 组件 |
| 图标 | 746 | 全套图标 |
| 其他 | 2,000+ | 头像/表情/宝箱/符文... |
| **总计** | **≈6,185** | |
