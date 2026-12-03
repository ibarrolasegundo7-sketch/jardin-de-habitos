import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const wwwDir = path.join(root, "www");
const srcDir = path.join(root, "src");
const publicDir = path.join(root, "public");

function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyRecursive(s, d);
    else fs.copyFileSync(s, d);
  }
}

copyRecursive(srcDir, path.join(wwwDir, "src"));
copyRecursive(publicDir, wwwDir);

// Copiar iconos PWA 192 y 512 desde resources/assets
const iconsDir = path.join(wwwDir, "icons");
fs.mkdirSync(iconsDir, { recursive: true });
const icon192 = path.join(root, "resources/android/mipmap-xxxhdpi/ic_launcher.png");
const icon512 = path.join(root, "assets/icon-only.png");
if (fs.existsSync(icon192)) fs.copyFileSync(icon192, path.join(iconsDir, "icon-192.png"));
if (fs.existsSync(icon512)) fs.copyFileSync(icon512, path.join(iconsDir, "icon-512.png"));

console.log("Build web/PWA/Capacitor completado en www/");
