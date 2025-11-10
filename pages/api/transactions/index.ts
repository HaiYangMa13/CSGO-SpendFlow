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
      const { type, startDate, endDate, page, limit, itemName, platform } = req.query

      const where: any = {
        userId: session.user.id,
      }

      if (type && type !== 'all') {
        where.type = type
      }

      if (startDate || endDate) {
        where.date = {}
        if (startDate) {
          where.date.gte = new Date(startDate as string)
        }
        if (endDate) {
          where.date.lte = new Date(endDate as string)
        }
      }

      // 饰品名称筛选（模糊搜索）
      if (itemName && typeof itemName === 'string') {
        where.itemName = {
          contains: itemName,
          mode: 'insensitive' as any, // SQLite 不区分大小写
        }
      }

      // 平台筛选
      if (platform && typeof platform === 'string' && platform !== 'all') {
        where.platform = platform
      }

      // 分页参数
      const pageNum = page ? parseInt(page as string) : 1
      const limitNum = limit ? parseInt(limit as string) : 10
      const skip = (pageNum - 1) * limitNum

      // 获取总数
      const total = await prisma.transaction.count({ where })

      // 获取分页数据
      const transactions = await prisma.transaction.findMany({
        where,
        orderBy: {
          date: 'desc'
        },
        skip,
        take: limitNum,
      })

      // 直接返回交易记录（不再从 API 获取额外信息）
      const transactionsWithDetails = transactions

      // 获取用户所有使用过的平台（用于筛选选项）
      const platformsResult = await prisma.transaction.findMany({
        where: {
          userId: session.user.id,
          platform: {
            not: null,
          },
        },
        select: {
          platform: true,
        },
        distinct: ['platform'],
      })

      const platforms = platformsResult
        .map((t: any) => t.platform)
        .filter((p: string | null) => p)
        .sort()

      return res.status(200).json({
        transactions: transactionsWithDetails,
        currentPage: pageNum,
        totalPages: Math.ceil(total / limitNum),
        totalCount: total,
        pageSize: limitNum,
        platforms,
      })
    } catch (error) {
      console.error('Fetch transactions error:', error)
      return res.status(500).json({ message: '获取交易记录失败' })
    }
  }

  if (req.method === 'POST') {
    try {
      const { type, itemName, price, quantity, platform, description, imageUrl, date } = req.body

      if (!type || !itemName || !price) {
        return res.status(400).json({ message: '请填写必填项' })
      }

      const transaction = await prisma.transaction.create({
        data: {
          userId: session.user.id,
          type,
          itemName,
          price: parseFloat(price),
          quantity: quantity || 1,
          platform,
          description,
          imageUrl,
          date: date ? new Date(date) : new Date(),
        }
      })

      return res.status(201).json(transaction)
    } catch (error) {
      console.error('Create transaction error:', error)
      return res.status(500).json({ message: '创建交易记录失败' })
    }
  }

  return res.status(405).json({ message: 'Method not allowed' })
}

