# 部署指南

本文档提供了 SpendFlow 的详细部署说明。

## 部署方式对比

| 方式 | 难度 | 适用场景 | 成本 |
|------|------|----------|------|
| 本地运行 | ⭐ | 开发测试 | 免费 |
| Docker | ⭐⭐ | 个人/团队 | 免费 |
| VPS | ⭐⭐⭐ | 小型生产 | 低 |
| Vercel | ⭐ | 快速部署 | 免费/付费 |

## 1. 本地运行（最简单）

### 开发模式

```bash
# 安装依赖
npm install

# 初始化数据库
npx prisma generate
npx prisma db push

# 启动开发服务器
npm run dev
```

访问: http://localhost:3000

### 生产模式

```bash
# 构建
npm run build

# 启动
npm start
```

## 2. Docker 部署（推荐）

### 使用 Docker Compose（最简单）

```bash
# 启动服务
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down
```

### 手动 Docker 部署

```bash
# 构建镜像
docker build -t spendflow .

# 运行容器
docker run -d \
  --name spendflow \
  -p 3000:3000 \
  -v $(pwd)/prisma:/app/prisma \
  -e NEXTAUTH_SECRET=your-secret-key \
  spendflow

# 查看日志
docker logs -f spendflow
```

### 初始化数据库

```bash
# 进入容器
docker exec -it spendflow sh

# 执行数据库迁移
npx prisma db push

# 退出容器
exit
```

## 3. VPS 部署（Ubuntu/Debian）- SSH 部署

### 快速开始（使用部署脚本）

1. **本地准备**（Windows）:
   ```powershell
   # 执行 PowerShell 部署脚本
   .\deploy.ps1 -Server "root@192.168.1.100:/var/www/spendflow"
   ```

2. **本地准备**（Linux/macOS）:
   ```bash
   # 添加执行权限
   chmod +x deploy.sh
   
   # 执行部署脚本
   ./deploy.sh root@192.168.1.100:/var/www/spendflow
   ```

3. **服务器端部署**:
   ```bash
   # SSH 连接到服务器
   ssh root@192.168.1.100
   
   # 进入部署目录
   cd /var/www/spendflow
   
   # 配置环境变量
   cp .env.example .env
   nano .env  # 修改 NEXTAUTH_SECRET 和 NEXTAUTH_URL
   
   # 运行自动部署脚本
   chmod +x scripts/deploy-remote.sh
   ./scripts/deploy-remote.sh
   ```

### 详细步骤

## 3. VPS 部署（Ubuntu/Debian）

### 3.1 准备服务器

```bash
# 更新系统
sudo apt update && sudo apt upgrade -y

# 安装 Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# 验证安装
node --version
npm --version
```

### 3.2 上传代码

#### 方式一：使用自动化部署脚本（推荐）

**Linux/macOS:**
```bash
# 给脚本添加执行权限
chmod +x deploy.sh

# 执行部署（会自动构建并上传）
./deploy.sh user@your-server:/var/www/spendflow
```

**Windows PowerShell:**
```powershell
# 执行部署脚本
.\deploy.ps1 -Server "user@your-server:/var/www/spendflow"
```

部署脚本会自动：
1. 清理旧的构建文件
2. 安装依赖
3. 生成 Prisma Client
4. 构建项目
5. 创建部署包
6. 上传到服务器

上传完成后，在服务器上执行：
```bash
# SSH 连接到服务器
ssh user@your-server

# 进入部署目录
cd /var/www/spendflow

# 运行服务器端部署脚本
chmod +x scripts/deploy-remote.sh
./scripts/deploy-remote.sh
```

或者手动执行：
```bash
# 安装生产依赖
npm ci --production

# 生成 Prisma Client
npx prisma generate

# 初始化数据库
npx prisma db push

# 使用 PM2 启动
pm2 start ecosystem.config.js
pm2 save
```

#### 方式二：使用 Git
```bash
# 在服务器上执行
git clone <your-repo-url>
cd SpendFlow
```

#### 方式三：使用 SCP（手动）
```bash
# 在本地执行
scp -r SpendFlow user@your-server:/home/user/
```

### 3.3 安装和配置

```bash
# 进入项目目录
cd SpendFlow

# 安装依赖
npm install

# 配置环境变量
nano .env
# 修改 NEXTAUTH_SECRET 和 NEXTAUTH_URL

# 初始化数据库
npx prisma generate
npx prisma db push

# 构建项目
npm run build
```

### 3.4 使用 PM2 管理进程

```bash
# 安装 PM2
sudo npm install -g pm2

# 启动应用
pm2 start npm --name "spendflow" -- start

# 设置开机自启
pm2 startup
pm2 save

# 常用命令
pm2 list              # 查看所有进程
pm2 logs spendflow    # 查看日志
pm2 restart spendflow # 重启应用
pm2 stop spendflow    # 停止应用
```

### 3.5 配置 Nginx 反向代理

```bash
# 安装 Nginx
sudo apt install -y nginx

# 创建配置文件
sudo nano /etc/nginx/sites-available/spendflow
```

配置内容：
```nginx
server {
    listen 80;
    server_name your-domain.com;  # 修改为你的域名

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

### 3.6 配置 SSL (Let's Encrypt)

```bash
# 安装 Certbot
sudo apt install -y certbot python3-certbot-nginx

# 获取证书
sudo certbot --nginx -d your-domain.com

# 自动续期（已自动配置）
sudo certbot renew --dry-run
```

## 4. Vercel 部署

### 4.1 准备工作

⚠️ **重要**: Vercel 不支持 SQLite 的持久化，需要更换数据库。

修改 `prisma/schema.prisma`:

```prisma
datasource db {
  provider = "postgresql"  // 改为 postgresql
  url      = env("DATABASE_URL")
}
```

### 4.2 创建 PostgreSQL 数据库

推荐服务商：
- [Vercel Postgres](https://vercel.com/docs/storage/vercel-postgres)
- [Supabase](https://supabase.com/) (免费)
- [Railway](https://railway.app/) (免费额度)
- [Neon](https://neon.tech/) (免费)

### 4.3 部署到 Vercel

1. 将代码推送到 GitHub

2. 访问 [Vercel](https://vercel.com)，导入项目

3. 配置环境变量：
   ```
   DATABASE_URL=postgresql://...
   NEXTAUTH_URL=https://your-app.vercel.app
   NEXTAUTH_SECRET=生成的随机字符串
   ```

4. 点击部署

5. 部署后执行数据库迁移：
   ```bash
   # 在本地
   DATABASE_URL=your-production-db-url npx prisma db push
   ```

### 生成 NEXTAUTH_SECRET

```bash
# 使用 openssl
openssl rand -base64 32

# 或使用 Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

## 5. 使用云数据库（推荐生产环境）

### PostgreSQL 配置

1. 创建数据库实例
2. 获取连接字符串
3. 更新 `prisma/schema.prisma`:

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

4. 重新生成 Prisma Client:
```bash
npx prisma generate
npx prisma db push
```

### MySQL 配置

```prisma
datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}
```

连接字符串格式：
```
mysql://USER:PASSWORD@HOST:PORT/DATABASE
```

## 6. 环境变量说明

| 变量名 | 说明 | 示例 |
|--------|------|------|
| DATABASE_URL | 数据库连接 | file:./dev.db |
| NEXTAUTH_URL | 应用 URL | http://localhost:3000 |
| NEXTAUTH_SECRET | JWT 密钥 | 随机字符串 |

## 7. 数据备份

### SQLite 备份

```bash
# 复制数据库文件
cp prisma/dev.db prisma/dev.db.backup

# 定时备份（crontab）
0 2 * * * cp /path/to/prisma/dev.db /path/to/backup/dev.db.$(date +\%Y\%m\%d)
```

### PostgreSQL 备份

```bash
# 备份
pg_dump DATABASE_URL > backup.sql

# 恢复
psql DATABASE_URL < backup.sql
```

## 8. 性能优化

### 1. 启用生产模式
```bash
NODE_ENV=production npm start
```

### 2. 使用 CDN
- 静态资源托管到 CDN
- 使用图片优化服务

### 3. 数据库优化
- 添加索引（已在 schema 中配置）
- 使用连接池
- 定期清理旧数据

### 4. 缓存配置
```javascript
// next.config.js
module.exports = {
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=60' }
        ]
      }
    ]
  }
}
```

## 9. 监控和日志

### PM2 监控

```bash
# 查看实时监控
pm2 monit

# 查看日志
pm2 logs spendflow --lines 100
```

### Docker 日志

```bash
# 查看日志
docker logs -f spendflow --tail 100

# 限制日志大小
docker run --log-opt max-size=10m --log-opt max-file=3 ...
```

## 10. 故障排查

### 常见问题

**问题 1: 数据库连接失败**
```bash
# 检查数据库文件权限
ls -la prisma/

# 重新生成 Prisma Client
npx prisma generate
```

**问题 2: 端口被占用**
```bash
# 查看端口占用
lsof -i :3000

# 或使用其他端口
PORT=3001 npm start
```

**问题 3: 构建失败**
```bash
# 清理缓存
rm -rf .next node_modules
npm install
npm run build
```

## 11. 更新部署

### 更新步骤

```bash
# 拉取最新代码
git pull

# 安装新依赖
npm install

# 更新数据库
npx prisma generate
npx prisma db push

# 重新构建
npm run build

# 重启应用（PM2）
pm2 restart spendflow

# 或重启 Docker
docker-compose restart
```

## 12. 安全建议

1. ✅ 使用强密码作为 NEXTAUTH_SECRET
2. ✅ 启用 HTTPS
3. ✅ 定期更新依赖
4. ✅ 限制数据库访问
5. ✅ 配置防火墙
6. ✅ 定期备份数据
7. ✅ 使用环境变量管理敏感信息

## 需要帮助？

如遇到部署问题，请：
1. 查看应用日志
2. 检查环境变量配置
3. 确认数据库连接
4. 提交 Issue 描述问题

---

祝部署顺利！🚀

