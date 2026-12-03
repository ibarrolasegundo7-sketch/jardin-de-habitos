# Política de Seguridad (SECURITY)

- **Modelo local-first**: la aplicación no envía datos a servidores externos ni incluye analíticas.
- **Content Security Policy**: `www/index.html` restringe `script-src 'self'` y `connect-src 'self'`.
- **Sanitización**: todos los datos importados por JSON pasan por `src/utils/sanitize.js` y `validateAndMigrateState()`.
- Si detectas una vulnerabilidad, abre un reporte privado al mantenedor del repositorio antes de divulgar detalles.
