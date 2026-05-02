import { MathUtils } from './core/MathUtils.js'

/**
 * 环形法阵特效 / Ring Magic Array
 * 纯代码实现，多层同心圆环旋转、脉动、流光效果
 */
export class RingMagicArray {
  /**
   * 构造函数
   * @param {PIXI.Application} app PixiJS应用实例
   * @param {Object} options 配置参数
   * @param {number} [options.x=0] 法阵中心X坐标
   * @param {number} [options.y=0] 法阵中心Y坐标
   * @param {number} [options.radius=150] 法阵最大半径
   * @param {number} [options.layers=3] 圆环层数
   * @param {number} [options.rotateSpeed=1.5] 基础旋转速度 (度/帧)
   * @param {number} [options.glowStrength=4] 发光强度
   * @param {Array<string>} [options.colors=['#00ffff', '#ff00ff', '#ffff00']] 每层颜色
   * @param {number} [options.alpha=0.8] 整体透明度
   * @param {number} [options.duration=3000] 自动消失时长，0表示不自动消失
   * @param {number} [options.zIndex=10] 显示层级
   */
  constructor(app, options = {}) {
    this.app = app
    this.container = new PIXI.Container()
    this.container.x = options.x || 0
    this.container.y = options.y || 0
    this.container.alpha = options.alpha || 0.8
    this.container.zIndex = options.zIndex || 10

    this.options = {
      radius: 150,
      layers: 3,
      rotateSpeed: 1.5,
      glowStrength: 4,
      colors: ['#00ffff', '#ff00ff', '#ffff00'],
      duration: 3000,
      ...options
    }

    this.rings = []
    this.isPlaying = false
    this.startTime = 0
    this.tickerBinding = this.update.bind(this)
  }

  /**
   * 初始化法阵
   */
  init() {
    // 清空旧内容
    this.destroy()

    // 创建多层圆环
    for (let i = 0; i < this.options.layers; i++) {
      const ring = new PIXI.Graphics()
      ring.anchor = 0.5
      ring.rotateDir = i % 2 === 0 ? 1 : -1 // 奇偶层反向旋转
      ring.pulseOffset = i * 0.3 // 脉动相位偏移
      ring.layerIndex = i

      this.rings.push(ring)
      this.container.addChild(ring)
    }

    // 添加发光滤镜
    if (PIXI.filters?.GlowFilter) {
      this.container.filters = [new PIXI.filters.GlowFilter({
        distance: this.options.glowStrength,
        outerStrength: this.options.glowStrength,
        innerStrength: 0,
        color: 0xffffff,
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
    
    this.rings.forEach(ring => ring.destroy())
    this.rings = []
    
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
      this.container.alpha -= 0.05
      if (this.container.alpha <= 0) {
        this.destroy()
        return
      }
    }

    const time = now * 0.001 // 时间系数

    // 更新每层圆环
    this.rings.forEach((ring, index) => {
      ring.clear()
      
      // 当前层半径
      const layerRadius = this.options.radius * (1 - index * 0.25)
      
      // 脉动效果：sin函数实现半径缩放
      const pulse = Math.sin(time * 2 + ring.pulseOffset) * 0.05 + 1
      const currentRadius = layerRadius * pulse

      // 绘制外层锯齿边
      const color = PIXI.utils.string2hex(this.options.colors[index % this.options.colors.length])
      ring.lineStyle(2, color, 0.9)
      
      // 绘制带锯齿的圆环
      const segments = 36
      for (let i = 0; i < segments; i++) {
        const angle1 = MathUtils.toRadian(i * (360 / segments))
        const angle2 = MathUtils.toRadian((i + 1) * (360 / segments))
        
        const r1 = i % 2 === 0 ? currentRadius : currentRadius - 5
        const r2 = (i + 1) % 2 === 0 ? currentRadius : currentRadius - 5
        
        const x1 = Math.cos(angle1) * r1
        const y1 = Math.sin(angle1) * r1
        const x2 = Math.cos(angle2) * r2
        const y2 = Math.sin(angle2) * r2
        
        ring.moveTo(x1, y1)
        ring.lineTo(x2, y2)
      }

      // 绘制内层实心圆环
      ring.lineStyle(0)
      ring.beginFill(color, 0.2)
      ring.drawCircle(0, 0, currentRadius - 6)
      ring.endFill()

      // 绘制内圈环形线条
      ring.lineStyle(1, color, 0.7)
      ring.drawCircle(0, 0, currentRadius * 0.7)
      ring.drawCircle(0, 0, currentRadius * 0.5)

      // 旋转动画
      ring.rotation += MathUtils.toRadian(this.options.rotateSpeed * ring.rotateDir)
    })
  }
}

/**
 * 可配置参数说明:
 * 参数名               类型          说明                                                                 效果影响
 * x                    number        法阵中心X坐标                                                         调整显示位置
 * y                    number        法阵中心Y坐标                                                         调整显示位置
 * radius               number        法阵最大半径                                                         越大法阵尺寸越大
 * layers               number        圆环层数                                                             越多法阵越复杂
 * rotateSpeed          number        基础旋转速度(度/帧)                                                  值越大旋转越快
 * glowStrength         number        发光强度                                                             值越大发光效果越明显
 * colors               Array<string> 每层颜色数组，按层循环使用                                           自定义法阵配色
 * alpha                number        整体透明度                                                           调整法阵可见度
 * duration             number        自动消失时长(毫秒)，0表示不自动消失                                    控制特效存在时间
 * zIndex               number        显示层级                                                             调整显示优先级
 */
