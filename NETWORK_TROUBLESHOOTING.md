# 网络连接故障排除指南

## 问题描述

如果您看到以下错误：

```
❌ 获取 CS:GO 饰品数据失败: 网络连接失败 Error: connect ECONNREFUSED 0.0.0.0:443
```

这表明应用在尝试连接到 CS:GO API 时遇到了网络问题，通常是由于代理配置引起的。

## 快速诊断

运行以下命令来诊断网络问题：

```bash
node diagnose-network.js
```

这个工具会：
- ✅ 检查您的代理环境变量
- ✅ 测试网络连接
- ✅ 测试 CS:GO API 连接
- ✅ 提供解决方案建议

## 常见原因和解决方案

### 1. Windows 系统代理设置

**问题：** Windows 系统可能配置了代理服务器，导致 Node.js 尝试通过无效的代理连接。

**解决方案：**

1. 打开 Windows 设置
2. 导航到 "网络和 Internet" → "代理"
3. 临时禁用"使用代理服务器"选项
4. 重启 Next.js 开发服务器

### 2. 环境变量中的代理配置

**问题：** 系统环境变量中设置了 `HTTP_PROXY` 或 `HTTPS_PROXY`。

**解决方案 (PowerShell)：**

```powershell
# 清除代理环境变量
$env:HTTP_PROXY = ""
$env:HTTPS_PROXY = ""
$env:ALL_PROXY = ""

# 设置不使用代理
$env:NO_PROXY = "*"

# 重启开发服务器
npm run dev
```

**解决方案 (CMD)：**

```cmd
set HTTP_PROXY=
set HTTPS_PROXY=
set ALL_PROXY=
set NO_PROXY=*

npm run dev
```

### 3. 公司网络环境

**问题：** 您在公司网络中，需要通过代理访问外网。

**解决方案：**

1. 联系您的 IT 部门获取正确的代理配置
2. 设置正确的代理服务器地址：

```bash
# 示例（使用实际的代理地址）
$env:HTTP_PROXY = "http://proxy.company.com:8080"
$env:HTTPS_PROXY = "http://proxy.company.com:8080"
```

3. 或者配置 NO_PROXY 来绕过代理访问 GitHub：

```bash
$env:NO_PROXY = "raw.githubusercontent.com,api.github.com"
```

## 应用已内置的保护措施

**好消息！** 即使 CS:GO API 无法访问，应用仍然可以正常工作：

### ✅ 自动备用机制

1. **本地物品列表**：应用包含了超过 360 个热门 CS:GO 饰品的本地列表
2. **智能回退**：当 API 失败时，自动使用本地列表
3. **缓存机制**：成功获取的数据会缓存 24 小时
4. **用户历史**：您之前添加的饰品会被记住并优先显示

### 📊 功能可用性

| 功能 | API 可用时 | API 不可用时 |
|------|------------|--------------|
| 添加交易 | ✅ 完整物品库 | ✅ 本地物品列表 |
| 查看统计 | ✅ | ✅ |
| 交易记录 | ✅ | ✅ |
| 物品浏览 | ✅ 完整数据 | ✅ 基础数据 |
| 搜索物品 | ✅ | ✅ |

## 技术细节

### 问题根源

错误 `ECONNREFUSED 0.0.0.0:443` 意味着：
- **ECONNREFUSED**: 连接被拒绝
- **0.0.0.0:443**: Node.js 尝试连接到无效的地址（通常是代理配置错误）

### 我们的修复

我们在 `lib/csgo-api.ts` 中实现了以下改进：

1. **临时禁用代理**：在 API 调用期间临时清除代理环境变量
2. **智能错误处理**：识别不同类型的网络错误并提供有用的提示
3. **多层次回退**：
   - 首先尝试从 CS:GO API 获取数据
   - 如果失败，使用内存缓存（如果有）
   - 最后使用本地默认列表

```typescript
// 临时禁用代理
process.env.HTTP_PROXY = ''
process.env.HTTPS_PROXY = ''
process.env.NO_PROXY = '*'

try {
  // 进行 API 调用
} finally {
  // 恢复原始设置
}
```

## 验证修复

运行开发服务器并观察控制台输出：

```bash
npm run dev
```

您应该看到以下之一：

### ✅ 成功连接
```
🔄 正在从 API 获取 CS:GO 饰品数据...
✅ 成功获取 XXXX 个 CS:GO 饰品
```

### ⚠️ 使用备用列表
```
🔄 正在从 API 获取 CS:GO 饰品数据...
❌ 获取 CS:GO 饰品数据失败: 连接被拒绝（可能是代理问题）
⚠️ CS:GO API 不可用，使用本地列表
```

**两种情况下应用都能正常工作！**

## 永久解决方案

如果您经常遇到这个问题，可以在项目根目录创建 `.env.local` 文件：

```env
# 禁用代理
HTTP_PROXY=
HTTPS_PROXY=
NO_PROXY=*
```

然后重启服务器：

```bash
npm run dev
```

## 需要帮助？

如果问题仍然存在，请：

1. 运行诊断工具：`node diagnose-network.js`
2. 查看完整的错误日志
3. 检查防火墙和杀毒软件设置
4. 尝试使用其他网络（如手机热点）测试

## 相关文件

- `lib/csgo-api.ts` - API 调用和错误处理逻辑
- `lib/csgo-items.ts` - 本地默认物品列表
- `pages/api/csgo-items.ts` - 物品 API 端点
- `pages/api/csgo-browse.ts` - 物品浏览 API 端点
- `diagnose-network.js` - 网络诊断工具

---

**记住：** 即使 API 无法访问，应用的核心功能（记账、统计、交易管理）完全不受影响！

