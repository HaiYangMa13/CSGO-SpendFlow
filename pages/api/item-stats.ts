import { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { fetchCSGOItemsData } from '@/lib/csgo-items-server'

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
      const { startDate, endDate } = req.query

      const where: any = {
        userId: session.user.id,
      }

      // 时间范围筛选
      if (startDate || endDate) {
        where.date = {}
        if (startDate) {
          where.date.gte = new Date(startDate as string)
        }
        if (endDate) {
          where.date.lte = new Date(endDate as string)
        }
      }

      // 获取所有交易记录，按时间排序
      const transactions = await prisma.transaction.findMany({
        where,
        orderBy: {
          date: 'desc'
        }
      })

      // 按饰品分组统计和交易记录
      const itemStats: { [key: string]: {
        itemName: string
        buyTotal: number
        buyQuantity: number  // 总量（总买入数量）
        sellTotal: number
        sellQuantity: number  // 卖出数量
        inStock: number  // 在库数量（买入 - 卖出）
        profit: number
        profitRate: number
        avgBuyPrice: number
        avgSellPrice: number
        transactions: any[]  // 该饰品的所有交易记录
      }} = {}

      transactions.forEach(t => {
        if (!itemStats[t.itemName]) {
          itemStats[t.itemName] = {
            itemName: t.itemName,
            buyTotal: 0,
            buyQuantity: 0,
            sellTotal: 0,
            sellQuantity: 0,
            inStock: 0,
            profit: 0,
            profitRate: 0,
            avgBuyPrice: 0,
            avgSellPrice: 0,
            transactions: [],
          }
        }

        const amount = t.price * t.quantity

        if (t.type === 'buy') {
          itemStats[t.itemName].buyTotal += amount
          itemStats[t.itemName].buyQuantity += t.quantity
        } else {
          itemStats[t.itemName].sellTotal += amount
          itemStats[t.itemName].sellQuantity += t.quantity
        }

        // 添加交易记录
        itemStats[t.itemName].transactions.push(t)
      })

      // 获取所有饰品详细信息
      const allItemsData = await fetchCSGOItemsData()
      const itemsMap = new Map(allItemsData.map(item => [item.name, item]))

      // 计算盈亏和盈亏率，并附加饰品详细信息
      const itemStatsArray = Object.values(itemStats).map(item => {
        // 在库数量 = 买入数量 - 卖出数量
        item.inStock = item.buyQuantity - item.sellQuantity
        item.profit = item.sellTotal - item.buyTotal
        item.avgBuyPrice = item.buyQuantity > 0 ? item.buyTotal / item.buyQuantity : 0
        item.avgSellPrice = item.sellQuantity > 0 ? item.sellTotal / item.sellQuantity : 0
        
        // 盈亏率 = (卖出总额 - 买入总额) / 买入总额 * 100
        if (item.buyTotal > 0) {
          item.profitRate = (item.profit / item.buyTotal) * 100
        } else {
          item.profitRate = 0
        }

        // 交易记录按时间排序（最新的在前）
        item.transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

        // 从 all.json 中获取饰品详细信息
        const itemDetail = itemsMap.get(item.itemName)
        if (itemDetail) {
          return {
            ...item,
            image: itemDetail.image,
            rarity: itemDetail.rarity,
            type: itemDetail.type,
            description: itemDetail.description,
          }
        }

        return item
      })

      // 按最新交易时间排序（从新到旧）
      itemStatsArray.sort((a, b) => {
        const aLatest = a.transactions[0] ? new Date(a.transactions[0].date).getTime() : 0
        const bLatest = b.transactions[0] ? new Date(b.transactions[0].date).getTime() : 0
        return bLatest - aLatest
      })

      return res.status(200).json({
        items: itemStatsArray,
        summary: {
          totalProfit: itemStatsArray.reduce((sum, item) => sum + item.profit, 0),
          totalBuy: itemStatsArray.reduce((sum, item) => sum + item.buyTotal, 0),
          totalSell: itemStatsArray.reduce((sum, item) => sum + item.sellTotal, 0),
          itemCount: itemStatsArray.length,
        }
      })
    } catch (error) {
      console.error('Fetch item stats error:', error)
      return res.status(500).json({ message: '获取饰品统计失败' })
    }
  }

  return res.status(405).json({ message: 'Method not allowed' })
}

