export function calculateHours(startTime, endTime) {
  const start = new Date(`2000-01-01T${startTime}`);
  const end = new Date(`2000-01-01T${endTime}`);
  const diff = (end - start) / (1000 * 60 * 60);
  return Math.round(diff * 2) / 2;
}

export function formatDate(date) {
  if (!date) return '';
  if (typeof date === 'string') {
    const match = date.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      return `${match[1]}-${match[2]}-${match[3]}`;
    }
  }
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatTime(time) {
  if (!time) return '';
  const t = new Date(`2000-01-01T${time}`);
  return String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0');
}

export function getToday() {
  return formatDate(new Date());
}

export function getCurrentTime() {
  const now = new Date();
  return String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
}

export function generateUserId() {
  if (!localStorage.getItem('user_id')) {
    localStorage.setItem('user_id', 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9));
  }
  return localStorage.getItem('user_id');
}

export function getUserName() {
  return localStorage.getItem('user_name') || '用户';
}

export function setUserName(name) {
  localStorage.setItem('user_name', name);
}

export function generateCSV(lessons) {
  const headers = ['日期', '开始时间', '结束时间', '课程类型', '老师', '学生', '学生数量', '课时数'];
  const rows = lessons.map(l => [
    l.date,
    formatTime(l.start_time),
    formatTime(l.end_time),
    l.lesson_type,
    l.teacher,
    l.student,
    l.student_count || 1,
    l.hours
  ]);
  const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
  return '\uFEFF' + csvContent;
}

export function downloadCSV(content, filename) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function copyToClipboard(text) {
  return navigator.clipboard.writeText(text);
}

export function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('toast-show');
  }, 10);
  setTimeout(() => {
    toast.classList.remove('toast-show');
    setTimeout(() => toast.remove(), 300);
  }, 2000);
}

export function parseDate(dateStr) {
  const parts = dateStr.split('-');
  return new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
}