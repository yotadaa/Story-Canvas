# 🎨 Theme Configuration di Frontend

Setelah melakukan review terhadap kode frontend, berikut adalah paparan mengenai bagaimana konfigurasi tema diimplementasikan dalam aplikasi Writing Assistant:

## 1. Arsitektur Tema Berbasis Variabel CSS (CSS Custom Properties)
Tema pada aplikasi ini tidak dikonfigurasi menggunakan Tailwind config klasik (`tailwind.config.js` tidak ada), melainkan memanfaatkan kapabilitas CSS root variables yang digabungkan dengan **Tailwind CSS v4** (`@theme` directive dalam `index.css`).
File `src/index.css` mendeklarasikan variabel dasar di dalam `:root` dan menjabarkan class utilitas kustom untuk warna latar (gradient), `.theme-panel`, `.theme-node`, dan lainnya berdasarkan variabel tersebut.

## 2. Penyimpanan State Tema (Zustand: `useStore.jsx`)
State untuk tema dikelola secara reaktif melalui **Zustand** di dalam `src/store/useStore.jsx`.
Prioritas tema diatur secara berjenjang dari atas ke bawah:
1. `previewThemeConfig` (untuk preview real-time saat pengguna memilih tema di Settings).
2. `userProfile?.theme_config` (tema preferensi profil pengguna).
3. `project?.theme_config` (opsional: fallback ke pengaturan proyek).

## 3. Pilihan Template Tema (`themeTemplates.js`)
Semua *blueprint* warna-warna pre-defined dan pengaturan default berada di `src/utils/themeTemplates.js`. Aplikasi ini memiliki **13 tipe template tema**, antara lain:
- `light`, `calm_writer`, `soft_glass`, `minimal_clean`, `warm_paper`, `dreamy_pastel`, `ocean_calm`, `focus_blue`, `soft_mono`, `creative_flow`, `ultra_light_air`, `dark`, `aquatic`.
File ini juga mendefinisikan fallback config yang mengatur hal-hal spesifik seperti:
- `--accent-color`, `--card-bg-color`, `--text-primary`.
- Mode `glassmorphism` (aktif/tidak) beserta tingkat `blur_amount`.
- Visibilitas Grid (`grid_enabled`), border radius panel/node, hingga shadow strength.

## 4. Mekanisme Penerapan Tema secara Dinamis (`ThemeProvider.jsx`)
Proses inject tema ke struktur DOM (*Document Object Model*) dilakukan secara dinamis oleh komponen **ThemeProvider** (`src/components/ThemeProvider.jsx`). Komponen ini membungkus router aplikasi dan mendengarkan perubahan dari `useStore`.
Alur kerja `ThemeProvider.js`:
- Jika ada pembaruan pada `themeConfig` di store, fungsi `applyTheme` akan dijalankan.
- **applyTheme** akan melakukan iterasi pada setiap property dalam tema (misal background, card color, shadow) dan menggunakan **`document.documentElement.style.setProperty(key, value)`** untuk meng-inject nilainya ke root HTML.
- **Glassmorphism & Opacity**: Tema juga secara cerdas mengubah *hex color* (seperti latar kartu dan sidebar) menjadi *rgba* jika mode glassmorphism mendeteksi transparansi (opacity/blur) ditentukan dalam konfigurasi.
- **Adaptive Typography & Border**: Ada perhitungan sederhana (`luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b`) untuk mendeteksi apakah `bg_gradient_start` merupakan warna gelap atau terang (`isDarkBg`). Berdasarkan evaluasi ini, warna *border* dan *surface_input* UI akan otomatis menyesuaikan diri untuk memberikan visibilitas yang cukup.

Secara garis besar, eksekusi tema diselesaikan pada fase runtime (client-side) tanpa build process, menjadikannya cukup fleksibel dan siap untuk perubahan *on-the-fly*.
