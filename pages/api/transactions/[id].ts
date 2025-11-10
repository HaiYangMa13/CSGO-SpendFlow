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

  const { id } = req.query

  if (!id || typeof id !== 'string') {
    console.error('Invalid ID:', id)
    return res.status(400).json({ message: '无效的ID' })
  }

  if (req.method === 'PUT') {
    try {
      const { type, itemName, price, quantity, platform, description, imageUrl, date } = req.body
      
      console.log('PUT request for ID:', id)
      console.log('Request body:', req.body)

      // Verify ownership
      const existing = await prisma.transaction.findUnique({
        where: { id }
      })

      console.log('Existing transaction:', existing)

      if (!existing) {
        return res.status(404).json({ message: '交易记录不存在' })
      }

      if (existing.userId !== session.user.id) {
        return res.status(403).json({ message: '无权限修改此记录' })
      }

      const transaction = await prisma.transaction.update({
        where: { id },
        data: {
          type,
          itemName,
          price: typeof price === 'number' ? price : parseFloat(price),
          quantity: typeof quantity === 'number' ? quantity : parseInt(quantity),
          platform: platform || null,
          description: description || null,
          imageUrl: imageUrl || null,
          date: date ? new Date(date) : undefined,
        }
      })

      return res.status(200).json(transaction)
    } catch (error) {
      console.error('Update transaction error:', error)
      return res.status(500).json({ message: '更新交易记录失败' })
    }
  }

  if (req.method === 'DELETE') {
    try {
      // Verify ownership
      const existing = await prisma.transaction.findUnique({
        where: { id }
      })

      if (!existing || existing.userId !== session.user.id) {
        return res.status(404).json({ message: '交易记录不存在' })
      }

      await prisma.transaction.delete({
        where: { id }
      })

      return res.status(200).json({ message: '删除成功' })
    } catch (error) {
      console.error('Delete transaction error:', error)
      return res.status(500).json({ message: '删除交易记录失败' })
    }
  }

  return res.status(405).json({ message: 'Method not allowed' })
}

