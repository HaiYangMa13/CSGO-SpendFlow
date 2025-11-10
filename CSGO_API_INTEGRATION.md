# CS:GO API 集成说明

## 概述

本项目已成功集成 [ByMykel/CSGO-API](https://github.com/ByMykel/CSGO-API) 的中文数据，用于提供完整的 CS:GO 饰品信息。

## 数据源

- **API 地址**: `https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/zh-CN/all.json`
- **数据类型**:
  - 探员 (Agents)
  - 挂件 (Keychains)
  - 工具 (Tools)
  - 武器皮肤 (Weapons)

## 功能特性

### 1. 智能缓存系统

- **缓存时长**: 24 小时
- **位置**: 内存缓存 (`lib/csgo-api.ts`)
- **优势**: 减少 API 请求，提升性能

### 2. 自动完成功能

在添加交易记录时，输入饰品名称会显示：
- ✅ 饰品图片预览
- ✅ 稀有度标识（颜色标签）
- ✅ 物品类型（探员/挂件/工具/武器）
- ✅ 饰品描述

### 3. 视觉增强

#### 交易记录表格
- 根据稀有度显示彩色左边框
- 显示饰品图片（56x56 像素）
- 显示稀有度徽章
- 自动填充图片 URL（如果数据库中没有）

#### 稀有度颜色映射
- 🔴 **大师/非凡** (`#eb4b4b`) - 红色
- 🟣 **非凡** (`#d32ce6`) - 紫色
- 🟣 **卓越** (`#8847ff`) - 靛蓝色
- 🔵 **稀有** (`#4b69ff`) - 蓝色
- 🔵 **高级** (`#5e98d9`) - 天蓝色

### 4. 搜索功能

在 `/api/csgo-items` 端点支持：
- `?query=关键词` - 搜索饰品
- `?detail=饰品名称` - 获取单个饰品详情

## 文件结构

```
lib/
  └── csgo-api.ts           # CS:GO API 核心逻辑
pages/api/
  ├── csgo-items.ts          # 饰品列表 API
  └── transactions/
      └── index.ts           # 交易记录 API（已集成）
components/
  └── TransactionModal.tsx   # 交易弹窗（已集成）
app/
  └── dashboard/
      └── page.tsx           # 仪表板页面（已集成）
```

## API 使用示例

### 获取所有饰品
```typescript
import { fetchCSGOItems } from '@/lib/csgo-api'

const items = await fetchCSGOItems()
console.log(`获取到 ${items.length} 个饰品`)
```

### 搜索饰品
```typescript
import { searchCSGOItems, fetchCSGOItems } from '@/lib/csgo-api'

const items = await fetchCSGOItems()
const results = searchCSGOItems(items, 'AK-47', 10)
```

### 获取单个饰品详情
```typescript
import { getCSGOItemByName, fetchCSGOItems } from '@/lib/csgo-api'

const items = await fetchCSGOItems()
const item = getCSGOItemByName(items, '残酷的达里尔（穷鬼）| 专业人士')

if (item) {
  console.log('饰品名称:', item.name)
  console.log('稀有度:', item.rarity?.name)
  console.log('图片:', item.image)
}
```

## 数据结构

### CSGOItem 接口
```typescript
interface CSGOItem {
  id: string                  // 唯一标识符
  name: string                // 饰品名称（中文）
  description?: string        // 详细描述
  rarity?: {                  // 稀有度信息
    id: string
    name: string              // 稀有度名称
    color: string             // 十六进制颜色代码
  }
  market_hash_name?: string   // Steam 市场哈希名
  image?: string              // 图片 URL
  type: 'agent' | 'keychain' | 'tool' | 'weapon'
  team?: {                    // 阵营信息（仅探员）
    id: string
    name: string              // 'T' 或 'CT'
  }
}
```

## 性能优化

1. **24小时缓存**: 减少不必要的网络请求
2. **按需加载**: 只在需要时获取饰品详情
3. **超时控制**: 10秒超时，防止长时间等待
4. **失败回退**: API 失败时使用本地默认列表

## 故障处理

### 如果 API 不可用
1. 系统会自动使用缓存数据（如果有）
2. 降级到本地默认饰品列表
3. 不会影响核心功能，只是缺少图片和稀有度信息

### 清除缓存
```typescript
import { clearCache } from '@/lib/csgo-api'

clearCache() // 强制重新获取数据
```

## 未来增强方向

- [ ] 添加饰品价格趋势（需要 Steam Market API）
- [ ] 支持磨损度展示（崭新出厂/略有磨损等）
- [ ] 添加收藏品系列信息
- [ ] 支持多语言切换
- [ ] 添加饰品对比功能

## 相关链接

- [CSGO-API GitHub 仓库](https://github.com/ByMykel/CSGO-API)
- [API 数据源](https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/zh-CN/all.json)
- [Steam 社区市场](https://steamcommunity.com/market/)

## 更新日期

2025-11-08 - 初始集成完成

