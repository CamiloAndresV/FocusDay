class TaskManager {
    constructor(currentId = 0) {
        this.tasks = [];
        this.currentId = currentId;
    }

    // metodo para agregar una tarea
    addTask(titulo, estado = "Pendiente", descripcion, fecha, prioridad = "media") {
        this.currentId++;
        
        const task = {
            id: this.currentId,
            fechaCreacion: new Date().toLocaleString('es-CO'),
            titulo: titulo,
            estado: estado || "Pendiente",
            descripcion: descripcion,
            fecha: fecha,
            prioridad: prioridad
        }
        this.tasks.unshift(task);
    }

    deleteTask(taskId) {
        const newTasks = []

        for (let task of this.tasks) {
            if (task.id !== taskId) {
                newTasks.push(task)
            }
        }
        this.tasks = newTasks
    }

    getTaskById(taskId) {
        let foundTask
        for (let task of this.tasks) {
            if (task.id === taskId) {
                foundTask = task
                break
            }
        }
        return foundTask
    }

    updateTask(taskId, changes) {
        const task = this.getTaskById(taskId)
        if (!task) {
            return false
        }

        Object.assign(task, changes)
        return true
    }

    save() {
        const tasksJson = JSON.stringify(this.tasks)
        localStorage.setItem("tasks", tasksJson)
        const currentId = String(this.currentId)
        localStorage.setItem("currentId", currentId)
    }

    load() {
        const savedTasks = localStorage.getItem("tasks")
        const savedId = localStorage.getItem("currentId")

        if (savedTasks) {
            this.tasks = JSON.parse(savedTasks)
        }
        if (savedId) {
            this.currentId = Number(savedId)
        }
    }

    render(tasks = this.tasks) {
        const contenedorTareas = document.querySelector('#contenedorTareas')

        if (!contenedorTareas) {
            return
        }
        contenedorTareas.innerHTML = ''
        for(let task of tasks) {
            pintarTarea(task)
        }
    }
}