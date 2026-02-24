# 🧠 Interactive Writing Assistant App — Initial Design Draft


## Framework
- Python FastAPI
- React (with create-react-app)
- TailwindCSS
- Integrated build React with FastAPI
- postgresq

## 0. Konsep Inti (Core Idea)

Aplikasi ini membantu user menulis cerita/script secara **visual, modular, dan interaktif** menggunakan konsep **bubble / node**.

Setiap bubble merepresentasikan unit cerita, misalnya:

- Narration
- Dialogue
- Action
- Place / Setting
- Character
- Emotion
- Decision / Branch

Bubble dapat dihubungkan satu sama lain membentuk flow:

[ Narration ] → [ Dialogue ] → [ Action ] → [ Place ]

Konsep utama:
- Writing bukan lagi teks panjang linear
- Tapi berupa **struktur graph / flow**
- User bisa fokus pada ide kecil, lalu menyusun cerita secara bertahap.

---

# 1️⃣ Feature Brainstorm

## A. Core Writing Features

### 1. Bubble-Based Writing
- Create bubble (drag & drop atau klik)
- Tipe bubble:
  - Narration
  - Dialogue
  - Action
  - Character
  - Place
  - Thought
  - Conflict
  - Choice (branching)

### 2. Bubble Linking
- Connect bubble → bubble lain
- Support:
  - linear flow
  - branching story
  - multiple outcomes

### 3. Bubble Metadata
Setiap bubble punya:
- title
- content
- tone/mood
- POV (first person, third person)
- tags
- color category

### 4. Visual Story Map
- Canvas seperti Miro / Whimsical
- Zoom & pan
- Mini-map navigation

### 5. Writing Modes
- **Flow Mode** → lihat bubble graph
- **Reading Mode** → convert graph jadi teks linear
- **Focus Mode** → edit satu bubble saja

---

## B. AI-Enhanced Features (Value Besar)

### 1. Smart Follow-Up Suggestion
Setelah bubble dibuat:

> "Possible next bubble:"
- Dialogue response
- Conflict escalation
- Scene transition

### 2. Tone Consistency Checker
- apakah karakter tetap konsisten?
- apakah mood berubah drastis?

### 3. Character Memory
AI ingat:
- personality
- speaking style
- relationship

### 4. Auto Expand
Bubble pendek → jadi paragraf lengkap.

### 5. Rewrite Variants
- cinematic style
- novel style
- casual style

---

## C. Organization Features

- Story Projects
- Multiple timelines
- Chapter grouping
- Scene grouping
- Version history
- Undo graph history

---

## D. Collaboration (Future)

- Multiplayer writing
- Comment per bubble
- Suggestion mode

---

# 2️⃣ Database Design (Initial)

## users

| field | type | notes |
|---|---|---|
| id | bigint | PK |
| name | varchar | |
| email | varchar | unique |
| password | varchar | |
| created_at | timestamp | |

---

## projects

| field | type | notes |
|---|---|---|
| id | bigint | PK |
| user_id | bigint | FK → users |
| title | varchar | |
| description | text | |
| created_at | timestamp | |

---

## story_nodes (bubble)

| field | type | notes |
|---|---|---|
| id | bigint | PK |
| project_id | bigint | FK |
| type | enum | narration/dialog/action/etc |
| title | varchar | optional |
| content | text | main text |
| pos_x | float | canvas position |
| pos_y | float | canvas position |
| color | varchar | ui |
| metadata_json | json | tone, pov, tags |
| created_at | timestamp | |

---

## story_edges (connection)

| field | type | notes |
|---|---|---|
| id | bigint | PK |
| project_id | bigint | FK |
| from_node_id | bigint | FK |
| to_node_id | bigint | FK |
| condition | varchar | optional branching condition |
| order_index | int | sequence |

---

## characters

| field | type | notes |
|---|---|---|
| id | bigint | PK |
| project_id | bigint | FK |
| name | varchar | |
| description | text | |
| personality_json | json | traits |
| speaking_style | text | |

---

## node_character_map

| field | type | notes |
|---|---|---|
| node_id | bigint | FK |
| character_id | bigint | FK |

---

## revisions

| field | type | notes |
|---|---|---|
| id | bigint | PK |
| node_id | bigint | FK |
| content | text | snapshot |
| created_at | timestamp | |

---

# 3️⃣ Roles & Use Cases

## Roles

### 1. Writer (Primary User)
Use case:
- membuat story
- menghubungkan bubble
- generate ide
- export hasil

### 2. Editor
Use case:
- memberi komentar
- revisi bubble
- validasi flow

### 3. AI Assistant (System Role)
Use case:
- suggest next bubble
- rewrite text
- detect inconsistency

### 4. Admin (optional)
- manage users
- moderation

---

## Use Case Flow (High-Level)

### UC1 — Create Story
1. User create project
2. Add first bubble
3. Add connection
4. Continue writing

### UC2 — Expand Story
1. Select bubble
2. AI suggest continuation
3. User accept/edit

### UC3 — Export Story
1. Convert graph → linear text
2. Export PDF / DOCX / Markdown

---

# 4️⃣ Next Steps (IMPORTANT)

## Step 1 — Define Data Model Shape
⚠️ Keputusan penting:

Apakah story berbentuk:
- TREE (simple branching)
- GRAPH (lebih fleksibel, tapi kompleks)

Rekomendasi: **Directed Graph**.

---

## Step 2 — UX Prototype
Bikin prototype cepat:
- Figma atau React canvas
- fokus:
  - create bubble
  - drag
  - connect

---

## Step 3 — Technical Architecture

Backend:
- Laravel (kamu already pakai Laravel 11 👍)
- REST API atau WebSocket

Frontend:
- React + Tailwind (sesuai stack kamu)
- React Flow (HIGHLY recommended)

---

## Step 4 — MVP Scope (SUPER IMPORTANT)

MVP jangan terlalu besar:

✔ create bubble  
✔ connect bubble  
✔ edit text  
✔ save project  
✔ reading mode  

NO AI dulu.

---

## Step 5 — AI Integration Phase (v2)
Setelah UX stabil:
- suggestion
- rewrite
- expansion

---

# ⭐ Bonus Insight (Product Strategy)

Yang bikin app ini unik:

❌ bukan sekadar AI writer  
❌ bukan sekadar notes app  

✔ Visual Thinking + Writing Flow

Ini mirip kombinasi:
- Scrivener
- Notion
- Miro
- Interactive fiction tools

---

# 🚀 Next Level Idea (Future Killer Feature)

**Story Simulation Mode**

Klik "Play Story":

App membaca bubble seperti game visual novel.

---

END OF INITIAL DESIGN


# 🧭 Kenapa User Harus Memilih / Membuat Project Dulu?

## 1️⃣ Project = Boundary Data

Semua hal ini harus punya "rumah":

- story nodes (bubble)
- connections (edges)
- characters
- settings
- revisions
- AI context

Tanpa project:
❌ data bakal campur
❌ susah scaling
❌ susah collaboration

---

## 2️⃣ Mental Model User (UX)

User biasanya berpikir:

- "Aku lagi nulis novel A"
- "Aku lagi bikin screenplay B"
- "Ini cerita eksperimen"

➡️ masing-masing = project berbeda.

---

## 3️⃣ Flow UX yang Direkomendasikan

### Step 1 — Dashboard
User melihat:

- Recent projects
- Create new project

---

### Step 2 — Masuk Project

Setelah klik project:

Project Workspace terbuka:
- Canvas bubble
- Character panel
- Timeline / Scene list

---

### Step 3 — Mulai Writing

User:
- create first bubble
- connect bubble lain
- build story graph

---

## 4️⃣ Database Reasoning

Relasi utama:

users
  ↓
projects
  ↓
story_nodes
  ↓
story_edges

Semua query jadi simpel:

SELECT * FROM story_nodes WHERE project_id = ?

---

## 5️⃣ Future-Proofing (SUPER IMPORTANT)

Kalau nanti kamu mau:

- collaboration
- sharing link
- versioning
- AI memory per story
- export per project

➡️ semuanya otomatis gampang karena ada project boundary.

---

## 6️⃣ Real-World Analogy

Notion → Workspace / Page  
Figma → File  
GitHub → Repository  

App kamu → Project

---

## 7️⃣ Advanced UX (Opsional tapi Keren)

Saat create project:

User pilih:

- Novel
- Screenplay
- Comic
- Interactive Story
- Game Narrative

Ini nanti bisa mengubah default bubble type.


# 🧠 Interactive Writing Assistant App — Updated Detailed Design (with AI Suggestion & Canvas System)

---

# 0️⃣ Core Vision (Recap)

Aplikasi ini adalah **interactive writing assistant berbasis bubble graph**.

User menulis cerita dalam bentuk **bubble (node)** yang bisa:

- dibuat
- dihubungkan
- digeser
- bercabang
- diubah urutan

Story direpresentasikan sebagai:

➡️ **Directed Graph Story System**

---

# 1️⃣ Project-First Architecture (UNCHANGED — IMPORTANT)

Flow utama:

User → Project → Workspace → Bubble Graph

Project menjadi boundary untuk:

- nodes
- edges
- characters
- files/context
- AI memory
- revisions

---

# 2️⃣ Workspace / Canvas System (UPDATED)

## 2.1 Infinite Canvas

Workspace berupa:

- Infinite canvas (seperti Miro / FigJam)
- Bubble bisa dipindahkan bebas
- Graph visual editing

### Features:

- drag & move bubble
- multi-select bubble
- snap alignment (optional)
- minimap navigation

---

## 2.2 Zoom & Navigation

Canvas support:

- zoom in
- zoom out
- pan canvas (drag background)
- fit to screen
- center selected node

---

## 2.3 Bubble Interaction

Bubble dapat:

- drag & drop
- resize (optional future)
- connect edge
- duplicate
- delete

---

# 3️⃣ Bubble Types (Current)

- Narration
- Dialogue
- Action
- Place / Setting
- Character
- Emotion
- Thought
- Conflict
- Choice (branching)

---

# 4️⃣ AI Suggestion System (NEW — CORE FEATURE)

## 4.1 Generate Suggestion Button

Setiap bubble memiliki tombol:

[ Generate Suggestion ]

Behavior:

User sudah membuat bubble → tekan tombol → AI memberi suggestion.

---

## 4.2 Suggestion Modes

### Mode A — Current Bubble Enhancement

AI menghasilkan:

- rewrite variation
- improve clarity
- emotional depth
- pacing improvement

---

### Mode B — Next Bubble Suggestion (PRIMARY)

AI menghasilkan:

- ide bubble selanjutnya
- continuation flow
- conflict escalation
- scene transition

Output:

- preview suggestion
- user bisa:
  - accept → create new bubble otomatis
  - edit dulu
  - discard

---

## 4.3 Suggestion Prompt Customization

Di panel suggestion ada input:

"Suggestion prompt"

Contoh:

- "buat dialog yang tegang"
- "lanjutkan ke scene romantis"
- "buat konflik meningkat"

---

## 4.4 Mention System (@file)

Dalam prompt suggestion:

User bisa mengetik:

@filename

Behavior:

- muncul popup file list
- searchable dropdown
- pilih file → auto insert reference

Example:

"lanjutkan cerita berdasarkan @character_profile.pdf"

---

## 4.5 AI Context Source

AI menggunakan:

1. current bubble
2. connected bubbles (neighbor context)
3. project context
4. attached files (jika ada)
5. user prompt

---

# 5️⃣ File & Context Management (NEW)

## 5.1 File Management Module

Project memiliki section:

Files / Context

User bisa upload:

- image
- pdf
- txt
- markdown
- screenplay reference
- worldbuilding notes

---

## 5.2 File Usage

File digunakan untuk:

- AI suggestion context
- reference visual
- lore consistency

---

## 5.3 Mention Integration

Ketika @ diketik:

Popup muncul:

- file list
- searchable
- quick insert

---

# 6️⃣ Attachments System (NEW)

## Bubble Attachment

Setiap bubble bisa attach:

- image
- visual reference
- document
- concept art

---

## Use Case

- scene reference image
- map location
- character face reference

---

# 7️⃣ AI Image Generation Flow (NEW)

## Image Generate Feature

User dapat:

- generate image berdasarkan bubble
- generate visual scene

---

## Environment Detection Logic

System check:

IF `OPENAI_API_KEY` exists in ENV:

→ gunakan OpenAI image generation.

ELSE:

→ tampilkan prompt:

"Please login using Codex to enable image generation."

---

## Flow Summary

1. User click "Generate Image"
2. System check env
3. Generate image
4. Auto attach ke bubble

---

# 8️⃣ Database Update (NEW TABLES)

## project_files

| field | type | notes |
|---|---|---|
| id | bigint | PK |
| project_id | bigint | FK |
| name | varchar | |
| type | varchar | image/pdf/etc |
| path | varchar | storage path |
| metadata_json | json | optional |
| created_at | timestamp | |

---

## node_attachments

| field | type | notes |
|---|---|---|
| id | bigint | PK |
| node_id | bigint | FK |
| file_id | bigint | FK project_files |
| created_at | timestamp | |

---

## ai_suggestions

| field | type | notes |
|---|---|---|
| id | bigint | PK |
| node_id | bigint | FK |
| mode | enum | current/next |
| prompt | text | user prompt |
| result | text | AI output |
| accepted | boolean | |
| created_at | timestamp | |

---

# 9️⃣ UX Flow — Suggestion Example

1. User create bubble (Narration)
2. Klik Generate Suggestion
3. Pilih mode:
   - improve current
   - next bubble
4. Optional prompt:
   - "buat lebih dramatis @world_notes.md"
5. AI generate
6. User accept
7. Bubble baru otomatis dibuat.

---

# 🔟 Technical Architecture Update

## Frontend

Recommended stack:

- React
- Tailwind
- React Flow (canvas graph)
- Floating UI (popup mention)
- Zustand / Redux (canvas state)

---

## Backend

Laravel 11:

- project management
- node CRUD
- file upload
- AI request proxy

---

## AI Service Layer

Separate service:

AIContextBuilder:

- gather neighbor nodes
- gather mentioned files
- build final prompt

---

# 1️⃣1️⃣ Additional Ideas (NEW — PRODUCT BOOST)

## Smart Auto Suggest Trigger (Optional)

Jika user berhenti mengetik beberapa detik:

show hint:

"Need suggestion?"

---

## Ghost Bubble Preview

Suggestion ditampilkan sebagai:

semi-transparent bubble

User drag ke posisi yang diinginkan sebelum accept.

---

## Story Flow Health Indicator

AI analisa:

- pacing
- conflict density
- dialogue ratio

---

## Character Consistency Warning

Jika karakter bicara di luar style:

show warning icon.

---

# 1️⃣2️⃣ MVP Scope (Updated)

MVP V1:

✔ project system  
✔ bubble canvas  
✔ drag & connect  
✔ zoom canvas  
✔ file management  
✔ attach file  
✔ generate suggestion (next bubble)  

NO:

❌ advanced AI analysis  
❌ collaboration realtime  
❌ auto rewrite

---

# 1️⃣3️⃣ Future Vision

App ini akan terasa seperti:

> "Mindmap + AI Writing Partner"

Bukan sekadar text editor.

---

# ⭐ FINAL PRODUCT POSITIONING

Category:

Visual Narrative Builder

Gabungan:

- Miro (canvas)
- Scrivener (writing)
- Notion (context)
- AI co-writer

---

END OF UPDATED DESIGN

# 🧠 Interactive Writing Assistant App — RAG Retrieval Update (Paragraph-Level Similarity)

---

# 0️⃣ Update Summary (NEW)

Perubahan utama pada sistem RAG:

➡️ Context retrieval sekarang berbasis **PARAGRAPH LEVEL**  
➡️ Similarity search dilakukan **across ALL files**  
➡️ Hasil retrieval berupa **list paragraf berdasarkan similarity score**

Tujuan:

- lebih presisi
- context lebih natural
- hemat token
- relevansi lebih tinggi dibanding chunk arbitrary

---

# 1️⃣ Concept Change — Chunk → Paragraph Retrieval

## Sebelumnya

File dipecah menjadi chunk generik.

Masalah:

- bisa memotong konteks di tengah kalimat
- semantic meaning kadang hilang
- hasil retrieval kurang natural

---

## Sekarang (NEW)

Unit retrieval = **PARAGRAPH**

Definisi paragraf:

- dipisah berdasarkan newline / block text
- satu ide utama per unit

---

## Benefit

✔ context lebih utuh  
✔ lebih mudah dibaca AI  
✔ hasil suggestion lebih akurat  
✔ token usage lebih efisien

---

# 2️⃣ Updated RAG Flow

UPLOAD FILE
↓
RAW STORAGE
↓
TEXT EXTRACTION
↓
PARAGRAPH SPLITTING
↓
EMBEDDING PER PARAGRAPH
↓
VECTOR STORAGE
↓
SIMILARITY SEARCH (ALL FILES)
↓
TOP PARAGRAPH RETRIEVAL
↓
AI SUGGESTION

---

# 3️⃣ Retrieval Behavior (IMPORTANT)

## Scope

Similarity search dilakukan:

➡️ across ALL files dalam project

Bukan hanya file yang dimention.

---

## Mention Behavior (@file)

Jika user menggunakan:

@filename

Maka:

- similarity search diprioritaskan ke file tersebut
- tapi tetap boleh mengambil dari file lain (optional hybrid mode)

---

## Retrieval Output

System menghasilkan:

List paragraf dengan urutan:

1. highest similarity
2. second highest
3. dst

---

# 4️⃣ Similarity Ranking

Setiap paragraf memiliki:

- similarity score (0–1)
- source file
- paragraph index

Example:

1. score 0.91 — world_lore.pdf — paragraph 12  
2. score 0.87 — character_notes.md — paragraph 3  
3. score 0.84 — timeline.txt — paragraph 9

---

# 5️⃣ Database Update (Paragraph-Level)

## project_files (UNCHANGED CORE)

| field | type | notes |
|---|---|---|
| id | bigint | PK |
| project_id | bigint | FK |
| name | varchar | |
| type | varchar | |
| raw_path | varchar | raw file |
| converted_text | longtext | extracted text |
| processed_status | enum | pending/processing/done |
| metadata_json | json | |
| created_at | timestamp | |

---

## file_paragraphs (REPLACE file_chunks)

| field | type | notes |
|---|---|---|
| id | bigint | PK |
| file_id | bigint | FK |
| paragraph_index | int | order in file |
| paragraph_text | text | paragraph content |
| token_count | int | optimization |
| embedding_vector | vector/json | embedding |
| created_at | timestamp | |

Notes:

- satu file → banyak paragraf
- setiap paragraf punya embedding sendiri

---

## ai_suggestions (UPDATED)

| field | type | notes |
|---|---|---|
| id | bigint | PK |
| node_id | bigint | FK |
| mode | enum | current/next |
| prompt | text | user prompt |
| rag_paragraph_ids | json | retrieved paragraphs |
| result | text | AI output |
| accepted | boolean | |
| created_at | timestamp | |

---

# 6️⃣ Retrieval Algorithm (High-Level)

## Step 1 — Build Query Context

Query dibentuk dari:

- current bubble text
- linked bubble context
- user prompt
- optional @mentions

---

## Step 2 — Query Embedding

System generate embedding untuk query.

---

## Step 3 — Similarity Search

Search ke:

file_paragraphs.embedding_vector

Scope:

- semua file dalam project

---

## Step 4 — Ranking

Sort descending:

ORDER BY similarity DESC

---

## Step 5 — Context Selection

Ambil:

Top N paragraf (misal 5–8)

Rule:

- diversity source file (optional)
- hindari paragraf terlalu mirip satu sama lain

---

# 7️⃣ Context Assembly (Final Prompt)

AI menerima:

- current bubble
- neighbor bubbles
- top similarity paragraphs

Example:

Context:
- Paragraph A (score 0.91)
- Paragraph B (score 0.87)
- Paragraph C (score 0.84)

---

# 8️⃣ UI Update — Context Preview (RECOMMENDED)

Saat generate suggestion:

Panel menampilkan:

AI Context (RAG):

- [0.91] world_lore.pdf — paragraph 12
- [0.87] character_notes.md — paragraph 3
- [0.84] timeline.txt — paragraph 9

User bisa:

- remove paragraph
- lock paragraph
- regenerate retrieval

---

# 9️⃣ Performance Strategy

## Why Paragraph Level Works Better

- ukuran context stabil
- tidak terlalu kecil
- tidak terlalu besar
- semantic boundary jelas

---

## Token Efficiency

Rules:

- max 6–8 paragraf
- max total token context limit
- trim paragraf terlalu panjang

---

# 🔟 Advanced Optimization Ideas (NEW)

## Hybrid Retrieval (Future)

Gabungkan:

- semantic similarity (vector)
- keyword overlap
- recency usage

---

## Paragraph Usage Score

Track:

berapa kali paragraf dipakai AI.

Paragraf sering dipakai → prioritas naik.

---

## Adaptive Retrieval

Jika AI output kurang bagus:

auto increase context depth.

---

# 1️⃣1️⃣ Architecture Insight (IMPORTANT)

Sekarang sistem kamu bukan hanya:

RAG biasa.

Tapi:

➡️ **Semantic Paragraph Knowledge Engine**

Ini sangat cocok untuk:

- lore-heavy stories
- world building
- character consistency

---

# ⭐ FINAL RESULT

AI suggestion sekarang:

- mengambil paragraf paling relevan
- lintas semua file
- berdasarkan similarity ranking
- hemat token
- context tetap natural

---

END OF PARAGRAPH-RAG UPDATE

# 🧠 Interactive Writing Assistant App — RAG Retrieval Update (Similarity Ranking Refinement)

---

# 0️⃣ Update Summary (NEW)

Perubahan pada aturan ranking RAG:

➡️ Retrieval **TIDAK membatasi satu paragraf per file**  
➡️ Multiple paragraf dari file yang sama BOLEH muncul  
➡️ Ranking murni berdasarkan similarity score

Artinya:

- score 0.97 - world_lore.pdf paragraph 12 bisa rank #1
- score 0.92 - world_lore.pdf paragraph 23 bisa rank #2
- score 0.84 — timeline.txt — paragraph 9
- file lain bisa muncul di rank berikutnya

Jika memang paling relevan.

---

# 1️⃣ Updated Retrieval Principle

## Rule Utama (NEW)

Ranking berdasarkan:

> PURE SEMANTIC SIMILARITY

Tanpa constraint:

- diversity file
- one paragraph per file
- source balancing

---

## Kenapa?

Dalam writing context:

- satu file bisa berisi lore penting
- beberapa paragraf dalam file yang sama bisa sangat relevan
- memaksa diversity justru menurunkan kualitas context

---

# 2️⃣ Example Ranking (UPDATED)

Possible result:

1. score 0.91 — world_lore.pdf — paragraph 12  
2. score 0.89 — world_lore.pdf — paragraph 23  
3. score 0.87 — character_notes.md — paragraph 3  
4. score 0.84 — timeline.txt — paragraph 9  
5. score 0.82 — world_lore.pdf — paragraph 41  

➡️ Ini VALID dan diharapkan.

---

# 3️⃣ Retrieval Behavior (Final Rules)

## Allowed

✔ multiple paragraph from same file  
✔ consecutive paragraph jika similarity tinggi  
✔ lore-heavy dominance jika relevan  

---

## Not Forced

❌ tidak wajib beda file  
❌ tidak wajib seimbang antar file  

---

# 4️⃣ Similarity Search Logic (Final)

## Step 1 — Build Query Embedding

Input:

- current bubble
- connected bubbles
- user prompt
- optional @mentions

---

## Step 2 — Search Scope

Search di:

file_paragraphs

Filter:

- project_id only

---

## Step 3 — Rank

ORDER BY similarity DESC

No grouping by file.

---

## Step 4 — Select Top N

Ambil:

Top N paragraf global.

---

# 5️⃣ Optional Safety Improvement (RECOMMENDED)

Walaupun ranking pure similarity, bisa tambah soft rule:

### Near-Duplicate Filter

Jika:

- paragraf terlalu mirip
- atau overlap besar

maka:

- skip salah satunya.

Tujuan:

menghindari context redundant.

---

# 6️⃣ UI Update — Context Preview

Panel context:

AI Context:

- [0.91] world_lore.pdf — paragraph 12
- [0.89] world_lore.pdf — paragraph 23
- [0.87] character_notes.md — paragraph 3
- [0.84] timeline.txt — paragraph 9

User tetap bisa:

- remove paragraph
- lock paragraph

---

# 7️⃣ Database (NO STRUCTURE CHANGE)

Tetap menggunakan:

## file_paragraphs

| field | type | notes |
|---|---|---|
| id | bigint | PK |
| file_id | bigint | FK |
| paragraph_index | int | order |
| paragraph_text | text | content |
| token_count | int | |
| embedding_vector | vector/json | |
| created_at | timestamp | |

---

# 8️⃣ Advanced Insight (IMPORTANT)

Kenapa pure similarity lebih bagus?

Karena model embedding sudah menangkap:

- semantic meaning
- narrative relation
- character relevance
- lore dependency

Jika 3 paragraf dari file sama muncul di top ranking:

➡️ itu sinyal kuat bahwa file tersebut penting untuk konteks saat ini.

---

# 9️⃣ Future Improvement (Optional)

## Weighted Ranking (Future)

Score akhir bisa:

final_score =
(similarity_score)
+ (recency_weight)
+ (user_selected_priority)

Tapi:

MVP → gunakan pure similarity dulu.

---

# ⭐ FINAL RULE (LOCKED)

RAG Retrieval:

- paragraph-level
- across all files
- ranking global by similarity
- multiple paragraph from same file allowed

---

END OF SIMILARITY RANKING UPDATE

# 🧠 Interactive Writing Assistant App — Additional Feature Suggestions & Improvements

Berikut adalah saran tambahan yang **realistis, scalable, dan selaras** dengan arsitektur yang sudah kamu bangun (Graph Writing + RAG + AI Suggestion).

Aku bagi berdasarkan level impact supaya jelas mana yang cocok untuk MVP vs future.

---

# 1️⃣ HIGH IMPACT (RECOMMENDED EARLY)

## 1.1 Story Context Scope Selector (VERY IMPORTANT)

Masalah umum:

AI kadang terlalu banyak konteks.

Tambahkan opsi saat generate suggestion:

Context Scope:

- Current bubble only
- Connected bubbles only
- Current scene
- Whole project

Benefit:

✔ kontrol token  
✔ hasil lebih fokus  
✔ user merasa punya kontrol AI

---

## 1.2 Suggestion Type Presets

Selain prompt manual, tambahkan quick presets:

- Continue scene
- Add conflict
- Increase tension
- Character reaction
- Scene transition
- Reveal information
- Slow pacing / Fast pacing

User tinggal klik → prompt otomatis.

---

## 1.3 Suggestion as Ghost Bubble (Strong UX Improvement)

Alih-alih langsung create node:

Suggestion muncul sebagai:

➡️ semi-transparent bubble (ghost node)

User bisa:

- drag posisi dulu
- edit cepat
- accept / reject

Ini bikin flow terasa natural.

---

## 1.4 Auto-Link Suggestion

Saat accept suggestion:

System otomatis:

- connect dari bubble asal
- maintain flow order

Mengurangi friction.

---

# 2️⃣ RAG IMPROVEMENTS (VERY POWERFUL)

## 2.1 Context Source Labeling

Setiap paragraph hasil retrieval diberi label:

- Lore
- Character
- Timeline
- Worldbuilding
- Dialogue Reference

Label bisa dihasilkan otomatis saat indexing.

Benefit:

AI lebih ngerti konteks.

---

## 2.2 Smart Paragraph Grouping

Jika similarity tinggi dan paragraf berurutan:

12, 13, 14

Gabungkan menjadi:

Context Block.

Benefit:

✔ konteks lebih natural  
✔ mengurangi fragmentasi.

---

## 2.3 RAG Memory Cache

Jika user generate suggestion berkali-kali:

- simpan retrieval terakhir
- reuse embedding query

Mengurangi latency.

---

# 3️⃣ WRITING EXPERIENCE IMPROVEMENTS

## 3.1 Bubble Relationship Types

Edge tidak hanya connection biasa.

Tambahkan tipe:

- Continuation
- Cause → Effect
- Flashback
- Parallel Scene
- Alternative Branch

Ini sangat membantu struktur cerita kompleks.

---

## 3.2 Scene Group Container

Bubble bisa masuk ke:

Scene Group.

Scene punya:

- title
- mood
- location
- timeline position

Canvas jadi lebih rapi.

---

## 3.3 Character Presence Indicator

Jika bubble berisi dialog:

auto detect character.

Tampilkan icon karakter di bubble.

---

## 3.4 Story Heatmap (Visualization Feature)

Canvas menunjukkan:

- bubble sering diedit → warna lebih terang
- AI-heavy bubble → indicator khusus

Writer bisa lihat area story yang belum matang.

---

# 4️⃣ AI ASSISTANT INTELLIGENCE (NEXT LEVEL)

## 4.1 Intent Detection Before Suggestion

AI analisa current bubble:

- exposition
- dialogue-heavy
- conflict
- transition

Lalu adjust suggestion style otomatis.

---

## 4.2 Narrative Balance Analyzer

AI mendeteksi:

- terlalu banyak dialog?
- kurang action?
- pacing lambat?

Hasil:

small warning icon.

---

## 4.3 Character Voice Lock

Character punya voice profile.

Saat AI generate dialog:

- style tetap konsisten.

---

# 5️⃣ FILE MANAGEMENT IMPROVEMENTS

## 5.1 File Importance Weight

User bisa set:

- High priority
- Normal
- Low

Saat retrieval:

similarity_score × weight.

---

## 5.2 Auto File Tagging

Saat upload:

AI generate tags:

- worldbuilding
- character
- plot
- setting

Mempermudah mention.

---

## 5.3 Visual File Pinning

User bisa pin image ke canvas sebagai reference board.

---

# 6️⃣ CANVAS UX (SUPER IMPORTANT)

## 6.1 Smart Auto Layout

Button:

"Auto Arrange"

Graph dirapikan otomatis.

---

## 6.2 Mini Timeline View

Switch mode:

Canvas ↔ Timeline

Timeline membantu writer linear-thinking.

---

## 6.3 Bubble Collapse

Long bubble bisa:

- collapse preview
- expand on click

Canvas tetap bersih.

---

# 7️⃣ ADVANCED RAG IDEA (VERY STRONG FUTURE)

## Narrative Memory Layer

Selain similarity search:

tambahkan memory:

- paragraph yang sering dipakai
- context yang sering muncul bersama

AI mulai memahami lore penting.

---

# 8️⃣ MVP PRIORITY RECOMMENDATION (REALISTIC)

Jika kamu ingin cepat jadi produk usable:

### MUST ADD NOW

✔ ghost bubble suggestion  
✔ suggestion presets  
✔ context scope selector  
✔ auto-link suggestion  
✔ paragraph grouping (RAG)

---

### LATER (POST-MVP)

- narrative analyzer
- heatmap
- character voice lock
- weighted retrieval

---

# 9️⃣ BIG PRODUCT INSIGHT (IMPORTANT)

Kebanyakan writing tools gagal karena:

❌ terlalu fokus AI generate text

Padahal yang bikin writer ketagihan adalah:

✔ feeling of control  
✔ visual clarity  
✔ low friction flow

Kamu sudah berada di jalur benar karena:

Graph + RAG + controlled suggestion.

---

# ⭐ ONE EXTREME IDEA (OPTIONAL — BUT POWERFUL)

## "Story Gravity System"

Saat bubble banyak:

AI bisa menyarankan:

- bubble yang seharusnya dekat
- scene yang harus digabung
- plot hole detection

Ini bisa jadi killer feature jangka panjang.

---

END OF ADDITIONAL IMPROVEMENTS