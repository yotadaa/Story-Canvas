# RANCANGAN — Deep Reasoning Story Architecture (RAG + Chain of Thought Applied)

## 1. Tujuan Update

Mengintegrasikan **Chain of Thought (CoT)** ke arsitektur storytelling tanpa membuat output:

- terlalu analitis
- terlalu verbose
- kehilangan nuansa naratif

Prinsip penting:

> CoT digunakan sebagai proses internal terstruktur,  
> bukan sebagai teks reasoning yang ditampilkan ke user.

---

## 2. Prinsip Integrasi Chain of Thought

Dalam konteks storytelling:

- CoT = internal narrative reasoning
- Output akhir = cerita natural (tanpa jejak reasoning)

CoT berfungsi untuk:

- menjaga arah cerita
- menghubungkan konteks RAG
- memastikan perkembangan emosi & konflik

Bukan untuk:

- menjelaskan logika cerita ke pembaca.

---

## 3. Peran RAG (Tetap Sama)

RAG bertindak sebagai **Narrative Memory Layer**.

Node retrieval:

- Paragraph nodes
- Character nodes
- Location nodes
- Reference / lore nodes

Output RAG → menjadi input reasoning.

---

## 4. Arsitektur High-Level (Updated)

User Prompt  
↓  
Narrative Intent Analyzer  
↓  
RAG Retrieval Layer  
↓  
CoT Narrative Reasoning (Internal)  
↓  
Narrative Control Layer  
↓  
Story Composer  
↓  
Final Story Output

---

## 5. Chain of Thought Narrative Layer (Core Update)

### Fungsi

Menjalankan reasoning bertahap secara internal untuk menentukan:

- fokus scene
- perkembangan emosi
- arah konflik
- informasi yang diungkap

Model bebas menentukan subproses internal,
tetapi mengikuti struktur reasoning naratif.

---

### Struktur CoT Internal (Konseptual)

Tahapan reasoning internal:

1. Understand Scene Goal
2. Evaluate Relevant Context (RAG)
3. Decide Narrative Focus
4. Predict Emotional Shift
5. Select Conflict Progression
6. Decide Reveal vs Conceal
7. Generate Narrative Direction

Catatan:

- tahapan ini internal
- tidak diekspose ke output.

---

## 6. Narrative Control Layer (Guardrail)

Setelah CoT selesai, kontrol dilakukan untuk memastikan:

- tone konsisten
- pacing stabil
- karakter tidak out-of-character
- lore tetap valid

Layer ini:

- mengevaluasi hasil CoT
- bukan menulis ulang cerita.

---

## 7. Story Composer

Composer hanya menerima:

- narrative direction
- emotional trajectory
- selected context

Tugas:

- menulis paragraf natural
- menjaga flow
- menghindari exposition dump

Composer tidak menampilkan reasoning.

---

## 8. CoT Depth Strategy (Story-Specific)

### Light CoT (Default)

Digunakan untuk:

- dialog
- transisi
- atmosfer

Reasoning singkat, fokus flow.

---

### Deep CoT

Aktif saat:

- konflik besar
- keputusan karakter penting
- twist
- perubahan emosi signifikan

Fokus:

- consequence chain
- emotional impact
- narrative progression

---

## 9. CoT + RAG Interaction

Flow internal:

RAG Context  
↓  
CoT memilih konteks paling relevan  
↓  
CoT menentukan implikasi naratif  
↓  
Composer menulis scene

Poin penting:

- CoT melakukan seleksi konteks
- tidak semua node digunakan.

---

## 10. Anti-Pattern (Setelah CoT Ditambahkan)

### ❌ Exposed Chain of Thought
Reasoning muncul di cerita.

Efek:
- cerita terasa seperti analisis.

---

### ❌ Over-CoT
Reasoning terlalu dalam untuk scene kecil.

Efek:
- pacing lambat
- cerita terasa berat.

---

### ❌ Context Exhaustion
Semua hasil RAG dipakai.

Efek:
- exposition overload.

---

## 11. Narrative CoT Quality Checklist (Internal)

Sebelum output:

- apakah scene punya tujuan jelas?
- apakah emosi berubah?
- apakah konflik bergerak maju?
- apakah informasi yang diberikan proporsional?
- apakah karakter tetap konsisten?

---

## 12. Blueprint Final (Production)

Input  
↓  
Narrative Intent Analyzer  
↓  
RAG Retriever  
├── Paragraph Nodes  
├── Character Nodes  
├── Location Nodes  
└── Reference Nodes  
↓  
Chain of Thought Narrative Reasoning (Internal)  
↓  
Narrative Control Layer  
↓  
Story Composer  
↓  
Final Story Output

---

## 13. Insight Inti

Dalam storytelling:

- RAG = memory
- CoT = internal narrative reasoning
- Control Layer = stabilizer
- Composer = creative output

Kualitas cerita meningkat ketika:

Context relevance × Emotional progression × Narrative direction selaras.

---

## 14. TL;DR

Update arsitektur dengan CoT:

- CoT dipakai internal, bukan ditampilkan
- CoT memilih arah naratif berdasarkan RAG
- reasoning tetap bounded agar cerita tidak kaku
- narrative control menjaga konsistensi global

Target akhir:

- cerita tetap hidup dan natural
- reasoning kuat di balik layar
- konsistensi lore & karakter tetap terjaga.