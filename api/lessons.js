require('dotenv').config();
const { Pool } = require('@neondatabase/serverless');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

module.exports = async function handler(req, res) {
  const { method } = req;

  try {
    switch (method) {
      case 'GET':
        await handleGet(req, res);
        break;
      case 'POST':
        await handlePost(req, res);
        break;
      case 'PUT':
        await handlePut(req, res);
        break;
      case 'DELETE':
        await handleDelete(req, res);
        break;
      default:
        res.setHeader('Allow', ['GET', 'POST', 'PUT', 'DELETE']);
        res.status(405).end('Method ' + method + ' Not Allowed');
    }
  } catch (error) {
    console.error('API Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

async function handleGet(req, res) {
  const { query } = req;
  
  if (query.month) {
    await handleGetByMonth(req, res);
  } else if (query.date) {
    await handleGetByDate(req, res);
  } else if (query.statistics) {
    await handleGetStatistics(req, res);
  } else if (req.url.match(/\/lessons\/\d+/)) {
    await handleGetById(req, res);
  } else {
    await handleGetList(req, res);
  }
}

function formatLessonDates(lessons) {
  return lessons.map(row => {
    if (!(row.date instanceof Date)) {
      return { ...row, date: String(row.date) };
    }
    const d = new Date(row.date.getTime());
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return {
      ...row,
      date: `${year}-${month}-${day}`
    };
  });
}

async function handleGetList(req, res) {
  const { user_id, limit = 20 } = req.query;
  
  const result = await pool.query(
    'SELECT * FROM lessons WHERE user_id = $1 ORDER BY date DESC, start_time DESC LIMIT $2',
    [user_id, parseInt(limit)]
  );
  
  res.status(200).json({ success: true, data: formatLessonDates(result.rows) });
}

async function handleGetById(req, res) {
  const id = parseInt(req.url.split('/').pop());
  
  const result = await pool.query(
    'SELECT * FROM lessons WHERE id = $1',
    [id]
  );
  
  if (result.rows.length === 0) {
    res.status(404).json({ success: false, message: '课时不存在' });
  } else {
    res.status(200).json({ success: true, data: formatLessonDates(result.rows)[0] });
  }
}

async function handleGetByMonth(req, res) {
  const { user_id, year, month } = req.query;
  
  const startDate = year + '-' + String(month).padStart(2, '0') + '-01';
  const endDate = new Date(parseInt(year), parseInt(month), 0).toISOString().split('T')[0];
  
  const result = await pool.query(
    'SELECT * FROM lessons WHERE user_id = $1 AND date >= $2 AND date <= $3 ORDER BY date, start_time',
    [user_id, startDate, endDate]
  );
  
  res.status(200).json({ success: true, data: formatLessonDates(result.rows) });
}

async function handleGetByDate(req, res) {
  const { user_id, date } = req.query;
  
  const result = await pool.query(
    'SELECT * FROM lessons WHERE user_id = $1 AND date = $2 ORDER BY start_time',
    [user_id, date]
  );
  
  res.status(200).json({ success: true, data: formatLessonDates(result.rows) });
}

async function handleGetStatistics(req, res) {
  const { user_id, period = 'month' } = req.query;
  
  let startDate, endDate;
  const now = new Date();
  
  if (period === 'week') {
    const day = now.getDay() || 7;
    startDate = new Date(now.setDate(now.getDate() - day + 1)).toISOString().split('T')[0];
    endDate = new Date(now.setDate(now.getDate() + 6)).toISOString().split('T')[0];
  } else {
    startDate = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-01';
    endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
  }
  
  const result = await pool.query(
    'SELECT COALESCE(SUM(hours), 0) as total_hours, COALESCE(SUM(CASE WHEN lesson_type = $1 THEN hours ELSE 0 END), 0) as one_on_one_hours, COALESCE(SUM(CASE WHEN lesson_type = $2 THEN hours ELSE 0 END), 0) as group_hours, COUNT(*) as total_lessons FROM lessons WHERE user_id = $3 AND date >= $4 AND date <= $5',
    ['一对一', '班课', user_id, startDate, endDate]
  );
  
  res.status(200).json({ success: true, data: result.rows[0] });
}

async function handlePost(req, res) {
  const { body } = req;
  
  if (body.checkConflict) {
    await handleCheckConflict(req, res);
  } else {
    await handleCreateLesson(req, res);
  }
}

async function handleCreateLesson(req, res) {
  const { user_id, user_name, date, start_time, end_time, lesson_type, teacher, student, student_count, hours } = req.body;
  
  const result = await pool.query(
    'INSERT INTO lessons (user_id, user_name, date, start_time, end_time, lesson_type, teacher, student, student_count, hours, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, CURRENT_TIMESTAMP) RETURNING *',
    [user_id, user_name, date, start_time, end_time, lesson_type, teacher, student, student_count || 1, hours]
  );
  
  res.status(201).json({ success: true, data: formatLessonDates(result.rows)[0] });
}

async function handleCheckConflict(req, res) {
  const { user_id, date, start_time, end_time, exclude_id } = req.body;
  
  let query = 'SELECT * FROM lessons WHERE user_id = $1 AND date = $2 AND NOT (end_time <= $3 OR start_time >= $4)';
  let params = [user_id, date, start_time, end_time];
  
  if (exclude_id) {
    query += ' AND id != $5';
    params.push(exclude_id);
  }
  
  const result = await pool.query(query, params);
  
  res.status(200).json({ 
    success: true, 
    hasConflict: result.rows.length > 0, 
    data: result.rows 
  });
}

async function handlePut(req, res) {
  const id = parseInt(req.url.split('/').pop());
  const { user_name, date, start_time, end_time, lesson_type, teacher, student, student_count, hours } = req.body;
  
  const result = await pool.query(
    'UPDATE lessons SET user_name = $1, date = $2, start_time = $3, end_time = $4, lesson_type = $5, teacher = $6, student = $7, student_count = $8, hours = $9, updated_at = CURRENT_TIMESTAMP WHERE id = $10 RETURNING *',
    [user_name, date, start_time, end_time, lesson_type, teacher, student, student_count || 1, hours, id]
  );
  
  if (result.rows.length === 0) {
    res.status(404).json({ success: false, message: '课时不存在' });
  } else {
    res.status(200).json({ success: true, data: formatLessonDates(result.rows)[0] });
  }
}

async function handleDelete(req, res) {
  const id = parseInt(req.url.split('/').pop());
  
  const result = await pool.query(
    'DELETE FROM lessons WHERE id = $1 RETURNING *',
    [id]
  );
  
  if (result.rows.length === 0) {
    res.status(404).json({ success: false, message: '课时不存在' });
  } else {
    res.status(200).json({ success: true, message: '删除成功' });
  }
}