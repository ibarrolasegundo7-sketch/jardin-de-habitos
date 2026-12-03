<p align="center">
  <img src="assets/icon-only.png" alt="Logo Jardín de Hábitos" width="110" />
</p>

# Jardín de Hábitos

Aplicación móvil (Android e iOS vía Capacitor 6) y PWA instalable offline para cultivar rutinas diarias como un jardín *pixel art* interactivo, sin culpa, sin servidores y sin analíticas.

## Características principales
- **Jardín 2D interactivo**: parcelas personalizables para plantar, mover especies, colocar 6 decoraciones (caminos, cercas, bancos, faroles, fuentes y estanques) y ampliar el terreno.
- **15 especies pixel art originales**: Girasol, Lavanda, Cactus, Bonsái, Fresa, Margarita, Rosa, Trébol, Tulipán, Aloe vera, Bambú, Helecho, Orquídea, Monstera y Sakura, con 9 etapas de crecimiento (0 a 365+ cumplimientos).
- **Salud justa y recuperación gradual**: Sana, Sedienta, Marchita, Recuperándose y En descanso (los días de descanso, pausas y vacaciones no marchitan las plantas).
- **Gestión avanzada de hábitos**: diarios, días específicos, intervalos, meta semanal, objetivos cuantitativos y temporizados, categorías, notas, pausas y archivado.
- **Estadísticas reales**: cumplimiento diario, semanal, mensual y anual, rachas sin límite artificial (800+ días), mapa de constancia tipo GitHub Contributions y exportación CSV/JSON.
- **Privacidad local-first**: IndexedDB con migración desde `localStorage`, copias automáticas locales y protección estricta contra XSS.

## Instalación y ejecución local
```bash
npm install
npm run build
npm test
```
Para probar la versión web/PWA localmente, abre `www/` con cualquier servidor estático (por ejemplo `npx serve www`).

## Compatibilidad y tecnologías
- **Web / PWA**: navegadores modernos (Chrome, Safari, Firefox, Edge), HTML5, CSS3 y JavaScript ES Modules sin frameworks pesados.
- **Móvil**: Android (API 24+) e iOS (14+) mediante Capacitor 6.

## Documentación
- [Auditoría inicial](docs/AUDITORIA.md)
- [Arquitectura](docs/ARQUITECTURA.md)
- [Guía de usuario](docs/USUARIO.md)
- [Compilación Android e iOS](docs/COMPILACION.md)
- [Pruebas automatizadas](docs/TESTING.md)
- [Publicación en tiendas](docs/PUBLICACION.md)
- [Política de privacidad](docs/PRIVACIDAD.md)
- [Roadmap](docs/ROADMAP.md)

## Licencia
[MIT](LICENSE) (sujeta a compatibilidad y autorización del propietario del repositorio).
