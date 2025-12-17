/**
 * 数据初始化脚本（基于jiaowu.sql）
 * 运行: node src/database/initDataScript.js
 */

// 先连接数据库
const { dbReadyPromise } = require('./db');

const { initDataFromSQL } = require('./initDataFromSQL');

async function main() {
  try {
    // 等待数据库表创建完成
    console.log('等待数据库表初始化...');
    await dbReadyPromise;
    console.log('数据库表初始化完成，开始导入数据...');
    
    await initDataFromSQL();
    console.log('\n✅ 数据初始化完成！');
    process.exit(0);
  } catch (error) {
    console.error('❌ 执行失败:', error);
    process.exit(1);
  }
}

main();

