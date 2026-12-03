# Registro de cambios (CHANGELOG)

## [1.0.0] - 2026-12-03
### Añadido
- Arquitectura modular en `src/core/`, `src/services/`, `src/garden/`, `src/styles/` y `src/utils/`.
- Jardín 2D interactivo por parcelas con colocación, movimiento de plantas, 6 decoraciones, ampliación de terreno, ciclo día/noche y estaciones.
- 15 especies pixel art originales con 9 etapas de crecimiento (0 a 365+ cumplimientos).
- Persistencia local-first con IndexedDB, migración automática desde `localStorage`, cola de escrituras y copias de seguridad automáticas.
- Exportación JSON versionada, CSV, vista previa antes de importar y combinación sin duplicados.
- Gamificación ética (monedas, XP, niveles, tienda, logros) con registro anti-duplicación.
- PWA offline (`manifest.webmanifest` + `sw.js`) y configuración Capacitor 6 para Android/iOS.
- Suite de 14 pruebas automatizadas unitarias y de integración (`npm test`).

### Corregido
- Eliminadas vulnerabilidades XSS en `innerHTML` y selectores CSS sin escapar; añadida `Content-Security-Policy`.
- Corregida la salud de plantas para contar únicamente incumplimientos en días programados (respetando días de descanso, pausas y vacaciones).
- Eliminados límites artificiales de 400 y 730 días en rachas.
- Validación estricta de fechas (bisiestos, DST y rechazo de fechas inexistentes como 31 de febrero).
