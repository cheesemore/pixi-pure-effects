/**
 * 对象池通用类，用于复用Pixi对象，避免频繁创建销毁
 * 适配微信小游戏无DOM环境
 */
export class ObjectPool {
  /**
   * @param {Function} createFn 对象创建函数
   * @param {Function} resetFn 对象重置函数
   * @param {number} initSize 初始池大小
   */
  constructor(createFn, resetFn, initSize = 20) {
    this.createFn = createFn
    this.resetFn = resetFn
    this.pool = []
    
    // 预创建初始对象
    for (let i = 0; i < initSize; i++) {
      this.pool.push(this.createFn())
    }
  }

  /**
   * 从池中获取对象
   * @returns {any} 池对象
   */
  get() {
    if (this.pool.length > 0) {
      const obj = this.pool.pop()
      this.resetFn(obj)
      return obj
    }
    // 池空时创建新对象
    const obj = this.createFn()
    this.resetFn(obj)
    return obj
  }

  /**
   * 归还对象到池
   * @param {any} obj 要归还的对象
   */
  recycle(obj) {
    this.resetFn(obj)
    this.pool.push(obj)
  }

  /**
   * 清空对象池
   */
  clear() {
    this.pool.forEach(obj => {
      if (obj.destroy) obj.destroy()
    })
    this.pool = []
  }
}
