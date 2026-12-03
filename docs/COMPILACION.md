# Guía de Compilación (Web, PWA, Android e iOS)

## 1. Web / PWA
```bash
npm run build
```
Genera la carpeta `www/` lista para desplegar en GitHub Pages o cualquier hosting estático.

## 2. Android (APK / AAB)
Requisitos: Node.js 18/20, Java 17 y Android Studio.
```bash
npm install
npm run build
npx cap add android
npx capacitor-assets generate --android
npx cap sync android
npx cap open android
```
En Android Studio: **Build > Build APK(s)** para pruebas o **Build > Generate Signed Bundle / APK** para obtener el `.aab` de Google Play.

## 3. iOS (Simulador / IPA)
Requisitos: macOS, Xcode y CocoaPods.
```bash
npm install
npm run build
npx cap add ios
npx capacitor-assets generate --ios
npx cap sync ios
npx cap open ios
```
En Xcode configura tu *Signing Team* y ejecuta **Product > Archive** para exportar el `.ipa`.
