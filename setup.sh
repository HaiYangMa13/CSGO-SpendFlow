#!/bin/bash

echo "🚀 SpendFlow 快速启动脚本"
echo "=========================="
echo ""

# 检查 Node.js
if ! command -v node &> /dev/null
then
    echo "❌ 未检测到 Node.js，请先安装 Node.js 18 或更高版本"
    exit 1
fi

echo "✅ Node.js 版本: $(node --version)"
echo ""

# 检查并创建环境变量文件
if [ ! -f .env.local ]; then
    echo "📝 创建环境变量文件..."
    cat > .env.local << EOF
# Database
DATABASE_URL="file:./dev.db"

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="spendflow-secret-key-change-in-production-2024"
EOF
    echo "✅ 环境变量文件已创建"
else
    echo "✅ 环境变量文件已存在"
fi
echo ""

# 安装依赖
echo "📦 安装依赖..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ 依赖安装失败"
    exit 1
fi

echo "✅ 依赖安装完成"
echo ""

# 初始化数据库
echo "🗄️  初始化数据库..."
npx prisma generate
npx prisma db push

if [ $? -ne 0 ]; then
    echo "❌ 数据库初始化失败"
    exit 1
fi

echo "✅ 数据库初始化完成"
echo ""

# 完成
echo "🎉 设置完成！"
echo ""
echo "启动开发服务器："
echo "  npm run dev"
echo ""
echo "或构建生产版本："
echo "  npm run build"
echo "  npm start"
echo ""
echo "访问地址："
echo "  http://localhost:3000"
echo ""

