// 简单的内存缓存工具

interface CacheItem<T> {
  data: T
  timestamp: number
}

class SimpleCache {
  private cache: Map<string, CacheItem<any>> = new Map()
  private defaultTTL = 24 * 60 * 60 * 1000 // 24小时

  set<T>(key: string, data: T, ttl?: number): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
    })
  }

  get<T>(key: string, ttl?: number): T | null {
    const item = this.cache.get(key)
    
    if (!item) return null

    const age = Date.now() - item.timestamp
    const maxAge = ttl || this.defaultTTL

    if (age > maxAge) {
      this.cache.delete(key)
      return null
    }

    return item.data as T
  }

  has(key: string, ttl?: number): boolean {
    return this.get(key, ttl) !== null
  }

  delete(key: string): void {
    this.cache.delete(key)
  }

  clear(): void {
    this.cache.clear()
  }

  size(): number {
    return this.cache.size
  }
}

export const cache = new SimpleCache()

