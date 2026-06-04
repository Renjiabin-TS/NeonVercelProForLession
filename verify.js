const fs = require('fs');
const path = require('path');

const requiredFiles = [
  'index.html',
  'calendar.html',
  'add.html',
  'profile.html',
  'help.html',
  'style.css',
  'utils.js',
  'api.js',
  'api/lessons.js',
  'package.json',
  '.env',
  'schema.sql'
];

console.log('=== 课时管理小程序 - 项目验证 ===\n');

let allPassed = true;

console.log('1. 文件完整性检查：');
requiredFiles.forEach(file => {
  const filePath = path.join(__dirname, file);
  if (fs.existsSync(filePath)) {
    console.log(`   ✓ ${file}`);
  } else {
    console.log(`   ✗ ${file} - 缺失`);
    allPassed = false;
  }
});

console.log('\n2. 关键配置检查：');

const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
if (packageJson.dependencies && packageJson.dependencies['@neondatabase/serverless']) {
  console.log('   ✓ package.json - 已配置 @neondatabase/serverless 依赖');
} else {
  console.log('   ✗ package.json - 缺少数据库依赖');
  allPassed = false;
}

if (packageJson.scripts && packageJson.scripts.dev) {
  console.log('   ✓ package.json - 已配置 dev 脚本');
} else {
  console.log('   ✗ package.json - 缺少 dev 脚本');
  allPassed = false;
}

if (fs.existsSync('.env')) {
  const envContent = fs.readFileSync('.env', 'utf8');
  if (envContent.includes('DATABASE_URL')) {
    console.log('   ✓ .env - 已配置 DATABASE_URL');
  } else {
    console.log('   ✗ .env - 缺少 DATABASE_URL');
    allPassed = false;
  }
}

console.log('\n3. API路由检查：');
const apiContent = fs.readFileSync('api/lessons.js', 'utf8');
const hasCRUD = [
  /handleGet/,
  /handlePost/, 
  /handlePut/,
  /handleDelete/
].every(pattern => pattern.test(apiContent));

if (hasCRUD) {
  console.log('   ✓ API路由 - 完整支持 CRUD 操作');
} else {
  console.log('   ✗ API路由 - CRUD 操作不完整');
  allPassed = false;
}

console.log('\n4. 前端页面检查：');
const htmlFiles = ['index.html', 'calendar.html', 'add.html', 'profile.html', 'help.html'];
let htmlValid = true;
htmlFiles.forEach(file => {
  const content = fs.readFileSync(file, 'utf8');
  if (content.includes('DOCTYPE html') && content.includes('meta name="viewport"')) {
    console.log(`   ✓ ${file} - 有效HTML页面`);
  } else {
    console.log(`   ✗ ${file} - HTML结构不完整`);
    htmlValid = false;
  }
});

console.log('\n=== 验证结果 ===');
if (allPassed && htmlValid) {
  console.log('✓ 项目验证通过！可以正常部署使用');
  console.log('\n部署步骤：');
  console.log('1. 在 Neon PostgreSQL 中执行 schema.sql 创建表');
  console.log('2. 安装依赖: npm install');
  console.log('3. 本地开发: vercel dev');
  console.log('4. 部署到Vercel: vercel deploy');
} else {
  console.log('✗ 项目验证未通过，请检查上述缺失项');
}

process.exit(allPassed && htmlValid ? 0 : 1);