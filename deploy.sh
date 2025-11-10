#!/bin/bash

# SpendFlow SSH 部署脚本
# 使用方法: ./deploy.sh user@server:/path/to/deploy

set -e

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 检查参数
if [ -z "$1" ]; then
    echo -e "${RED}错误: 请提供服务器信息${NC}"
    echo "使用方法: ./deploy.sh user@server:/path/to/deploy"
    echo "示例: ./deploy.sh root@192.168.1.100:/var/www/spendflow"
    exit 1
fi

SERVER=$1
SERVER_USER=$(echo $SERVER | cut -d@ -f1)
SERVER_HOST=$(echo $SERVER | cut -d@ -f2 | cut -d: -f1)
SERVER_PATH=$(echo $SERVER | cut -d: -f2)

echo -e "${GREEN}开始部署 SpendFlow 到 ${SERVER}${NC}"
echo ""

# 步骤1: 本地构建
echo -e "${YELLOW}[1/6] 清理旧的构建文件...${NC}"
rm -rf .next
rm -rf node_modules/.cache

echo -e "${YELLOW}[2/6] 安装依赖...${NC}"
npm ci --production=false

echo -e "${YELLOW}[3/6] 生成 Prisma Client...${NC}"
npx prisma generate

echo -e "${YELLOW}[4/6] 构建项目...${NC}"
npm run build

# 步骤2: 创建部署包
echo -e "${YELLOW}[5/6] 创建部署包...${NC}"
DEPLOY_DIR="deploy-temp"
rm -rf $DEPLOY_DIR
mkdir -p $DEPLOY_DIR

# 复制必要文件
cp -r .next $DEPLOY_DIR/
cp -r public $DEPLOY_DIR/ 2>/dev/null || true
cp -r prisma $DEPLOY_DIR/
cp package.json $DEPLOY_DIR/
cp package-lock.json $DEPLOY_DIR/ 2>/dev/null || true
cp next.config.js $DEPLOY_DIR/
cp ecosystem.config.js $DEPLOY_DIR/ 2>/dev/null || true
cp -r node_modules/.prisma $DEPLOY_DIR/node_modules/.prisma 2>/dev/null || true

# 创建 .env 模板（如果不存在）
if [ ! -f .env.example ]; then
    cat > $DEPLOY_DIR/.env.example << EOF
# 数据库配置
DATABASE_URL="file:./prisma/dev.db"

# NextAuth 配置
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key-here"

# Node 环境
NODE_ENV="production"
PORT=3000
EOF
fi

# 创建部署说明
cat > $DEPLOY_DIR/DEPLOY_README.txt << EOF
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
EOF

# 步骤3: 上传到服务器
echo -e "${YELLOW}[6/6] 上传文件到服务器...${NC}"
ssh $SERVER_USER@$SERVER_HOST "mkdir -p $SERVER_PATH"

# 使用 rsync 上传（更高效）
if command -v rsync &> /dev/null; then
    rsync -avz --progress --delete \
        --exclude 'node_modules' \
        --exclude '.git' \
        --exclude '.next/cache' \
        $DEPLOY_DIR/ $SERVER:$SERVER_PATH/
else
    # 如果没有 rsync，使用 scp
    scp -r $DEPLOY_DIR/* $SERVER:$SERVER_PATH/
fi

# 步骤4: 在服务器上执行部署命令
echo ""
echo -e "${GREEN}文件上传完成！${NC}"
echo ""
echo -e "${YELLOW}请在服务器上执行以下命令完成部署:${NC}"
echo ""
echo "  ssh $SERVER_USER@$SERVER_HOST"
echo "  cd $SERVER_PATH"
echo "  npm ci --production"
echo "  npx prisma generate"
echo "  npx prisma db push"
echo "  pm2 start ecosystem.config.js"
echo "  pm2 save"
echo ""

# 清理临时文件
echo -e "${YELLOW}清理临时文件...${NC}"
rm -rf $DEPLOY_DIR

echo -e "${GREEN}部署包已上传到服务器！${NC}"
echo -e "${GREEN}请按照上述说明在服务器上完成部署。${NC}"

