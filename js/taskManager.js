class TaskManager {
    constructor() {
        this.tasks = [];
    }

    async request(path, options = {}) {
        const apiBaseUrl = window.FOCUSDAY_API_BASE_URL;
        if (!apiBaseUrl) {
            throw new Error('No está configurada la URL del backend.');
        }

        const response = await fetch(`${apiBaseUrl.replace(/\/+$/, '')}${path}`, {
            ...options,
            headers: {
                Accept: 'application/json',
                ...(options.body ? { 'Content-Type': 'application/json' } : {}),
                ...options.headers
            }
        });
        const responseText = await response.text();
        let responseBody = null;

        if (responseText) {
            try {
                responseBody = JSON.parse(responseText);
            } catch (error) {
                if (response.ok) {
                    throw new Error('El backend devolvió una respuesta no válida.');
                }
                responseBody = { message: responseText };
            }
        }

        if (!response.ok) {
            const fieldErrors = responseBody?.fieldErrors
                ? Object.values(responseBody.fieldErrors).join(' ')
                : '';
            const message = [responseBody?.message, fieldErrors].filter(Boolean).join(' ');
            throw new Error(message || `El backend respondió con el estado ${response.status}.`);
        }

        return responseBody;
    }

    async load() {
        const tasks = await this.request('/api/tasks');
        if (!Array.isArray(tasks)) {
            throw new Error('El backend devolvió una lista de tareas no válida.');
        }
        this.tasks = tasks;
    }

    async addTask(task) {
        const createdTask = await this.request('/api/tasks', {
            method: 'POST',
            body: JSON.stringify(task)
        });
        this.tasks.unshift(createdTask);
        return createdTask;
    }

    async deleteTask(taskId) {
        const task = this.getTaskById(taskId);
        if (!task) {
            return false;
        }

        await this.request(`/api/tasks/${encodeURIComponent(taskId)}`, {
            method: 'DELETE'
        });
        this.tasks = this.tasks.filter(existingTask => String(existingTask.id) !== String(taskId));
        return true;
    }

    getTaskById(taskId) {
        return this.tasks.find(task => String(task.id) === String(taskId));
    }

    async updateTask(taskId, changes) {
        const task = this.getTaskById(taskId);
        if (!task) {
            return false;
        }

        const updatedTask = await this.request(`/api/tasks/${encodeURIComponent(taskId)}`, {
            method: 'PUT',
            body: JSON.stringify({
                titulo: changes.titulo ?? task.titulo,
                estado: changes.estado ?? task.estado,
                descripcion: changes.descripcion ?? task.descripcion ?? '',
                fecha: changes.fecha ?? task.fecha,
                prioridad: changes.prioridad ?? task.prioridad
            })
        });
        this.tasks = this.tasks.map(existingTask =>
            String(existingTask.id) === String(taskId) ? updatedTask : existingTask
        );
        return true;
    }

    render(tasks = this.tasks) {
        const contenedorTareas = document.querySelector('#contenedorTareas');

        if (!contenedorTareas) {
            return;
        }
        contenedorTareas.innerHTML = '';
        for (const task of tasks) {
            pintarTarea(task);
        }
    }
}
