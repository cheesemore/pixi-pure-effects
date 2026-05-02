import { MathUtils } from './core/MathUtils.js'

/**
 * 冲击波特效 / Shockwave Effect
 * 圆环扩散、透明度衰减、模糊效果
 */
export class ShockwaveEffect {
  /**
   * 构造函数
   * @param {PIXI.Application} app PixiJS应用实例
   * @param {Object} options 配置参数
   * @param {number} [options.x=0] 冲击波中心X坐标
   * @param {number} [options.y=0] 冲击波中心Y坐标
   * @param {number} [options.maxRadius=200] 最大扩散半径
   * @param {number} [options.waveCount=3] 冲击波数量，多段依次发射
   * @param {number} [options.lineWidth=4] 冲击波线条宽度
   * @param {string} [options.color='#ffffff'] 冲击波颜色
   * @param {number} [options.expandSpeed=5] 扩散速度（像素/帧）
   * @param {number} [options.emitInterval=300] 多段冲击波发射间隔（毫秒）
   * @param {number} [options.blurStrength=4] 模糊强度
   * @param {number} [options.alpha=0.8] 初始透明度
   * @param {number} [options.duration=1500] 单段冲击波生命周期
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
      maxRadius: 200,
      waveCount: 3,
      lineWidth: 4,
      color: '#ffffff',
      expandSpeed: 5,
      emitInterval: 300,
      blurStrength: 4,
      duration: 1500,
      ...options
    }

    this.waves = [] // 所有冲击波实例
    this.isPlaying = false
    this.startTime = 0
    this.lastEmitTime = 0
    this.emittedCount = 0 // 已发射的冲击波数量
    
    this.tickerBinding = this.update.bind(this)
  }

  /**
   * 创建单个冲击波
   * @returns {Object} 冲击波对象
   */
  createWave() {
    const graphics = new PIXI.Graphics()
    this.container.addChild(graphics)
    
    return {
      graphics,
      radius: 0,
      life: this.options.duration,
      maxLife: this.options.duration
    }
  }

  /**
   * 初始化特效
   */
  init() {
    this.destroy()
    
    this.waves = []
    this.emittedCount = 0
    this.lastEmitTime = 0

    // 添加模糊滤镜
    if (PIXI.filters?.BlurFilter && this.options.blurStrength > 0) {
      this.container.filters = [new PIXI.filters.BlurFilter(this.options.blurStrength)]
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
    
    this.waves.forEach(wave => {
      wave.graphics.clear()
      if (wave.graphics.parent) {
        wave.graphics.parent.removeChild(wave.graphics)
      }
      wave.graphics.destroy()
    })
    this.waves = []
    
    if (this.container.parent) {
      this.container.parent.removeChild(this.container)
    }
    this.container.destroy({ children: true })
  }

  /**
   * 帧更新函数
   */
  update(delta) {
    const now = Date.now()
    const elapsed = now - this.startTime

    // 发射新的冲击波
    if (this.emittedCount < this.options.waveCount && 
        now - this.lastEmitTime >= this.options.emitInterval) {
      this.waves.push(this.createWave())
      this.lastEmitTime = now
      this.emittedCount++
    }

    // 更新所有冲击波
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const wave = this.waves[i]
      
      // 减少生命周期
      wave.life -= delta * 16
      
      if (wave.life <= 0) {
        // 冲击波消失
        wave.graphics.clear()
        wave.graphics.destroy()
        this.waves.splice(i, 1)
        continue
      }

      // 计算当前半径
      const lifeProgress = 1 - wave.life / wave.maxLife
      wave.radius = lifeProgress * this.options.maxRadius

      // 透明度随生命周期衰减
      const alpha = 1 - lifeProgress

      // 绘制冲击波圆环
      wave.graphics.clear()
      wave.graphics.lineStyle(
        this.options.lineWidth * (1 - lifeProgress * 0.7), // 宽度随扩散变细
        PIXI.utils.string2hex(this.options.color),
        alpha
      )
      wave.graphics.drawCircle(0, 0, wave.radius)
    }

    // 所有冲击波都消失后自动销毁
    if (this.emittedCount >= this.options.waveCount && this.waves.length === 0) {
      this.destroy()
    }
  }
}

/**
 * 可配置参数说明:
 * 参数名               类型                      说明                                                                 效果影响
 * x                    number                    冲击波中心X坐标                                                      调整爆炸位置
 * y                    number                    冲击波中心Y坐标                                                      调整爆炸位置
 * maxRadius            number                    最大扩散半径                                                         值越大冲击波扩散范围越大
 * waveCount            number                    冲击波数量，多段依次发射                                              值越大冲击波层数越多
 * lineWidth            number                    冲击波线条宽度                                                       值越大冲击波线条越粗
 * color                string                    冲击波颜色                                                           自定义冲击波配色
 * expandSpeed          number                    扩散速度（像素/帧）                                                  值越大冲击波扩散越快
 * emitInterval         number                    多段冲击波发射间隔（毫秒）                                            控制多段波之间的时间间隔
 * blurStrength         number                    模糊强度                                                             值越大冲击波边缘越柔和
 * alpha                number                    初始透明度                                                           调整冲击波整体可见度
 * duration             number                    单段冲击波生命周期（毫秒）                                            值越大冲击波存在时间越长
 * zIndex               number                    显示层级                                                             调整显示优先级
 */
