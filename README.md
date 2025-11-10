# SpendFlow - CS:GO 饰品交易记录系统

一个现代化、简洁的 Web 应用，专门用于记录和追踪 CS:GO 饰品的买入和卖出交易。

## ✨ 功能特性

- 🔐 **用户认证** - 支持用户注册和登录，数据完全隔离
- 💰 **交易记录** - 记录买入/卖出交易，包含价格、数量、平台等详细信息
- 📊 **数据统计** - 实时统计总买入、总卖出、盈亏情况
- 📈 **可视化图表** - 月度交易趋势和盈亏分析
- 🎨 **现代化 UI** - 基于 Tailwind CSS 的美观界面
- 💾 **数据持久化** - 使用 SQLite 数据库存储数据
- 🚀 **易于部署** - 低部署难度，支持多种部署方式

## 🛠️ 技术栈

- **前端框架**: Next.js 14 (App Router)
- **UI 样式**: Tailwind CSS
- **认证系统**: NextAuth.js
- **数据库**: Prisma + SQLite
- **图表库**: Recharts
- **图标**: Lucide React
- **语言**: TypeScript

## 📦 快速开始

### 前置要求

- Node.js 18+ 
- npm 或 yarn

### 安装步骤

1. **克隆或下载项目**

```bash
cd SpendFlow
```

2. **安装依赖**

```bash
npm install
```

3. **配置环境变量**

项目已包含 `.env` 文件，默认配置可直接使用。如需修改：

```env
DATABASE_URL="file:./dev.db"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key"
```

4. **初始化数据库**

```bash
npx prisma generate
npx prisma db push
```

5. **启动开发服务器**

```bash
npm run dev
```

6. **启动开发服务器**

打开浏览器访问 [http://localhost:3000](http://localhost:3000)

### ⚠️ 网络连接问题

如果遇到 `ECONNREFUSED 0.0.0.0:443` 错误，这通常是 Windows 代理配置问题。

**快速修复方案：**

**方式 1: 使用修复脚本（推荐）**
```powershell
# PowerShell
.\fix-proxy.ps1
```

**方式 2: 运行诊断工具**
```bash
node diagnose-network.js
```

**方式 3: 手动清除代理**
```powershell
# PowerShell
$env:HTTP_PROXY = ""
$env:HTTPS_PROXY = ""
npm run dev
```

📖 详细的故障排除指南请查看 [NETWORK_TROUBLESHOOTING.md](./NETWORK_TROUBLESHOOTING.md)

**注意：** 即使 CS:GO API 无法访问，应用仍可正常使用本地物品列表（包含 360+ 热门饰品）！

## 📖 使用说明

### 注册账户

1. 访问首页会自动跳转到登录页
2. 点击"立即注册"创建新账户
3. 填写邮箱和密码（可选填昵称）

### 添加交易记录

1. 登录后进入仪表板
2. 点击"新增交易"按钮
3. 选择交易类型（买入/卖出）
4. 填写饰品信息：
   - 饰品名称（必填）
   - 价格（必填）
   - 数量（默认为1）
   - 交易平台（可选）
   - 交易日期（默认今天）
   - 图片链接（可选）
   - 备注（可选）
5. 点击"添加"保存

### 查看统计

- **统计卡片**: 顶部显示总买入、总卖出、盈亏和交易总数
- **趋势图表**: 展示月度交易趋势和盈亏情况
- **交易列表**: 展示所有交易记录，支持筛选

### 管理交易

- **编辑**: 点击交易记录右侧的编辑按钮
- **删除**: 点击删除按钮（需确认）
- **筛选**: 使用"全部"、"买入"、"卖出"按钮筛选

## 🚀 部署指南

### 本地部署（生产模式）

```bash
# 构建项目
npm run build

# 启动生产服务器
npm start
```

### Vercel 部署

1. 将代码推送到 GitHub
2. 在 [Vercel](https://vercel.com) 导入项目
3. 配置环境变量：
   - `DATABASE_URL`: 如使用云数据库，填写相应连接字符串
   - `NEXTAUTH_URL`: 你的域名
   - `NEXTAUTH_SECRET`: 生成的随机密钥
4. 点击部署

**注意**: Vercel 部署建议使用 PostgreSQL 或其他云数据库，而非 SQLite。

### Docker 部署（推荐）

创建 `Dockerfile`:

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

RUN npx prisma generate
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
```

构建和运行：

```bash
docker build -t spendflow .
docker run -p 3000:3000 -v $(pwd)/prisma:/app/prisma spendflow
```

### VPS 部署

1. 上传代码到服务器
2. 安装依赖并构建：
```bash
npm install
npx prisma generate
npx prisma db push
npm run build
```

3. 使用 PM2 管理进程：
```bash
npm install -g pm2
pm2 start npm --name "spendflow" -- start
pm2 save
pm2 startup
```

4. 配置 Nginx 反向代理：
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## 📁 项目结构

```
SpendFlow/
├── app/                    # Next.js App Router 页面
│   ├── dashboard/         # 仪表板页面
│   ├── login/            # 登录页面
│   ├── register/         # 注册页面
│   ├── layout.tsx        # 根布局
│   ├── page.tsx          # 首页（重定向）
│   ├── providers.tsx     # 全局 Providers
│   └── globals.css       # 全局样式
├── components/            # React 组件
│   ├── Navbar.tsx        # 导航栏
│   ├── StatsCard.tsx     # 统计卡片
│   └── TransactionModal.tsx  # 交易弹窗
├── lib/                   # 工具库
│   ├── auth.ts           # NextAuth 配置
│   └── prisma.ts         # Prisma 客户端
├── pages/api/            # API 路由
│   ├── auth/             # 认证 API
│   ├── transactions/     # 交易 API
│   └── stats.ts          # 统计 API
├── prisma/               # Prisma 配置
│   └── schema.prisma     # 数据库模型
├── types/                # TypeScript 类型定义
└── public/               # 静态资源
```

## 🔧 数据库模型

### User（用户）
- id: 唯一标识
- email: 邮箱（唯一）
- name: 昵称
- password: 加密密码
- transactions: 关联的交易记录

### Transaction（交易）
- id: 唯一标识
- userId: 用户ID
- type: 交易类型（buy/sell）
- itemName: 饰品名称
- price: 价格
- quantity: 数量
- platform: 交易平台
- description: 备注
- imageUrl: 图片链接
- date: 交易日期

## 🔒 安全说明

- 密码使用 bcrypt 加密存储
- 使用 JWT 进行会话管理
- API 端点需要认证
- 数据完全隔离，用户只能访问自己的数据

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License

## 💡 使用建议

1. **定期备份**: 定期备份 `prisma/dev.db` 数据库文件
2. **修改密钥**: 生产环境务必修改 `NEXTAUTH_SECRET`
3. **HTTPS**: 生产环境建议使用 HTTPS
4. **数据库升级**: 大量数据时考虑使用 PostgreSQL 或 MySQL

## 📮 联系方式

如有问题或建议，欢迎通过 Issue 反馈。

---

祝你使用愉快！🎮

