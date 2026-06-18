// ============================================
// AGENDA (LocalStorage)
// ============================================
let tasks = JSON.parse(localStorage.getItem('drepaaid_tasks')) || [];

function addTask() {
    const title = document.getElementById('taskTitle')?.value;
    const type = document.getElementById('taskType')?.value;
    const time = document.getElementById('taskTime')?.value;
    
    if (!title || !time) {
        alert('Veuillez remplir tous les champs');
        return;
    }
    
    const task = {
        id: Date.now(),
        title,
        type,
        time,
        completed: false
    };
    
    tasks.push(task);
    localStorage.setItem('drepaaid_tasks', JSON.stringify(tasks));
    
    document.getElementById('taskTitle').value = '';
    document.getElementById('taskTime').value = '';
    
    displayTasks();
}

function displayTasks(filter = 'all') {
    const tasksList = document.getElementById('tasksList');
    if (!tasksList) return;
    
    let filteredTasks = tasks;
    if (filter !== 'all') {
        filteredTasks = tasks.filter(task => task.type === filter);
    }
    
    if (filteredTasks.length === 0) {
        tasksList.innerHTML = `
            <div class="task-card" style="justify-content:center; border-left-color: #ccc; color: #888;">
                Aucune tâche pour le moment. Ajoutez-en une !
            </div>
        `;
        return;
    }
    
    tasksList.innerHTML = filteredTasks.map(task => `
        <div class="task-card ${task.type} reveal" style="transition-delay: 0.05s">
            <div class="task-info">
                <h4>${task.title}</h4>
                <p><i class="far fa-calendar-alt"></i> ${new Date(task.time).toLocaleString()}</p>
            </div>
            <div class="task-actions">
                <button onclick="deleteTask(${task.id})"><i class="fas fa-trash"></i></button>
            </div>
        </div>
    `).join('');
    
    setTimeout(initScrollReveal, 100);
}

function deleteTask(id) {
    tasks = tasks.filter(task => task.id !== id);
    localStorage.setItem('drepaaid_tasks', JSON.stringify(tasks));
    displayTasks();
}

function filterTasks(type) {
    displayTasks(type);
    
    document.querySelectorAll('.agenda-filters .filter-btn').forEach(btn => {
        btn.classList.remove('active');
        const btnText = btn.textContent.trim().toLowerCase();
        if ((type === 'all' && btnText === 'toutes') || btnText === type) {
            btn.classList.add('active');
        }
    });
}

// Auto init when script loads
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('tasksList')) {
        displayTasks();
    }
});
