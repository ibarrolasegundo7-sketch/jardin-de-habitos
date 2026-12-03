# Arquitectura de Jardín de Hábitos

La aplicación sigue una arquitectura modular **local-first** separada en capas puras sin dependencias circulares:

- `src/core/`: Lógica de negocio pura y determinista (`date-utils.js`, `habit-engine.js`, `plant-engine.js`, `streak-engine.js`, `statistics-engine.js`, `gamification-engine.js`), ejecutable tanto en navegador como en `node --test`.
- `src/services/`: Adaptadores de plataforma e infraestructura (`database.js` con IndexedDB, `storage.js` con migración y cola de escrituras, `backup.js` JSON/CSV, `notifications.js` y `native-bridge.js` para Capacitor).
- `src/garden/`: Catálogo de 15 especies (`species-catalog.js`), renderizador SVG pixel art (`pixel-art.js`), tablero 2D interactivo (`garden-canvas.js`) y audio procedural Web Audio (`ambient-audio.js`).
- `src/utils/`: Sanitización XSS y constructores seguros de DOM (`sanitize.js`).
- `src/app.js`: Orquestador de las 5 vistas principales (*Jardín*, *Hoy*, *Estadísticas*, *Colección*, *Ajustes*) y ciclo de vida.
