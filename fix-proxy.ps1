# CS:GO SpendFlow - 代理问题快速修复脚本
# 此脚本会临时清除代理设置并重启开发服务器

Write-Host "🔧 SpendFlow 代理问题修复工具" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

# 检查当前代理设置
Write-Host "📋 当前代理设置:" -ForegroundColor Yellow
$hasProxy = $false

if ($env:HTTP_PROXY) {
    Write-Host "  HTTP_PROXY: $env:HTTP_PROXY" -ForegroundColor Red
    $hasProxy = $true
}
if ($env:HTTPS_PROXY) {
    Write-Host "  HTTPS_PROXY: $env:HTTPS_PROXY" -ForegroundColor Red
    $hasProxy = $true
}
if ($env:ALL_PROXY) {
    Write-Host "  ALL_PROXY: $env:ALL_PROXY" -ForegroundColor Red
    $hasProxy = $true
}

if (-not $hasProxy) {
    Write-Host "  未检测到代理环境变量" -ForegroundColor Green
}

Write-Host ""

# 询问用户是否继续
Write-Host "❓ 是否要清除代理设置并启动开发服务器? (Y/N)" -ForegroundColor Yellow
$response = Read-Host

if ($response -ne 'Y' -and $response -ne 'y') {
    Write-Host "❌ 操作已取消" -ForegroundColor Red
    exit
}

Write-Host ""
Write-Host "🧹 正在清除代理设置..." -ForegroundColor Green

# 清除代理环境变量
$env:HTTP_PROXY = ""
$env:HTTPS_PROXY = ""
$env:ALL_PROXY = ""
$env:NO_PROXY = "*"

Write-Host "✅ 代理设置已清除" -ForegroundColor Green
Write-Host ""

# 显示新的环境变量状态
Write-Host "📋 新的设置:" -ForegroundColor Yellow
Write-Host "  HTTP_PROXY: (空)" -ForegroundColor Green
Write-Host "  HTTPS_PROXY: (空)" -ForegroundColor Green
Write-Host "  NO_PROXY: *" -ForegroundColor Green
Write-Host ""

# 启动开发服务器
Write-Host "🚀 正在启动开发服务器..." -ForegroundColor Green
Write-Host "   (按 Ctrl+C 停止服务器)" -ForegroundColor Gray
Write-Host ""

# 使用 npm run dev 启动
npm run dev

