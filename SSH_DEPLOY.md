# SSH 部署快速指南

本指南介绍如何通过 SSH 将 SpendFlow 部署到线上服务器。

## 📋 前置要求

### 本地环境
- Node.js 18+
- npm 或 yarn
- SSH 客户端（Windows 需要安装 OpenSSH 或使用 Git Bash）

### 服务器环境
- Ubuntu/Debian Linux
- Node.js 18+
- PM2（可选，用于进程管理）
- Nginx（可选，用于反向代理）

## 🚀 快速部署

### 方法一：使用自动化脚本（推荐）

#### Windows PowerShell

1. **执行部署脚本**:
   ```powershell
   .\deploy.ps1 -Server "root@192.168.1.100:/var/www/spendflow"
   ```
   
   替换为你的服务器信息：
   - `root`: 服务器用户名
   - `192.168.1.100`: 服务器 IP 地址
   - `/var/www/spendflow`: 部署目录路径

2. **在服务器上完成部署**:
   ```bash
   # SSH 连接到服务器
   ssh root@192.168.1.100
   
   # 进入部署目录
   cd /var/www/spendflow
   
   # 配置环境变量
   cp .env.example .env
   nano .env
   ```
   
   修改 `.env` 文件：
   ```env
   DATABASE_URL="file:./prisma/dev.db"
   NEXTAUTH_URL="http://your-domain.com"  # 或 http://your-ip:3000
   NEXTAUTH_SECRET="your-secret-key"       # 使用 openssl rand -base64 32 生成
   NODE_ENV="production"
   PORT=3000
   ```
   
   ```bash
   # 运行自动部署脚本
   chmod +x scripts/deploy-remote.sh
   ./scripts/deploy-remote.sh
   ```

#### Linux/macOS

1. **给脚本添加执行权限**:
   ```bash
   chmod +x deploy.sh
   ```

2. **执行部署脚本**:
   ```bash
   ./deploy.sh root@192.168.1.100:/var/www/spendflow
   ```

3. **在服务器上完成部署**（同上）

### 方法二：手动部署

#### 步骤 1: 本地构建

```bash
# 清理旧的构建
rm -rf .next node_modules/.cache

# 安装依赖
npm install

# 生成 Prisma Client
npx prisma generate

# 构建项目
npm run build
```

#### 步骤 2: 打包文件

需要上传的文件：
- `.next/` - 构建输出
- `public/` - 静态资源（如果有）
- `prisma/` - 数据库配置
- `package.json` 和 `package-lock.json`
- `next.config.js`
- `ecosystem.config.js`
- `node_modules/.prisma/` - Prisma Client

#### 步骤 3: 上传到服务器

```bash
# 创建部署目录
ssh user@server "mkdir -p /var/www/spendflow"

# 上传文件（使用 rsync，更高效）
rsync -avz --progress \
  --exclude 'node_modules' \
  --exclude '.git' \
  --exclude '.next/cache' \
  . user@server:/var/www/spendflow/

# 或使用 scp
scp -r .next public prisma package*.json next.config.js ecosystem.config.js user@server:/var/www/spendflow/
```

#### 步骤 4: 服务器端配置

```bash
# SSH 连接到服务器
ssh user@server

# 进入部署目录
cd /var/www/spendflow

# 安装生产依赖
npm ci --production

# 生成 Prisma Client
npx prisma generate

# 初始化数据库
npx prisma db push

# 配置环境变量
cp .env.example .env
nano .env  # 修改配置
```

#### 步骤 5: 启动应用

**使用 PM2（推荐）**:
```bash
# 安装 PM2
npm install -g pm2

# 启动应用
pm2 start ecosystem.config.js

# 保存配置
pm2 save

# 设置开机自启
pm2 startup
```

**直接启动**:
```bash
npm start
```

## 🔧 配置 Nginx 反向代理

```bash
# 安装 Nginx
sudo apt install -y nginx

# 创建配置文件
sudo nano /etc/nginx/sites-available/spendflow
```

配置文件内容：
```nginx
server {
    listen 80;
    server_name your-domain.com;  # 修改为你的域名或 IP

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

启用配置：
```bash
# 创建软链接
sudo ln -s /etc/nginx/sites-available/spendflow /etc/nginx/sites-enabled/

# 测试配置
sudo nginx -t

# 重启 Nginx
sudo systemctl restart nginx
```

## 🔐 配置 SSL（HTTPS）

```bash
# 安装 Certbot
sudo apt install -y certbot python3-certbot-nginx

# 获取证书（需要域名）
sudo certbot --nginx -d your-domain.com

# 自动续期测试
sudo certbot renew --dry-run
```

## 📝 环境变量说明

| 变量名 | 说明 | 示例 |
|--------|------|------|
| `DATABASE_URL` | 数据库连接 | `file:./prisma/dev.db` |
| `NEXTAUTH_URL` | 应用访问地址 | `https://your-domain.com` |
| `NEXTAUTH_SECRET` | JWT 密钥 | 使用 `openssl rand -base64 32` 生成 |
| `NODE_ENV` | 运行环境 | `production` |
| `PORT` | 端口号 | `3000` |

生成 `NEXTAUTH_SECRET`:
```bash
openssl rand -base64 32
```

## 🛠️ 常用命令

### PM2 管理
```bash
pm2 list              # 查看所有进程
pm2 logs spendflow    # 查看日志
pm2 restart spendflow  # 重启应用
pm2 stop spendflow     # 停止应用
pm2 delete spendflow   # 删除进程
pm2 monit              # 实时监控
```

### 更新部署
```bash
# 在本地
./deploy.sh user@server:/var/www/spendflow

# 在服务器上
cd /var/www/spendflow
git pull  # 如果使用 Git
npm ci --production
npx prisma generate
npx prisma db push
pm2 restart spendflow
```

## 🐛 故障排查

### 1. 连接失败
```bash
# 检查 SSH 连接
ssh -v user@server

# 检查防火墙
sudo ufw status
sudo ufw allow 22    # SSH
sudo ufw allow 80    # HTTP
sudo ufw allow 443   # HTTPS
```

### 2. 应用无法启动
```bash
# 查看日志
pm2 logs spendflow

# 检查端口占用
sudo lsof -i :3000

# 检查环境变量
cat .env
```

### 3. 数据库错误
```bash
# 重新生成 Prisma Client
npx prisma generate

# 重置数据库（谨慎使用）
npx prisma db push --force-reset
```

### 4. 构建失败
```bash
# 清理缓存
rm -rf .next node_modules

# 重新安装依赖
npm install

# 重新构建
npm run build
```

## 📦 文件结构

部署后的目录结构：
```
/var/www/spendflow/
├── .next/              # Next.js 构建输出
├── public/             # 静态资源
├── prisma/             # 数据库配置和文件
├── node_modules/       # 生产依赖
├── package.json        # 依赖配置
├── next.config.js      # Next.js 配置
├── ecosystem.config.js  # PM2 配置
└── .env                # 环境变量
```

## 🔒 安全建议

1. ✅ 使用强密码作为 `NEXTAUTH_SECRET`
2. ✅ 启用 HTTPS
3. ✅ 配置防火墙，只开放必要端口
4. ✅ 定期更新系统和依赖
5. ✅ 使用非 root 用户运行应用
6. ✅ 定期备份数据库

## 📚 更多信息

- 详细部署文档: [DEPLOYMENT.md](./DEPLOYMENT.md)
- 项目说明: [README.md](./README.md)

---

**需要帮助？** 查看日志或提交 Issue。

