'use client'

import React from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import Navbar from '@/components/Navbar'
import StatsCard from '@/components/StatsCard'
import TransactionModal from '@/components/TransactionModal'
import { 
  Plus, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Package,
  Edit,
  Trash2,
  Filter,
  BarChart3,
  ChevronDown,
  ChevronRight
} from 'lucide-react'
import { format } from 'date-fns'
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts'

interface Transaction {
  id: string
  type: string
  itemName: string
  price: number
  quantity: number
  platform?: string
  description?: string
  imageUrl?: string
  date: string
  rarity?: {
    name: string
    color: string
  }
}

interface Stats {
  totalBuy: number
  totalSell: number
  profit: number
  buyCount: number
  sellCount: number
  totalCount: number
  chartData: Array<{
    month: string
    buy: number
    sell: number
    profit: number
  }>
}

interface ItemStats {
  itemName: string
  buyTotal: number
  buyQuantity: number  // 总量（总买入数量）
  sellTotal: number
  sellQuantity: number  // 卖出数量
  inStock: number  // 在库数量
  profit: number
  profitRate: number
  avgBuyPrice: number
  avgSellPrice: number
  image?: string
  rarity?: {
    id: string
    name: string
    color: string
  }
  type?: 'agent' | 'keychain' | 'tool' | 'weapon'
  description?: string
  transactions: Transaction[]  // 该饰品的所有交易记录
}

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [initialLoading, setInitialLoading] = useState(true)
  const [transactionsLoading, setTransactionsLoading] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null)
  const [filter, setFilter] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const itemsPerPage = 10
  const [platformFilter, setPlatformFilter] = useState('all')
  const [platformOptions, setPlatformOptions] = useState<string[]>([])
  const [itemStats, setItemStats] = useState<ItemStats[]>([])
  const [allItemStats, setAllItemStats] = useState<ItemStats[]>([])  // 保存所有数据用于筛选
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: ''
  })
  const [itemNameFilter, setItemNameFilter] = useState('')  // 饰品名称筛选
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set())

  const toggleExpand = (itemName: string) => {
    const newExpanded = new Set(expandedItems)
    if (newExpanded.has(itemName)) {
      newExpanded.delete(itemName)
    } else {
      newExpanded.add(itemName)
    }
    setExpandedItems(newExpanded)
  }

  // 应用饰品名称筛选
  const applyItemNameFilter = (items: ItemStats[], filter: string) => {
    if (!filter.trim()) {
      setItemStats(items)
      return
    }
    const lowerFilter = filter.toLowerCase()
    const filtered = items.filter(item => 
      item.itemName.toLowerCase().includes(lowerFilter)
    )
    setItemStats(filtered)
  }

  // 当饰品名称筛选改变时，实时筛选
  useEffect(() => {
    if (!itemNameFilter.trim()) {
      setItemStats(allItemStats)
      return
    }
    const lowerFilter = itemNameFilter.toLowerCase()
    const filtered = allItemStats.filter(item => 
      item.itemName.toLowerCase().includes(lowerFilter)
    )
    setItemStats(filtered)
  }, [itemNameFilter, allItemStats])

  const getRarityColorClass = (color?: string): string => {
    if (!color) return ''
    
    const colorMap: { [key: string]: string } = {
      '#eb4b4b': 'border-l-4 border-red-400 bg-red-50',
      '#d32ce6': 'border-l-4 border-purple-400 bg-purple-50',
      '#8847ff': 'border-l-4 border-indigo-400 bg-indigo-50',
      '#4b69ff': 'border-l-4 border-blue-400 bg-blue-50',
      '#5e98d9': 'border-l-4 border-sky-400 bg-sky-50',
    }
    
    return colorMap[color.toLowerCase()] || ''
  }

  const getRarityBadgeClass = (color?: string): string => {
    if (!color) return 'bg-gray-100 text-gray-700 border-gray-300'
    
    const colorMap: { [key: string]: string } = {
      '#eb4b4b': 'bg-red-100 text-red-700 border-red-300',
      '#d32ce6': 'bg-purple-100 text-purple-700 border-purple-300',
      '#8847ff': 'bg-indigo-100 text-indigo-700 border-indigo-300',
      '#4b69ff': 'bg-blue-100 text-blue-700 border-blue-300',
      '#5e98d9': 'bg-sky-100 text-sky-700 border-sky-300',
    }
    
    return colorMap[color.toLowerCase()] || 'bg-gray-100 text-gray-700 border-gray-300'
  }

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    }
  }, [status, router])

  useEffect(() => {
    if (status === 'authenticated') {
      fetchInitialData()
      fetchItemStats()
    }
  }, [status])

  useEffect(() => {
    if (status === 'authenticated' && !initialLoading) {
      fetchItemStats()
    }
  }, [dateRange])

  useEffect(() => {
    if (status === 'authenticated' && !initialLoading) {
      setCurrentPage(1) // 切换筛选时重置到第一页
      fetchTransactions()
    }
  }, [filter, itemNameFilter, platformFilter])

  useEffect(() => {
    if (status === 'authenticated' && !initialLoading) {
      fetchTransactions()
    }
  }, [currentPage])

  const fetchInitialData = async () => {
    setInitialLoading(true)
    try {
      const [transactionsRes, statsRes] = await Promise.all([
        fetch(`/api/transactions?type=${filter}&page=1&limit=${itemsPerPage}`),
        fetch('/api/stats')
      ])

      if (transactionsRes.ok) {
        const data = await transactionsRes.json()
        setTransactions(data.transactions || data)
        if (data.totalPages) {
          setTotalPages(data.totalPages)
        }
      }

      if (statsRes.ok) {
        const data = await statsRes.json()
        setStats(data)
      }
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setInitialLoading(false)
    }
  }

  const fetchTransactions = async () => {
    setTransactionsLoading(true)
    try {
      const params = new URLSearchParams({
        type: filter,
        page: currentPage.toString(),
        limit: itemsPerPage.toString(),
      })
      
      if (itemNameFilter) {
        params.append('itemName', itemNameFilter)
      }
      
      if (platformFilter && platformFilter !== 'all') {
        params.append('platform', platformFilter)
      }
      
      const res = await fetch(`/api/transactions?${params.toString()}`)
      if (res.ok) {
        const data = await res.json()
        setTransactions(data.transactions || data)
        if (data.totalPages) {
          setTotalPages(data.totalPages)
        }
        
        // 获取平台选项
        if (data.platforms && data.platforms.length > 0) {
          setPlatformOptions(data.platforms)
        }
      }
    } catch (error) {
      console.error('Failed to fetch transactions:', error)
    } finally {
      setTransactionsLoading(false)
    }
  }

  const fetchData = async () => {
    setInitialLoading(true)
    try {
      const [transactionsRes, statsRes] = await Promise.all([
        fetch(`/api/transactions?type=${filter}&page=${currentPage}&limit=${itemsPerPage}`),
        fetch('/api/stats')
      ])

      if (transactionsRes.ok) {
        const data = await transactionsRes.json()
        setTransactions(data.transactions || data)
        if (data.totalPages) {
          setTotalPages(data.totalPages)
        }
      }

      if (statsRes.ok) {
        const data = await statsRes.json()
        setStats(data)
      }
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setInitialLoading(false)
    }
  }

  const fetchItemStats = async () => {
    try {
      const params = new URLSearchParams()
      if (dateRange.startDate) {
        params.append('startDate', dateRange.startDate)
      }
      if (dateRange.endDate) {
        params.append('endDate', dateRange.endDate)
      }

      const res = await fetch(`/api/item-stats?${params.toString()}`)
      if (res.ok) {
        const data = await res.json()
        setAllItemStats(data.items || [])  // 保存所有数据
        // 应用饰品名称筛选
        applyItemNameFilter(data.items || [], itemNameFilter)
      }
    } catch (error) {
      console.error('Failed to fetch item stats:', error)
    }
  }

  const handleAddTransaction = async (transaction: Omit<Transaction, 'id'>, batchCount?: number, prices?: number[]) => {
    try {
      // 批量创建
      if (batchCount && batchCount > 1 && prices && prices.length > 0) {
        const promises = []
        for (let i = 0; i < prices.length; i++) {
          promises.push(
            fetch('/api/transactions', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                ...transaction,
                price: prices[i], // 使用对应的价格
                quantity: 1, // 批量模式下每条数量固定为 1
                itemName: transaction.itemName || `待填写 #${i + 1}`,
              }),
            })
          )
        }
        
        await Promise.all(promises)
        setIsModalOpen(false)
        fetchData()
        fetchItemStats()  // 刷新统计数据
      } else {
        // 单条创建
        const res = await fetch('/api/transactions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(transaction),
        })

        if (res.ok) {
          setIsModalOpen(false)
          fetchData()
          fetchItemStats()  // 刷新统计数据
        }
      }
    } catch (error) {
      console.error('Failed to add transaction:', error)
    }
  }

  const handleEditTransaction = async (transaction: Omit<Transaction, 'id'>) => {
    if (!editingTransaction) return

    try {
      console.log('Editing transaction:', editingTransaction.id, transaction)
      
      const res = await fetch(`/api/transactions/${editingTransaction.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(transaction),
      })

      if (res.ok) {
        setIsModalOpen(false)
        setEditingTransaction(null)
        fetchData()
        fetchItemStats()  // 刷新统计数据
      } else {
        const error = await res.json()
        console.error('Failed to update transaction:', error)
        alert(`更新失败: ${error.message || '未知错误'}`)
      }
    } catch (error) {
      console.error('Failed to update transaction:', error)
      alert('更新失败，请检查网络连接')
    }
  }

  const handleDeleteTransaction = async (id: string) => {
    if (!confirm('确定要删除这条交易记录吗？')) return

    try {
      const res = await fetch(`/api/transactions/${id}`, {
        method: 'DELETE',
      })

      if (res.ok) {
        fetchData()
        fetchItemStats()  // 刷新统计数据
      }
    } catch (error) {
      console.error('Failed to delete transaction:', error)
    }
  }

  const openEditModal = (transaction: Transaction) => {
    setEditingTransaction(transaction)
    setIsModalOpen(true)
  }

  const openAddModal = () => {
    setEditingTransaction(null)
    setIsModalOpen(true)
  }

  if (status === 'loading' || initialLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"></div>
          <p className="mt-4 text-gray-600">加载中...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <main className="mx-auto max-w-7xl px-3 sm:px-4 py-4 sm:py-8 lg:px-8">
        {/* Stats Cards */}
        {stats && (
          <div className="mb-4 sm:mb-8 grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            <StatsCard
              title="总买入"
              value={`¥${stats.totalBuy.toFixed(2)}`}
              icon={TrendingDown}
              color="red"
              change={`${stats.buyCount} 笔交易`}
            />
            <StatsCard
              title="总卖出"
              value={`¥${stats.totalSell.toFixed(2)}`}
              icon={TrendingUp}
              color="green"
              change={`${stats.sellCount} 笔交易`}
            />
            <StatsCard
              title="盈亏"
              value={`¥${stats.profit.toFixed(2)}`}
              icon={DollarSign}
              color={stats.profit >= 0 ? 'green' : 'red'}
              trend={stats.profit >= 0 ? 'up' : 'down'}
            />
            <StatsCard
              title="交易总数"
              value={stats.totalCount.toString()}
              icon={Package}
              color="purple"
            />
          </div>
        )}

        {/* 饰品盈亏统计 */}
        <div className="mb-4 sm:mb-8 rounded-xl bg-white p-3 sm:p-6 shadow-sm">
          <div className="mb-3 sm:mb-4">
            <div className="flex items-center justify-between mb-3 sm:mb-0">
              <h3 className="flex items-center gap-2 text-base sm:text-lg font-semibold text-gray-900">
                <BarChart3 className="h-4 w-4 sm:h-5 sm:w-5" />
                饰品盈亏统计
              </h3>
              <button
                onClick={openAddModal}
                className="flex sm:hidden items-center gap-1 rounded-lg bg-gradient-to-r from-blue-500 to-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-lg transition hover:from-blue-600 hover:to-indigo-700 active:from-blue-700 active:to-indigo-800 touch-manipulation"
              >
                <Plus className="h-3 w-3" />
                新增
              </button>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 sm:flex-wrap">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <label htmlFor="itemNameFilter" className="text-xs sm:text-sm text-gray-600 whitespace-nowrap">饰品名称：</label>
                <div className="relative flex-1 sm:flex-none">
                  <input
                    id="itemNameFilter"
                    type="text"
                    value={itemNameFilter}
                    onChange={(e) => setItemNameFilter(e.target.value)}
                    placeholder="搜索饰品名称..."
                    className="w-full sm:min-w-[200px] rounded-lg border border-gray-300 bg-white px-2 sm:px-3 py-1.5 sm:py-2 pl-8 sm:pl-10 text-xs sm:text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <Filter className="absolute left-2 sm:left-3 top-1.5 sm:top-2.5 h-3 w-3 sm:h-4 sm:w-4 text-gray-400" />
                </div>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <label htmlFor="startDate" className="text-xs sm:text-sm text-gray-600 whitespace-nowrap">开始日期：</label>
                <input
                  id="startDate"
                  type="date"
                  value={dateRange.startDate || ''}
                  onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
                  className="flex-1 sm:flex-none rounded-lg border border-gray-300 bg-white px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 sm:min-w-[140px]"
                />
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <label htmlFor="endDate" className="text-xs sm:text-sm text-gray-600 whitespace-nowrap">结束日期：</label>
                <input
                  id="endDate"
                  type="date"
                  value={dateRange.endDate || ''}
                  onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
                  className="flex-1 sm:flex-none rounded-lg border border-gray-300 bg-white px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 sm:min-w-[140px]"
                />
              </div>
              {(dateRange.startDate || dateRange.endDate || itemNameFilter) && (
                <button
                  onClick={() => {
                    setDateRange({ startDate: '', endDate: '' })
                    setItemNameFilter('')
                  }}
                  className="text-xs sm:text-sm text-gray-600 hover:text-gray-900 whitespace-nowrap px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg border border-gray-300 hover:bg-gray-50 active:bg-gray-100 transition w-full sm:w-auto touch-manipulation"
                >
                  清除筛选
                </button>
              )}
              <button
                onClick={openAddModal}
                className="hidden sm:flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-500 to-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-lg transition hover:from-blue-600 hover:to-indigo-700 active:from-blue-700 active:to-indigo-800 whitespace-nowrap touch-manipulation"
              >
                <Plus className="h-4 w-4" />
                新增交易
              </button>
            </div>
          </div>

          {itemStats.length > 0 ? (
            <>
              {/* 移动端卡片布局 */}
              <div className="block sm:hidden space-y-3">
                {itemStats.map((item, index) => {
                  const isExpanded = expandedItems.has(item.itemName)
                  return (
                    <div
                      key={index}
                      className={`rounded-lg border border-gray-200 bg-white shadow-sm ${
                        item.rarity?.color ? 'border-l-4' : ''
                      }`}
                      style={{
                        borderLeftColor: item.rarity?.color || undefined
                      }}
                    >
                      <div
                        className="p-3 cursor-pointer"
                        onClick={() => toggleExpand(item.itemName)}
                      >
                        <div className="flex items-start gap-2">
                          <button className="text-gray-400 mt-1">
                            {isExpanded ? (
                              <ChevronDown className="h-4 w-4" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                          </button>
                          {item.image && (
                            <img
                              src={item.image}
                              alt={item.itemName}
                              className="h-10 w-10 object-contain rounded bg-gray-50 flex-shrink-0"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none'
                              }}
                            />
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium text-gray-900 truncate">
                              {item.itemName}
                            </div>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                              {item.rarity && (
                                <span 
                                  className="text-xs px-1.5 py-0.5 rounded-full border"
                                  style={{
                                    backgroundColor: `${item.rarity.color}20`,
                                    borderColor: item.rarity.color,
                                    color: item.rarity.color
                                  }}
                                >
                                  {item.rarity.name}
                                </span>
                              )}
                              {item.type && (
                                <span className="text-xs text-gray-500">
                                  {item.type === 'agent' ? '探员' : 
                                   item.type === 'keychain' ? '挂件' : 
                                   item.type === 'tool' ? '工具' : '武器'}
                                </span>
                              )}
                            </div>
                            <div className="grid grid-cols-3 gap-2 mt-2 text-xs">
                              <div>
                                <div className="text-gray-500">总量</div>
                                <div className="font-medium text-gray-900">{item.buyQuantity}</div>
                              </div>
                              <div>
                                <div className="text-gray-500">卖出</div>
                                <div className="font-medium text-gray-600">{item.sellQuantity}</div>
                              </div>
                              <div>
                                <div className="text-gray-500">在库</div>
                                <div className="font-medium text-gray-900">{item.inStock}</div>
                              </div>
                            </div>
                            <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">
                              <div>
                                <div className="text-xs text-gray-500">盈亏</div>
                                <div className={`text-sm font-semibold ${
                                  item.profit >= 0 ? 'text-green-600' : 'text-red-600'
                                }`}>
                                  {item.profit >= 0 ? '+' : ''}¥{item.profit.toFixed(2)}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-xs text-gray-500">盈亏率</div>
                                <div className={`text-sm font-semibold ${
                                  item.profitRate >= 0 ? 'text-green-600' : 'text-red-600'
                                }`}>
                                  {item.profitRate >= 0 ? '+' : ''}{item.profitRate.toFixed(2)}%
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                      {/* 展开的交易记录详情 - 移动端 */}
                      {isExpanded && item.transactions && item.transactions.length > 0 && (
                        <div className="px-3 pb-3 border-t border-gray-100">
                          <div className="pt-2 space-y-2">
                            {item.transactions.map((tx) => (
                              <div
                                key={tx.id}
                                className="flex items-center justify-between p-2 bg-gray-50 rounded text-xs"
                              >
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${
                                      tx.type === 'buy' 
                                        ? 'bg-blue-100 text-blue-800' 
                                        : 'bg-green-100 text-green-800'
                                    }`}>
                                      {tx.type === 'buy' ? '买入' : '卖出'}
                                    </span>
                                    <span className="text-gray-900">¥{tx.price.toFixed(2)}</span>
                                    <span className="text-gray-500">×{tx.quantity}</span>
                                  </div>
                                  <div className="text-gray-500">
                                    {tx.platform || '-'} · {format(new Date(tx.date), 'yyyy-MM-dd')}
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 ml-2">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      setEditingTransaction(tx)
                                      setIsModalOpen(true)
                                    }}
                                    className="text-blue-600 hover:text-blue-800 active:text-blue-900 p-1.5 touch-manipulation"
                                  >
                                    <Edit className="h-3 w-3" />
                                  </button>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      handleDeleteTransaction(tx.id)
                                    }}
                                    className="text-red-600 hover:text-red-800 active:text-red-900 p-1.5 touch-manipulation"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              {/* 桌面端表格布局 */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 sm:px-6 py-2 sm:py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        饰品名称
                      </th>
                      <th className="px-3 sm:px-6 py-2 sm:py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                        总量
                      </th>
                      <th className="px-3 sm:px-6 py-2 sm:py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                        卖出
                      </th>
                      <th className="px-3 sm:px-6 py-2 sm:py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                        在库
                      </th>
                      <th className="px-3 sm:px-6 py-2 sm:py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                        盈亏
                      </th>
                      <th className="px-3 sm:px-6 py-2 sm:py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">
                        盈亏率
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {itemStats.map((item, index) => {
                      const isExpanded = expandedItems.has(item.itemName)
                      return (
                        <React.Fragment key={index}>
                          <tr 
                            className={`hover:bg-gray-50 cursor-pointer ${
                              item.rarity?.color 
                                ? getRarityColorClass(item.rarity.color).replace('border-l-4', '').replace('bg-', 'bg-opacity-10 bg-')
                                : ''
                            }`}
                            style={{
                              borderLeft: item.rarity?.color ? `4px solid ${item.rarity.color}` : undefined
                            }}
                            onClick={() => toggleExpand(item.itemName)}
                          >
                            <td className="whitespace-nowrap px-3 sm:px-6 py-3 sm:py-4">
                              <div className="flex items-center gap-2 sm:gap-3">
                                <button className="text-gray-400 hover:text-gray-600">
                                  {isExpanded ? (
                                    <ChevronDown className="h-4 w-4" />
                                  ) : (
                                    <ChevronRight className="h-4 w-4" />
                                  )}
                                </button>
                                {/* 饰品图片 */}
                                {item.image && (
                                  <img
                                    src={item.image}
                                    alt={item.itemName}
                                    className="h-10 w-10 sm:h-12 sm:w-12 object-contain rounded bg-gray-50"
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none'
                                    }}
                                  />
                                )}
                                <div className="flex-1 min-w-0">
                                  <div className="text-xs sm:text-sm font-medium text-gray-900 truncate">
                                    {item.itemName}
                                  </div>
                                  {/* 稀有度和类型 */}
                                  <div className="flex items-center gap-2 mt-1">
                                    {item.rarity && (
                                      <span 
                                        className="text-xs px-1.5 sm:px-2 py-0.5 rounded-full border"
                                        style={{
                                          backgroundColor: `${item.rarity.color}20`,
                                          borderColor: item.rarity.color,
                                          color: item.rarity.color
                                        }}
                                      >
                                        {item.rarity.name}
                                      </span>
                                    )}
                                    {item.type && (
                                      <span className="text-xs text-gray-500">
                                        {item.type === 'agent' ? '探员' : 
                                         item.type === 'keychain' ? '挂件' : 
                                         item.type === 'tool' ? '工具' : '武器'}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm text-gray-900">
                              {item.buyQuantity}
                            </td>
                            <td className="whitespace-nowrap px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm text-gray-500">
                              {item.sellQuantity}
                            </td>
                            <td className="whitespace-nowrap px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm text-gray-900">
                              {item.inStock}
                            </td>
                            <td className={`whitespace-nowrap px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm font-semibold ${
                              item.profit >= 0 ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {item.profit >= 0 ? '+' : ''}¥{item.profit.toFixed(2)}
                            </td>
                            <td className={`whitespace-nowrap px-3 sm:px-6 py-3 sm:py-4 text-right text-xs sm:text-sm font-semibold ${
                              item.profitRate >= 0 ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {item.profitRate >= 0 ? '+' : ''}{item.profitRate.toFixed(2)}%
                            </td>
                          </tr>
                        {/* 展开的交易记录详情 */}
                        {isExpanded && item.transactions && item.transactions.length > 0 && (
                          <tr key={`${index}-detail`}>
                            <td colSpan={6} className="px-6 py-4 bg-gray-50">
                              <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                  <thead>
                                    <tr className="text-left text-xs text-gray-500">
                                      <th className="px-4 py-2">类型</th>
                                      <th className="px-4 py-2">价格</th>
                                      <th className="px-4 py-2">数量</th>
                                      <th className="px-4 py-2">平台</th>
                                      <th className="px-4 py-2">日期</th>
                                      <th className="px-4 py-2">操作</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-gray-200">
                                    {item.transactions.map((tx) => (
                                      <tr key={tx.id} className="hover:bg-gray-100">
                                        <td className="px-4 py-2">
                                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                                            tx.type === 'buy' 
                                              ? 'bg-blue-100 text-blue-800' 
                                              : 'bg-green-100 text-green-800'
                                          }`}>
                                            {tx.type === 'buy' ? '买入' : '卖出'}
                                          </span>
                                        </td>
                                        <td className="px-4 py-2 text-gray-900">¥{tx.price.toFixed(2)}</td>
                                        <td className="px-4 py-2 text-gray-500">{tx.quantity}</td>
                                        <td className="px-4 py-2 text-gray-500">{tx.platform || '-'}</td>
                                        <td className="px-4 py-2 text-gray-500">
                                          {format(new Date(tx.date), 'yyyy-MM-dd')}
                                        </td>
                                        <td className="px-4 py-2">
                                          <div className="flex items-center gap-2">
                                            <button
                                              onClick={(e) => {
                                                e.stopPropagation()
                                                setEditingTransaction(tx)
                                                setIsModalOpen(true)
                                              }}
                                              className="text-blue-600 hover:text-blue-800 active:text-blue-900 p-1.5 touch-manipulation"
                                            >
                                              <Edit className="h-4 w-4" />
                                            </button>
                                            <button
                                              onClick={(e) => {
                                                e.stopPropagation()
                                                handleDeleteTransaction(tx.id)
                                              }}
                                              className="text-red-600 hover:text-red-800 active:text-red-900 p-1.5 touch-manipulation"
                                            >
                                              <Trash2 className="h-4 w-4" />
                                            </button>
                                          </div>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    )
                  })}
                </tbody>
              </table>
            </div>
            </>
          ) : (
            <div className="py-12 text-center">
              <BarChart3 className="mx-auto h-12 w-12 text-gray-400" />
              <p className="mt-2 text-gray-600">暂无数据</p>
              <p className="mt-1 text-sm text-gray-500">
                {dateRange.startDate || dateRange.endDate 
                  ? '当前时间范围内没有交易记录' 
                  : '还没有交易记录，快去添加吧'}
              </p>
            </div>
          )}
        </div>
      </main>

      <TransactionModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setEditingTransaction(null)
        }}
        onSubmit={editingTransaction ? handleEditTransaction : handleAddTransaction}
        transaction={editingTransaction}
      />
    </div>
  )
}

