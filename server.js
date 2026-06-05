const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { Pool } = require('@neondatabase/serverless');
const nodemailer = require('nodemailer');

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('.'));

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

app.post('/api/users', async (req, res) => {
  try {
    const { user_id, email, name } = req.body;
    
    let result = await pool.query(
      'UPDATE users SET email = $1, name = $2, email_verified = true WHERE user_id = $3 RETURNING *',
      [email, name || '用户', user_id]
    );
    
    if (result.rows.length === 0) {
      result = await pool.query(
        'INSERT INTO users (user_id, email, name, email_verified) VALUES ($1, $2, $3, true) RETURNING *',
        [user_id, email, name || '用户']
      );
    }
    
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('User save error:', error);
    res.status(500).json({ success: false, message: '保存失败' });
  }
});

app.get('/api/users/:user_id', async (req, res) => {
  try {
    const user_id = req.params.user_id;
    
    const result = await pool.query('SELECT * FROM users WHERE user_id = $1', [user_id]);
    
    if (result.rows.length === 0) {
      res.status(404).json({ success: false, message: '用户不存在' });
    } else {
      res.json({ success: true, data: result.rows[0] });
    }
  } catch (error) {
    console.error('User query error:', error);
    res.status(500).json({ success: false, message: '查询失败' });
  }
});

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

app.get('/api/lessons', async (req, res) => {
  try {
    const { user_id, limit = 20 } = req.query;
    const result = await pool.query(
      'SELECT * FROM lessons WHERE user_id = $1 ORDER BY date DESC, start_time DESC LIMIT $2',
      [user_id, parseInt(limit)]
    );
    res.json({ success: true, data: formatLessonDates(result.rows) });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/lessons/statistics', async (req, res) => {
  try {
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
    
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/lessons/month', async (req, res) => {
  try {
    const { user_id, year, month } = req.query;
    const startDate = year + '-' + String(month).padStart(2, '0') + '-01';
    const endDate = new Date(parseInt(year), parseInt(month), 0).toISOString().split('T')[0];
    
    const result = await pool.query(
      'SELECT * FROM lessons WHERE user_id = $1 AND date >= $2 AND date <= $3 ORDER BY date, start_time',
      [user_id, startDate, endDate]
    );
    
    res.json({ success: true, data: formatLessonDates(result.rows) });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/lessons/date', async (req, res) => {
  try {
    const { user_id, date } = req.query;
    const result = await pool.query(
      'SELECT * FROM lessons WHERE user_id = $1 AND date = $2 ORDER BY start_time',
      [user_id, date]
    );
    res.json({ success: true, data: formatLessonDates(result.rows) });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

app.get('/api/lessons/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const result = await pool.query('SELECT * FROM lessons WHERE id = $1', [id]);
    
    if (result.rows.length === 0) {
      res.status(404).json({ success: false, message: '课时不存在' });
    } else {
      res.json({ success: true, data: formatLessonDates(result.rows)[0] });
    }
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

app.post('/api/lessons', async (req, res) => {
  try {
    const { user_id, user_name, date, start_time, end_time, lesson_type, teacher, student, student_count, hours } = req.body;
    
    const result = await pool.query(
      'INSERT INTO lessons (user_id, user_name, date, start_time, end_time, lesson_type, teacher, student, student_count, hours, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, CURRENT_TIMESTAMP) RETURNING *',
      [user_id, user_name, date, start_time, end_time, lesson_type, teacher, student, student_count || 1, hours]
    );
    
    res.status(201).json({ success: true, data: formatLessonDates(result.rows)[0] });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

app.post('/api/lessons/conflict', async (req, res) => {
  try {
    const { user_id, date, start_time, end_time, exclude_id } = req.body;
    
    let query = 'SELECT * FROM lessons WHERE user_id = $1 AND date = $2 AND NOT (end_time <= $3 OR start_time >= $4)';
    let params = [user_id, date, start_time, end_time];
    
    if (exclude_id) {
      query += ' AND id != $5';
      params.push(exclude_id);
    }
    
    const result = await pool.query(query, params);
    
    res.json({ success: true, hasConflict: result.rows.length > 0, data: result.rows });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

app.put('/api/lessons/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { user_name, date, start_time, end_time, lesson_type, teacher, student, student_count, hours } = req.body;
    
    const result = await pool.query(
      'UPDATE lessons SET user_name = $1, date = $2, start_time = $3, end_time = $4, lesson_type = $5, teacher = $6, student = $7, student_count = $8, hours = $9, updated_at = CURRENT_TIMESTAMP WHERE id = $10 RETURNING *',
      [user_name, date, start_time, end_time, lesson_type, teacher, student, student_count || 1, hours, id]
    );
    
    if (result.rows.length === 0) {
      res.status(404).json({ success: false, message: '课时不存在' });
    } else {
      res.json({ success: true, data: formatLessonDates(result.rows)[0] });
    }
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

app.delete('/api/lessons/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const result = await pool.query('DELETE FROM lessons WHERE id = $1 RETURNING *', [id]);
    
    if (result.rows.length === 0) {
      res.status(404).json({ success: false, message: '课时不存在' });
    } else {
      res.json({ success: true, message: '删除成功' });
    }
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

const verificationCodes = {};

const transporter = nodemailer.createTransport({
  host: 'smtp.163.com',
  port: 465,
  secure: true,
  auth: {
    user: '15369581103@163.com',
    pass: 'EThKx363xwTPkpFa'
  }
});

app.post('/api/send-verification', async (req, res) => {
  try {
    const { email } = req.body;
    
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    
    verificationCodes[email] = {
      code,
      expires: Date.now() + 5 * 60 * 1000
    };

    const mailOptions = {
      from: '课时管理 <15369581103@163.com>',
      to: email,
      subject: '课时管理 - 邮箱验证码',
      text: '您的邮箱验证码是: ' + code + '\n\n验证码有效期为5分钟。'
    };

    await transporter.sendMail(mailOptions);
    
    res.json({ success: true, message: '验证码已发送' });
  } catch (error) {
    console.error('Send email error:', error);
    res.status(500).json({ success: false, message: '发送失败，请稍后重试' });
  }
});

app.post('/api/verify-email', async (req, res) => {
  try {
    const { email, code } = req.body;
    
    const stored = verificationCodes[email];
    
    if (!stored) {
      return res.status(400).json({ success: false, message: '请先获取验证码' });
    }
    
    if (Date.now() > stored.expires) {
      delete verificationCodes[email];
      return res.status(400).json({ success: false, message: '验证码已过期' });
    }
    
    if (stored.code !== code) {
      return res.status(400).json({ success: false, message: '验证码错误' });
    }
    
    delete verificationCodes[email];
    
    res.json({ success: true, message: '验证成功' });
  } catch (error) {
    console.error('Verify email error:', error);
    res.status(500).json({ success: false, message: '验证失败' });
  }
});

app.listen(port, () => {
  console.log('Server running at http://localhost:' + port);
});
