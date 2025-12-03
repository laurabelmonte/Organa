// Constantes e Variáveis Globais
const AUTH_SCREEN = document.getElementById('auth-screen');
const KANBAN_PANEL = document.getElementById('kanban-panel');

const LOGIN_FORM = document.getElementById('login-form');
const REGISTER_FORM = document.getElementById('register-form');
const BTN_CADASTRAR_LINK = document.getElementById('btn-cadastrar-link');
const BTN_VOLTAR_LOGIN = document.getElementById('btn-voltar-login');

const ADD_TASK_FORM = document.getElementById('add-task-form');
const TASK_COLUMNS = document.querySelectorAll('.kanban-column');
const SEARCH_INPUT = document.getElementById('search-input');
const DELETE_CONFIRM_MODAL = new bootstrap.Modal(document.getElementById('deleteConfirmModal'));
const CONFIRM_DELETE_BTN = document.getElementById('confirmDeleteBtn');
const ADD_TASK_MODAL = new bootstrap.Modal(document.getElementById('addTaskModal'));

let tasks = JSON.parse(localStorage.getItem('organaTasks')) || [];
let currentUserId = localStorage.getItem('currentUserId') || null;
let taskIdToDelete = null; 

// --- Função de Inicialização ---
document.addEventListener('DOMContentLoaded', () => {
    if (currentUserId) {
        showKanbanPanel();
        renderTasks();
    } else {
        showAuthScreen();
    }
    setupDragAndDrop();
});

// --- Gestão de Telas (Login/Kanban) ---
function showAuthScreen() {
    AUTH_SCREEN.style.display = 'block';
    KANBAN_PANEL.style.display = 'none';
}

function showKanbanPanel() {
    AUTH_SCREEN.style.display = 'none';
    KANBAN_PANEL.style.display = 'block';
}

// --- Funções de Autenticação Simplificadas---
LOGIN_FORM.addEventListener('submit', (e) => {
    e.preventDefault();
    currentUserId = 'demo-user-1'; 
    localStorage.setItem('currentUserId', currentUserId);
    renderTasks();
    showKanbanPanel();
});

BTN_CADASTRAR_LINK.addEventListener('click', () => {
    LOGIN_FORM.style.display = 'none';
    REGISTER_FORM.style.display = 'block';
});

BTN_VOLTAR_LOGIN.addEventListener('click', () => {
    LOGIN_FORM.style.display = 'block';
    REGISTER_FORM.style.display = 'none';
});

REGISTER_FORM.addEventListener('submit', (e) => {
    e.preventDefault();
    alert('Conta criada com sucesso! Faça login.');
    document.getElementById('registerNome').value = '';
    document.getElementById('registerEmail').value = '';
    document.getElementById('registerSenha').value = '';
    LOGIN_FORM.style.display = 'block';
    REGISTER_FORM.style.display = 'none';
});

// --- Funções de Gestão de Tarefas ---

function saveTasks() {
    localStorage.setItem('organaTasks', JSON.stringify(tasks));
}

ADD_TASK_FORM.addEventListener('submit', (e) => {
    e.preventDefault();

    const newId = tasks.length > 0 ? Math.max(...tasks.map(t => t.id)) + 1 : 101;

    const newTask = {
        id: newId,
        createdAt: Date.now(),
        titulo: document.getElementById('taskTitle').value,
        descricao: document.getElementById('taskDescription').value,
        status: 'a_fazer', 
        data: document.getElementById('taskDate').value,
        hora: document.getElementById('taskTime').value,
        local: document.getElementById('taskLocation').value,
        usuario_id: currentUserId
    };

    tasks.push(newTask);
    saveTasks();
    renderTasks();
    ADD_TASK_MODAL.hide(); 
    ADD_TASK_FORM.reset(); 
});

function renderTasks(filterTerm = '') {
    TASK_COLUMNS.forEach(column => {
        column.querySelector('.task-list').innerHTML = '';
    });

    const filteredTasks = tasks.filter(task => {
        const userMatch = task.usuario_id === currentUserId;
        const searchMatch = !filterTerm || task.titulo.toLowerCase().includes(filterTerm.toLowerCase());
        return userMatch && searchMatch;
    });

    filteredTasks.forEach(task => {
        const card = createTaskCard(task);
        const columnList = document.querySelector(`#column-${task.status} .task-list`);
        if (columnList) {
            columnList.appendChild(card);
        }
    });
}

function createTaskCard(task) {
    const card = document.createElement('div');
    card.className = 'task-card';
    card.setAttribute('draggable', true);
    card.dataset.taskId = task.id;

    const formattedDate = task.data ? new Date(task.data + 'T00:00:00').toLocaleDateString('pt-BR') : 'Sem data';
    const formattedTime = task.hora || 'Sem hora';

    card.innerHTML = `
        <div class="task-title">${task.titulo}</div>
        <div class="task-meta">
            Data/Hora: ${formattedDate} ${formattedTime}<br>
            Local: ${task.local || 'Nenhum'}<br>
            Descrição: ${task.descricao.substring(0, 50)}${task.descricao.length > 50 ? '...' : ''}
        </div>
        <div class="task-actions">
            <button onclick="editTask(${task.id})">✏️</button>
            <button onclick="promptDelete(${task.id})">🗑️</button>
        </div>
    `;

    return card;
}

function updateTaskStatus(taskId, newStatus) {
    const taskIndex = tasks.findIndex(t => t.id == taskId);
    if (taskIndex > -1) {
        tasks[taskIndex].status = newStatus;
        saveTasks();
        renderTasks(SEARCH_INPUT.value);
    }
}

function editTask(taskId) {
    alert(`Funcionalidade de Edição da Tarefa ID: ${taskId} - (PUT/PATCH) - Implementar modal de edição e salvamento.`);
}

function promptDelete(taskId) {
    taskIdToDelete = taskId;
    DELETE_CONFIRM_MODAL.show();
}

CONFIRM_DELETE_BTN.addEventListener('click', () => {
    if (taskIdToDelete !== null) {
        tasks = tasks.filter(t => t.id != taskIdToDelete);
        saveTasks();
        renderTasks(SEARCH_INPUT.value);
        taskIdToDelete = null;
    }
    DELETE_CONFIRM_MODAL.hide(); 
});

SEARCH_INPUT.addEventListener('input', (e) => {
    renderTasks(e.target.value);
});


// --- Funcionalidade de Drag and Drop (Arrastar e Soltar) ---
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

            updateTaskStatus(taskId, newStatus);
        });
    });
}