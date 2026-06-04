import { calculateHours } from './utils.js';

const API_BASE = '/api';

export async function fetchLessons(userId, limit = 20) {
  const response = await fetch(`${API_BASE}/lessons?user_id=${userId}&limit=${limit}`);
  return response.json();
}

export async function fetchLessonsByMonth(userId, year, month) {
  const response = await fetch(`${API_BASE}/lessons/month?user_id=${userId}&year=${year}&month=${month}`);
  return response.json();
}

export async function fetchLessonsByDate(userId, date) {
  const response = await fetch(`${API_BASE}/lessons/date?user_id=${userId}&date=${date}`);
  return response.json();
}

export async function fetchStatistics(userId, period = 'month') {
  const response = await fetch(`${API_BASE}/lessons/statistics?user_id=${userId}&period=${period}`);
  return response.json();
}

export async function createLesson(data) {
  const hours = calculateHours(data.start_time, data.end_time);
  const response = await fetch(`${API_BASE}/lessons`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...data, hours })
  });
  return response.json();
}

export async function updateLesson(id, data) {
  const hours = calculateHours(data.start_time, data.end_time);
  const response = await fetch(`${API_BASE}/lessons/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...data, hours })
  });
  return response.json();
}

export async function deleteLesson(id) {
  const response = await fetch(`${API_BASE}/lessons/${id}`, {
    method: 'DELETE'
  });
  return response.json();
}

export async function checkConflict(userId, date, startTime, endTime, excludeId = null) {
  const response = await fetch(`${API_BASE}/lessons/conflict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user_id: userId, date, start_time: startTime, end_time: endTime, exclude_id: excludeId })
  });
  return response.json();
}

export async function getLessonById(id) {
  const response = await fetch(`${API_BASE}/lessons/${id}`);
  return response.json();
}