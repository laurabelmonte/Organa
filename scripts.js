const API_BASE_URL = 'https://692f779e778bbf9e006d8a95.mockapi.io'; 

const AUTH_SCREEN = document.getElementById('auth-screen');
const KANBAN_PANEL = document.getElementById('kanban-panel');

const LOGIN_FORM = document.getElementById('login-form');
const REGISTER_FORM = document.getElementById('register-form');
const BTN_CADASTRAR_LINK = document.getElementById('btn-cadastrar-link');
const BTN_VOLTAR_LOGIN = document.getElementById('btn-voltar-login');

const ADD_TASK_FORM = document.getElementById('add-task-form');
const TASK_COLUMNS = document.querySelectorAll('.kanban-column');
const SEARCH_INPUT = document.getElementById('search-input');

// Inicialização dos Modais do Bootstrap
const DELETE_CONFIRM_MODAL = new bootstrap.Modal(document.getElementById('deleteConfirmModal'));
const CONFIRM_DELETE_BTN = document.getElementById('confirmDeleteBtn');
const ADD_TASK_MODAL = new bootstrap.Modal(document.getElementById('addTaskModal'));

let currentUserId = localStorage.getItem('currentUserId') || null;
let taskIdToDelete = null; 

document.addEventListener('DOMContentLoaded', () => {
    if (currentUserId) {
        showKanbanPanel();
        renderTasks();
    } else {
        showAuthScreen();
    }
    setupDragAndDrop();
});

function showAuthScreen() {
    AUTH_SCREEN.style.display = 'block';
    KANBAN_PANEL.style.display = 'none';
}

function showKanbanPanel() {
    AUTH_SCREEN.style.display = 'none';
    KANBAN_PANEL.style.display = 'block';
}

LOGIN_FORM.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const emailInput = document.getElementById('loginEmail') || e.target.querySelector('input[type="email"]');
    const passInput = document.getElementById('loginSenha') || e.target.querySelector('input[type="password"]');

    const email = emailInput.value;
    const senha = passInput.value;

    try {
        const response = await fetch(`${API_BASE_URL}/users`);
        const users = await response.json();

        const user = users.find(u => u.email === email && u.senha === senha);

        if (user) {
            currentUserId = user.id; 
            localStorage.setItem('currentUserId', currentUserId);
            showKanbanPanel();
            renderTasks();
        } else {
            alert('E-mail ou senha inválidos!');
        }
    } catch (error) {
        console.error('Erro no login:', error);
        alert('Erro ao conectar com o servidor.');
    }
});

REGISTER_FORM.addEventListener('submit', async (e) => {
    e.preventDefault();

    const nome = document.getElementById('registerNome').value;
    const email = document.getElementById('registerEmail').value;
    const senha = document.getElementById('registerSenha').value;

    const newUser = {
        name: nome,
        email: email,
        senha: senha,
        createdAt: new Date().toISOString()
    };

    try {
        const response = await fetch(`${API_BASE_URL}/users`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newUser)
        });

        if (response.ok) {
            alert('Conta criada com sucesso! Faça login.');
            REGISTER_FORM.reset();
            LOGIN_FORM.style.display = 'block';
            REGISTER_FORM.style.display = 'none';
        } else {
            alert('Erro ao criar conta.');
        }
    } catch (error) {
        console.error('Erro no cadastro:', error);
    }
});

BTN_CADASTRAR_LINK.addEventListener('click', () => {
    LOGIN_FORM.style.display = 'none';
    REGISTER_FORM.style.display = 'block';
});

BTN_VOLTAR_LOGIN.addEventListener('click', () => {
    LOGIN_FORM.style.display = 'block';
    REGISTER_FORM.style.display = 'none';
});

ADD_TASK_FORM.addEventListener('submit', async (e) => {
    e.preventDefault();

    const newTask = {
        title: document.getElementById('taskTitle').value,
        description: document.getElementById('taskDescription').value,
        status: 'a_fazer', 
        data: document.getElementById('taskDate').value,
        hora: document.getElementById('taskTime').value || '00:00',
        location: document.getElementById('taskLocation').value,
        usuario_id: currentUserId, 
        createdAt: new Date().toISOString()
    };

    try {
        const response = await fetch(`${API_BASE_URL}/tasks`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newTask)
        });

        if (response.ok) {
            ADD_TASK_MODAL.hide(); 
            ADD_TASK_FORM.reset(); 
            renderTasks(); 
        } else {
            alert('Erro ao criar tarefa.');
        }
    } catch (error) {
        console.error('Erro ao salvar tarefa:', error);
    }
});

async function renderTasks(filterTerm = '') {
    TASK_COLUMNS.forEach(column => {
        column.querySelector('.task-list').innerHTML = '';
    });

    try {
        const response = await fetch(`${API_BASE_URL}/tasks`);
        const allTasks = await response.json();

        const filteredTasks = allTasks.filter(task => {
            const userMatch = task.usuario_id == currentUserId; 
            
            const title = task.title || ''; 
            const searchMatch = !filterTerm || title.toLowerCase().includes(filterTerm.toLowerCase());
            
            return userMatch && searchMatch;
        });

        filteredTasks.forEach(task => {
            const statusKey = ['a_fazer', 'em_andamento', 'feito'].includes(task.status) ? task.status : 'a_fazer';
            
            const card = createTaskCard(task);
            const columnList = document.querySelector(`#column-${statusKey} .task-list`);
            
            if (columnList) {
                columnList.appendChild(card);
            }
        });

    } catch (error) {
        console.error('Erro ao buscar tarefas:', error);
    }
}

function createTaskCard(task) {
    const card = document.createElement('div');
    card.className = 'task-card';
    card.setAttribute('draggable', true);
    card.dataset.taskId = task.id;

    let formattedDate = 'Sem data';
    if (task.data) {
        const dateObj = new Date(task.data);
        if (!isNaN(dateObj)) {
            formattedDate = dateObj.toLocaleDateString('pt-BR');
        } else {
            formattedDate = task.data.split('-').reverse().join('/'); 
        }
    }

    const formattedTime = task.hora || 'Sem hora';

    card.innerHTML = `
        <div class="task-title">${task.title}</div>
        <div class="task-meta">
            Data/Hora: ${formattedDate} ${formattedTime}<br>
            Local: ${task.location || 'Nenhum'}<br>
            Descrição: ${task.description ? task.description.substring(0, 50) : ''}...
        </div>
        <div class="task-actions">
            <button onclick="editTask('${task.id}')">✏️</button>
            <button onclick="promptDelete('${task.id}')">🗑️</button>
        </div>
    `;

    return card;
}

async function updateTaskStatus(taskId, newStatus) {
    try {
        await fetch(`${API_BASE_URL}/tasks/${taskId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus })
        });
        
    } catch (error) {
        console.error('Erro ao atualizar status:', error);
        alert('Erro ao mover tarefa.');
    }
}

window.editTask = function(taskId) {
    alert(`Funcionalidade de Edição (PUT) para ID: ${taskId}.\nImplementar modal preenchendo dados e chamando fetch PUT.`);
};

window.promptDelete = function(taskId) {
    taskIdToDelete = taskId;
    DELETE_CONFIRM_MODAL.show();
};

CONFIRM_DELETE_BTN.addEventListener('click', async () => {
    if (taskIdToDelete !== null) {
        try {
            await fetch(`${API_BASE_URL}/tasks/${taskIdToDelete}`, {
                method: 'DELETE'
            });
            renderTasks(SEARCH_INPUT.value);
        } catch (error) {
            console.error('Erro ao excluir:', error);
            alert('Erro ao excluir tarefa.');
        }
        taskIdToDelete = null;
    }
    DELETE_CONFIRM_MODAL.hide(); 
});

SEARCH_INPUT.addEventListener('input', (e) => {
    renderTasks(e.target.value);
});


let draggedTask = null;

function setupDragAndDrop() {
    document.addEventListener('dragstart', (e) => {
        if (e.target.classList.contains('task-card')) {
            draggedTask = e.target;
            draggedTask.classList.add('dragging');
            e.dataTransfer.setData('text/plain', e.target.dataset.taskId);
        }
    });

    document.addEventListener('dragend', (e) => {
        if (e.target.classList.contains('task-card')) {
            e.target.classList.remove('dragging');
            draggedTask = null;
        }
    });

    TASK_COLUMNS.forEach(column => {
        column.addEventListener('dragover', (e) => {
            e.preventDefault();
        });

        column.addEventListener('drop', (e) => {
            e.preventDefault();
            const taskId = e.dataTransfer.getData('text/plain');
            const newStatus = column.dataset.status;

            if (draggedTask) {
                const list = column.querySelector('.task-list');
                list.appendChild(draggedTask);
            }

            updateTaskStatus(taskId, newStatus);
        });
    });
}
