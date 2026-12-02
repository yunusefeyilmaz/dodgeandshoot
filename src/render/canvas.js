// Tuval/context kurulumu, yeniden boyutlandırma, ölçek, yakınlaştırma ve kamera.
import { state, W, H } from '../core/state.js';

export const cv = document.getElementById('c');
export const v = state.view;
// Ana 2D context: modül boyunca tek örnek (dekor önbelleği kendi yerel context'ini kullanır).
export const g = cv.getContext('2d', { alpha: false });
v.scale = 1;

export const calcZoom = (w, h) =>
  Math.max(0.55, Math.min(1, Math.min(w / 900, h / 620))); // küçük ekranda dünya daha geniş görünür (telefonda karakter/düşman okunur kalır)

function resize() {
  v.zoom = calcZoom(innerWidth, innerHeight);
  v.w = innerWidth / v.zoom;
  v.h = innerHeight / v.zoom;
  cv.width = Math.round(innerWidth * v.scale);
  cv.height = Math.round(innerHeight * v.scale);
} // tuval çözünürlüğü ölçeklenir, mantıksal boyut (v.w/v.h) sabit kalır

export function setScale(s) {
  v.scale = s;
  resize();
}

addEventListener('resize', resize);
resize();

// Kare başında dönüşümü mantıksal boyuta göre sıfırlar.
export function resetTransform() {
  const k = cv.width / v.w;
  g.setTransform(k, 0, 0, k, 0, 0);
}

// Kamera: oyuncuyu ortalar, harita sınırlarında durur.
export function updateCamera(p) {
  v.x = Math.max(0, Math.min(W - v.w, p.x - v.w / 2));
  v.y = Math.max(0, Math.min(H - v.h, p.y - v.h / 2));
}

// Tuvale yazılan metinler (hasar sayıları, isimler) arayüzle aynı piksel fontu kullanır (index.html yükler).
export const UI_FONT = 'PxDigits, "Pixelify Sans", system-ui, sans-serif'; // PxDigits (5-pixel.css) yalnız rakamlar

export const circle = (x, y, r) => {
  g.beginPath();
  g.arc(x, y, r, 0, 7);
};
