#!/usr/bin/env node

/**
 * 网络诊断工具
 * 检查代理设置和网络连接问题
 */

console.log('🔍 SpendFlow 网络诊断工具\n')

// 1. 检查环境变量中的代理设置
console.log('📋 代理环境变量检查:')
console.log('─────────────────────────────────────')
const proxyVars = ['HTTP_PROXY', 'HTTPS_PROXY', 'http_proxy', 'https_proxy', 'ALL_PROXY', 'NO_PROXY', 'no_proxy']
let hasProxyVars = false

proxyVars.forEach(varName => {
  const value = process.env[varName]
  if (value) {
    console.log(`  ✓ ${varName}: ${value}`)
    hasProxyVars = true
  }
})

if (!hasProxyVars) {
  console.log('  ✓ 未检测到代理环境变量')
}

console.log()

// 2. 测试网络连接
console.log('🌐 网络连接测试:')
console.log('─────────────────────────────────────')

async function testConnection() {
  const testUrls = [
    { name: 'GitHub Raw', url: 'https://raw.githubusercontent.com' },
    { name: 'GitHub API', url: 'https://api.github.com' },
    { name: 'Google', url: 'https://www.google.com' },
  ]

  for (const test of testUrls) {
    process.stdout.write(`  测试 ${test.name}... `)
    
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 5000)
      
      const response = await fetch(test.url, {
        method: 'HEAD',
        signal: controller.signal,
      })
      
      clearTimeout(timeoutId)
      
      if (response.ok) {
        console.log(`✓ 成功 (${response.status})`)
      } else {
        console.log(`✗ 失败 (HTTP ${response.status})`)
      }
    } catch (error) {
      if (error.name === 'AbortError') {
        console.log('✗ 超时')
      } else if (error.code === 'ECONNREFUSED') {
        console.log(`✗ 连接被拒绝 (${error.address}:${error.port})`)
      } else {
        console.log(`✗ ${error.message}`)
      }
    }
  }
}

// 3. 测试 CS:GO API
async function testCSGOAPI() {
  console.log()
  console.log('🎮 CS:GO API 测试:')
  console.log('─────────────────────────────────────')
  process.stdout.write('  测试 CS:GO API... ')
  
  try {
    // 临时清除代理设置
    const originalHttpProxy = process.env.HTTP_PROXY
    const originalHttpsProxy = process.env.HTTPS_PROXY
    
    process.env.HTTP_PROXY = ''
    process.env.HTTPS_PROXY = ''
    process.env.NO_PROXY = '*'
    
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 10000)
    
    const response = await fetch(
      'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/zh-CN/all.json',
      {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'SpendFlow-Diagnostic',
        },
        signal: controller.signal,
      }
    )
    
    clearTimeout(timeoutId)
    
    // 恢复代理设置
    if (originalHttpProxy) process.env.HTTP_PROXY = originalHttpProxy
    if (originalHttpsProxy) process.env.HTTPS_PROXY = originalHttpsProxy
    
    if (response.ok) {
      const data = await response.json()
      const itemCount = Object.keys(data).length
      console.log(`✓ 成功 (获取到 ${itemCount} 个物品)`)
    } else {
      console.log(`✗ 失败 (HTTP ${response.status})`)
    }
  } catch (error) {
    if (error.name === 'AbortError') {
      console.log('✗ 超时（10秒）')
    } else if (error.code === 'ECONNREFUSED') {
      console.log(`✗ 连接被拒绝`)
      console.log(`     地址: ${error.address}:${error.port}`)
      console.log('     这通常是代理配置问题')
    } else {
      console.log(`✗ ${error.message}`)
      if (error.cause) {
        console.log(`     原因: ${error.cause.message || error.cause}`)
      }
    }
  }
}

// 4. 提供解决方案建议
function printSolutions() {
  console.log()
  console.log('💡 解决方案建议:')
  console.log('─────────────────────────────────────')
  
  if (hasProxyVars) {
    console.log('  1. 检测到代理设置，如果不需要代理，请清除环境变量:')
    console.log('     PowerShell:')
    console.log('       $env:HTTP_PROXY = ""')
    console.log('       $env:HTTPS_PROXY = ""')
    console.log()
    console.log('     CMD:')
    console.log('       set HTTP_PROXY=')
    console.log('       set HTTPS_PROXY=')
    console.log()
  }
  
  console.log('  2. 检查 Windows 代理设置:')
  console.log('     - 打开"设置" → "网络和 Internet" → "代理"')
  console.log('     - 如果启用了代理，请尝试临时禁用它')
  console.log()
  
  console.log('  3. 如果您在公司网络环境中:')
  console.log('     - 联系 IT 部门了解正确的代理配置')
  console.log('     - 可能需要设置 NO_PROXY 环境变量')
  console.log()
  
  console.log('  4. 尝试使用本地默认物品列表:')
  console.log('     - 应用已自动配置了备用物品列表')
  console.log('     - 即使 API 不可用，应用仍可正常使用')
  console.log()
  
  console.log('  5. 重启应用:')
  console.log('     - 清除环境变量后，请重启 Next.js 开发服务器')
  console.log('     - Ctrl+C 停止服务器，然后运行 npm run dev')
}

// 运行诊断
async function runDiagnostics() {
  try {
    await testConnection()
    await testCSGOAPI()
    printSolutions()
    
    console.log()
    console.log('✅ 诊断完成')
  } catch (error) {
    console.error('诊断过程中出错:', error)
  }
}

runDiagnostics()

