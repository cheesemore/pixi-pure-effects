import { MathUtils } from './core/MathUtils.js'

/**
 * 拖尾光效 / Trail Light Effect
 * 跟随目标移动，轨迹渐变消失，支持不规则运动
 */
export class TrailLightEffect {
  /**
   * 构造函数
   * @param {PIXI.Application} app PixiJS应用实例
   * @param {Object} options 配置参数
   * @param {PIXI.DisplayObject} [options.target=null] 跟随的目标对象，需包含x/y属性
   * @param {number} [options.trailLength=20] 拖尾长度，历史点数量
   * @param {number} [options.maxWidth=10] 拖尾头部最大宽度
   * @param {number} [options.minWidth=1] 拖尾尾部最小宽度
   * @param {string} [options.color='#00ffff'] 拖尾颜色
   * @param {number} [options.glowStrength=3] 发光强度
   * @param {number} [options.fadeSpeed=0.05] 轨迹消失速度，0~1，越大消失越快
   * @param {number} [options.smoothness=0.5] 轨迹平滑度，0~1，越大越平滑
   * @param {number} [options.duration=0] 自动停止时长，0表示一直跟随
   * @param {number} [options.zIndex=10] 显示层级
   */
  constructor(app, options = {}) {
    this.app = app
    this.container = new PIXI.Container()
    this.container.zIndex = options.zIndex || 10

    this.options = {
      target: null,
      trailLength: 20,
      maxWidth: 10,
      minWidth: 1,
      color: '#00ffff',
      glowStrength: 3,
      fadeSpeed: 0.05,
      smoothness: 0.5,
      duration: 0,
      ...options
    }

    this.graphics = new PIXI.Graphics()
    this.container.addChild(this.graphics)

    this.historyPoints = [] // 历史坐标点数组
    this.isPlaying = false
    this.startTime = 0
    this.lastPosition = null
    
    this.tickerBinding = this.update.bind(this)
  }

  /**
   * 初始化拖尾
   */
  init() {
    this.destroy()
    this.historyPoints = []
    this.lastPosition = null
    
    this.container.addChild(this.graphics)
    this.app.stage.addChild(this.container)

    // 添加发光滤镜
    if (PIXI.filters?.GlowFilter && this.options.glowStrength > 0) {
      this.container.filters = [new PIXI.filters.GlowFilter({
        distance: this.options.glowStrength,
        outerStrength: this.options.glowStrength,
        color: PIXI.utils.string2hex(this.options.color),
        quality: 0.5
      })]
    }
  }

  /**
   * 播放特效
   */
  play() {
    if (this.isPlaying) return
    if (!this.options.target) {
      console.warn('TrailLightEffect需要指定跟随目标target')
      return
    }
    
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
    
    this.graphics.clear()
    if (this.graphics.parent) {
      this.graphics.parent.removeChild(this.graphics)
    }
    
    if (this.container.parent) {
      this.container.parent.removeChild(this.container)
    }
    this.container.destroy({ children: true })
  }

  /**
   * 手动添加轨迹点（不需要自动跟随目标时使用）
   * @param {number} x X坐标
   * @param {number} y Y坐标
   */
  addPoint(x, y) {
    // 平滑处理：和上一个点做插值
    if (this.lastPosition && this.options.smoothness > 0) {
      const distance = MathUtils.distance(this.lastPosition.x, this.lastPosition.y, x, y)
      if (distance > 5) {
        const steps = Math.ceil(distance / 3)
        for (let i = 1; i < steps; i++) {
          const t = i / steps * this.options.smoothness
          const ix = MathUtils.lerp(this.lastPosition.x, x, t)
          const iy = MathUtils.lerp(this.lastPosition.y, y, t)
          this.historyPoints.unshift({ x: ix, y: iy, alpha: 1 })
        }
      }
    }

    // 添加新点
    this.historyPoints.unshift({ x, y, alpha: 1 })
    this.lastPosition = { x, y }

    // 限制历史点数量
    if (this.historyPoints.length > this.options.trailLength) {
      this.historyPoints.pop()
    }
  }

  /**
   * 帧更新函数
   */
  update() {
    const now = Date.now()
    const elapsed = now - this.startTime

    // 自动停止判断
    if (this.options.duration > 0 && elapsed >= this.options.duration) {
      // 停止添加新点，等待拖尾消失
      this.options.target = null
      
      // 所有点消失后销毁
      if (this.historyPoints.length === 0) {
        this.destroy()
        return
      }
    }

    // 自动跟随目标添加点
    if (this.options.target) {
      this.addPoint(this.options.target.x, this.options.target.y)
    }

    this.graphics.clear()

    // 点不足时不绘制
    if (this.historyPoints.length < 2) return

    // 更新点的透明度
    this.historyPoints.forEach((point, index) => {
      point.alpha = Math.max(0, point.alpha - this.options.fadeSpeed)
    })

    // 移除透明度为0的点
    this.historyPoints = this.historyPoints.filter(p => p.alpha > 0)
    if (this.historyPoints.length < 2) return

    // 绘制拖尾：三角形带实现宽度渐变
    const color = PIXI.utils.string2hex(this.options.color)
    
    for (let i = 0; i < this.historyPoints.length - 1; i++) {
      const p1 = this.historyPoints[i]
      const p2 = this.historyPoints[i + 1]
      
      // 计算垂直方向的偏移量（拖尾宽度）
      const dx = p2.x - p1.x
      const dy = p2.y - p1.y
      const len = Math.sqrt(dx * dx + dy * dy)
      
      if (len < 0.1) continue
      
      const nx = -dy / len // 法向量x
      const ny = dx / len  // 法向量y
      
      // 当前段的宽度：头部宽，尾部窄
      const progress = i / (this.historyPoints.length - 1)
      const width = MathUtils.lerp(this.options.maxWidth, this.options.minWidth, progress)
      
      // 四边形四个顶点
      const v1x = p1.x + nx * width / 2
      const v1y = p1.y + ny * width / 2
      const v2x = p1.x - nx * width / 2
      const v2y = p1.y - ny * width / 2
      const v3x = p2.x - nx * width / 2 * (1 - progress * 0.5)
      const v3y = p2.y - ny * width / 2 * (1 - progress * 0.5)
      const v4x = p2.x + nx * width / 2 * (1 - progress * 0.5)
      const v4y = p2.y + ny * width / 2 * (1 - progress * 0.5)
      
      // 透明度渐变
      const alpha = p1.alpha * (1 - progress)
      
      // 绘制四边形
      this.graphics.beginFill(color, alpha)
      this.graphics.moveTo(v1x, v1y)
      this.graphics.lineTo(v2x, v2y)
      this.graphics.lineTo(v3x, v3y)
      this.graphics.lineTo(v4x, v4y)
      this.graphics.lineTo(v1x, v1y)
      this.graphics.endFill()
    }
  }
}

/**
 * 可配置参数说明:
 * 参数名               类型                      说明                                                                 效果影响
 * target               PIXI.DisplayObject       跟随的目标对象，需包含x/y属性，为null时可手动调用addPoint添加轨迹点     拖尾跟随的目标
 * trailLength          number                    拖尾长度（历史点数量）                                               值越大拖尾越长
 * maxWidth             number                    拖尾头部最大宽度                                                     控制拖尾最粗处的宽度
 * minWidth             number                    拖尾尾部最小宽度                                                     控制拖尾最细处的宽度
 * color                string                    拖尾颜色                                                             自定义拖尾配色
 * glowStrength         number                    发光强度                                                             值越大发光效果越明显
 * fadeSpeed            number                    轨迹消失速度，0~1                                                   值越大拖尾消失越快
 * smoothness           number                    轨迹平滑度，0~1                                                     值越大拖尾越平滑，拐点越柔和
 * duration             number                    自动停止时长(毫秒)，0表示一直跟随目标                                 控制自动停止时间，停止后拖尾会逐渐消失
 * zIndex               number                    显示层级                                                             调整显示优先级
 */
