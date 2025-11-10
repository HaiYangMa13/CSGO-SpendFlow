import { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { fetchCSGOItems } from '@/lib/csgo-items-server'

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const session = await getServerSession(req, res, authOptions)

  if (!session?.user?.id) {
    return res.status(401).json({ message: '请先登录' })
  }

  if (req.method === 'GET') {
    try {
      const { type, rarity, team, limit = '50', offset = '0' } = req.query

      // 从本地 all.json 获取所有物品
      const allItems = await fetchCSGOItems()
      
      // 简单的名称列表，转换为带有基本信息的对象
      const items = allItems.map(name => ({
        id: name.toLowerCase().replace(/\s+/g, '-'),
        name: name,
        type: 'weapon' as const, // 简化：全部标记为 weapon
      }))

      // 分页
      const limitNum = parseInt(limit as string)
      const offsetNum = parseInt(offset as string)
      const total = items.length
      const paginatedItems = items.slice(offsetNum, offsetNum + limitNum)

      return res.status(200).json({
        items: paginatedItems,
        total,
        limit: limitNum,
        offset: offsetNum,
        hasMore: offsetNum + limitNum < total,
        stats: {
          total: items.length,
          byType: {
            weapon: items.length,
            agent: 0,
            keychain: 0,
            tool: 0,
          }
        },
        filters: {
          type,
          rarity,
          team
        },
        usingFallback: false,
      })
    } catch (error) {
      console.error('浏览物品错误:', error)
      return res.status(500).json({ message: '获取物品列表失败' })
    }
  }

  return res.status(405).json({ message: 'Method not allowed' })
}
