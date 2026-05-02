import { MathUtils } from './core/MathUtils.js'

/**
 * 线条流光特效 / Line Streamer
 * 纯代码实现流光拖拽、渐变消失、贝塞尔曲线支持
 */
export class LineStreamer {
  /**
   * 构造函数
   * @param {PIXI.Application} app PixiJS应用实例
   * @param {Object} options 配置参数
   * @param {Array<{x: number, y: number}>} options.points 线条路径点数组，至少2个点
   * @param {number} [options.lineWidth=4] 线条宽度
   * @param {string} [options.color='#ff0000'] 线条主色
   * @param {string} [options.flowColor='#ffff00'] 流光颜色
   * @param {number} [options.speed=0.03] 流光流动速度，0~1，越大越快
   * @param {number} [options.flowLength=0.3] 流光长度占比，0~1
   * @param {'forward'|'backward'|'bidirectional'} [options.direction='forward'] 流动方向
   * @param {number} [options.glowStrength=3] 发光强度
   * @param {boolean} [options.curve=false] 是否使用贝塞尔曲线平滑路径
   * @param {number} [options.duration=0] 自动消失时长，0表示不自动消失
   * @param {number} [options.zIndex=10] 显示层级
   */
  constructor(app, options = {}) {
    this.app = app
    this.container = new PIXI.Container()
    this.container.zIndex = options.zIndex || 10

    if (!options.points || options.points.length < 2) {
      throw new Error('LineStreamer需要至少2个路径点')
    }

    this.options = {
      lineWidth: 4,
      color: '#ff0000',
      flowColor: '#ffff00',
      speed: 0.03,
      flowLength: 0.3,
      direction: 'forward',
      glowStrength: 3,
      curve: false,
      duration: 0,
      ...options
    }

    this.graphics = new PIXI.Graphics()
    this.container.addChild(this.graphics)

    this.progress = 0 // 流光当前进度 0~1
    this.isPlaying = false
    this.startTime = 0
    this.pathPoints = this.options.points
    this.totalLength = this.calculatePathLength()
    
    this.tickerBinding = this.update.bind(this)
  }

  /**
   * 计算路径总长度
   * @returns {number} 总长度
   */
  calculatePathLength() {
    let length = 0
    for (let i = 0; i < this.pathPoints.length - 1; i++) {
      const p1 = this.pathPoints[i]
      const p2 = this.pathPoints[i + 1]
      length += MathUtils.distance(p1.x, p1.y, p2.x, p2.y)
    }
    return length
  }

  /**
   * 获取路径上指定进度的坐标
   * @param {number} progress 进度 0~1
   * @returns {{x: number, y: number}} 坐标点
   */
  getPointAtProgress(progress) {
    if (progress <= 0) return { ...this.pathPoints[0] }
    if (progress >= 1) return { ...this.pathPoints[this.pathPoints.length - 1] }

    const targetLength = this.totalLength * progress
    let currentLength = 0

    for (let i = 0; i < this.pathPoints.length - 1; i++) {
      const p1 = this.pathPoints[i]
      const p2 = this.pathPoints[i + 1]
      const segLength = MathUtils.distance(p1.x, p1.y, p2.x, p2.y)

      if (currentLength + segLength >= targetLength) {
        const segProgress = (targetLength - currentLength) / segLength
        if (this.options.curve && i > 0 && i < this.pathPoints.length - 2) {
          // 贝塞尔曲线平滑
          const p0 = this.pathPoints[i - 1]
          const p3 = this.pathPoints[i + 2]
          const cp1x = p1.x + (p2.x - p0.x) * 0.2
          const cp1y = p1.y + (p2.y - p0.y) * 0.2
          const cp2x = p2.x - (p3.x - p1.x) * 0.2
          const cp2y = p2.y - (p3.y - p1.y) * 0.2
          
          return {
            x: MathUtils.bezier2(p1.x, cp1x, cp2x, p2.x, segProgress),
            y: MathUtils.bezier2(p1.y, cp1y, cp2y, p2.y, segProgress)
          }
        } else {
          // 线性插值
          return {
            x: MathUtils.lerp(p1.x, p2.x, segProgress),
            y: MathUtils.lerp(p1.y, p2.y, segProgress)
          }
        }
      }
      currentLength += segLength
    }
    return { ...this.pathPoints[this.pathPoints.length - 1] }
  }

  /**
   * 初始化流光
   */
  init() {
    this.destroy()
    this.container.addChild(this.graphics)
    this.app.stage.addChild(this.container)

    // 添加发光滤镜
    if (PIXI.filters?.GlowFilter) {
      this.container.filters = [new PIXI.filters.GlowFilter({
        distance: this.options.glowStrength,
        outerStrength: this.options.glowStrength,
        color: PIXI.utils.string2hex(this.options.color),
        quality: 0.6
      })]
    }
  }

  /**
   * 播放特效
   */
  play() {
    if (this.isPlaying) return
    
    this.init()
    this.progress = 0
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

    // 更新进度
    if (this.options.direction === 'forward') {
      this.progress += this.options.speed
      if (this.progress > 1 + this.options.flowLength) {
        this.progress = 0
      }
    } else if (this.options.direction === 'backward') {
      this.progress -= this.options.speed
      if (this.progress < -this.options.flowLength) {
        this.progress = 1
      }
    } else { // bidirectional
      // 双向流动逻辑
      this.progress += this.options.speed
      if (this.progress > 2) this.progress = 0
    }

    this.graphics.clear()

    // 绘制基础底色线条
    this.graphics.lineStyle(this.options.lineWidth, PIXI.utils.string2hex(this.options.color), 0.3)
    this.drawPath()

    // 绘制流光
    const flowStart = Math.max(0, this.progress - this.options.flowLength)
    const flowEnd = Math.min(1, this.progress)
    
    if (flowEnd > flowStart) {
      // 渐变流光
      const segments = 20
      for (let i = 0; i < segments; i++) {
        const segProgress = flowStart + (flowEnd - flowStart) * (i / segments)
        const nextSegProgress = flowStart + (flowEnd - flowStart) * ((i + 1) / segments)
        const alpha = 1 - Math.abs((i / segments) - 0.5) * 2 // 中间亮两边暗
        
        const p1 = this.getPointAtProgress(segProgress)
        const p2 = this.getPointAtProgress(nextSegProgress)
        
        this.graphics.lineStyle(this.options.lineWidth, PIXI.utils.string2hex(this.options.flowColor), alpha)
        this.graphics.moveTo(p1.x, p1.y)
        this.graphics.lineTo(p2.x, p2.y)
      }
    }

    // 双向流动额外绘制反向流光
    if (this.options.direction === 'bidirectional') {
      const reverseProgress = 1 - this.progress
      const reverseFlowStart = Math.max(0, reverseProgress - this.options.flowLength)
      const reverseFlowEnd = Math.min(1, reverseProgress)
      
      if (reverseFlowEnd > reverseFlowStart) {
        const segments = 20
        for (let i = 0; i < segments; i++) {
          const segProgress = reverseFlowStart + (reverseFlowEnd - reverseFlowStart) * (i / segments)
          const nextSegProgress = reverseFlowStart + (reverseFlowEnd - reverseFlowStart) * ((i + 1) / segments)
          const alpha = 1 - Math.abs((i / segments) - 0.5) * 2
          
          const p1 = this.getPointAtProgress(segProgress)
          const p2 = this.getPointAtProgress(nextSegProgress)
          
          this.graphics.lineStyle(this.options.lineWidth, PIXI.utils.string2hex(this.options.flowColor), alpha)
          this.graphics.moveTo(p1.x, p1.y)
          this.graphics.lineTo(p2.x, p2.y)
        }
      }
    }
  }

  /**
   * 绘制完整路径
   */
  drawPath() {
    this.graphics.moveTo(this.pathPoints[0].x, this.pathPoints[0].y)
    for (let i = 1; i < this.pathPoints.length; i++) {
      this.graphics.lineTo(this.pathPoints[i].x, this.pathPoints[i].y)
    }
  }
}

/**
 * 可配置参数说明:
 * 参数名               类型                      说明                                                                 效果影响
 * points               Array<{x, y}>            线条路径点数组，至少2个点                                             定义流光的运动路径
 * lineWidth            number                    线条宽度                                                             越大线条越粗
 * color                string                    线条基础色                                                           基础路径的颜色
 * flowColor            string                    流光高亮色                                                           流动部分的颜色
 * speed                number                    流光流动速度，0~1                                                     值越大流动越快
 * flowLength           number                    流光长度占比，0~1                                                     值越大流光越长
 * direction            string                    流动方向：forward正向/backward反向/bidirectional双向                  控制流动方向和模式
 * glowStrength         number                    发光强度                                                             值越大发光效果越明显
 * curve                boolean                   是否使用贝塞尔曲线平滑路径                                             开启后路径更平滑
 * duration             number                    自动消失时长(毫秒)，0表示不自动消失                                    控制特效存在时间
 * zIndex               number                    显示层级                                                             调整显示优先级
 */
