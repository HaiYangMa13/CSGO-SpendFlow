import { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { fetchCSGOItems, fetchCSGOItemsData, type CSGOItem } from '@/lib/csgo-items-server'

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
      const { query, detail } = req.query
      
      // 获取用户历史交易中的所有饰品名称
      const userTransactions = await prisma.transaction.findMany({
        where: {
          userId: session.user.id,
        },
        select: {
          itemName: true,
        },
        distinct: ['itemName'],
      })

      const userItems = userTransactions.map((t: { itemName: string }) => t.itemName)
      
      // 从本地 all.json 获取完整的饰品数据
      const allItemsData = await fetchCSGOItemsData()
      console.log(`📊 总共有 ${allItemsData.length} 个饰品`)
      
      // 如果有搜索查询
      if (query && typeof query === 'string') {
        const searchQuery = query.trim()
        console.log(`🔍 搜索关键词: "${searchQuery}"`)
        
        // 搜索：支持中文和英文，不区分大小写
        const results = allItemsData.filter(item => {
          // 直接使用 includes，对中文也有效
          return item.name.includes(searchQuery) || item.name.toLowerCase().includes(searchQuery.toLowerCase())
        }).slice(0, 20)
        
        console.log(`✅ 找到 ${results.length} 个匹配结果`)
        if (results.length > 0) {
          console.log(`   示例: ${results.slice(0, 3).map(r => r.name).join(', ')}`)
        }
        
        return res.status(200).json({
          items: results,
          count: results.length,
          source: 'local-json',
        })
      }
      
      // 如果请求单个饰品详情
      if (detail && typeof detail === 'string') {
        const item = allItemsData.find(item => item.name === detail)
        if (item) {
          return res.status(200).json({ item })
        }
        return res.status(404).json({ message: '未找到该饰品' })
      }
      
      // 获取所有物品名称（用于返回简单列表）
      const allItemNames = allItemsData.map(item => item.name)
      
      // 合并用户历史和所有饰品
      const uniqueItems = Array.from(new Set([...userItems, ...allItemNames]))
      
      // 按字母排序（中文拼音）
      uniqueItems.sort((a, b) => a.localeCompare(b, 'zh-CN'))

      return res.status(200).json({
        items: uniqueItems,
        userItemsCount: userItems.length,
        totalCount: uniqueItems.length,
        source: 'local-json',
      })
    } catch (error) {
      console.error('Fetch items error:', error)
      
      // 如果失败，返回空列表
      return res.status(200).json({
        items: [],
        userItemsCount: 0,
        totalCount: 0,
        source: 'error',
      })
    }
  }

  if (req.method === 'DELETE') {
    try {
      const { itemName } = req.body

      if (!itemName) {
        return res.status(400).json({ message: '缺少饰品名称' })
      }

      // 删除用户该饰品的所有交易记录
      const result = await prisma.transaction.deleteMany({
        where: {
          userId: session.user.id,
          itemName: itemName,
        },
      })

      return res.status(200).json({
        message: '删除成功',
        deletedCount: result.count,
      })
    } catch (error) {
      console.error('Delete item error:', error)
      return res.status(500).json({ message: '删除失败' })
    }
  }

  return res.status(405).json({ message: 'Method not allowed' })
}
