/**
 * Task Manager Application
 * Manages tasks with add, delete, and complete functionality
 */

class TaskManager {
    constructor() {
        this.tasks = [];
        this.currentFilter = 'all';
        this.storageKey = 'tasks_data';
        this.themeKey = 'theme_preference';
        this.init();
    }

    /**
     * Initialize the application
     */
    init() {
        this.cacheDOM();
        this.loadTheme();
        this.loadTasks();
        this.bindEvents();
        this.render();
    }

    /**
     * Cache DOM elements for performance
     */
    cacheDOM() {
        this.taskForm = document.getElementById('task-form');
        this.taskInput = document.getElementById('task-input');
        this.taskList = document.getElementById('task-list');
        this.clearBtn = document.getElementById('clear-btn');
        this.filterBtns = document.querySelectorAll('.filter-btn');
        this.charCount = document.getElementById('char-count');
        this.totalCount = document.getElementById('total-count');
        this.activeCount = document.getElementById('active-count');
        this.completedCount = document.getElementById('completed-count');
        this.themeToggle = document.getElementById('theme-toggle');
    }

    /**
     * Bind event listeners
     */
    bindEvents() {
        this.taskForm.addEventListener('submit', (e) => this.handleAddTask(e));
        this.taskInput.addEventListener('input', (e) => this.updateCharCount(e));
        this.clearBtn.addEventListener('click', () => this.handleClearCompleted());
        this.filterBtns.forEach((btn) => {
            btn.addEventListener('click', (e) => this.handleFilterChange(e));
        });
        this.themeToggle.addEventListener('click', () => this.handleThemeToggle());
    }

    /**
     * Handle adding a new task
     */
    handleAddTask(e) {
        e.preventDefault();
        const taskText = this.taskInput.value.trim();

        // Validation: Check for empty input
        if (taskText.length === 0) {
            this.announceToScreenReader('Task cannot be empty. Please enter a task.');
            this.taskInput.focus();
            return;
        }

        // Validation: Check for duplicate tasks (case-insensitive)
        const isDuplicate = this.tasks.some(
            (task) => task.text.toLowerCase() === taskText.toLowerCase() && !task.completed
        );
        if (isDuplicate) {
            this.announceToScreenReader('This task already exists in your list.');
            this.taskInput.focus();
            return;
        }

        // Validation: Check task length
        if (taskText.length > 100) {
            this.announceToScreenReader('Task is too long. Maximum 100 characters allowed.');
            this.taskInput.focus();
            return;
        }

        const newTask = {
            id: Date.now(),
            text: taskText,
            completed: false,
            createdAt: new Date().toISOString(),
        };

        this.tasks.push(newTask);
        this.saveTasks();
        this.render();
        this.taskInput.value = '';
        this.charCount.textContent = '0';
        this.taskInput.focus();

        // Announce to screen readers
        this.announceToScreenReader(`Task "${taskText}" added successfully`);
    }

    /**
     * Handle task completion toggle
     */
    handleToggleTask(id) {
        const task = this.tasks.find((t) => t.id === id);
        if (task) {
            task.completed = !task.completed;
            this.saveTasks();
            this.render();

            const status = task.completed ? 'completed' : 'not completed';
            this.announceToScreenReader(`Task "${task.text}" marked as ${status}`);
        }
    }

    /**
     * Handle task deletion
     */
    handleDeleteTask(id) {
        const task = this.tasks.find((t) => t.id === id);
        const taskText = task ? task.text : 'Task';

        this.tasks = this.tasks.filter((t) => t.id !== id);
        this.saveTasks();
        this.render();

        this.announceToScreenReader(`Task "${taskText}" deleted`);
    }

    /**
     * Handle clearing all completed tasks
     */
    handleClearCompleted() {
        const completedCount = this.tasks.filter((t) => t.completed).length;
        if (completedCount === 0) {
            this.announceToScreenReader('No completed tasks to clear');
            return;
        }

        this.tasks = this.tasks.filter((t) => !t.completed);
        this.saveTasks();
        this.currentFilter = 'all';
        this.render();

        this.announceToScreenReader(`${completedCount} completed task(s) deleted`);
    }

    /**
     * Handle filter change
     */
    handleFilterChange(e) {
        const filter = e.target.dataset.filter;
        this.currentFilter = filter;

        // Update aria-pressed attributes
        this.filterBtns.forEach((btn) => {
            btn.classList.remove('active');
            btn.setAttribute('aria-pressed', 'false');
        });
        e.target.classList.add('active');
        e.target.setAttribute('aria-pressed', 'true');

        this.render();
    }

    /**
     * Update character count
     */
    updateCharCount(e) {
        const count = e.target.value.length;
        this.charCount.textContent = count;
    }

    /**
     * Get filtered tasks
     */
    getFilteredTasks() {
        switch (this.currentFilter) {
            case 'completed':
                return this.tasks.filter((t) => t.completed);
            case 'active':
                return this.tasks.filter((t) => !t.completed);
            default:
                return this.tasks;
        }
    }

    /**
     * Update statistics
     */
    updateStats() {
        const total = this.tasks.length;
        const active = this.tasks.filter((t) => !t.completed).length;
        const completed = this.tasks.filter((t) => t.completed).length;

        this.totalCount.textContent = total;
        this.activeCount.textContent = active;
        this.completedCount.textContent = completed;

        // Toggle clear button visibility
        this.clearBtn.style.display = completed > 0 ? 'inline-flex' : 'none';
    }

    /**
     * Render the task list
     */
    render() {
        this.updateStats();

        const filteredTasks = this.getFilteredTasks();
        const html =
            filteredTasks.length === 0
                ? '<li class="empty-state" role="status"><p>No tasks yet. Add one to get started!</p></li>'
                : filteredTasks.map((task) => this.createTaskHTML(task)).join('');

        this.taskList.innerHTML = html;

        // Re-bind task event listeners
        if (filteredTasks.length > 0) {
            this.bindTaskEvents();
        }
    }

    /**
     * Create HTML for a single task
     */
    createTaskHTML(task) {
        const completedClass = task.completed ? 'completed' : '';
        return `
            <li class="task-item ${completedClass}" role="listitem">
                <input
                    type="checkbox"
                    class="task-checkbox"
                    data-id="${task.id}"
                    ${task.completed ? 'checked' : ''}
                    aria-label="Mark task as ${task.completed ? 'incomplete' : 'complete'}: ${task.text}"
                >
                <span class="task-text">${this.escapeHTML(task.text)}</span>
                <div class="task-actions">
                    <button
                        class="btn-delete"
                        data-id="${task.id}"
                        aria-label="Delete task: ${task.text}"
                    >
                        Delete
                    </button>
                </div>
            </li>
        `;
    }

    /**
     * Bind task-specific events
     */
    bindTaskEvents() {
        const checkboxes = this.taskList.querySelectorAll('.task-checkbox');
        const deleteButtons = this.taskList.querySelectorAll('.btn-delete');

        checkboxes.forEach((checkbox) => {
            checkbox.addEventListener('change', () => {
                this.handleToggleTask(parseInt(checkbox.dataset.id));
            });
        });

        deleteButtons.forEach((btn) => {
            btn.addEventListener('click', () => {
                this.handleDeleteTask(parseInt(btn.dataset.id));
            });
        });
    }

    /**
     * Escape HTML characters to prevent XSS
     */
    escapeHTML(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Announce message to screen readers
     */
    announceToScreenReader(message) {
        const announcement = document.createElement('div');
        announcement.className = 'sr-only';
        announcement.setAttribute('role', 'status');
        announcement.setAttribute('aria-live', 'polite');
        announcement.textContent = message;
        document.body.appendChild(announcement);

        // Remove after announcement
        setTimeout(() => {
            announcement.remove();
        }, 1000);
    }

    /**
     * Handle theme toggle
     */
    handleThemeToggle() {
        const isDarkMode = document.body.classList.toggle('dark-mode');
        this.updateThemeIcon(isDarkMode);
        this.saveTheme(isDarkMode);
        const theme = isDarkMode ? 'dark mode' : 'light mode';
        this.announceToScreenReader(`Switched to ${theme}`);
    }

    /**
     * Update theme toggle icon
     */
    updateThemeIcon(isDarkMode) {
        const themeIcon = this.themeToggle.querySelector('.theme-icon');
        themeIcon.textContent = isDarkMode ? '☀️' : '🌙';
    }

    /**
     * Save theme preference to local storage
     */
    saveTheme(isDarkMode) {
        try {
            localStorage.setItem(this.themeKey, isDarkMode ? 'dark' : 'light');
        } catch (error) {
            console.error('Failed to save theme preference:', error);
        }
    }

    /**
     * Load theme preference from local storage
     */
    loadTheme() {
        try {
            const savedTheme = localStorage.getItem(this.themeKey);
            const isDarkMode = savedTheme === 'dark';
            
            if (isDarkMode) {
                document.body.classList.add('dark-mode');
                this.updateThemeIcon(true);
            } else {
                document.body.classList.remove('dark-mode');
                this.updateThemeIcon(false);
            }
        } catch (error) {
            console.error('Failed to load theme preference:', error);
        }
    }

    /**
     * Save tasks to local storage
     */
    saveTasks() {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.tasks));
        } catch (error) {
            console.error('Failed to save tasks:', error);
        }
    }

    /**
     * Load tasks from local storage
     */
    loadTasks() {
        try {
            const savedTasks = localStorage.getItem(this.storageKey);
            this.tasks = savedTasks ? JSON.parse(savedTasks) : [];
        } catch (error) {
            console.error('Failed to load tasks:', error);
            this.tasks = [];
        }
    }
}

/**
 * Initialize the application when DOM is ready
 */
document.addEventListener('DOMContentLoaded', () => {
    new TaskManager();
});
