# Auditoría Inicial de Seguridad, Arquitectura y Calidad

**Proyecto:** Jardín de Hábitos  
**Alcance:** Análisis exhaustivo de la versión inicial monolítica (`www/index.html`, `capacitor.config.json`, `package.json`, `android-config-snippets/`, `ios-config-snippets/`).

---

## Resumen de hallazgos y correcciones implementadas

| ID | Área | Gravedad | Problema detectado | Solución implementada |
| :--- | :--- | :--- | :--- | :--- |
| **SEC-01** | Seguridad / XSS | **Crítica** | Interpolación directa de `emoji`, `reminderTime` y cadenas importadas dentro de `innerHTML` sin sanitización ni validación de catálogo. | Eliminación de `innerHTML` para datos de usuario; uso estricto de `textContent`, validación contra catálogo cerrado de emojis y esquemas estrictos en `src/utils/sanitize.js`. |
| **SEC-02** | Seguridad / DOM | **Alta** | Selectores CSS dinámicos tipo ``[data-habit-id="${habitId}"]`` susceptibles a inyección de selector si el ID proviene de JSON manipulado. | Búsqueda por iteración segura (`dataset.habitId === id`), IDs validados por regex y uso de `CSS.escape` cuando aplica. |
| **SEC-03** | Seguridad / CSP | **Alta** | Ausencia de `Content-Security-Policy` en el HTML principal. | Implementación de `<meta http-equiv="Content-Security-Policy">` compatible con Capacitor y PWA sin scripts inline no controlados. |
| **LOG-01** | Salud de plantas | **Crítica** | `PlantEngine.getHealth()` contaba días calendario entre el último cumplimiento y ayer sin filtrar por los días programados del hábito; un hábito de los lunes se marchitaba el jueves. | Reescritura de `src/core/plant-engine.js` para contar únicamente incumplimientos en días programados, respetando `createdAt`, pausas, vacaciones y días de descanso. |
| **LOG-02** | Riegos | **Alta** | Se permitía completar hábitos en días no programados sin distinción, sin protección contra pulsaciones rápidas ni registro separado de actividades extra. | Bloqueo/separación de días no programados (con registro opcional de actividad extra), prevención de duplicados y debounce/bloqueo de concurrencia en `src/core/habit-engine.js`. |
| **LOG-03** | Rachas | **Alta** | Límites artificiales de `400` y `730` días en el cálculo de rachas actual e histórica. | Algoritmo exacto sin tope artificial en `src/core/streak-engine.js`, verificado con rachas superiores a 800 días. |
| **LOG-04** | Fechas | **Alta** | `DateUtils.fromKey()` delegaba en `new Date(y, m - 1, d)` sin validar desbordamientos (ej. `2026-02-31` se convertía silenciosamente en marzo). | Validación estricta de año/mes/día (bisiestos incluidos), manejo de cambios de mes/año/DST y detección de cambio de día en `src/core/date-utils.js`. |
| **LOG-05** | Estadísticas | **Alta** | Editar la frecuencia de un hábito alteraba retroactivamente el historial; además faltaban desgloses diarios, mensuales, anuales y por categoría. | Historial versionado de cambios de frecuencia (`frequencyHistory`) en `src/core/statistics-engine.js`; cálculo real desde `createdAt` hasta `hoy` sin contabilizar futuro. |
| **PER-01** | Persistencia | **Crítica** | Dependencia exclusiva de `localStorage`; ante JSON corrupto se sobrescribían silenciosamente los datos reales con datos de ejemplo. | Nueva capa en `src/services/database.js` y `src/services/storage.js` con **IndexedDB** principal, cola de escritura segura contra concurrencia, migración desde `localStorage`, copias automáticas y recuperación explícita ante corrupción. |
| **PER-02** | Backups | **Alta** | Exportación sin versión de esquema ni CSV, e importación directa sin vista previa ni opción de combinar. | Sistema completo en `src/services/backup.js` con JSON versionado, CSV, límite de tamaño, vista previa, reemplazo o combinación, copia previa automática y soporte nativo Share/Filesystem. |
| **NOT-01** | Notificaciones | **Media** | Solo soportaba un recordatorio general o uno por hábito sin distinguir estados de permiso ni días específicos. | Reescritura en `src/services/notifications.js` con múltiples horarios, días específicos, IDs estables deterministas, cancelación al archivar/eliminar y mensajes diferenciados para web/permiso denegado/error. |
| **ARQ-01** | Arquitectura | **Alta** | Código monolítico (~1.679 líneas en un único HTML). | Modularización completa en `src/core/`, `src/services/`, `src/garden/`, `src/views/`, `src/utils/` y `src/styles/` con compilación a `www/` y soporte PWA. |
| **CAP-01** | Capacitor | **Media** | `capacitor.config.json` referenciaba un `smallIcon` inexistente (`ic_stat_icon_config_sample`) y faltaba gestión de botón atrás/teclado. | Limpieza de configuración en `capacitor.config.json` y soporte para teclado virtual, botón atrás de Android, Filesystem y Share en `src/services/native-bridge.js`. |
