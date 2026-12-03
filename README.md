# Jardín de Hábitos (App Móvil Android e iOS)

Proyecto móvil multiplataforma construido con **Capacitor 6** envolviendo la app web offline de *Jardín de Hábitos* en un único código base para Android e iOS.

## Estructura del proyecto

- `www/index.html`: Aplicación móvil completa (navegación inferior con 3 pestañas: Jardín, Hoy, Estadísticas; área segura; Haptics; Local Notifications; modo claro/oscuro; exportar/importar JSON).
- `capacitor.config.json`: Configuración de identificador (`com.jardindehabitos.app`), nombre, Splash Screen, StatusBar y notificaciones.
- `package.json`: Dependencias de Capacitor y plugins nativos.
- `assets/`: Icono maestro (`1024x1024`), capas adaptativas y pantallas Splash (`2732x2732`).
- `resources/`: Iconos pre-generados en todos los tamaños para Android (`mipmap-*`) e iOS (`AppIcon-*`).
- `android-config-snippets/AndroidManifest.xml`: Permisos de notificaciones, vibración y bloqueo vertical.
- `ios-config-snippets/Info.plist`: Configuración de orientación vertical y metadatos en español.
- `docs/GUIA_COMPILACION.md`: Guía paso a paso para instalar herramientas, compilar APK/AAB/IPA y probar en teléfonos reales.
- `docs/GUIA_TIENDAS_Y_TEXTOS.md`: Requisitos de Google Play / App Store, costes, política de privacidad y textos listos en español.
