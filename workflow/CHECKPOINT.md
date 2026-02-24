# 📍 Project Checkpoint

Dokumen ini melacak status pengerjaan keseluruhan proyek **Interactive Writing Assistant**, bersumber dari `IDEA.md`, `FRAMEWORK.md`, `UI.md`, dan hasil eksekusi hingga saat ini.

---

## ✅ Terselesaikan (Completed)

### 1. Database & Backend Foundation
- [x] Inisialisasi PostgreSQL Database di localhost (tanpa Docker).
- [x] Setup SQLAlchemy ORM dengan base models (`Users`, `Projects`, `StoryNodes`, `StoryEdges`, `Characters`, `ProjectFiles`, `AI_Suggestions`, dsb).
- [x] Setup struktur direktori backend yang rapi (`backend/databases/`).
- [x] Konfigurasi Alembic migrations dan deployment skema database ke PostgreSQL.

### 2. Core Backend APIs (MVP Scope)
- [x] JWT Authentication endpoints (`/auth/register`, `/auth/login`).
- [x] CRUD `Projects` endpoints.
- [x] CRUD `Story Nodes` endpoints (Narasi, Dialog, Aksi).
- [x] CRUD `Story Edges` endpoints.

### 3. Frontend Core & Visual Foundation
- [x] Inisialisasi React App (`frontend/`).
- [x] Setup TailwindCSS untuk styling utility.
- [x] Setup React Flow untuk pondasi Canvas / Directed Graph.
- [x] Konfigurasi Zustand untuk state management canvas.
- [x] Pembuatan dummy komponen UI (Dashboard & Project Workspace).
- [x] Pembuatan Base Custom Nodes (`Narration`, `Dialogue`, `Action`) di React Flow.
- [x] Pembuatan panduan UX & Animasi (`workflow/UI.md`).

---

## ⏳ Sedang Berjalan / Segera Dilakukan (Next Steps)

### 4. Frontend-Backend Integration (Phase 4)
- [ ] Menyambungkan Axios/HTTP Client di Frontend ke Endpoint FastAPI Backend.
- [ ] Implementasi fitur Autentikasi (Login/Register UI) dan proteksi route.
- [ ] Integrasi Dashboard API (menampilkan, membuat, menghapus project dari database nyata).
- [ ] Integrasi Canvas API:
  - Load Nodes & Edges dari backend ketika masuk Canvas.
  - Auto-save posisi dan konten `Story Nodes` saat user memindahkan bubble di layar.
  - Menyatukan dan menyimpan Graph Edges (alur sambungan).

### 5. UI/UX & Motion Polish (Mengadaptasi `UI.md`)
- [ ] Refactor UI menggunakan filosofi *Soft Glass + Calm Workspace* (Notion/Linear look).
- [ ] Implementasi *subtle background gradient* (e.g. #FAFAFA → #F4F6F8).
- [ ] Layout perbaikan untuk Bubble Inspector (di sisi kanan Canvas).
- [ ] Penambahan library animasi seperti `framer-motion` untuk *smooth bubble transition*, *menu fade-in*, dan *ghost suggestion*.

---

## 🔮 Fase Masa Depan (Future Scope)

### 6. AI & RAG Integration (Phase 5)
- [ ] Mengatur service provider LLM (seperti OpenAI API) di sisi backend.
- [ ] Membuat logic chunking / embedding paragraf untuk RAG di database pgvector.
- [ ] Implementasi "AI Suggestion Mode A" (Memperbaiki/Enhance bubble yang sudah ada).
- [ ] Implementasi "AI Suggestion Mode B" (Melanjutkan memprediksi node dialog/narasi selanjutnya ke dalam *Ghost Bubble* transparan).
- [ ] Implementasi sinkronisasi AI Worker secara asinkron (Celery/background task).

---
*Terakhir di-update: Phase 3 Rampung. Memasuki Tahap Integrasi API.*
