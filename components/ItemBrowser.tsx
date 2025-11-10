'use client'

import { useState, useEffect } from 'react'
import { Search, Filter, X, Package, Users, Wrench, Award } from 'lucide-react'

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
  team?: {
    id: string
    name: string
  }
}

interface ItemBrowserProps {
  isOpen: boolean
  onClose: () => void
  onSelect: (item: CSGOItem) => void
  initialType?: 'all' | 'agent' | 'keychain' | 'tool' | 'weapon'
}

export default function ItemBrowser({ isOpen, onClose, onSelect, initialType = 'all' }: ItemBrowserProps) {
  const [items, setItems] = useState<CSGOItem[]>([])
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>(initialType)
  const [rarityFilter, setRarityFilter] = useState<string>('all')
  const [teamFilter, setTeamFilter] = useState<string>('all')
  const [stats, setStats] = useState<any>(null)

  useEffect(() => {
    if (isOpen) {
      fetchItems()
    }
  }, [isOpen, typeFilter, rarityFilter, teamFilter])

  const fetchItems = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        type: typeFilter,
        rarity: rarityFilter,
        team: teamFilter,
        limit: '100',
      })

      const res = await fetch(`/api/csgo-browse?${params.toString()}`)
      if (res.ok) {
        const data = await res.json()
        setItems(data.items || [])
        setStats(data.stats || null)
      }
    } catch (error) {
      console.error('Failed to fetch items:', error)
    } finally {
      setLoading(false)
    }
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

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'agent':
        return <Users className="h-4 w-4" />
      case 'keychain':
        return <Award className="h-4 w-4" />
      case 'tool':
        return <Wrench className="h-4 w-4" />
      default:
        return <Package className="h-4 w-4" />
    }
  }

  const getTypeName = (type: string): string => {
    const names: { [key: string]: string } = {
      agent: '探员',
      keychain: '挂件',
      tool: '工具',
      weapon: '武器'
    }
    return names[type] || type
  }

  const filteredItems = items.filter(item =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-2 sm:p-4">
      <div className="max-h-[95vh] sm:max-h-[90vh] w-full max-w-6xl overflow-hidden rounded-xl sm:rounded-2xl bg-white shadow-xl flex flex-col">
        {/* Header */}
        <div className="border-b border-gray-200 bg-white p-3 sm:p-6">
          <div className="flex items-center justify-between mb-3 sm:mb-4">
            <h2 className="text-lg sm:text-2xl font-bold text-gray-900">CS:GO 物品浏览器</h2>
            <button
              onClick={onClose}
              className="rounded-full p-1.5 sm:p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 touch-manipulation"
            >
              <X className="h-5 w-5 sm:h-6 sm:w-6" />
            </button>
          </div>

          {/* Stats */}
          {stats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4 mb-3 sm:mb-4">
              <div className="rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 p-2 sm:p-3">
                <div className="text-xs sm:text-sm text-gray-600">探员</div>
                <div className="text-lg sm:text-2xl font-bold text-blue-600">{stats.byType.agent}</div>
              </div>
              <div className="rounded-lg bg-gradient-to-br from-purple-50 to-purple-100 p-2 sm:p-3">
                <div className="text-xs sm:text-sm text-gray-600">挂件</div>
                <div className="text-lg sm:text-2xl font-bold text-purple-600">{stats.byType.keychain}</div>
              </div>
              <div className="rounded-lg bg-gradient-to-br from-green-50 to-green-100 p-2 sm:p-3">
                <div className="text-xs sm:text-sm text-gray-600">工具</div>
                <div className="text-lg sm:text-2xl font-bold text-green-600">{stats.byType.tool}</div>
              </div>
              <div className="rounded-lg bg-gradient-to-br from-orange-50 to-orange-100 p-2 sm:p-3">
                <div className="text-xs sm:text-sm text-gray-600">武器</div>
                <div className="text-lg sm:text-2xl font-bold text-orange-600">{stats.byType.weapon}</div>
              </div>
            </div>
          )}

          {/* Search and Filters */}
          <div className="flex flex-col gap-2 sm:gap-3">
            <div className="relative">
              <Search className="absolute left-2 sm:left-3 top-2.5 sm:top-3 h-4 w-4 sm:h-5 sm:w-5 text-gray-400" />
              <input
                type="text"
                placeholder="搜索物品名称..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-8 sm:px-10 py-2 text-sm sm:text-base text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="flex-1 rounded-lg border border-gray-300 bg-white px-3 sm:px-4 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 touch-manipulation"
              >
                <option value="all">全部类型</option>
                <option value="agent">探员</option>
                <option value="keychain">挂件</option>
                <option value="tool">工具</option>
                <option value="weapon">武器</option>
              </select>

              <select
                value={rarityFilter}
                onChange={(e) => setRarityFilter(e.target.value)}
                className="flex-1 rounded-lg border border-gray-300 bg-white px-3 sm:px-4 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 touch-manipulation"
              >
                <option value="all">全部稀有度</option>
                <option value="rarity_ancient_character">大师</option>
                <option value="rarity_legendary_character">非凡</option>
                <option value="rarity_mythical_character">卓越</option>
                <option value="rarity_rare_character">稀有</option>
                <option value="rarity_ancient">非凡 (物品)</option>
                <option value="rarity_mythical">卓越 (物品)</option>
              </select>

              {typeFilter === 'agent' && (
                <select
                  value={teamFilter}
                  onChange={(e) => setTeamFilter(e.target.value)}
                  className="flex-1 rounded-lg border border-gray-300 bg-white px-3 sm:px-4 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 touch-manipulation"
                >
                  <option value="all">全部阵营</option>
                  <option value="terrorists">T (恐怖分子)</option>
                  <option value="counter-terrorists">CT (反恐精英)</option>
                </select>
              )}
            </div>
          </div>
        </div>

        {/* Items Grid */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
              <p className="ml-3 text-sm sm:text-base text-gray-600">加载中...</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-12 text-center">
              <Package className="mx-auto h-10 w-10 sm:h-12 sm:w-12 text-gray-400" />
              <p className="mt-2 text-sm sm:text-base text-gray-600">未找到物品</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => onSelect(item)}
                  className="group flex items-center gap-2 sm:gap-3 rounded-lg border border-gray-200 bg-white p-2.5 sm:p-3 text-left transition hover:border-blue-500 hover:bg-blue-50 hover:shadow-md active:bg-blue-100 touch-manipulation"
                >
                  {/* Item Image */}
                  {item.image && (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-12 w-12 sm:h-16 sm:w-16 flex-shrink-0 rounded bg-gray-50 object-contain"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none'
                      }}
                    />
                  )}

                  {/* Item Info */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 sm:gap-2 mb-1">
                      {getTypeIcon(item.type)}
                      <span className="text-xs text-gray-500">{getTypeName(item.type)}</span>
                      {item.team && (
                        <span className={`text-xs font-medium ${
                          item.team.id === 'terrorists' ? 'text-orange-600' : 'text-blue-600'
                        }`}>
                          {item.team.name}
                        </span>
                      )}
                    </div>
                    <div className="font-medium text-xs sm:text-sm text-gray-900 line-clamp-2 group-hover:text-blue-600">
                      {item.name}
                    </div>
                    {item.rarity && (
                      <div className="mt-1">
                        <span className={`text-xs px-1.5 sm:px-2 py-0.5 rounded-full border ${getRarityColorClass(item.rarity.color)}`}>
                          {item.rarity.name}
                        </span>
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 bg-gray-50 px-3 sm:px-6 py-3 sm:py-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-0 text-xs sm:text-sm text-gray-600">
            <div>共找到 {filteredItems.length} 个物品</div>
            <button
              onClick={onClose}
              className="w-full sm:w-auto rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 active:bg-gray-100 touch-manipulation"
            >
              关闭
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

