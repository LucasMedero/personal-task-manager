let state = {
    tasks: [],
    currentFilter: 'all',
    isDarkMode: false,
    currentEditId: null,
    currentDeleteId: null,
    searchQuery: ''
};

const dom = {
    themeToggle: document.getElementById('theme-toggle'),
    themeIcon: document.querySelector('#theme-toggle i'),
    themeText: document.querySelector('.toggle-text'),
    
    taskForm: document.getElementById('task-form'),
    titleInput: document.getElementById('task-title-input'),
    descriptionInput: document.getElementById('task-description-input'),
    categorySelect: document.getElementById('task-category-select'),
    
    filterButtons: document.querySelectorAll('.filter-btn'),
    searchInput: document.getElementById('task-search'),
    
    taskList: document.getElementById('task-list'),
    taskCount: document.getElementById('task-count'),
    completedCount: document.getElementById('completed-count'),
    
    editModal: document.getElementById('edit-modal'),
    deleteModal: document.getElementById('delete-modal'),
    editForm: document.getElementById('edit-task-form'),
    editTitle: document.getElementById('edit-task-title'),
    editDescription: document.getElementById('edit-task-description'),
    editCategory: document.getElementById('edit-task-category'),
    closeModal: document.getElementById('close-modal'),
    closeDeleteModal: document.getElementById('close-delete-modal'),
    cancelEdit: document.getElementById('cancel-edit'),
    cancelDelete: document.getElementById('cancel-delete'),
    confirmDelete: document.getElementById('confirm-delete'),
    modalOverlay: document.getElementById('modal-overlay'),
    deleteModalOverlay: document.getElementById('delete-modal-overlay')
};

function init() {
    loadStateFromStorage();
    setupEventListeners();
    render();
}

function loadStateFromStorage() {
    const savedTasks = localStorage.getItem('taskManager_tasks');
    if (savedTasks) {
        state.tasks = JSON.parse(savedTasks);
    }
    
    const savedTheme = localStorage.getItem('taskManager_darkMode');
    if (savedTheme !== null) {
        state.isDarkMode = JSON.parse(savedTheme);
    }
    
    if (state.isDarkMode) {
        document.body.classList.add('dark-mode');
        dom.themeIcon.className = 'fas fa-sun';
        dom.themeText.textContent = 'Light Mode';
    }
}

function setupEventListeners() {
    dom.themeToggle.addEventListener('click', toggleDarkMode);
    
    dom.taskForm.addEventListener('submit', handleAddTask);
    
    dom.filterButtons.forEach(btn => {
        btn.addEventListener('click', (e) => handleFilterChange(e.target));
    });
    
    dom.searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value.toLowerCase();
        renderTaskList();
    });
    
    dom.closeModal.addEventListener('click', closeEditModal);
    dom.closeDeleteModal.addEventListener('click', closeDeleteModal);
    dom.cancelEdit.addEventListener('click', closeEditModal);
    dom.cancelDelete.addEventListener('click', closeDeleteModal);
    dom.confirmDelete.addEventListener('click', handleConfirmDelete);
    dom.modalOverlay.addEventListener('click', closeEditModal);
    dom.deleteModalOverlay.addEventListener('click', closeDeleteModal);
    dom.editForm.addEventListener('submit', handleEditTask);
    
    document.addEventListener('keydown', handleKeyboardEvents);
}

function handleAddTask(e) {
    e.preventDefault();
    
    const title = dom.titleInput.value.trim();
    if (!title) return;
    
    const newTask = {
        id: generateId(),
        title: title,
        description: dom.descriptionInput.value.trim(),
        category: dom.categorySelect.value,
        completed: false,
        createdAt: new Date().toISOString(),
        order: state.tasks.length
    };
    
    state.tasks.unshift(newTask);
    saveTasksToStorage();
    render();
    
    dom.taskForm.reset();
    dom.titleInput.focus();
}

function handleEditTask(e) {
    e.preventDefault();
    
    const title = dom.editTitle.value.trim();
    if (!title) return;
    
    const taskIndex = state.tasks.findIndex(task => task.id === state.currentEditId);
    if (taskIndex !== -1) {
        state.tasks[taskIndex] = {
            ...state.tasks[taskIndex],
            title: title,
            description: dom.editDescription.value.trim(),
            category: dom.editCategory.value
        };
        
        saveTasksToStorage();
        render();
        closeEditModal();
    }
}

function handleDeleteTask(taskId) {
    state.currentDeleteId = taskId;
    dom.deleteModal.classList.add('active');
}

function handleConfirmDelete() {
    state.tasks = state.tasks.filter(task => task.id !== state.currentDeleteId);
    saveTasksToStorage();
    render();
    closeDeleteModal();
}

function toggleTaskCompletion(taskId) {
    const task = state.tasks.find(task => task.id === taskId);
    if (task) {
        task.completed = !task.completed;
        saveTasksToStorage();
        renderTaskList();
    }
}

function handleEditClick(taskId) {
    const task = state.tasks.find(task => task.id === taskId);
    if (task) {
        state.currentEditId = taskId;
        dom.editTitle.value = task.title;
        dom.editDescription.value = task.description || '';
        dom.editCategory.value = task.category;
        dom.editModal.classList.add('active');
        dom.editTitle.focus();
    }
}

function handleFilterChange(button) {
    dom.filterButtons.forEach(btn => btn.classList.remove('active'));
    button.classList.add('active');
    
    state.currentFilter = button.dataset.filter;
    renderTaskList();
}

function getFilteredTasks() {
    let filtered = state.tasks;
    
    if (state.currentFilter !== 'all') {
        if (state.currentFilter === 'completed') {
            filtered = filtered.filter(task => task.completed);
        } else {
            filtered = filtered.filter(task => task.category === state.currentFilter);
        }
    }
    
    if (state.searchQuery) {
        filtered = filtered.filter(task => 
            task.title.toLowerCase().includes(state.searchQuery) ||
            (task.description && task.description.toLowerCase().includes(state.searchQuery))
        );
    }
    
    return filtered;
}

function render() {
    renderTaskList();
    updateTaskStats();
}

function renderTaskList() {
    const filteredTasks = getFilteredTasks();
    
    if (filteredTasks.length === 0) {
        dom.taskList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-clipboard-list"></i>
                <h3>No tasks found</h3>
                <p>${state.searchQuery || state.currentFilter !== 'all' ? 'Try changing your search or filter' : 'Add a task above to get started!'}</p>
            </div>
        `;
        return;
    }
    
    dom.taskList.innerHTML = '';
    
    filteredTasks.forEach((task, index) => {
        const taskElement = createTaskElement(task);
        dom.taskList.appendChild(taskElement);
    });
    
    initDragAndDrop();
}

function createTaskElement(task) {
    const taskElement = document.createElement('div');
    taskElement.className = `task-item ${task.completed ? 'completed' : ''}`;
    taskElement.dataset.taskId = task.id;
    taskElement.draggable = true;
    
    taskElement.innerHTML = `
        <div class="task-checkbox">
            <input type="checkbox" ${task.completed ? 'checked' : ''}>
        </div>
        <div class="task-content">
            <div class="task-header">
                <h3 class="task-title">${escapeHtml(task.title)}</h3>
                <div class="task-actions">
                    <button class="task-action-btn edit-btn" aria-label="Edit task">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="task-action-btn delete-btn" aria-label="Delete task">
                        <i class="fas fa-trash"></i>
                    </button>
                    <div class="drag-handle" aria-label="Drag to reorder">
                        <i class="fas fa-grip-vertical"></i>
                    </div>
                </div>
            </div>
            ${task.description ? `<p class="task-description">${escapeHtml(task.description)}</p>` : ''}
            <div class="task-meta">
                <span class="task-category category-${task.category}">${task.category.charAt(0).toUpperCase() + task.category.slice(1)}</span>
                <span class="task-date">${formatDate(task.createdAt)}</span>
            </div>
        </div>
    `;
    
    const checkbox = taskElement.querySelector('input[type="checkbox"]');
    const editBtn = taskElement.querySelector('.edit-btn');
    const deleteBtn = taskElement.querySelector('.delete-btn');
    
    checkbox.addEventListener('change', () => toggleTaskCompletion(task.id));
    editBtn.addEventListener('click', () => handleEditClick(task.id));
    deleteBtn.addEventListener('click', () => handleDeleteTask(task.id));
    
    return taskElement;
}

function updateTaskStats() {
    const totalTasks = state.tasks.length;
    const completedTasks = state.tasks.filter(task => task.completed).length;
    
    dom.taskCount.textContent = `${totalTasks} ${totalTasks === 1 ? 'task' : 'tasks'}`;
    dom.completedCount.textContent = `${completedTasks} completed`;
}

function initDragAndDrop() {
    const taskElements = document.querySelectorAll('.task-item');
    const taskList = dom.taskList;
    
    taskElements.forEach(task => {
        task.addEventListener('dragstart', handleDragStart);
        task.addEventListener('dragend', handleDragEnd);
    });
    
    taskList.addEventListener('dragover', handleDragOver);
    taskList.addEventListener('drop', handleDrop);
}

let draggedTask = null;

function handleDragStart(e) {
    draggedTask = this;
    this.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', this.dataset.taskId);
}

function handleDragEnd() {
    this.classList.remove('dragging');
    draggedTask = null;
    
    document.querySelectorAll('.drop-indicator').forEach(indicator => {
        indicator.remove();
    });
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    
    const afterElement = getDragAfterElement(dom.taskList, e.clientY);
    const draggable = document.querySelector('.dragging');
    
    document.querySelectorAll('.drop-indicator').forEach(indicator => {
        indicator.remove();
    });
    
    if (afterElement) {
        const indicator = document.createElement('div');
        indicator.className = 'drop-indicator active';
        dom.taskList.insertBefore(indicator, afterElement);
    } else {
        const indicator = document.createElement('div');
        indicator.className = 'drop-indicator active';
        dom.taskList.appendChild(indicator);
    }
}

function handleDrop(e) {
    e.preventDefault();
    
    document.querySelectorAll('.drop-indicator').forEach(indicator => {
        indicator.remove();
    });
    
    const afterElement = getDragAfterElement(dom.taskList, e.clientY);
    const taskId = e.dataTransfer.getData('text/plain');
    const draggedTaskElement = document.querySelector(`[data-task-id="${taskId}"]`);
    
    if (afterElement) {
        dom.taskList.insertBefore(draggedTaskElement, afterElement);
    } else {
        dom.taskList.appendChild(draggedTaskElement);
    }
    
    updateTaskOrder();
}

function getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll('.task-item:not(.dragging)')];
    
    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;
        
        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}

function updateTaskOrder() {
    const taskElements = dom.taskList.querySelectorAll('.task-item');
    const taskOrder = Array.from(taskElements).map(el => el.dataset.taskId);
    
    state.tasks.sort((a, b) => {
        return taskOrder.indexOf(a.id) - taskOrder.indexOf(b.id);
    });
    
    state.tasks.forEach((task, index) => {
        task.order = index;
    });
    
    saveTasksToStorage();
}

function closeEditModal() {
    dom.editModal.classList.remove('active');
    state.currentEditId = null;
}

function closeDeleteModal() {
    dom.deleteModal.classList.remove('active');
    state.currentDeleteId = null;
}

function toggleDarkMode() {
    state.isDarkMode = !state.isDarkMode;
    
    if (state.isDarkMode) {
        document.body.classList.add('dark-mode');
        dom.themeIcon.className = 'fas fa-sun';
        dom.themeText.textContent = 'Light Mode';
    } else {
        document.body.classList.remove('dark-mode');
        dom.themeIcon.className = 'fas fa-moon';
        dom.themeText.textContent = 'Dark Mode';
    }
    
    saveThemeToStorage();
}

function saveTasksToStorage() {
    localStorage.setItem('taskManager_tasks', JSON.stringify(state.tasks));
}

function saveThemeToStorage() {
    localStorage.setItem('taskManager_darkMode', JSON.stringify(state.isDarkMode));
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function escapeHtml(unsafe) {
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
        return 'Today';
    } else if (diffDays === 1) {
        return 'Yesterday';
    } else if (diffDays < 7) {
        return `${diffDays} days ago`;
    } else {
        return date.toLocaleDateString();
    }
}

function handleKeyboardEvents(e) {
    if (e.key === 'Escape') {
        if (dom.editModal.classList.contains('active')) {
            closeEditModal();
        }
        if (dom.deleteModal.classList.contains('active')) {
            closeDeleteModal();
        }
    }
}

document.addEventListener('DOMContentLoaded', init);