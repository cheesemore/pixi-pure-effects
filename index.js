/**
 * Pixi Pure Effects - 纯代码实现的PixiJS游戏特效库
 * 零外部素材，所有特效均通过原生API绘制
 * 适配微信小游戏环境
 */

// 核心工具
export { MathUtils } from './src/core/MathUtils.js'
export { ObjectPool } from './src/core/ObjectPool.js'

// 特效类
export { RingMagicArray } from './src/RingMagicArray.js'
export { LineStreamer } from './src/LineStreamer.js'
export { ExplosionParticle } from './src/ExplosionParticle.js'
export { TrailLightEffect } from './src/TrailLightEffect.js'
export { ShockwaveEffect } from './src/ShockwaveEffect.js'
export { TwinkleLightSpot } from './src/TwinkleLightSpot.js'
export { ArcLightningEffect } from './src/ArcLightningEffect.js'

// 版本
export const VERSION = '1.0.0'

/**
 * 特效快速创建工具
 * @param {string} type 特效类型
 * @param {PIXI.Application} app PixiJS实例
 * @param {Object} options 配置参数
 * @returns {Object} 特效实例
 */
export function createEffect(type, app, options) {
  const effectMap = {
    'ring-magic': RingMagicArray,
    'line-streamer': LineStreamer,
    'explosion': ExplosionParticle,
    'trail-light': TrailLightEffect,
    'shockwave': ShockwaveEffect,
    'twinkle-spot': TwinkleLightSpot,
    'arc-lightning': ArcLightningEffect
  }

  const EffectClass = effectMap[type.toLowerCase()]
  if (!EffectClass) {
    throw new Error(`不支持的特效类型: ${type}`)
  }

  return new EffectClass(app, options)
}
