# 快速开始 🚀

## 最快启动方式（3 步）

### 方式 1: 使用快速启动脚本

```bash
# 1. 运行设置脚本
./setup.sh

# 2. 启动开发服务器
npm run dev

# 3. 打开浏览器访问
# http://localhost:3000
```

### 方式 2: 手动启动

```bash
# 1. 安装依赖
npm install

# 2. 初始化数据库
npx prisma generate
npx prisma db push

# 3. 启动开发服务器
npm run dev
```

### 方式 3: 使用 Docker（最简单）

```bash
# 1. 启动
docker-compose up -d

# 2. 访问
# http://localhost:3000
```

## 首次使用

1. **访问应用**: 打开 http://localhost:3000
2. **注册账户**: 点击"立即注册"，填写邮箱和密码
3. **开始记账**: 登录后点击"新增交易"添加你的第一笔交易

## 常用命令

```bash
# 开发模式
npm run dev

# 生产构建
npm run build
npm start

# 数据库管理
npx prisma studio    # 打开数据库管理界面

# 查看数据库
npx prisma db push   # 同步数据库结构
```

## 示例数据

### 添加交易记录

- **买入示例**:
  - 饰品名称: AK-47 | 红线 (久经沙场)
  - 价格: 158.50
  - 平台: Steam 社区市场

- **卖出示例**:
  - 饰品名称: AK-47 | 红线 (久经沙场)
  - 价格: 165.00
  - 平台: Buff

## 遇到问题？

### 端口被占用
```bash
# 使用其他端口
PORT=3001 npm run dev
```

### 数据库错误
```bash
# 重置数据库
rm -rf prisma/dev.db
npx prisma db push
```

### 依赖安装失败
```bash
# 清理缓存
rm -rf node_modules package-lock.json
npm install
```

## 更多帮助

- 完整文档: 查看 [README.md](./README.md)
- 部署指南: 查看 [DEPLOYMENT.md](./DEPLOYMENT.md)
- 提交问题: GitHub Issues

---

祝使用愉快！如有问题随时反馈。

