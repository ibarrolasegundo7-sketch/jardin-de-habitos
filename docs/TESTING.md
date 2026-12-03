# Guía de Pruebas Automatizadas

Las pruebas utilizan el runner nativo de Node.js (`node --test`) sin dependencias externas para garantizar ejecución offline reproducible:

```bash
npm test
```

## Cobertura implementada
- `tests/unit/core.test.js`: validación estricta de fechas (bisiestos, rechazo de `2026-02-31`), salud sin castigo en días de descanso/pausa/vacaciones, 9 etapas de crecimiento, rachas de 850 días sin topes artificiales, cumplimiento 100 % el mismo día, historial de frecuencias y prevención de monedas infinitas.
- `tests/unit/security_backup.test.js`: neutralización de payloads XSS en JSON importado, migración v1->v2 y combinación sin pérdida de datos.
- `tests/integration/workflows.test.js`: programación de notificaciones locales, estados de permiso y detección de corrupción sin sobrescritura silenciosa.
