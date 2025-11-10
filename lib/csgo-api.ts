// CS:GO 饰品 API 集成
// 数据来源: https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/zh-CN/all.json

export interface CSGOItem {
  id: string
  name: string
  description?: string
  rarity?: {
    id: string
    name: string
    color: string
  }
  market_hash_name?: string
  image?: string
  type: 'agent' | 'keychain' | 'tool' | 'weapon'
  team?: {
    id: string
    name: string
  }
}

export interface CSGOAPIResponse {
  [key: string]: {
    id: string
    name: string
    description?: string
    rarity?: {
      id: string
      name: string
      color: string
    }
    market_hash_name?: string
    image?: string
    team?: {
      id: string
      name: string
    }
    def_index?: string
    collections?: Array<{ id: string; name: string; image: string }>
    model_player?: string
    original?: {
      name?: string
      image_inventory?: string
      loc_name?: string
    }
  }
}

// 物品类型枚举
export type ItemType = 'agent' | 'keychain' | 'tool' | 'weapon'

// 物品类别映射（中文）
export const ITEM_TYPE_NAMES: Record<ItemType, string> = {
  agent: '探员',
  keychain: '挂件',
  tool: '工具',
  weapon: '武器'
}

// 稀有度中文名称映射
export const RARITY_NAMES: Record<string, string> = {
  'rarity_ancient_character': '大师',
  'rarity_legendary_character': '非凡',
  'rarity_mythical_character': '卓越',
  'rarity_rare_character': '稀有',
  'rarity_ancient': '非凡',
  'rarity_mythical': '卓越',
  'rarity_rare': '稀有',
  'rarity_uncommon': '高级',
  'rarity_common': '基础'
}

// 内存缓存
let cachedItems: CSGOItem[] = []
let lastFetchTime = 0
const CACHE_DURATION = 24 * 60 * 60 * 1000 // 24小时

/**
 * 从 CS:GO API 获取所有饰品数据
 */
export async function fetchCSGOItems(): Promise<CSGOItem[]> {
  // 检查缓存
  const now = Date.now()
  if (cachedItems.length > 0 && now - lastFetchTime < CACHE_DURATION) {
    console.log('✅ 使用缓存的 CS:GO 饰品数据')
    return cachedItems
  }

  try {
    console.log('🔄 正在从 API 获取 CS:GO 饰品数据...')
    
    // 创建超时控制器（兼容旧版本 Node.js）
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 15000) // 15秒超时
    
    // 清除可能干扰的代理设置
    const originalHttpProxy = process.env.HTTP_PROXY
    const originalHttpsProxy = process.env.HTTPS_PROXY
    const originalAllProxy = process.env.ALL_PROXY
    const originalNoProxy = process.env.NO_PROXY
    
    let response: Response
    
    try {
      // 临时禁用代理
      process.env.HTTP_PROXY = ''
      process.env.HTTPS_PROXY = ''
      process.env.ALL_PROXY = ''
      process.env.NO_PROXY = '*'
      
      response = await fetch(
        'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/zh-CN/all.json',
        {
          headers: {
            'Accept': 'application/json',
            'User-Agent': 'SpendFlow-App',
          },
          signal: controller.signal,
          // Next.js 特定配置
          next: { revalidate: 86400 }, // 24小时重新验证
        }
      )

      clearTimeout(timeoutId)

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }
    } finally {
      // 恢复原始代理设置
      if (originalHttpProxy !== undefined) process.env.HTTP_PROXY = originalHttpProxy
      else delete process.env.HTTP_PROXY
      
      if (originalHttpsProxy !== undefined) process.env.HTTPS_PROXY = originalHttpsProxy
      else delete process.env.HTTPS_PROXY
      
      if (originalAllProxy !== undefined) process.env.ALL_PROXY = originalAllProxy
      else delete process.env.ALL_PROXY
      
      if (originalNoProxy !== undefined) process.env.NO_PROXY = originalNoProxy
      else delete process.env.NO_PROXY
      
      clearTimeout(timeoutId)
    }

    const data: CSGOAPIResponse = await response.json()
    
    // 解析数据
    const items: CSGOItem[] = []
    
    for (const [key, item] of Object.entries(data)) {
      // 判断物品类型
      let type: ItemType = 'weapon'
      if (key.startsWith('agent-')) {
        type = 'agent'
      } else if (key.startsWith('keychain-')) {
        type = 'keychain'
      } else if (key.startsWith('tool-')) {
        type = 'tool'
      }

      // 处理图片 URL（有些图片可能不完整）
      let imageUrl = item.image
      if (imageUrl && !imageUrl.startsWith('http')) {
        imageUrl = `https://community.akamai.steamstatic.com/economy/image/${imageUrl}`
      }

      items.push({
        id: item.id,
        name: item.name,
        description: item.description,
        rarity: item.rarity,
        market_hash_name: item.market_hash_name,
        image: imageUrl,
        type,
        team: item.team,
      })
    }

    // 更新缓存
    cachedItems = items
    lastFetchTime = now
    
    console.log(`✅ 成功获取 ${items.length} 个 CS:GO 饰品`)
    return items
  } catch (error: any) {
    // 详细的错误日志
    if (error.name === 'AbortError') {
      console.error('❌ 获取 CS:GO 饰品数据失败: 请求超时（15秒）')
    } else if (error.code === 'ECONNREFUSED') {
      console.error('❌ 获取 CS:GO 饰品数据失败: 连接被拒绝（可能是代理问题）')
      console.error('   地址:', error.address, '端口:', error.port)
      console.error('   提示: 如果您使用了代理，请尝试禁用它或配置 NO_PROXY 环境变量')
    } else if (error.message?.includes('fetch failed')) {
      console.error('❌ 获取 CS:GO 饰品数据失败: 网络连接失败')
      if (error.cause) {
        console.error('   原因:', error.cause.message || error.cause)
      }
    } else {
      console.error('❌ 获取 CS:GO 饰品数据失败:', error.message || error)
    }
    
    // 如果有旧缓存，返回旧缓存
    if (cachedItems.length > 0) {
      console.log('⚠️ 使用过期的缓存数据')
      return cachedItems
    }
    
    // 抛出错误让调用方处理
    throw new Error(error.message || 'API 连接失败')
  }
}

/**
 * 搜索饰品
 */
export function searchCSGOItems(items: CSGOItem[], query: string, limit: number = 10): CSGOItem[] {
  if (!query.trim()) {
    return []
  }

  const lowerQuery = query.toLowerCase()
  
  return items
    .filter(item => item.name.toLowerCase().includes(lowerQuery))
    .slice(0, limit)
}

/**
 * 根据名称获取饰品详情
 */
export function getCSGOItemByName(items: CSGOItem[], name: string): CSGOItem | undefined {
  return items.find(item => item.name === name)
}

/**
 * 获取缓存的饰品列表（只返回名称）
 */
export function getCachedItemNames(): string[] {
  return cachedItems.map(item => item.name)
}

/**
 * 清除缓存
 */
export function clearCache() {
  cachedItems = []
  lastFetchTime = 0
}

/**
 * 按类型筛选物品
 */
export function filterItemsByType(items: CSGOItem[], type: ItemType): CSGOItem[] {
  return items.filter(item => item.type === type)
}

/**
 * 按稀有度筛选物品
 */
export function filterItemsByRarity(items: CSGOItem[], rarityId: string): CSGOItem[] {
  return items.filter(item => item.rarity?.id === rarityId)
}

/**
 * 按阵营筛选探员
 */
export function filterAgentsByTeam(items: CSGOItem[], teamId: 'terrorists' | 'counter-terrorists'): CSGOItem[] {
  return items.filter(item => item.type === 'agent' && item.team?.id === teamId)
}

/**
 * 获取所有探员
 */
export function getAgents(items: CSGOItem[]): CSGOItem[] {
  return filterItemsByType(items, 'agent')
}

/**
 * 获取所有挂件
 */
export function getKeychains(items: CSGOItem[]): CSGOItem[] {
  return filterItemsByType(items, 'keychain')
}

/**
 * 获取所有工具
 */
export function getTools(items: CSGOItem[]): CSGOItem[] {
  return filterItemsByType(items, 'tool')
}

/**
 * 获取所有武器
 */
export function getWeapons(items: CSGOItem[]): CSGOItem[] {
  return filterItemsByType(items, 'weapon')
}

/**
 * 获取物品统计信息
 */
export function getItemStats(items: CSGOItem[]) {
  const stats = {
    total: items.length,
    byType: {
      agent: 0,
      keychain: 0,
      tool: 0,
      weapon: 0,
    },
    byRarity: {} as Record<string, number>,
    byTeam: {
      T: 0,
      CT: 0,
    }
  }

  items.forEach(item => {
    stats.byType[item.type]++
    
    if (item.rarity) {
      const rarityName = item.rarity.name
      stats.byRarity[rarityName] = (stats.byRarity[rarityName] || 0) + 1
    }

    if (item.team) {
      if (item.team.id === 'terrorists') {
        stats.byTeam.T++
      } else if (item.team.id === 'counter-terrorists') {
        stats.byTeam.CT++
      }
    }
  })

  return stats
}

/**
 * 获取稀有度颜色的 Tailwind 类
 */
export function getRarityColor(color?: string): string {
  if (!color) return 'bg-gray-100 text-gray-800'
  
  // 将十六进制颜色转换为 Tailwind 类
  // CS:GO 稀有度颜色：
  // #eb4b4b - 红色 (大师/非凡)
  // #d32ce6 - 紫色 (非凡)
  // #8847ff - 紫色 (卓越)
  
  const colorMap: { [key: string]: string } = {
    '#eb4b4b': 'bg-red-100 text-red-800 border-red-300',
    '#d32ce6': 'bg-purple-100 text-purple-800 border-purple-300',
    '#8847ff': 'bg-indigo-100 text-indigo-800 border-indigo-300',
    '#4b69ff': 'bg-blue-100 text-blue-800 border-blue-300',
    '#5e98d9': 'bg-sky-100 text-sky-800 border-sky-300',
    '#b0c3d9': 'bg-gray-100 text-gray-800 border-gray-300',
  }
  
  return colorMap[color.toLowerCase()] || 'bg-gray-100 text-gray-800 border-gray-300'
}

