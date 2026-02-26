# AI Deep Reasoning Pipeline — Development Checkpoint

## What Was Refined & Built in This Session

Di sesi kali ini, kita merombak arsitektur AI *Suggestion* (Ask AI) menjadi **Deep Reasoning Orchestration Pipeline** yang canggih, presisi, dapat di-debug, dan memperbaiki beberapa bug krusial agar LLM dapat mengonsumsi konteks cerita & instruksi pengguna secara utuh.

---

## 🦋 Changes Made

### 1. Backend AI Pipeline (`services/ai.py`)
Meninggalkan pola "single-prompt" usang, kita membangun *6 Cognitive Modules* yang berantai saling meneruskan data (via *SSE Streaming*):
1. **Language Analyzer** (`🗣️ MessageSquare`): Mengecek *Current Context* & *RAG Story Excerpts* untuk mendeteksi bahasa dan *tone* (misal: "Indonesian formal tone").
2. **Intent Analyzer** (`🔍 Search`): Menganalisis niat penulis (butuh konflik, narasi, atau dialog).
3. **Complexity Estimator** (`📊 BarChart2`): Menghitung kompleksitas *context* (jumlah karakter, moral dilemma) untuk menentukan jalur eksekusi: **Light Mode** (cepat) atau **Deep Mode** (lengkap).
4. **Reasoning Planner** (`🗂 Layers`): Menyusun kerangka *Goal*, *Constraints*, dan *Reasoning Axes*.
5. **Reasoning Executor** (`⚙️ Settings2`): Secara logis mengeksekusi elaborasi setiap *Reasoning Axes*.
6. **Validator / Critic** (`✅ CheckCircle2`): Memastikan penalaran selaras dengan niat asli (*Intent*).
7. **Response Synthesizer** (`✨ Wand2`): Merangkum hasil penalaran ke bentuk persis **3 ide cerita**.

### 2. Bug Fixes & Context Improvements
- **Fix RAG Context Missing:** Menyelesaikan *dictionary key error* dimana backend mencoba mengambil *key* `content` dari database alih-alih `excerpt` yang benar. Setelah diperbaiki, Language Analyzer mendapatkan teks RAG yang utuh.
- **Fix AI Suggestions Truncation (`(...)`):**
  - Meniadakan batasan paksa dengan menghapus *hardcoded string slicing* Python (seperti `[:300]` dan `[:400]`) sehingga konteks diteruskan secara utuh antar-modul.
  - Menaikkan limit `max_tokens` di seluruh panggilan API LLM (dari 250 menjadi 400-600) agar cerita tidak berhenti di tengah kalimat.
  - Menghapus contoh format menyesatkan `- End with exactly: 1. ... 2. ...` pada konfigurasi *Synthesizer* yang membingungkan LLM sehingga memberikan *output* titik-titik harfiah.
- **Custom Instruction Passthrough:** Instruksi tambahan dari pengguna (misal: *"berikan dialog antara elena dan leo"*) kini diteruskan dengan tingkat prioritas absolut (*MUST fulfill*) langsung menuju langkah generatif terakhir (*Synthesizer/Light*). Fitur ini mengalahkan hukum pembatasan "Maksimal 2 kalimat", memastikan hasil akhir sepenuhnya menaati kustomisasi *formatting*.
- **Detailed Server Logs:** Menginjeksi fitur pencatat log mutakhir (`print` statement) dengan penanda garis lintang pembatas `=====` di berbagai titik eksekusi modul untuk mempermudah deteksi prolehan konteks, niat, analisis bahasa, dsb.

### 3. Frontend UI Upgrades (`WritingPanel.jsx` & Context Modal)
- **Lucide Icons Edition:** Meninggalkan *icon logic* emoji, dan menggantinya dengan koleksi ikon yang lebih profesional menyesuaikan UI dari `lucide-react`.
- **Typographic Readability Scale:** Menaikkan ukuran dasar tipografi di jendela **Suggestion Context Modal**. *Font size* dinaikkan setingkat lebih besar (contoh `text-xs` naik menjadi `text-sm`, `text-sm` ke `text-base`) agar mempermudah pengguna membaca *Current Paragraph*, *Recent Paragraphs*, dan cuplikan bacaan (RAG).

---

## 🚀 How to Use & Verify

1. Buka antarmuka aplikasi → buka *project* → navigasikan ke *Writing tab* → cari panel **"Suggestions"** di sisi sebelah kanan.
2. Centang/aktifkan fitur **⚡ Think** (*Deep Reasoning Mode*).
3. *(Opsional)* Pada kolom masukan tulisan (*input instruction*), sebutkan instruksi tertulis yang menekan aturan bentuk *output*, contoh: *"berikan full dialog"* atau *"beri dialog panjang argumen Elena vs Leo"*.
4. Klik **Inspire Me** untuk memicu generator.
5. Klik komponen pemantauan **Thought Process** / **Thinking...** (warna *violet*) untuk menyaksikan aliran pikiran sistem secara *real-time* dan *transparent*—tahap per tahap. (Siklus: *Language > Intent > Complexity > Planner > Executor > Validator > Synthesizer*).
6. Buka tombol ikon *mata* / *dokumen* (Sudut atas, **Suggestion Context**) untuk memantau langsung apa bahan bakar *context* RAG yang dilahap oleh LLM sebelum generasi, dengan tipografi yang lebih bersahabat dan terbaca jelas.
7. Buktikan hasil ide *Suggestions*, cerita seharusnya tidak pernah terpotong acak, dan akan dengan tegas mengikuti pesanan instruksi kustom di atas!
