# 🎮 Pixi Pure Effects - 纯代码PixiJS游戏特效库

零外部素材，所有特效均通过PixiJS原生API、数学公式绘制，无需任何图片、音频、纹理资源，完美适配微信小游戏等无DOM环境。

## ✨ 核心特性
- 🚫 **零外部依赖**：100%纯代码实现，无需任何图片、音频、精灵图等素材
- ⚡ **高性能**：对象池复用、ParticleContainer粒子优化、避免频繁创建销毁
- 📱 **微信小游戏适配**：去除DOM依赖，兼容微信小游戏PixiJS运行环境
- 🧩 **模块化设计**：每个特效为独立类，可按需引入，支持Tree Shaking
- ⚙️ **高度可配置**：所有特效支持自定义尺寸、颜色、速度、生命周期等参数
- 🎨 **内置滤镜效果**：支持发光、模糊等滤镜，提升视觉表现
- 🧹 **自动销毁机制**：特效生命周期结束后自动回收资源，避免内存泄漏

## 🎯 包含特效
| 特效名称 | 中文名称 | 功能描述 |
|---------|---------|---------|
| `RingMagicArray` | 环形法阵 | 多层同心圆环旋转、脉动、流光效果，支持展开/收缩动画 |
| `LineStreamer` | 线条流光 | 直线/曲线/环形流光拖拽效果，支持单向/双向流动，渐变拖尾 |
| `ExplosionParticle` | 爆炸粒子 | 高性能粒子爆炸效果，圆形/方形/菱形粒子，重力效果，对象池复用 |
| `TrailLightEffect` | 拖尾光效 | 跟随目标移动的轨迹光效，宽度/透明度渐变，支持不规则运动 |
| `ShockwaveEffect` | 冲击波特效 | 圆环扩散效果，透明度衰减，模糊滤镜，支持多段依次发射 |
| `TwinkleLightSpot` | 闪烁光点 | 光点闪烁效果，支持固定位置、随机游走、聚集、扩散多种模式 |
| `ArcLightningEffect` | 电弧闪电 | 不规则折线闪电效果，动态闪烁，多层发光，支持单点/散射模式 |

## 🚀 快速开始

### 1. 环境依赖
- PixiJS >= 8.0.0
- 可选：@pixi/filter-glow、@pixi/filter-blur（用于发光、模糊效果，不引入则无滤镜效果，不影响基础功能）

### 2. 安装使用
```javascript
// 方式1：ES Module 导入
import { RingMagicArray, ExplosionParticle } from './pixi-pure-effects/index.js'

// 方式2：Script标签引入（需先引入PixiJS）
// <script src="./pixi-pure-effects/index.js" type="module"></script>

// 创建特效示例
const app = new PIXI.Application({ view: document.getElementById('canvas') })

// 创建环形法阵
const ring = new RingMagicArray(app, {
  x: 400,
  y: 300,
  radius: 150,
  colors: ['#00ffff', '#ff00ff', '#ffff00'],
  duration: 5000
})

// 播放特效
ring.play()

// 停止/销毁特效
// ring.stop()
// ring.destroy()
```

## 📖 通用API
所有特效类都包含以下核心方法：
| 方法 | 说明 |
|------|------|
| `constructor(app, options)` | 构造函数，传入PixiJS实例和配置参数 |
| `init()` | 初始化特效，一般不需要手动调用，play时会自动调用 |
| `play()` | 播放特效 |
| `stop()` | 停止特效，保留当前状态 |
| `destroy()` | 销毁特效，清理所有资源，从舞台移除 |

## 🎛️ 特效参数说明

### 1. 环形法阵 RingMagicArray
| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `x` | number | 0 | 中心X坐标 |
| `y` | number | 0 | 中心Y坐标 |
| `radius` | number | 150 | 最大半径 |
| `layers` | number | 3 | 圆环层数 |
| `rotateSpeed` | number | 1.5 | 旋转速度(度/帧) |
| `glowStrength` | number | 4 | 发光强度 |
| `colors` | Array<string> | ['#00ffff', '#ff00ff', '#ffff00'] | 每层颜色 |
| `alpha` | number | 0.8 | 整体透明度 |
| `duration` | number | 3000 | 自动消失时长(ms)，0表示不自动消失 |
| `zIndex` | number | 10 | 显示层级 |

### 2. 线条流光 LineStreamer
| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `points` | Array<{x,y}> | 必填 | 路径点数组，至少2个点 |
| `lineWidth` | number | 4 | 线条宽度 |
| `color` | string | '#ff0000' | 基础线条颜色 |
| `flowColor` | string | '#ffff00' | 流光高亮颜色 |
| `speed` | number | 0.03 | 流动速度(0~1) |
| `flowLength` | number | 0.3 | 流光长度占比(0~1) |
| `direction` | string | 'forward' | 流动方向：forward/backward/bidirectional |
| `glowStrength` | number | 3 | 发光强度 |
| `curve` | boolean | false | 是否使用贝塞尔曲线平滑路径 |
| `duration` | number | 0 | 自动消失时长(ms)，0表示不自动消失 |
| `zIndex` | number | 10 | 显示层级 |

### 3. 爆炸粒子 ExplosionParticle
| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `x` | number | 0 | 爆炸中心X |
| `y` | number | 0 | 爆炸中心Y |
| `count` | number | 50 | 粒子数量 |
| `minSize` | number | 3 | 粒子最小尺寸 |
| `maxSize` | number | 8 | 粒子最大尺寸 |
| `minSpeed` | number | 2 | 最小扩散速度 |
| `maxSpeed` | number | 6 | 最大扩散速度 |
| `gravity` | number | 0.2 | 重力加速度，0表示无重力 |
| `lifetime` | number | 1500 | 粒子生命周期(ms) |
| `colors` | Array<string> | ['#ffcc00', '#ff6600', '#ff0000'] | 粒子颜色 |
| `shape` | string | 'circle' | 粒子形状：circle/square/diamond |
| `glowStrength` | number | 2 | 发光强度 |
| `explosionRadius` | number | 200 | 最大扩散半径 |
| `zIndex` | number | 10 | 显示层级 |

### 4. 拖尾光效 TrailLightEffect
| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `target` | PIXI.DisplayObject | null | 跟随目标对象，需包含x/y属性，为null时可手动调用addPoint添加点 |
| `trailLength` | number | 20 | 拖尾长度（历史点数量） |
| `maxWidth` | number | 10 | 头部最大宽度 |
| `minWidth` | number | 1 | 尾部最小宽度 |
| `color` | string | '#00ffff' | 拖尾颜色 |
| `glowStrength` | number | 3 | 发光强度 |
| `fadeSpeed` | number | 0.05 | 消失速度(0~1) |
| `smoothness` | number | 0.5 | 轨迹平滑度(0~1) |
| `duration` | number | 0 | 自动停止时长(ms)，0表示一直跟随 |
| `zIndex` | number | 10 | 显示层级 |

### 5. 冲击波 ShockwaveEffect
| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `x` | number | 0 | 中心X |
| `y` | number | 0 | 中心Y |
| `maxRadius` | number | 200 | 最大扩散半径 |
| `waveCount` | number | 3 | 冲击波数量 |
| `lineWidth` | number | 4 | 线条宽度 |
| `color` | string | '#ffffff' | 冲击波颜色 |
| `expandSpeed` | number | 5 | 扩散速度(像素/帧) |
| `emitInterval` | number | 300 | 多段发射间隔(ms) |
| `blurStrength` | number | 4 | 模糊强度 |
| `alpha` | number | 0.8 | 初始透明度 |
| `duration` | number | 1500 | 单段生命周期(ms) |
| `zIndex` | number | 10 | 显示层级 |

### 6. 闪烁光点 TwinkleLightSpot
| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `x` | number | 0 | 区域中心X |
| `y` | number | 0 | 区域中心Y |
| `count` | number | 30 | 光点数量 |
| `areaWidth` | number | 300 | 分布区域宽度 |
| `areaHeight` | number | 300 | 分布区域高度 |
| `minSize` | number | 2 | 光点最小尺寸 |
| `maxSize` | number | 6 | 光点最大尺寸 |
| `colors` | Array<string> | ['#ffffff', '#ffffcc', '#ffccff'] | 光点颜色 |
| `twinkleSpeed` | number | 0.05 | 闪烁速度(0~1) |
| `glowStrength` | number | 2 | 发光强度 |
| `mode` | string | 'fixed' | 模式：fixed固定/wandering游走/gather聚集/diffuse扩散 |
| `moveSpeed` | number | 0.5 | 移动速度 |
| `duration` | number | 0 | 自动消失时长(ms)，0表示不自动消失 |
| `zIndex` | number | 10 | 显示层级 |

### 7. 电弧闪电 ArcLightningEffect
| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `startX` | number | 0 | 起点X |
| `startY` | number | 0 | 起点Y |
| `endX` | number | 300 | 终点X(bolt模式) |
| `endY` | number | 0 | 终点Y(bolt模式) |
| `segments` | number | 10 | 分段数量 |
| `maxOffset` | number | 20 | 最大偏移量，越大越扭曲 |
| `thickness` | number | 3 | 线条粗细 |
| `color` | string | '#00ffff' | 主色 |
| `glowColor` | string | '#ffffff' | 发光颜色 |
| `glowStrength` | number | 5 | 发光强度 |
| `flickerFrequency` | number | 0.3 | 闪烁频率(0~1) |
| `arcBias` | number | 0 | 电弧偏向：-1偏上，0居中，1偏下 |
| `mode` | string | 'bolt' | 模式：bolt单点/spread散射 |
| `spreadCount` | number | 5 | 散射模式下闪电数量 |
| `duration` | number | 0 | 自动消失时长(ms)，0表示持续存在 |
| `zIndex` | number | 10 | 显示层级 |

## 📱 微信小游戏适配说明
1. 无需修改代码，直接将特效库放入项目即可使用
2. 微信小游戏环境已支持PixiJS和滤镜，无需额外适配
3. 特效库无任何DOM操作，完全使用PixiJS原生API，兼容小游戏环境

## 🔧 性能优化建议
1. 频繁使用的特效（如技能特效）建议预先创建对象池，复用实例，避免频繁创建销毁
2. 粒子类特效建议适当控制粒子数量，避免性能损耗
3. 不需要的特效及时调用destroy方法，释放资源
4. 大量特效同时播放时，可适当降低发光滤镜强度，提升性能

## 📦 项目结构
```
pixi-pure-effects/
├── src/
│   ├── core/                # 核心工具
│   │   ├── MathUtils.js     # 数学工具
│   │   └── ObjectPool.js    # 对象池
│   ├── RingMagicArray.js    # 环形法阵
│   ├── LineStreamer.js      # 线条流光
│   ├── ExplosionParticle.js # 爆炸粒子
│   ├── TrailLightEffect.js  # 拖尾光效
│   ├── ShockwaveEffect.js   # 冲击波
│   ├── TwinkleLightSpot.js  # 闪烁光点
│   └── ArcLightningEffect.js# 电弧闪电
├── index.js                 # 统一导出
├── demo.html                # 演示页面
├── README.md                # 文档
└── package.json             # 项目配置
```

## 📄 开源协议
MIT License，可自由商用，无需授权。
