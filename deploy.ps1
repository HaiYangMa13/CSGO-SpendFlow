# SpendFlow SSH 部署脚本 (PowerShell)
# 使用方法: .\deploy.ps1 -Server "user@server:/path/to/deploy"

param(
    [Parameter(Mandatory=$true)]
    [string]$Server
)

$ErrorActionPreference = "Stop"

# 解析服务器信息
$serverParts = $Server -split ":"
if ($serverParts.Length -ne 2) {
    Write-Host "错误: 服务器格式不正确" -ForegroundColor Red
    Write-Host "使用方法: .\deploy.ps1 -Server 'user@server:/path/to/deploy'" -ForegroundColor Yellow
    Write-Host "示例: .\deploy.ps1 -Server 'root@192.168.1.100:/var/www/spendflow'" -ForegroundColor Yellow
    exit 1
}

$serverInfo = $serverParts[0]
$serverPath = $serverParts[1]
$serverUser = $serverInfo -split "@" | Select-Object -First 1
$serverHost = ($serverInfo -split "@")[1]

Write-Host "开始部署 SpendFlow 到 $Server" -ForegroundColor Green
Write-Host ""

# 步骤1: 本地构建
Write-Host "[1/6] 清理旧的构建文件..." -ForegroundColor Yellow
if (Test-Path ".next") {
    Remove-Item -Recurse -Force ".next"
}
if (Test-Path "node_modules\.cache") {
    Remove-Item -Recurse -Force "node_modules\.cache"
}

Write-Host "[2/6] 安装依赖..." -ForegroundColor Yellow
npm ci

Write-Host "[3/6] 生成 Prisma Client..." -ForegroundColor Yellow
npx prisma generate

Write-Host "[4/6] 构建项目..." -ForegroundColor Yellow
npm run build

# 步骤2: 创建部署包
Write-Host "[5/6] 创建部署包..." -ForegroundColor Yellow
$deployDir = "deploy-temp"
if (Test-Path $deployDir) {
    Remove-Item -Recurse -Force $deployDir
}
New-Item -ItemType Directory -Path $deployDir | Out-Null

# 复制必要文件
Copy-Item -Recurse ".next" "$deployDir\"
if (Test-Path "public") {
    Copy-Item -Recurse "public" "$deployDir\"
}
Copy-Item -Recurse "prisma" "$deployDir\"
Copy-Item "package.json" "$deployDir\"
if (Test-Path "package-lock.json") {
    Copy-Item "package-lock.json" "$deployDir\"
}
Copy-Item "next.config.js" "$deployDir\"
if (Test-Path "ecosystem.config.js") {
    Copy-Item "ecosystem.config.js" "$deployDir\"
}
if (Test-Path "node_modules\.prisma") {
    New-Item -ItemType Directory -Path "$deployDir\node_modules" -Force | Out-Null
    Copy-Item -Recurse "node_modules\.prisma" "$deployDir\node_modules\"
}

# 创建 .env 模板
if (-not (Test-Path ".env.example")) {
    @"
# 数据库配置
DATABASE_URL="file:./prisma/dev.db"

# NextAuth 配置
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key-here"

# Node 环境
NODE_ENV="production"
PORT=3000
"@ | Out-File -FilePath "$deployDir\.env.example" -Encoding UTF8
}

# 创建部署说明
@"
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
"@ | Out-File -FilePath "$deployDir\DEPLOY_README.txt" -Encoding UTF8

# 步骤3: 上传到服务器
Write-Host "[6/6] 上传文件到服务器..." -ForegroundColor Yellow

# 检查是否有 scp 或使用 WinSCP/pscp
$scpCommand = Get-Command scp -ErrorAction SilentlyContinue
if (-not $scpCommand) {
    Write-Host "警告: 未找到 scp 命令" -ForegroundColor Yellow
    Write-Host "请手动上传 $deployDir 目录到服务器 $Server" -ForegroundColor Yellow
} else {
    # 创建服务器目录
    ssh "$serverUser@$serverHost" "mkdir -p $serverPath"
    
    # 上传文件
    scp -r "$deployDir\*" "$Server`:$serverPath/"
}

Write-Host ""
Write-Host "文件上传完成！" -ForegroundColor Green
Write-Host ""
Write-Host "请在服务器上执行以下命令完成部署:" -ForegroundColor Yellow
Write-Host ""
Write-Host "  ssh $serverUser@$serverHost" -ForegroundColor Cyan
Write-Host "  cd $serverPath" -ForegroundColor Cyan
Write-Host "  npm ci --production" -ForegroundColor Cyan
Write-Host "  npx prisma generate" -ForegroundColor Cyan
Write-Host "  npx prisma db push" -ForegroundColor Cyan
Write-Host "  pm2 start ecosystem.config.js" -ForegroundColor Cyan
Write-Host "  pm2 save" -ForegroundColor Cyan
Write-Host ""

# 清理临时文件
Write-Host "清理临时文件..." -ForegroundColor Yellow
Remove-Item -Recurse -Force $deployDir

Write-Host "部署包已上传到服务器！" -ForegroundColor Green
Write-Host "请按照上述说明在服务器上完成部署。" -ForegroundColor Green

