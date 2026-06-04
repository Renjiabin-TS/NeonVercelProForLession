require('dotenv').config(); // 加载 .env 文件
const { Pool } = require('@neondatabase/serverless');

async function testConnection() {
  console.log('DATABASE_URL:', process.env.DATABASE_URL ? '已配置' : '未配置');
  
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  
  try {
    const result = await pool.query('SELECT NOW()');
    console.log('✓ 数据库连接成功:', result.rows[0]);
    await pool.end();
  } catch (error) {
    console.error('✗ 数据库连接失败:', error.message);
    process.exit(1);
  }
}

testConnection();