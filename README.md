# ⏳ FocusDay - Planificador de Tareas y Productividad

**FocusDay** es una aplicación web de gestión de tareas diseñada para optimizar el rendimiento y la concentración durante las sesiones de trabajo o estudio. 

<!-- Integra herramientas de productividad y bienestar como reloj en tiempo real, reproductor de ruido blanco, frases motivacionales diarias y gestión dinámica de tareas con modales interactivos. -->

---

## 🔗 Enlaces del Proyecto

- 🎨 **Diseño en Figma (Wireframe/UI):** [Enlace a Figma](https://www.figma.com/design/SMhGEdHogP0LFuVkP7YYxf/Planificador-de-tareas--FocusDay-?node-id=0-1&t=S3rqJyC58r77ulxV-1)
- 📋 **Tablero de Trello (Gestión del Proyecto):** [Enlace a Trello](https://trello.com/invite/b/6ae251709709599fa65984e4/ATTIf5f027039bae4779582040d0e28f6829C3DE69C8/planificador-de-tareas)
- 🚀 **Enlace de deploy (Despliegue del proyecto):** [Enlace a la web](https://camiloandresv.github.io/FocusDay/)

---

<!-- ## 🚀 Características Principales

- ⏰ **Reloj en Tiempo Real:** Visualización continua de la hora para mantener el control del tiempo.
- 🎧 **Ruido Blanco / Ambiente:** Reproducción de sonidos relajantes para mejorar el enfoque y mitigar distracciones.
- 💡 **Frase Motivacional del Día:** Un mensaje diario para impulsar la productividad y mentalidad positiva.
- 📝 **Gestión Dinámica de Tareas:**
  - Formulario compacto en ventana modal para un diseño limpio y sin distracciones.
  - Asignación de **Fecha de Creación** (automática) y **Fecha Límite de Entrega**.
  - Tarjetas de tareas interactivas para seguimiento de estados. -->

---

## Conexión con el backend

Las tareas se cargan y guardan mediante la API de FocusDay. `js/config.js` contiene la URL base del backend; para desarrollo local apunta a `http://localhost:8080`. Inicia el backend desde `focusdayapi` con `.\gradlew.bat bootRun` y sirve este frontend en `localhost` o `127.0.0.1`, en un puerto permitido por `CORS_ALLOWED_ORIGINS` en `focusdayapi/.env`.

Crea tareas desde el formulario o mediante `POST /api/tasks`; el backend las persiste en PostgreSQL. Las notas rápidas y el tema siguen guardándose en el navegador, y el reproductor de radio continúa funcionando desde el frontend.

El versículo diario también se carga desde el backend. Al desplegar, actualiza la URL en `js/config.js` con la dirección pública de la API y configura ese origen en CORS en el backend.

## 🛠️ Tecnologías Utilizadas

- **Frontend:** HTML5, CSS3, JavaScript (ES6+), Bootstrap 5.
- **Backend:** Java 21, Spring Boot, API REST y PostgreSQL.
- **Control de Versiones & Herramientas:** Git, GitHub, Figma, Trello.

---

## 📁 Estructura del Proyecto (Sprint 1)

```text
FocusDay/
├── css/
│   └── styles.css
├── img/
│   │── focus.jpg
├── └── focusb.png
├── js/
│   ├── config.js
│   ├── index.js
│   └── taskManager.js
├── index.html
└── README.md
