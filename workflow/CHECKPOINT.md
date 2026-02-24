# 📍 Project Checkpoint

Dokumen ini melacak status pengerjaan keseluruhan proyek **Interactive Writing Assistant**, bersumber dari sinkronisasi kebutuhan pada `IDEA.md`, `FRAMEWORK.md`, `UI.md`, dan hasil eksekusi hingga saat ini.

---

## ✅ Fase 1-3: Fondasi & MVP Layout (Terselesaikan)

### 1. Database & Backend Foundation
- [x] Inisialisasi PostgreSQL Database di localhost.
- [x] Setup SQLAlchemy ORM dengan base models (`Users`, `Projects`, `StoryNodes`, `StoryEdges`, `Characters`, `ProjectFiles`, `AI_Suggestions`, `Revisions`).
- [x] Setup struktur direktori backend yang rapi (`backend/databases/`).
- [x] Konfigurasi Alembic migrations dan deployment skema database ke PostgreSQL.

### 2. Core Backend APIs (MVP Scope)
- [x] JWT Authentication endpoints (`/auth/register`, `/auth/login`).
- [x] CRUD `Projects` endpoints.
- [x] CRUD `Story Nodes` endpoints (Narasi, Dialog, Aksi).
- [x] CRUD `Story Edges` endpoints.

### 3. Frontend Core & Visual Foundation
- [x] Inisialisasi Frontend App (`frontend/`).
- [x] Setup TailwindCSS untuk styling utility.
- [x] Setup React Flow untuk pondasi Canvas / Directed Graph.
- [x] Konfigurasi Zustand untuk state management canvas.
- [x] Pembuatan dummy komponen UI (Dashboard & Project Workspace).
- [x] Pembuatan Base Custom Nodes (`Narration`, `Dialogue`, `Action`) di React Flow.

---

## ⏳ Fase 4-5: Integrasi & UI/UX Polish (Sedang Berjalan / Segera)

### 4. Frontend Improvement & Integration
- [ ] **[Teknis / Opsional]** Migrasi sistem build Frontend dari Create-React-App ke **Vite** untuk performa kompilasi & HMR yang jauh lebih optimal (Rekomendasi `FRAMEWORK.md`).
- [ ] Menyambungkan Axios/HTTP Client di Frontend ke Endpoint FastAPI Backend.
- [ ] Implementasi fitur Autentikasi (Login/Register UI) dan proteksi route di frontend.
- [ ] Integrasi Dashboard API (menampilkan, membuat, menghapus project dari database nyata).
- [ ] Integrasi Canvas API:
  - Load Nodes & Edges dari backend ketika masuk halaman Canvas.
  - Auto-save posisi (*drag movement*) dan modifikasi konten `Story Nodes` ke database.
  - CRUD Graph Edges (membuat garis sambung antar bubble).

### 5. UI/UX & Motion Polish (Berdasarkan `UI.md`)
- [ ] Menerapkan filosofi desain *Soft Glass + Calm Workspace* (Notion/Linear look) agar tulisan terasa nyaman.
- [ ] Implementasi *subtle background gradient/texture* pada kanvas.
- [ ] Penambahan library animasi **Framer Motion** untuk menciptakan *Soft Spatial Motion* (transisi halaman smooth, modal fade-in, efek klik/hover ringan).
- [ ] Merapikan desain arsitektur desain komponen Bubble (rounded-xl, micro-shadow di-hover, indikator status/select).
- [ ] Membangun layout tata letak *Floating Panels* (Kiri: Project/Files, Kanan: Inspector/AI) menghindari sidebar padat bergaya usang.
- [ ] Fokus utama pada tipografi yang super bersahabat untuk *long reading* beserta *Focus Mode* (blur background).

---

## 🔮 Fase 6+: AI, RAG & Advanced Features (Masa Depan)

### 6. Arsitektur AI & RAG Pipeline (Berdasarkan `IDEA.md` & `FRAMEWORK.md`)
- [ ] Aktivasi ekstensi **pgvector** di basisdata untuk indexing similiaritas vektor embedding.
- [ ] Setup infrastruktur **Background Worker** (seperti Celery/Dramatiq + Redis) untuk memangkas proses antrian AI, chunking buku/paragraf, dan pemrosesan asinkron.
- [ ] Pola abstraksi layer "AI Provider interface" untuk memudahkan pergantian model (OpenAI vs platform lainnya).
- [ ] Implementasi protokol Server-Sent Events (SSE) di layer FastAPI untuk mengalirkan keluaran kata secara *realtime* (Streaming Response UX).
- [ ] Core AI Features:
  - **Ghost Bubble Appearance**: Kemunculan elemen *node dummy transparan* berisi opsi/sugesti kelanjutan dialog sebelum disetujui.
  - **Tone & Character Checker**: Mekanisme auto-validasi dari AI terkait konsistensi sifat / emosi tiap tokoh dalam bubble menggunakan *Memory Injection*.
  - **Rewrite & Auto-Expand**: Menulis ulang satu bubble menjadi banyak varian teks deskriptif / dialog komedi / drama.
- [ ] Fitur RAG: Query Document Retrieval via kemiripan semantik antar-paragraf ke sumber file di tabel `project_files`.

### 7. Peningkatan Fungsional Ekstra
- [ ] Sub-Mode Editor: Tampilan "Reading Mode" yang mengubah graph node visual menjadi teks lembaran panjang linear.
- [ ] Snapshot/Revisions History UI untuk me-rollback pergeseran graph timeline atau teks lama.
- [ ] Pemisahan layanan file aset menggunakan kompatibilitas layer S3 / MinIO dibanding *local disk*.

---
*Terakhir di-update: Integrasi harmoni dari visi `IDEA.md`, arsitektur `FRAMEWORK.md`, serta estetika interaksi `UI.md` secara holistik.*
