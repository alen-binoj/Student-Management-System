document.addEventListener('DOMContentLoaded', () => {
    // --- Login Page Logic ---
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const user = document.getElementById('username').value;
            const pass = document.getElementById('password').value;

            try {
                const response = await fetch('http://localhost:3000/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username: user, password: pass })
                });

                const data = await response.json();

                if (data.success) {
                    window.location.href = 'dashboard.html';
                } else {
                    document.getElementById('error-msg').textContent = data.message || 'Login failed';
                }
            } catch (err) {
                console.error(err);
                document.getElementById('error-msg').textContent = 'Server error. Is the backend running?';
            }
        });
    }

    // --- Dashboard Logic ---
    const searchBtn = document.getElementById('searchBtn');
    const logoutBtn = document.getElementById('logoutBtn');

    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            window.location.href = 'index.html';
        });
    }

    if (searchBtn) {
        searchBtn.addEventListener('click', performSearch);
    }
});

async function performSearch() {
    const id = document.getElementById('searchInput').value;
    const resultsArea = document.getElementById('resultsArea');
    
    try {
        const response = await fetch(`http://localhost:3000/student/${id}`);
        
        if (!response.ok) {
            throw new Error('Student not found');
        }

        const data = await response.json();
        
        // Destructure data from backend response
        const { student, department, attendance, marks } = data;

        // Render Student Details
        document.getElementById('student-details').innerHTML = `
            <p><strong>ID:</strong> ${student.id}</p>
            <p><strong>Name:</strong> ${student.name}</p>
            <p><strong>Age:</strong> ${student.age}</p>
            <p><strong>Gender:</strong> ${student.gender}</p>
        `;

        // Render Department Details
        document.getElementById('dept-details').innerHTML = `
            <p><strong>Department:</strong> ${department.name}</p>
            <p><strong>HOD:</strong> ${department.head}</p>
        `;

        // Render Attendance
        document.getElementById('attendance-details').innerHTML = `
            <p><strong>Attended:</strong> ${attendance.attended} / ${attendance.totalClasses}</p>
            <p><strong>Percentage:</strong> ${attendance.percentage}</p>
        `;

        // Render Marks Table
        const tbody = document.querySelector('#marks-table tbody');
        tbody.innerHTML = marks.map(m => `
            <tr><td>${m.course_id}</td><td>${m.course_name}</td><td>${m.marks_obtained}</td><td>${m.grade}</td></tr>
        `).join('');

        resultsArea.classList.remove('hidden');

    } catch (error) {
        alert(error.message);
        resultsArea.classList.add('hidden');
    }
}