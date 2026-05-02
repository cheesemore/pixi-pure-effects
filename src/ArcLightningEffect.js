import { MathUtils } from './core/MathUtils.js'

/**
 * 电弧闪电特效 / Arc Lightning Effect
 * 不规则折线、动态闪烁、多层叠加发光
 */
export class ArcLightningEffect {
  /**
   * 构造函数
   * @param {PIXI.Application} app PixiJS应用实例
   * @param {Object} options 配置参数
   * @param {number} [options.startX=0] 闪电起点X坐标
   * @param {number} [options.startY=0] 闪电起点Y坐标
   * @param {number} [options.endX=300] 闪电终点X坐标
   * @param {number} [options.endY=0] 闪电终点Y坐标
   * @param {number} [options.segments=10] 闪电分段数量
   * @param {number} [options.maxOffset=20] 最大偏移量，值越大闪电越扭曲
   * @param {number} [options.thickness=3] 闪电线条粗细
   * @param {string} [options.color='#00ffff'] 闪电主色
   * @param {string} [options.glowColor='#ffffff'] 发光颜色
   * @param {number} [options.glowStrength=5] 发光强度
   * @param {number} [options.flickerFrequency=0.3] 闪烁频率，0~1，越大闪烁越快
   * @param {number} [options.arcBias=0] 电弧偏向值，-1偏上，0居中，1偏下
   * @param {'bolt'|'spread'} [options.mode='bolt'] 模式：bolt单点闪电/spread范围散射
   * @param {number} [options.spreadCount=5] 散射模式下的闪电数量
   * @param {number} [options.duration=0] 自动消失时长，0表示持续存在
   * @param {number} [options.zIndex=10] 显示层级
   */
  constructor(app, options = {}) {
    this.app = app
    this.container = new PIXI.Container()
    this.container.zIndex = options.zIndex || 10

    this.options = {
      startX: 0,
      startY: 0,
      endX: 300,
      endY: 0,
      segments: 10,
      maxOffset: 20,
      thickness: 3,
      color: '#00ffff',
      glowColor: '#ffffff',
      glowStrength: 5,
      flickerFrequency: 0.3,
      arcBias: 0,
      mode: 'bolt',
      spreadCount: 5,
      duration: 0,
      ...options
    }

    this.graphics = new PIXI.Graphics()
    this.glowGraphics = new PIXI.Graphics() // 外层发光层
    this.container.addChild(this.glowGraphics)
    this.container.addChild(this.graphics)

    this.isPlaying = false
    this.startTime = 0
    this.lastFlickerTime = 0
    this.currentSeed = Math.random() * 1000 // 随机种子，每次闪烁形状不同
    
    this.tickerBinding = this.update.bind(this)
  }

  /**
   * 生成闪电路径点
   * @param {number} startX 起点X
   * @param {number} startY 起点Y
   * @param {number} endX 终点X
   * @param {number} endY 终点Y
   * @returns {Array<{x: number, y: number}>} 路径点数组
   */
  generateLightningPoints(startX, startY, endX, endY) {
    const points = []
    points.push({ x: startX, y: startY })

    // 计算闪电方向和长度
    const dx = endX - startX
    const dy = endY - startY
    const length = Math.sqrt(dx * dx + dy * dy)
    const angle = Math.atan2(dy, dx)

    // 垂直方向单位向量（用于计算偏移）
    const perpX = -Math.sin(angle)
    const perpY = Math.cos(angle)

    // 生成中间段点
    for (let i = 1; i < this.options.segments; i++) {
      const progress = i / this.options.segments
      
      // 基础位置
      let x = startX + dx * progress
      let y = startY + dy * progress

      // 电弧偏向：中间点偏移形成弧线
      const arcOffset = Math.sin(progress * Math.PI) * this.options.arcBias * this.options.maxOffset * 2
      y += perpY * arcOffset
      x += perpX * arcOffset

      // 随机偏移
      const offset = MathUtils.random(-this.options.maxOffset, this.options.maxOffset) * (1 - Math.abs(progress - 0.5) * 2) // 中间偏移大，两端偏移小
      x += perpX * offset
      y += perpY * offset

      points.push({ x, y })
    }

    points.push({ x: endX, y: endY })
    return points
  }

  /**
   * 绘制单条闪电
   * @param {number} startX 起点X
   * @param {number} startY 起点Y
   * @param {number} endX 终点X
   * @param {number} endY 终点Y
   * @param {number} alpha 透明度
   */
  drawLightning(startX, startY, endX, endY, alpha = 1) {
    const points = this.generateLightningPoints(startX, startY, endX, endY)
    const color = PIXI.utils.string2hex(this.options.color)
    const glowColor = PIXI.utils.string2hex(this.options.glowColor)

    // 绘制外层发光（更粗，透明度低）
    this.glowGraphics.lineStyle(this.options.thickness * 3, glowColor, alpha * 0.3)
    this.glowGraphics.moveTo(points[0].x, points[0].y)
    for (let i = 1; i < points.length; i++) {
      this.glowGraphics.lineTo(points[i].x, points[i].y)
    }

    // 绘制中间发光层
    this.glowGraphics.lineStyle(this.options.thickness * 1.5, color, alpha * 0.5)
    this.glowGraphics.moveTo(points[0].x, points[0].y)
    for (let i = 1; i < points.length; i++) {
      this.glowGraphics.lineTo(points[i].x, points[i].y)
    }

    // 绘制核心亮线
    this.graphics.lineStyle(this.options.thickness, color, alpha)
    this.graphics.moveTo(points[0].x, points[0].y)
    for (let i = 1; i < points.length; i++) {
      this.graphics.lineTo(points[i].x, points[i].y)
    }

    // 绘制分支（仅主闪电）
    if (this.options.mode === 'bolt' && Math.random() > 0.5) {
      const branchCount = MathUtils.randomInt(1, 3)
      for (let b = 0; b < branchCount; b++) {
        const branchPointIndex = MathUtils.randomInt(Math.floor(this.options.segments * 0.3), Math.floor(this.options.segments * 0.8))
        const branchPoint = points[branchPointIndex]
        
        // 分支终点：主路径方向偏移
        const branchProgress = branchPointIndex / this.options.segments
        const branchLength = length * 0.3 * MathUtils.random(0.3, 0.7)
        const branchAngle = angle + MathUtils.random(-Math.PI / 3, Math.PI / 3)
        const branchEndX = branchPoint.x + Math.cos(branchAngle) * branchLength
        const branchEndY = branchPoint.y + Math.sin(branchAngle) * branchLength
        
        const branchPoints = this.generateLightningPoints(branchPoint.x, branchPoint.y, branchEndX, branchEndY)
        
        // 绘制分支
        this.graphics.lineStyle(this.options.thickness * 0.6, color, alpha * 0.7)
        this.graphics.moveTo(branchPoints[0].x, branchPoints[0].y)
        for (let i = 1; i < branchPoints.length; i++) {
          this.graphics.lineTo(branchPoints[i].x, branchPoints[i].y)
        }
      }
    }
  }

  /**
   * 初始化特效
   */
  init() {
    this.destroy()
    
    this.container.addChild(this.glowGraphics)
    this.container.addChild(this.graphics)

    // 添加发光滤镜
    if (PIXI.filters?.GlowFilter && this.options.glowStrength > 0) {
      this.container.filters = [new PIXI.filters.GlowFilter({
        distance: this.options.glowStrength,
        outerStrength: this.options.glowStrength * 0.8,
        innerStrength: 0,
        color: PIXI.utils.string2hex(this.options.glowColor),
        quality: 0.5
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
    this.lastFlickerTime = Date.now()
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
    
    this.graphics.clear()
    this.glowGraphics.clear()
    
    if (this.graphics.parent) this.graphics.parent.removeChild(this.graphics)
    if (this.glowGraphics.parent) this.glowGraphics.parent.removeChild(this.glowGraphics)
    
    if (this.container.parent) {
      this.container.parent.removeChild(this.container)
    }
    this.container.destroy({ children: true })
  }

  /**
   * 帧更新函数
   */
  update() {
    const now = Date.now()
    const elapsed = now - this.startTime

    // 自动销毁判断
    if (this.options.duration > 0 && elapsed >= this.options.duration) {
      this.container.alpha -= 0.1
      if (this.container.alpha <= 0) {
        this.destroy()
        return
      }
    }

    // 闪烁更新：到时间重新生成闪电形状
    if (now - this.lastFlickerTime >= 1000 * (1 - this.options.flickerFrequency)) {
      this.currentSeed = Math.random() * 1000
      this.lastFlickerTime = now
      
      // 随机闪烁透明度
      this.container.alpha = MathUtils.random(0.7, 1)

      // 清空重绘
      this.graphics.clear()
      this.glowGraphics.clear()

      if (this.options.mode === 'bolt') {
        // 单点闪电模式
        this.drawLightning(this.options.startX, this.options.startY, this.options.endX, this.options.endY)
      } else if (this.options.mode === 'spread') {
        // 范围散射模式：从起点向多个方向发射
        const centerX = this.options.startX
        const centerY = this.options.startY
        const radius = MathUtils.distance(this.options.startX, this.options.startY, this.options.endX, this.options.endY)
        
        for (let i = 0; i < this.options.spreadCount; i++) {
          const angle = MathUtils.random(0, Math.PI * 2)
          const endX = centerX + Math.cos(angle) * radius * MathUtils.random(0.7, 1.3)
          const endY = centerY + Math.sin(angle) * radius * MathUtils.random(0.7, 1.3)
          this.drawLightning(centerX, centerY, endX, endY, MathUtils.random(0.4, 1))
        }
      }
    }
  }
}

/**
 * 可配置参数说明:
 * 参数名               类型                      说明                                                                 效果影响
 * startX               number                    闪电起点X坐标                                                        闪电发射位置
 * startY               number                    闪电起点Y坐标                                                        闪电发射位置
 * endX                 number                    闪电终点X坐标（bolt模式有效）                                         闪电命中位置
 * endY                 number                    闪电终点Y坐标（bolt模式有效）                                         闪电命中位置
 * segments             number                    闪电分段数量                                                         值越大闪电细节越丰富，越扭曲
 * maxOffset            number                    最大偏移量                                                           值越大闪电扭曲程度越高
 * thickness            number                    闪电线条粗细                                                         值越大闪电越粗
 * color                string                    闪电主色                                                             自定义闪电核心颜色
 * glowColor            string                    发光颜色                                                             自定义闪电外发光颜色
 * glowStrength         number                    发光强度                                                             值越大发光效果越明显
 * flickerFrequency     number                    闪烁频率，0~1                                                       值越大闪电闪烁越快，形状变化越频繁
 * arcBias              number                    电弧偏向值，-1偏上，0居中，1偏下                                       控制闪电整体弧度方向
 * mode                 string                    模式：bolt单点闪电/spread范围散射                                      控制闪电发射模式
 * spreadCount          number                    散射模式下的闪电数量                                                 散射模式下值越大闪电越多
 * duration             number                    自动消失时长(毫秒)，0表示持续存在                                      控制特效存在时间
 * zIndex               number                    显示层级                                                             调整显示优先级
 */
