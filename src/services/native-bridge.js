/**
 * Puente nativo unificado para Capacitor (Android/iOS) con degradación elegante en web.
 */

function getPlugins() {
  return (typeof window !== "undefined" && window.Capacitor?.Plugins) || {};
}

export function isNativePlatform() {
  return Boolean(
    typeof window !== "undefined" &&
    window.Capacitor &&
    typeof window.Capacitor.isNativePlatform === "function" &&
    window.Capacitor.isNativePlatform()
  );
}

export async function hideSplashScreen() {
  try {
    const { SplashScreen } = getPlugins();
    if (SplashScreen) await SplashScreen.hide();
  } catch (_) {}
}

export async function syncStatusBarTheme(isDark) {
  try {
    const { StatusBar } = getPlugins();
    if (StatusBar) {
      await StatusBar.setStyle({ style: isDark ? "DARK" : "LIGHT" });
      await StatusBar.setBackgroundColor({ color: isDark ? "#182019" : "#f6f2e9" });
    }
  } catch (_) {}
}

export async function triggerHaptic(type = "light") {
  try {
    const { Haptics } = getPlugins();
    if (Haptics) {
      if (type === "success") {
        await Haptics.notification({ type: "SUCCESS" });
      } else {
        await Haptics.impact({ style: "LIGHT" });
      }
      return;
    }
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate(type === "success" ? [25, 45, 35] : 15);
    }
  } catch (_) {}
}

export async function shareOrDownloadFile(filename, content, mimeType = "application/json") {
  const { Filesystem, Share } = getPlugins();
  if (isNativePlatform() && Filesystem && Share) {
    try {
      const writeRes = await Filesystem.writeFile({
        path: filename,
        data: content,
        directory: "CACHE",
        encoding: "utf8"
      });
      await Share.share({
        title: "Copia de seguridad - Jardín de Hábitos",
        url: writeRes.uri
      });
      return { ok: true, method: "native_share" };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  try {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return { ok: true, method: "browser_download" };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

export function registerNativeLifecycle({ onResume, onPause, onBackButton }) {
  const { App } = getPlugins();
  if (!App || typeof App.addListener !== "function") return;
  try {
    App.addListener("appStateChange", ({ isActive }) => {
      if (isActive && onResume) onResume();
      if (!isActive && onPause) onPause();
    });
    if (onBackButton) {
      App.addListener("backButton", () => onBackButton());
    }
  } catch (_) {}
}
