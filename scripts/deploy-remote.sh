#!/bin/bash

# 服务器端部署脚本
# 在服务器上执行此脚本来完成部署

set -e

echo "开始部署 SpendFlow..."

# 检查 Node.js
if ! command -v node &> /dev/null; then
    echo "错误: 未找到 Node.js，请先安装 Node.js 18+"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "错误: Node.js 版本过低，需要 18+"
    exit 1
fi

# 检查 PM2
if ! command -v pm2 &> /dev/null; then
    echo "安装 PM2..."
    npm install -g pm2
fi

# 安装生产依赖
echo "安装生产依赖..."
npm ci --production

# 生成 Prisma Client
echo "生成 Prisma Client..."
npx prisma generate

# 初始化数据库
echo "初始化数据库..."
npx prisma db push

# 停止旧进程（如果存在）
if pm2 list | grep -q "spendflow"; then
    echo "停止旧进程..."
    pm2 stop spendflow || true
    pm2 delete spendflow || true
fi

# 启动应用
echo "启动应用..."
pm2 start ecosystem.config.js

# 保存 PM2 配置
pm2 save

# 设置开机自启
echo "设置开机自启..."
pm2 startup || true

echo ""
echo "部署完成！"
echo ""
echo "常用命令:"
echo "  pm2 list              # 查看进程状态"
echo "  pm2 logs spendflow    # 查看日志"
echo "  pm2 restart spendflow # 重启应用"
echo "  pm2 stop spendflow    # 停止应用"
echo ""

