/**
 * 通用数学工具类
 */
export class MathUtils {
  /**
   * 生成指定范围内的随机数
   * @param {number} min 最小值
   * @param {number} max 最大值
   * @returns {number} 随机数
   */
  static random(min, max) {
    return Math.random() * (max - min) + min
  }

  /**
   * 生成指定范围内的随机整数
   * @param {number} min 最小值
   * @param {number} max 最大值
   * @returns {number} 随机整数
   */
  static randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min
  }

  /**
   * 角度转弧度
   * @param {number} angle 角度
   * @returns {number} 弧度
   */
  static toRadian(angle) {
    return angle * Math.PI / 180
  }

  /**
   * 弧度转角度
   * @param {number} radian 弧度
   * @returns {number} 角度
   */
  static toAngle(radian) {
    return radian * 180 / Math.PI
  }

  /**
   * 线性插值
   * @param {number} start 起始值
   * @param {number} end 结束值
   * @param {number} t 插值系数 0~1
   * @returns {number} 插值结果
   */
  static lerp(start, end, t) {
    return start + (end - start) * t
  }

  /**
   * 限制数值范围
   * @param {number} value 数值
   * @param {number} min 最小值
   * @param {number} max 最大值
   * @returns {number} 限制后的值
   */
  static clamp(value, min, max) {
    return Math.max(min, Math.min(max, value))
  }

  /**
   * 二阶贝塞尔曲线计算
   * @param {number} p0 起点
   * @param {number} p1 控制点
   * @param {number} p2 终点
   * @param {number} t 系数 0~1
   * @returns {number} 计算结果
   */
  static bezier2(p0, p1, p2, t) {
    const k = 1 - t
    return k * k * p0 + 2 * k * t * p1 + t * t * p2
  }

  /**
   * 获取两点之间的距离
   * @param {number} x1 点1x
   * @param {number} y1 点1y
   * @param {number} x2 点2x
   * @param {number} y2 点2y
   * @returns {number} 距离
   */
  static distance(x1, y1, x2, y2) {
    const dx = x2 - x1
    const dy = y2 - y1
    return Math.sqrt(dx * dx + dy * dy)
  }
}
