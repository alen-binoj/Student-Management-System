const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const path = require('path'); // Added for serving static files securely
require('dotenv').config();    // Loads your .env environment variables

const app = express();
app.use(cors());
app.use(express.json());

// Tell Express to serve frontend static files (html, css, client-side js) from this directory
app.use(express.static(__dirname));

// Database Connection Configuration using .env variables
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

const pool = mysql.createPool(dbConfig);

// 0. Base Route to serve your main HTML frontend instead of showing "Cannot GET /"
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// 1. Login Endpoint
app.post('/login', async (req, res) => {
    const { username, password } = req.body;
    if (username === 'admin' && password === 'admin') {
        res.json({ success: true });
    } else {
        res.status(404).json({ success: false, message: 'Invalid credentials' });
    }
});

// 2. Search Student Endpoint
app.get('/student/:id', async (req, res) => {
    const studentId = req.params.id;

    try {
        // Fetch Student & Department Info 
        const [studentRows] = await pool.execute(`
            SELECT s.student_id, s.name, s.age, s.gender, d.dept_name, d.hod_name
            FROM student s
            JOIN department d ON s.dept_id = d.dept_id
            WHERE s.student_id = ?
        `, [studentId]);

        if (studentRows.length === 0) {
            return res.status(404).json({ message: 'Student not found' });
        }

        const studentInfo = studentRows[0];

        // Fetch Attendance (Summing up across all courses)
        const [attendanceRows] = await pool.execute(`
            SELECT SUM(total_classes) as total, SUM(attended_classes) as attended 
            FROM attendance 
            WHERE student_id = ?
        `, [studentId]);

        const totalClasses = attendanceRows[0].total || 0;
        const attendedClasses = attendanceRows[0].attended || 0;
        const percentage = totalClasses > 0
            ? ((attendedClasses / totalClasses) * 100).toFixed(1) + '%'
            : '0%';

        // Fetch Marks & Courses 
        const [marksRows] = await pool.execute(`
            SELECT c.course_id, c.course_name, m.marks
            FROM marks m
            JOIN courses c ON m.course_id = c.course_id
            WHERE m.student_id = ?
        `, [studentId]);

        // Calculate grades dynamically since the column isn't in the DB
        const processedMarks = marksRows.map(m => {
            let grade = 'F';
            if (m.marks >= 90) grade = 'A';
            else if (m.marks >= 80) grade = 'B';
            else if (m.marks >= 70) grade = 'C';
            else if (m.marks >= 60) grade = 'D';

            return {
                course_id: m.course_id,
                course_name: m.course_name,
                marks_obtained: m.marks,
                grade: grade
            };
        });

        // Construct Response
        const responseData = {
            student: {
                id: studentInfo.student_id,
                name: studentInfo.name,
                age: studentInfo.age,       
                gender: studentInfo.gender  
            },
            department: {
                name: studentInfo.dept_name,
                head: studentInfo.hod_name
            },
            attendance: {
                totalClasses: totalClasses,
                visited: attendedClasses, // matches frontend if expected, or leave as attended
                percentage: percentage
            },
            marks: processedMarks
        };

        res.json(responseData);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Database error' });
    }
});

// Start Server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});