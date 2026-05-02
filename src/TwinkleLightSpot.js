import { MathUtils } from './core/MathUtils.js'
import { ObjectPool } from './core/ObjectPool.js'

/**
 * 闪烁光点特效 / Twinkle Light Spot
 * 固定闪烁、随机游走、光点群效果
 */
export class TwinkleLightSpot {
  /**
   * 构造函数
   * @param {PIXI.Application} app PixiJS应用实例
   * @param {Object} options 配置参数
   * @param {number} [options.x=0] 区域中心X坐标
   * @param {number} [options.y=0] 区域中心Y坐标
   * @param {number} [options.count=30] 光点数量
   * @param {number} [options.areaWidth=300] 分布区域宽度
   * @param {number} [options.areaHeight=300] 分布区域高度
   * @param {number} [options.minSize=2] 光点最小尺寸
   * @param {number} [options.maxSize=6] 光点最大尺寸
   * @param {Array<string>} [options.colors=['#ffffff', '#ffffcc', '#ffccff']] 光点颜色数组
   * @param {number} [options.twinkleSpeed=0.05] 闪烁速度，0~1，越大闪烁越快
   * @param {number} [options.glowStrength=2] 发光强度
   * @param {'fixed'|'wandering'|'gather'|'diffuse'} [options.mode='fixed'] 光点模式：fixed固定/wandering游走/gather聚集/diffuse扩散
   * @param {number} [options.moveSpeed=0.5] 游走/聚集/扩散速度
   * @param {number} [options.duration=0] 自动消失时长，0表示不自动消失
   * @param {number} [options.zIndex=10] 显示层级
   */
  constructor(app, options = {}) {
    this.app = app
    this.container = new PIXI.Container()
    this.container.x = options.x || 0
    this.container.y = options.y || 0
    this.container.zIndex = options.zIndex || 10

    this.options = {
      count: 30,
      areaWidth: 300,
      areaHeight: 300,
      minSize: 2,
      maxSize: 6,
      colors: ['#ffffff', '#ffffcc', '#ffccff'],
      twinkleSpeed: 0.05,
      glowStrength: 2,
      mode: 'fixed',
      moveSpeed: 0.5,
      duration: 0,
      ...options
    }

    // 光点对象池
    this.spotPool = new ObjectPool(
      () => new PIXI.Graphics(),
      (spot) => {
        spot.clear()
        spot.alpha = 1
        spot.scale.set(1)
        spot.vx = 0
        spot.vy = 0
        spot.twinklePhase = 0
        spot.baseSize = 0
        spot.targetX = 0
        spot.targetY = 0
      }
    )

    this.spots = []
    this.isPlaying = false
    this.startTime = 0
    this.gatherProgress = 0 // 聚集/扩散进度
    
    this.tickerBinding = this.update.bind(this)
  }

  /**
   * 创建单个光点
   * @returns {PIXI.Graphics} 光点对象
   */
  createSpot() {
    const spot = this.spotPool.get()
    
    // 随机颜色
    const color = this.options.colors[MathUtils.randomInt(0, this.options.colors.length - 1)]
    const hexColor = PIXI.utils.string2hex(color)
    
    // 随机基础尺寸
    const baseSize = MathUtils.random(this.options.minSize, this.options.maxSize)
    spot.baseSize = baseSize

    // 绘制光点
    spot.beginFill(hexColor)
    spot.drawCircle(0, 0, baseSize)
    spot.endFill()

    // 随机初始位置
    if (this.options.mode === 'fixed' || this.options.mode === 'wandering') {
      spot.x = MathUtils.random(-this.options.areaWidth/2, this.options.areaWidth/2)
      spot.y = MathUtils.random(-this.options.areaHeight/2, this.options.areaHeight/2)
    } else if (this.options.mode === 'gather') {
      // 聚集模式初始位置分散在区域外
      const angle = MathUtils.random(0, Math.PI * 2)
      const distance = Math.max(this.options.areaWidth, this.options.areaHeight)
      spot.x = Math.cos(angle) * distance
      spot.y = Math.sin(angle) * distance
      spot.targetX = MathUtils.random(-this.options.areaWidth/2, this.options.areaWidth/2)
      spot.targetY = MathUtils.random(-this.options.areaHeight/2, this.options.areaHeight/2)
    } else if (this.options.mode === 'diffuse') {
      // 扩散模式初始位置在中心
      spot.x = 0
      spot.y = 0
      const angle = MathUtils.random(0, Math.PI * 2)
      const speed = MathUtils.random(this.options.moveSpeed * 0.5, this.options.moveSpeed * 1.5)
      spot.vx = Math.cos(angle) * speed
      spot.vy = Math.sin(angle) * speed
    }

    // 随机闪烁相位
    spot.twinklePhase = MathUtils.random(0, Math.PI * 2)

    // 游走开时随机速度
    if (this.options.mode === 'wandering') {
      const angle = MathUtils.random(0, Math.PI * 2)
      const speed = MathUtils.random(this.options.moveSpeed * 0.3, this.options.moveSpeed)
      spot.vx = Math.cos(angle) * speed
      spot.vy = Math.sin(angle) * speed
    }

    return spot
  }

  /**
   * 初始化特效
   */
  init() {
    this.destroy()
    
    // 清空光点列表
    this.spots.forEach(s => this.spotPool.recycle(s))
    this.spots = []
    this.gatherProgress = 0

    // 创建新光点
    for (let i = 0; i < this.options.count; i++) {
      const spot = this.createSpot()
      this.spots.push(spot)
      this.container.addChild(spot)
    }

    // 添加发光滤镜
    if (PIXI.filters?.GlowFilter && this.options.glowStrength > 0) {
      this.container.filters = [new PIXI.filters.GlowFilter({
        distance: this.options.glowStrength,
        outerStrength: this.options.glowStrength,
        color: 0xffffff,
        quality: 0.3
      })]
    }

    this.app.stage.addChild(this.container)
  }

  /**
   * 播放特效
   */
  play() {
    if (this.isPlaying) return
    
    this.init()
    this.isPlaying = true
    this.startTime = Date.now()
    this.app.ticker.add(this.tickerBinding)
  }

  /**
   * 停止特效
   */
  stop() {
    if (!this.isPlaying) return
    
    this.isPlaying = false
    this.app.ticker.remove(this.tickerBinding)
  }

  /**
   * 销毁特效
   */
  destroy() {
    this.stop()
    
    // 回收所有光点
    this.spots.forEach(s => {
      if (s.parent) s.parent.removeChild(s)
      this.spotPool.recycle(s)
    })
    this.spots = []
    
    if (this.container.parent) {
      this.container.parent.removeChild(this.container)
    }
    this.container.destroy({ children: true })
    this.spotPool.clear()
  }

  /**
   * 帧更新函数
   */
  update(delta) {
    const now = Date.now()
    const elapsed = now - this.startTime

    // 自动销毁判断
    if (this.options.duration > 0 && elapsed >= this.options.duration) {
      this.container.alpha -= 0.02
      if (this.container.alpha <= 0) {
        this.destroy()
        return
      }
    }

    const time = now * 0.001

    // 更新每个光点
    this.spots.forEach(spot => {
      // 闪烁效果：sin函数控制透明度和缩放
      spot.twinklePhase += this.options.twinkleSpeed * delta
      const twinkleValue = (Math.sin(spot.twinklePhase) + 1) * 0.5 // 0~1
      spot.alpha = twinkleValue * 0.7 + 0.3 // 0.3~1
      spot.scale.set(0.8 + twinkleValue * 0.4) // 0.8~1.2倍缩放

      // 根据模式更新位置
      switch (this.options.mode) {
        case 'wandering':
          // 随机游走，碰到边界反弹
          spot.x += spot.vx * delta
          spot.y += spot.vy * delta
          
          const halfW = this.options.areaWidth / 2
          const halfH = this.options.areaHeight / 2
          
          if (spot.x < -halfW || spot.x > halfW) spot.vx *= -1
          if (spot.y < -halfH || spot.y > halfH) spot.vy *= -1
          break

        case 'gather':
          // 向目标点聚集
          this.gatherProgress = Math.min(1, this.gatherProgress + 0.005 * delta)
          spot.x = MathUtils.lerp(spot.x, spot.targetX, this.gatherProgress)
          spot.y = MathUtils.lerp(spot.y, spot.targetY, this.gatherProgress)
          break

        case 'diffuse':
          // 向外扩散
          spot.x += spot.vx * delta
          spot.y += spot.vy * delta
          break

        case 'fixed':
        default:
          // 固定位置，不移动
          break
      }
    })
  }
}

/**
 * 可配置参数说明:
 * 参数名               类型                      说明                                                                 效果影响
 * x                    number                    分布区域中心X坐标                                                    调整光点群整体位置
 * y                    number                    分布区域中心Y坐标                                                    调整光点群整体位置
 * count                number                    光点数量                                                             越多光点效果越密集
 * areaWidth            number                    分布区域宽度                                                         控制光点分布范围宽度
 * areaHeight           number                    分布区域高度                                                         控制光点分布范围高度
 * minSize              number                    光点最小尺寸                                                         控制光点大小范围
 * maxSize              number                    光点最大尺寸                                                         控制光点大小范围
 * colors               Array<string>            光点颜色数组，随机选取                                               自定义光点配色
 * twinkleSpeed         number                    闪烁速度，0~1                                                       值越大闪烁频率越高
 * glowStrength         number                    发光强度                                                             值越大发光效果越明显
 * mode                 string                    光点模式：fixed固定/wandering随机游走/gather聚集/diffuse扩散          控制光点运动模式
 * moveSpeed            number                    游走/聚集/扩散速度                                                   值越大光点移动越快
 * duration             number                    自动消失时长(毫秒)，0表示不自动消失                                    控制特效存在时间
 * zIndex               number                    显示层级                                                             调整显示优先级
 */
