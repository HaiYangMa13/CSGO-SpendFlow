部署说明
========

1. 确保服务器已安装 Node.js 18+
2. 配置 .env 文件（复制 .env.example 并修改）
3. 安装生产依赖: npm ci --production
4. 初始化数据库: npx prisma db push
5. 使用 PM2 启动: pm2 start ecosystem.config.js
6. 或直接启动: npm start

环境变量说明:
- DATABASE_URL: 数据库连接字符串
- NEXTAUTH_URL: 应用访问地址
- NEXTAUTH_SECRET: JWT 密钥（使用 openssl rand -base64 32 生成）
