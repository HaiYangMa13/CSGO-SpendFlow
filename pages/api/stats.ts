import { NextApiRequest, NextApiResponse } from 'next'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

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
      const transactions = await prisma.transaction.findMany({
        where: {
          userId: session.user.id,
        }
      })

      const totalBuy = transactions
        .filter(t => t.type === 'buy')
        .reduce((sum, t) => sum + t.price * t.quantity, 0)

      const totalSell = transactions
        .filter(t => t.type === 'sell')
        .reduce((sum, t) => sum + t.price * t.quantity, 0)

      const profit = totalSell - totalBuy

      const buyCount = transactions.filter(t => t.type === 'buy').length
      const sellCount = transactions.filter(t => t.type === 'sell').length

      // Monthly data for chart
      const monthlyData: { [key: string]: { buy: number, sell: number } } = {}
      
      transactions.forEach(t => {
        const monthKey = new Date(t.date).toISOString().slice(0, 7)
        if (!monthlyData[monthKey]) {
          monthlyData[monthKey] = { buy: 0, sell: 0 }
        }
        if (t.type === 'buy') {
          monthlyData[monthKey].buy += t.price * t.quantity
        } else {
          monthlyData[monthKey].sell += t.price * t.quantity
        }
      })

      const chartData = Object.entries(monthlyData)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, data]) => ({
          month,
          buy: data.buy,
          sell: data.sell,
          profit: data.sell - data.buy
        }))

      return res.status(200).json({
        totalBuy,
        totalSell,
        profit,
        buyCount,
        sellCount,
        totalCount: transactions.length,
        chartData
      })
    } catch (error) {
      console.error('Fetch stats error:', error)
      return res.status(500).json({ message: '获取统计数据失败' })
    }
  }

  return res.status(405).json({ message: 'Method not allowed' })
}

