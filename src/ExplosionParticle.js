import { MathUtils } from './core/MathUtils.js'
import { ObjectPool } from './core/ObjectPool.js'

/**
 * 爆炸粒子特效 / Explosion Particle
 * 纯代码绘制粒子，高性能粒子容器，对象池复用
 */
export class ExplosionParticle {
  /**
   * 构造函数
   * @param {PIXI.Application} app PixiJS应用实例
   * @param {Object} options 配置参数
   * @param {number} [options.x=0] 爆炸中心X坐标
   * @param {number} [options.y=0] 爆炸中心Y坐标
   * @param {number} [options.count=50] 粒子数量
   * @param {number} [options.minSize=3] 粒子最小尺寸
   * @param {number} [options.maxSize=8] 粒子最大尺寸
   * @param {number} [options.minSpeed=2] 粒子最小扩散速度
   * @param {number} [options.maxSpeed=6] 粒子最大扩散速度
   * @param {number} [options.gravity=0.2] 重力加速度，0表示无重力
   * @param {number} [options.lifetime=1500] 粒子生命周期(毫秒)
   * @param {Array<string>} [options.colors=['#ffcc00', '#ff6600', '#ff0000']] 粒子颜色数组
   * @param {'circle'|'square'|'diamond'} [options.shape='circle'] 粒子形状
   * @param {number} [options.glowStrength=2] 发光强度
   * @param {number} [options.explosionRadius=200] 爆炸最大扩散半径
   * @param {number} [options.zIndex=10] 显示层级
   */
  constructor(app, options = {}) {
    this.app = app
    this.container = new PIXI.Container()
    this.container.x = options.x || 0
    this.container.y = options.y || 0
    this.container.zIndex = options.zIndex || 10

    this.options = {
      count: 50,
      minSize: 3,
      maxSize: 8,
      minSpeed: 2,
      maxSpeed: 6,
      gravity: 0.2,
      lifetime: 1500,
      colors: ['#ffcc00', '#ff6600', '#ff0000'],
      shape: 'circle',
      glowStrength: 2,
      explosionRadius: 200,
      ...options
    }

    // 粒子对象池
    this.particlePool = new ObjectPool(
      () => new PIXI.Graphics(),
      (particle) => {
        particle.clear()
        particle.alpha = 1
        particle.scale.set(1)
        particle.vx = 0
        particle.vy = 0
        particle.life = 0
        particle.maxLife = 0
        particle.size = 0
      }
    )

    this.particles = []
    this.isPlaying = false
    this.startTime = 0
    this.tickerBinding = this.update.bind(this)

    // 高性能粒子容器
    this.particleContainer = new PIXI.ParticleContainer(this.options.count, {
      position: true,
      rotation: false,
      scale: true,
      alpha: true,
      uvs: false
    })
    this.container.addChild(this.particleContainer)
  }

  /**
   * 创建单个粒子
   * @returns {PIXI.Graphics} 粒子对象
   */
  createParticle() {
    const particle = this.particlePool.get()
    
    // 随机颜色
    const color = this.options.colors[MathUtils.randomInt(0, this.options.colors.length - 1)]
    const hexColor = PIXI.utils.string2hex(color)
    
    // 随机尺寸
    const size = MathUtils.random(this.options.minSize, this.options.maxSize)
    particle.size = size

    // 绘制粒子形状
    particle.beginFill(hexColor)
    switch (this.options.shape) {
      case 'square':
        particle.drawRect(-size/2, -size/2, size, size)
        break
      case 'diamond':
        particle.moveTo(0, -size/2)
        particle.lineTo(size/2, 0)
        particle.lineTo(0, size/2)
        particle.lineTo(-size/2, 0)
        particle.lineTo(0, -size/2)
        break
      case 'circle':
      default:
        particle.drawCircle(0, 0, size/2)
    }
    particle.endFill()

    // 随机速度和角度
    const angle = MathUtils.random(0, Math.PI * 2)
    const speed = MathUtils.random(this.options.minSpeed, this.options.maxSpeed)
    particle.vx = Math.cos(angle) * speed
    particle.vy = Math.sin(angle) * speed

    // 生命周期
    particle.maxLife = MathUtils.random(this.options.lifetime * 0.8, this.options.lifetime * 1.2)
    particle.life = particle.maxLife

    return particle
  }

  /**
   * 初始化爆炸特效
   */
  init() {
    this.destroy()
    
    // 清空粒子列表
    this.particles.forEach(p => this.particlePool.recycle(p))
    this.particles = []

    // 创建新粒子
    for (let i = 0; i < this.options.count; i++) {
      const particle = this.createParticle()
      this.particles.push(particle)
      this.particleContainer.addChild(particle)
    }

    // 添加发光滤镜
    if (PIXI.filters?.GlowFilter && this.options.glowStrength > 0) {
      this.container.filters = [new PIXI.filters.GlowFilter({
        distance: this.options.glowStrength,
        outerStrength: this.options.glowStrength * 0.7,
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
    
    // 回收所有粒子
    this.particles.forEach(p => {
      if (p.parent) p.parent.removeChild(p)
      this.particlePool.recycle(p)
    })
    this.particles = []
    
    if (this.container.parent) {
      this.container.parent.removeChild(this.container)
    }
    this.container.destroy({ children: true })
    this.particlePool.clear()
  }

  /**
   * 帧更新函数
   */
  update(delta) {
    if (!this.isPlaying) return

    const now = Date.now()
    const elapsed = now - this.startTime

    // 所有粒子生命周期结束后自动销毁
    if (elapsed > this.options.lifetime * 1.5) {
      this.container.alpha -= 0.05
      if (this.container.alpha <= 0) {
        this.destroy()
        return
      }
    }

    // 更新每个粒子
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const particle = this.particles[i]
      
      // 减少生命周期
      particle.life -= delta * 16 // 约16ms每帧
      
      if (particle.life <= 0) {
        // 粒子死亡回收
        this.particleContainer.removeChild(particle)
        this.particlePool.recycle(particle)
        this.particles.splice(i, 1)
        continue
      }

      // 更新位置
      particle.x += particle.vx * delta
      particle.y += particle.vy * delta

      // 应用重力
      particle.vy += this.options.gravity * delta

      // 速度衰减
      particle.vx *= 0.98
      particle.vy *= 0.98

      // 透明度和大小渐变
      const lifeProgress = particle.life / particle.maxLife
      particle.alpha = lifeProgress
      particle.scale.set(lifeProgress * 1.2)
    }

    // 所有粒子都消失后结束
    if (this.particles.length === 0) {
      this.destroy()
    }
  }
}

/**
 * 可配置参数说明:
 * 参数名               类型                      说明                                                                 效果影响
 * x                    number                    爆炸中心X坐标                                                         调整爆炸位置
 * y                    number                    爆炸中心Y坐标                                                         调整爆炸位置
 * count                number                    粒子数量                                                             越多爆炸效果越密集
 * minSize              number                    粒子最小尺寸                                                         控制粒子大小范围
 * maxSize              number                    粒子最大尺寸                                                         控制粒子大小范围
 * minSpeed             number                    粒子最小扩散速度                                                     控制粒子扩散速度范围
 * maxSpeed             number                    粒子最大扩散速度                                                     控制粒子扩散速度范围
 * gravity              number                    重力加速度，0表示无重力                                               大于0时粒子会向下坠落
 * lifetime             number                    粒子生命周期(毫秒)                                                   值越大粒子存在时间越长
 * colors               Array<string>            粒子颜色数组，随机选取                                               自定义爆炸配色
 * shape                string                    粒子形状：circle圆形/square方形/diamond菱形                           调整粒子外观
 * glowStrength         number                    发光强度                                                             值越大发光效果越明显
 * explosionRadius      number                    爆炸最大扩散半径                                                     控制粒子扩散范围
 * zIndex               number                    显示层级                                                             调整显示优先级
 */
