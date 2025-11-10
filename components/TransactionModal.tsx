'use client'

import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import { format } from 'date-fns'
import { getDefaultItems } from '@/lib/csgo-items'

interface Transaction {
  id?: string
  type: string
  itemName: string
  price: number
  quantity: number
  platform?: string
  description?: string
  imageUrl?: string
  date: string
}

interface TransactionModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (transaction: Omit<Transaction, 'id'>, batchCount?: number, prices?: number[]) => void
  transaction?: Transaction | null
}

interface CSGOItem {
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
}

export default function TransactionModal({ isOpen, onClose, onSubmit, transaction }: TransactionModalProps) {
  const [formData, setFormData] = useState({
    type: 'buy',
    itemName: '',
    price: '',
    quantity: '1',
    platform: '',
    description: '',
    imageUrl: '',
    date: format(new Date(), 'yyyy-MM-dd'),
  })
  const [totalPrice, setTotalPrice] = useState('')
  const [itemSuggestions, setItemSuggestions] = useState<string[]>(getDefaultItems())
  const [batchMode, setBatchMode] = useState(false)
  const [batchPrices, setBatchPrices] = useState('')
  const [showItemDropdown, setShowItemDropdown] = useState(false)
  const [filteredItems, setFilteredItems] = useState<string[]>([])
  const [filteredItemsWithDetails, setFilteredItemsWithDetails] = useState<CSGOItem[]>([])
  const [selectedItemDetail, setSelectedItemDetail] = useState<CSGOItem | null>(null)

  useEffect(() => {
    if (transaction) {
      const qty = transaction.quantity
      const unitPrice = transaction.price
      const total = (unitPrice * qty).toFixed(2)
      
      setFormData({
        type: transaction.type,
        itemName: transaction.itemName,
        price: unitPrice.toString(),
        quantity: qty.toString(),
        platform: transaction.platform || '',
        description: transaction.description || '',
        imageUrl: transaction.imageUrl || '',
        date: format(new Date(transaction.date), 'yyyy-MM-dd'),
      })
      setTotalPrice(total)
    } else {
      setFormData({
        type: 'buy',
        itemName: '',
        price: '',
        quantity: '1',
        platform: '',
        description: '',
        imageUrl: '',
        date: format(new Date(), 'yyyy-MM-dd'),
      })
      setTotalPrice('')
    }
  }, [transaction, isOpen])

  // 获取饰品建议列表
  useEffect(() => {
    if (isOpen) {
      fetchItemSuggestions()
    }
  }, [isOpen])

  const fetchItemSuggestions = async () => {
    try {
      const res = await fetch('/api/csgo-items')
      if (res.ok) {
        const data = await res.json()
        setItemSuggestions(data.items)
      }
    } catch (error) {
      console.error('Failed to fetch item suggestions:', error)
      // 失败时使用默认列表
      setItemSuggestions(getDefaultItems())
    }
  }

  // 搜索饰品（带详情）
  const searchItemsWithDetails = async (query: string) => {
    if (!query.trim()) {
      setFilteredItemsWithDetails([])
      return
    }

    try {
      const res = await fetch(`/api/csgo-items?query=${encodeURIComponent(query)}`)
      if (res.ok) {
        const data = await res.json()
        setFilteredItemsWithDetails(data.items || [])
      }
    } catch (error) {
      console.error('Failed to search items:', error)
      setFilteredItemsWithDetails([])
    }
  }

  const handleItemNameChange = (value: string) => {
    setFormData({ ...formData, itemName: value })
    
    if (value.trim()) {
      // 本地过滤
      const filtered = itemSuggestions.filter(item =>
        item.toLowerCase().includes(value.toLowerCase())
      ).slice(0, 10) // 最多显示 10 个建议
      setFilteredItems(filtered)
      
      // 异步获取详细信息
      searchItemsWithDetails(value)
      
      setShowItemDropdown(true)
    } else {
      setFilteredItems([])
      setFilteredItemsWithDetails([])
      setSelectedItemDetail(null)
      setShowItemDropdown(false)
    }
  }

  const handleSelectItem = (itemName: string, item?: CSGOItem) => {
    setFormData({ 
      ...formData, 
      itemName,
      imageUrl: item?.image || formData.imageUrl
    })
    setSelectedItemDetail(item || null)
    setShowItemDropdown(false)
  }

  const getRarityColorClass = (color?: string): string => {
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

  const handleDeleteItem = async (itemName: string) => {
    if (!confirm(`确定要从历史记录中删除"${itemName}"吗？`)) {
      return
    }

    try {
      const res = await fetch('/api/csgo-items', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemName }),
      })

      if (res.ok) {
        // 更新本地列表
        const updatedItems = itemSuggestions.filter(item => item !== itemName)
        setItemSuggestions(updatedItems)
        setFilteredItems(filteredItems.filter(item => item !== itemName))
      }
    } catch (error) {
      console.error('Failed to delete item:', error)
      alert('删除失败')
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (batchMode && batchPrices) {
      // 批量模式：解析价格和数量（支持 价格*数量 格式）
      const items = batchPrices
        .split(/[,，\s\n]+/)
        .map(p => p.trim())
        .filter(p => p)
        .map(p => {
          const match = p.match(/^([\d.]+)(?:\*(\d+))?$/)
          if (match) {
            return {
              price: parseFloat(match[1]),
              count: match[2] ? parseInt(match[2]) : 1
            }
          }
          return null
        })
        .filter((item): item is { price: number; count: number } => item !== null && !isNaN(item.price))
      
      if (items.length === 0) {
        alert('请输入有效的价格')
        return
      }
      
      // 展开为完整的价格数组（考虑数量）
      const prices: number[] = []
      items.forEach(item => {
        for (let i = 0; i < item.count; i++) {
          prices.push(item.price)
        }
      })
      
      // 传递价格数组
      onSubmit({
        ...formData,
        price: prices[0],
        quantity: 1, // 批量模式下每条数量固定为 1
      }, prices.length, prices)
    } else {
      // 单条模式
      onSubmit({
        ...formData,
        price: parseFloat(formData.price),
        quantity: parseInt(formData.quantity),
      })
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-3 sm:p-4">
      <div className="max-h-[95vh] sm:max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl sm:rounded-2xl bg-white shadow-xl">
        <div className="sticky top-0 border-b border-gray-200 bg-white p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-2xl font-bold text-gray-900">
              {transaction ? '编辑交易记录' : batchMode ? '批量新增交易' : '新增交易记录'}
            </h2>
            <button
              onClick={onClose}
              className="rounded-full p-1.5 sm:p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 touch-manipulation"
            >
              <X className="h-5 w-5 sm:h-6 sm:w-6" />
            </button>
          </div>
          
          {/* 批量模式切换 - 只在新增时显示 */}
          {!transaction && (
            <div className="mt-3 sm:mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setBatchMode(false)}
                className={`flex-1 rounded-lg border-2 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium transition touch-manipulation ${
                  !batchMode
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400 active:bg-gray-50'
                }`}
              >
                单条记录
              </button>
              <button
                type="button"
                onClick={() => setBatchMode(true)}
                className={`flex-1 rounded-lg border-2 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium transition touch-manipulation ${
                  batchMode
                    ? 'border-purple-500 bg-purple-50 text-purple-700'
                    : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400 active:bg-gray-50'
                }`}
              >
                批量新增
              </button>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6">
          <div className="space-y-3 sm:space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">交易类型 *</label>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, type: 'buy' })}
                  className={`rounded-lg border-2 px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base font-medium transition touch-manipulation ${
                    formData.type === 'buy'
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400 active:bg-gray-50'
                  }`}
                >
                  买入
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, type: 'sell' })}
                  className={`rounded-lg border-2 px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base font-medium transition touch-manipulation ${
                    formData.type === 'sell'
                      ? 'border-green-500 bg-green-50 text-green-700'
                      : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400 active:bg-gray-50'
                  }`}
                >
                  卖出
                </button>
              </div>
            </div>

            {/* 批量模式提示 */}
            {batchMode && (
              <div className="rounded-lg bg-purple-50 p-2.5 sm:p-3 border border-purple-200">
                <div className="flex items-start gap-2">
                  <span className="text-purple-600 font-medium text-xs sm:text-sm">💡 批量模式：</span>
                  <div className="text-xs sm:text-sm text-purple-700 flex-1">
                    <div>填写多个单价（用逗号或换行分隔）</div>
                    <div className="mt-1">
                      支持 <code className="bg-purple-100 px-1 rounded text-xs">价格*数量</code> 格式，
                      例如 <code className="bg-purple-100 px-1 rounded text-xs">347*3</code> 表示 347 元的 3 条记录
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 饰品名称 - 批量模式下可选 */}
            <div className="relative">
              <label htmlFor="itemName" className="block text-sm font-medium text-gray-700">
                饰品名称 {batchMode ? '(可选)' : '*'}
              </label>
              <input
                id="itemName"
                type="text"
                required={!batchMode}
                value={formData.itemName}
                onChange={(e) => handleItemNameChange(e.target.value)}
                onFocus={() => {
                  if (formData.itemName.trim()) {
                    setShowItemDropdown(true)
                  }
                }}
                onBlur={() => {
                  // 延迟关闭，以便点击删除按钮
                  setTimeout(() => setShowItemDropdown(false), 200)
                }}
                className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
                placeholder={batchMode ? "批量模式下可不填" : "输入饰品名称"}
              />
              
              {/* 下拉建议列表（带图片和稀有度） */}
              {showItemDropdown && (filteredItemsWithDetails.length > 0 || filteredItems.length > 0) && (
                <div className="absolute z-10 mt-1 w-full rounded-lg border border-gray-300 bg-white shadow-lg max-h-80 overflow-y-auto">
                  {/* 优先显示带详情的结果 */}
                  {filteredItemsWithDetails.length > 0 ? (
                    filteredItemsWithDetails.map((item, index) => (
                      <div
                        key={item.id || index}
                        className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 cursor-pointer group border-b border-gray-100 last:border-0"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handleSelectItem(item.name, item)}
                      >
                        {/* 饰品图片 */}
                        {item.image && (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="h-12 w-12 object-contain rounded bg-gray-50"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none'
                            }}
                          />
                        )}
                        
                        {/* 饰品信息 */}
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm text-gray-900 truncate">
                            {item.name}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            {item.rarity && (
                              <span className={`text-xs px-2 py-0.5 rounded-full border ${getRarityColorClass(item.rarity.color)}`}>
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
                    ))
                  ) : (
                    /* 回退到简单列表 */
                    filteredItems.map((item, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between px-4 py-2 hover:bg-gray-50 cursor-pointer group"
                        onMouseDown={(e) => e.preventDefault()}
                      >
                        <span
                          className="flex-1 text-sm text-gray-900"
                          onClick={() => handleSelectItem(item)}
                        >
                          {item}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDeleteItem(item)
                          }}
                          className="ml-2 text-red-500 hover:text-red-700 opacity-0 group-hover:opacity-100 transition-opacity"
                          title="删除此项"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* 选中的饰品详情预览 */}
              {selectedItemDetail && (
                <div className="mt-3 rounded-lg border border-blue-200 bg-blue-50 p-3">
                  <div className="flex items-center gap-3">
                    {selectedItemDetail.image && (
                      <img
                        src={selectedItemDetail.image}
                        alt={selectedItemDetail.name}
                        className="h-16 w-16 object-contain rounded bg-white"
                      />
                    )}
                    <div className="flex-1">
                      <div className="font-medium text-sm text-gray-900">
                        {selectedItemDetail.name}
                      </div>
                      {selectedItemDetail.rarity && (
                        <div className="mt-1">
                          <span className={`text-xs px-2 py-1 rounded-full border ${getRarityColorClass(selectedItemDetail.rarity.color)}`}>
                            {selectedItemDetail.rarity.name}
                          </span>
                        </div>
                      )}
                      {selectedItemDetail.description && (
                        <div className="mt-1 text-xs text-gray-600 line-clamp-2">
                          {selectedItemDetail.description}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-4">
              {batchMode ? (
                // 批量模式：填写多个单价（支持 价格*数量 格式）
                <>
                  <div>
                    <label htmlFor="batchPrices" className="block text-sm font-medium text-gray-700">
                      单价列表 (¥) *
                    </label>
                    <textarea
                      id="batchPrices"
                      rows={5}
                      required
                      value={batchPrices}
                      onChange={(e) => setBatchPrices(e.target.value)}
                      className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                      placeholder="输入多个价格，每行一个或用逗号分隔&#10;例如：&#10;347.00&#10;258.50*3&#10;190.00"
                    />
                    <p className="mt-1 text-xs text-gray-500 leading-relaxed">
                      支持 <code className="bg-gray-100 px-1 rounded">价格*数量</code> 格式（如 <code className="bg-gray-100 px-1 rounded">347*3</code>），
                      逗号、空格或换行分隔，最多 50 条
                    </p>
                  </div>

                  {/* 批量总价预览 */}
                  {batchPrices && (() => {
                    // 解析价格和数量
                    const items = batchPrices
                      .split(/[,，\s\n]+/)
                      .map(p => p.trim())
                      .filter(p => p)
                      .map(p => {
                        // 支持 价格*数量 格式
                        const match = p.match(/^([\d.]+)(?:\*(\d+))?$/)
                        if (match) {
                          return {
                            price: parseFloat(match[1]),
                            count: match[2] ? parseInt(match[2]) : 1
                          }
                        }
                        return null
                      })
                      .filter((item): item is { price: number; count: number } => item !== null && !isNaN(item.price))
                    
                    // 计算总记录数和总价
                    const totalRecords = items.reduce((sum, item) => sum + item.count, 0)
                    const totalAmount = items.reduce((sum, item) => sum + item.price * item.count, 0)
                    
                    return items.length > 0 ? (
                      <div className="rounded-lg bg-purple-50 p-4 border border-purple-200">
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-700">解析到的价格：</span>
                            <span className="font-medium">{items.length} 个</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-700">将创建：</span>
                            <span className="font-medium text-purple-600">{totalRecords} 条记录</span>
                          </div>
                          {totalRecords <= 10 && (
                            <div className="mt-2 pt-2 border-t border-purple-200">
                              <div className="text-xs text-gray-600 space-y-1">
                                {items.map((item, idx) => (
                                  <div key={idx} className="flex justify-between">
                                    <span>#{idx + 1}</span>
                                    <span>
                                      ¥{item.price.toFixed(2)}
                                      {item.count > 1 && ` × ${item.count}`}
                                      {' = '}¥{(item.price * item.count).toFixed(2)}
                                      {item.count > 1 && ` (${item.count}条)`}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          <div className="border-t border-purple-200 pt-2 mt-2"></div>
                          <div className="flex justify-between items-center">
                            <span className="text-gray-900 font-medium">总支出：</span>
                            <span className="text-2xl font-bold text-purple-600">
                              ¥{totalAmount.toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : null
                  })()}
                </>
              ) : (
                // 单条模式：原有的总价计算
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="totalPrice" className="block text-sm font-medium text-gray-700">
                        总价 (¥) *
                      </label>
                      <input
                        id="totalPrice"
                        type="number"
                        step="0.01"
                        required
                        value={totalPrice}
                        onChange={(e) => {
                          const total = e.target.value
                          setTotalPrice(total)
                          if (total && formData.quantity) {
                            const unitPrice = (parseFloat(total) / parseInt(formData.quantity)).toFixed(2)
                            setFormData({ ...formData, price: unitPrice })
                          }
                        }}
                        className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="0.00"
                      />
                    </div>

                    <div>
                      <label htmlFor="quantity" className="block text-sm font-medium text-gray-700">
                        数量 *
                      </label>
                      <input
                        id="quantity"
                        type="number"
                        min="1"
                        required
                        value={formData.quantity}
                        onChange={(e) => {
                          const qty = e.target.value
                          setFormData({ ...formData, quantity: qty })
                          if (totalPrice && qty) {
                            const unitPrice = (parseFloat(totalPrice) / parseInt(qty)).toFixed(2)
                            setFormData({ ...formData, quantity: qty, price: unitPrice })
                          }
                        }}
                        className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  {formData.price && (
                    <div className="rounded-lg bg-green-50 p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-700">单价：</span>
                        <span className="text-2xl font-bold text-green-600">
                          ¥{formData.price}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-gray-500">
                        = ¥{totalPrice || '0'} ÷ {formData.quantity || '1'}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label htmlFor="platform" className="block text-sm font-medium text-gray-700">
                  交易平台
                </label>
                <select
                  id="platform"
                  value={formData.platform}
                  onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
                  className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 sm:px-4 py-2.5 sm:py-2 text-sm sm:text-base text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-150 touch-manipulation"
                >
                  <option value="">请选择平台</option>
                  <option value="Steam 社区市场">Steam 社区市场</option>
                  <option value="Buff">Buff</option>
                  <option value="C5Game">C5Game</option>
                  <option value="IGXE">IGXE</option>
                  <option value="ECO">ECO</option>
                  <option value="悠悠有品">悠悠有品</option>
                  <option value="玩家交易">玩家交易</option>
                  <option value="其他">其他</option>
                </select>
              </div>

              <div>
                <label htmlFor="date" className="block text-sm font-medium text-gray-700">
                  交易日期 *
                </label>
                <input
                  id="date"
                  type="date"
                  required
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 sm:px-4 py-2.5 sm:py-2 text-sm sm:text-base text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-150 touch-manipulation"
                />
              </div>
            </div>

            <div>
              <label htmlFor="imageUrl" className="block text-sm font-medium text-gray-700">
                图片链接
              </label>
              <input
                id="imageUrl"
                type="url"
                value={formData.imageUrl}
                onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="https://..."
              />
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                备注
              </label>
              <textarea
                id="description"
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="添加备注信息..."
              />
            </div>
          </div>

          <div className="mt-4 sm:mt-6 flex gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-gray-300 bg-white px-4 py-2.5 sm:py-3 text-sm sm:text-base font-medium text-gray-700 transition hover:bg-gray-50 active:bg-gray-100 touch-manipulation"
            >
              取消
            </button>
            <button
              type="submit"
              className="flex-1 rounded-lg bg-gradient-to-r from-blue-500 to-indigo-600 px-4 py-2.5 sm:py-3 text-sm sm:text-base font-medium text-white shadow-lg transition hover:from-blue-600 hover:to-indigo-700 active:from-blue-700 active:to-indigo-800 touch-manipulation"
            >
              {transaction ? '保存' : batchMode ? (() => {
                const items = batchPrices
                  .split(/[,，\s\n]+/)
                  .map(p => p.trim())
                  .filter(p => p)
                  .map(p => {
                    const match = p.match(/^([\d.]+)(?:\*(\d+))?$/)
                    return match ? (match[2] ? parseInt(match[2]) : 1) : 0
                  })
                const total = items.reduce((sum, count) => sum + count, 0)
                return total > 0 ? `批量创建 ${total} 条` : '批量创建'
              })() : '添加'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

