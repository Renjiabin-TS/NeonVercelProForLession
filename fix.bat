# 创建一个简单的批处理文件来修复
@echo off
node -e "
const fs = require('fs');
const content = fs.readFileSync('calendar.html', 'utf8');
const lines = content.split('\n');
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('const dateKey = lesson.date.split')) {
    lines[i] = '          const dateKey = new Date(lesson.date).toISOString().split(\"T\")[0];';
    break;
  }
}
fs.writeFileSync('calendar.html', lines.join('\n'));
console.log('修复成功');
"