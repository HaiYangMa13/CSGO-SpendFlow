// CS:GO 饰品数据获取（服务端专用）
// 仅使用本地 all.json 文件

import fs from 'fs'
import path from 'path'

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

// 缓存饰品列表（字符串数组）
let cachedItems: string[] | null = null
// 缓存完整物品数据（对象数组）
let cachedItemsData: CSGOItem[] | null = null

// 从本地 all.json 文件获取饰品列表（仅名称）
export async function fetchCSGOItems(): Promise<string[]> {
  // 如果已有缓存，直接返回
  if (cachedItems !== null) {
    return cachedItems
  }

  // 先获取完整数据，然后提取名称
  const itemsData = await fetchCSGOItemsData()
  const names = itemsData.map(item => item.name)
  
  // 缓存结果
  cachedItems = names
  
  return names
}

// 从本地 all.json 文件获取完整的饰品数据
export async function fetchCSGOItemsData(): Promise<CSGOItem[]> {
  // 如果已有缓存，直接返回
  if (cachedItemsData !== null) {
    return cachedItemsData
  }

  try {
    // 在服务端使用 fs 读取文件
    const filePath = path.join(process.cwd(), 'lib', 'all.json')
    const fileContent = fs.readFileSync(filePath, 'utf-8')
    const data = JSON.parse(fileContent)
    
    const items: CSGOItem[] = []
    
    // all.json 是一个对象，键是物品 ID（如 "weapon-1", "agent-1" 等），值是物品数据
    // 遍历 all.json 中的所有物品
    for (const [key, item] of Object.entries(data)) {
      if (item && typeof item === 'object' && item !== null) {
        const itemData = item as any
        
        // 判断物品类型
        let type: 'agent' | 'keychain' | 'tool' | 'weapon' = 'weapon'
        if (key.startsWith('agent-')) {
          type = 'agent'
        } else if (key.startsWith('keychain-')) {
          type = 'keychain'
        } else if (key.startsWith('tool-')) {
          type = 'tool'
        }
        
        // 处理图片 URL
        let imageUrl = itemData.image
        if (imageUrl && !imageUrl.startsWith('http')) {
          imageUrl = `https://community.akamai.steamstatic.com/economy/image/${imageUrl}`
        }
        
        // 构建完整的物品对象
        if (itemData.name && typeof itemData.name === 'string') {
          items.push({
            id: itemData.id || key,
            name: itemData.name,
            description: itemData.description,
            rarity: itemData.rarity,
            market_hash_name: itemData.market_hash_name,
            image: imageUrl,
            type,
            team: itemData.team,
          })
        }
      }
    }
    
    // 去重（按名称）
    const uniqueItems = Array.from(
      new Map(items.map(item => [item.name, item])).values()
    )
    
    // 排序
    uniqueItems.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
    
    // 缓存结果
    cachedItemsData = uniqueItems
    
    console.log(`✅ 从本地 all.json 获取了 ${uniqueItems.length} 个饰品（完整数据）`)
    return uniqueItems
  } catch (error: any) {
    console.error('从本地 all.json 读取失败:', error.message || error)
    // 如果读取失败，返回空数组
    return []
  }
}

