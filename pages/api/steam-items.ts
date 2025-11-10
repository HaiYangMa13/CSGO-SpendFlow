import { NextApiRequest, NextApiResponse } from 'next'

// 缓存数据
let cachedItems: string[] = []
let lastFetchTime = 0
const CACHE_DURATION = 24 * 60 * 60 * 1000 // 24小时

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method not allowed' })
  }

  try {
    // 检查缓存
    const now = Date.now()
    if (cachedItems.length > 0 && now - lastFetchTime < CACHE_DURATION) {
      return res.status(200).json({
        items: cachedItems,
        cached: true,
        count: cachedItems.length,
        source: 'cache',
      })
    }

    // 从多个源获取数据（设置超时）
    const items = await Promise.race([
      fetchFromAPIs(),
      new Promise<string[]>((resolve) => setTimeout(() => resolve([]), 5000)) // 5秒超时
    ])
    
    if (items.length > 0) {
      cachedItems = items
      lastFetchTime = now
      
      return res.status(200).json({
        items,
        cached: false,
        count: items.length,
        source: 'api',
      })
    }

    // 如果所有 API 都失败，返回空数组（让客户端使用本地列表）
    return res.status(200).json({
      message: 'API 暂时不可用，使用本地数据',
      items: [],
      source: 'none',
    })
  } catch (error) {
    console.error('Steam items API error:', error)
    return res.status(200).json({
      message: 'API 错误，使用本地数据',
      items: [],
      source: 'error',
    })
  }
}

async function fetchFromAPIs(): Promise<string[]> {
  const errors: string[] = []
  
  // 方案1: 使用简单的公开数据源（JSON）
  try {
    const simpleItems = await fetchFromSimpleSource()
    if (simpleItems.length > 0) {
      console.log('✅ 成功从简单数据源获取饰品')
      return simpleItems
    }
  } catch (error: any) {
    errors.push(`Simple source: ${error.message}`)
  }

  // 方案2: 使用 Steam Market（可能失败）
  try {
    const steamItems = await fetchFromSteamMarket()
    if (steamItems.length > 0) {
      console.log('✅ 成功从 Steam Market 获取饰品')
      return steamItems
    }
  } catch (error: any) {
    errors.push(`Steam Market: ${error.message}`)
  }

  console.error('❌ 所有 API 源都失败:', errors)
  return []
}

// 使用简单的公开数据源（更可靠）
async function fetchFromSimpleSource(): Promise<string[]> {
  try {
    // 可以使用 jsDelivr CDN 托管的 JSON 文件
    // 或者使用 Gist、Pastebin 等
    const response = await fetch(
      'https://api.github.com/repos/steamdatabase/gametracking-csgo/contents/csgo/scripts/items',
      {
        headers: {
          'Accept': 'application/vnd.github.v3+json',
          'User-Agent': 'SpendFlow-App',
        },
        signal: AbortSignal.timeout(3000), // 3秒超时
      }
    )

    if (response.ok) {
      // 这里只是示例，实际需要解析具体数据
      return []
    }

    throw new Error(`HTTP ${response.status}`)
  } catch (error: any) {
    throw new Error(`Simple source failed: ${error.message}`)
  }
}

// 从 Steam Market 获取（通常会失败，因为 CORS）
async function fetchFromSteamMarket(): Promise<string[]> {
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 3000) // 3秒超时

    const response = await fetch(
      'https://steamcommunity.com/market/search/render/?query=&start=0&count=100&search_descriptions=0&sort_column=popular&sort_dir=desc&appid=730&norender=1',
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
        signal: controller.signal,
      }
    )

    clearTimeout(timeoutId)

    if (response.ok) {
      const data = await response.json()
      const items: string[] = []

      if (data.results && Array.isArray(data.results)) {
        data.results.forEach((item: any) => {
          if (item.name) {
            items.push(item.name)
          }
        })
      }

      return items
    }

    throw new Error(`HTTP ${response.status}`)
  } catch (error: any) {
    throw new Error(`Steam Market failed: ${error.message}`)
  }
}

// 从 CSGOBackpack 获取
async function fetchFromCSGOBackpack(): Promise<string[]> {
  try {
    // CSGOBackpack API (如果存在)
    const response = await fetch('https://csgobackpack.net/api/GetItemsList/v2/', {
      headers: {
        'Accept': 'application/json',
      },
    })

    if (response.ok) {
      const data = await response.json()
      const items: string[] = []

      if (data.items_list) {
        Object.values(data.items_list).forEach((item: any) => {
          if (item.name) {
            items.push(item.name)
          }
        })
      }

      return items
    }

    throw new Error('CSGOBackpack request failed')
  } catch (error) {
    throw error
  }
}

