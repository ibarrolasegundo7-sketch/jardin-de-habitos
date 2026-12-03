# Guía de compilación y pruebas: Jardín de Hábitos (Android e iOS)

Esta guía está pensada para principiantes. El proyecto utiliza **Capacitor 6** para empaquetar la aplicación web (`www/index.html`) en una app nativa real para Android e iOS sin servidores ni cuentas.

---

## 1. Instalar las herramientas necesarias

### Para ambos sistemas (Windows, macOS o Linux)
1. **Node.js (versión 18 o 20 LTS)**: descárgalo desde `nodejs.org` e instálalo.
2. Verifica en tu terminal que funciona:
   ```bash
   node -v
   npm -v
   ```

### Solo para Android (Windows, macOS o Linux)
1. Instala **Android Studio** desde `developer.android.com/studio`.
2. Durante la instalación, asegúrate de marcar **Android SDK**, **Android SDK Platform-Tools** y **Android Virtual Device**.

### Solo para iOS (requiere una Mac)
1. Instala **Xcode** desde la Mac App Store.
2. Instala **CocoaPods** ejecutando en Terminal:
   ```bash
   sudo gem install cocoapods
   ```

---

## 2. Inicializar el proyecto y generar iconos/splash nativos

Abre una terminal dentro de la carpeta `jardin-de-habitos-mobile` y ejecuta:

```bash
npm install
npx cap add android
npx cap add ios
npx capacitor-assets generate
npx cap sync
```

> **Nota sobre permisos nativos**:
> - En **Android**, abre `android/app/src/main/AndroidManifest.xml` y asegúrate de incluir los permisos y `android:screenOrientation="portrait"` del archivo de referencia `android-config-snippets/AndroidManifest.xml`.
> - En **iOS**, abre `ios/App/App/Info.plist` y verifica que contenga las claves de orientación vertical del archivo `ios-config-snippets/Info.plist`.

---

## 3. Compilar y generar APK / AAB (Android)

1. Abre el proyecto en Android Studio:
   ```bash
   npx cap open android
   ```
2. Espera a que Gradle termine de sincronizar.
3. **Para probar con APK instalable**:
   - Menú superior: **Build > Build Bundle(s) / APK(s) > Build APK(s)**.
   - El archivo quedará en `android/app/build/outputs/apk/debug/app-debug.apk`.
4. **Para publicar en Google Play (AAB firmado)**:
   - Menú superior: **Build > Generate Signed Bundle / APK...**
   - Elige **Android App Bundle** (`AAB`), crea un nuevo *Keystore* (guárdalo en un lugar seguro junto con su contraseña) y selecciona la variante **release**.

---

## 4. Compilar para iOS con Xcode y generar IPA

1. Abre el proyecto en Xcode (solo en macOS):
   ```bash
   npx cap open ios
   ```
2. Selecciona el target **App** en el panel izquierdo y ve a la pestaña **Signing & Capabilities**.
3. Inicia sesión con tu Apple ID en **Team** y verifica que el *Bundle Identifier* sea `com.jardindehabitos.app` (o uno único tuyo).
4. **Para generar el archivo IPA**:
   - Selecciona **Any iOS Device (arm64)** arriba.
   - Menú **Product > Archive**.
   - Cuando termine, en la ventana *Organizer* haz clic en **Distribute App** y elige **App Store Connect** (para publicar) o **Development** (para exportar un `.ipa` de prueba).

---

## 5. Probar la app en un teléfono real

### En Android
1. En tu teléfono ve a **Ajustes > Acerca del teléfono** y toca 7 veces **Número de compilación** para activar las *Opciones de desarrollador*.
2. Activa **Depuración por USB** y conecta el móvil por cable al ordenador.
3. En Android Studio selecciona tu teléfono arriba y pulsa el botón **Run (▶)**.

### En iPhone
1. Conecta el iPhone al Mac por cable y confía en el ordenador.
2. En tu iPhone ve a **Ajustes > Privacidad y seguridad > Modo de desarrollador** y actívalo.
3. En Xcode selecciona tu iPhone en la barra superior y pulsa **Run (▶)**.
