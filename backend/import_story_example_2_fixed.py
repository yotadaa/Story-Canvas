import sys
import os
import re

from sqlalchemy.orm import Session
from backend.databases.database import SessionLocal
from backend.databases import models
from backend.auth import get_password_hash

def main():
    db = SessionLocal()

    # Clean up existing project with same name to avoid duplicates
    existing_projects = db.query(models.Project).filter(models.Project.title == "story-example-2").all()
    for p in existing_projects:
        db.delete(p)
    db.commit()

    # Project
    project = models.Project(
        title="story-example-2",
        description="Cerita yang diimpor dari file txt, dipetakan paragraf demi paragraf, dan pembicara telah diatur.",
        user_id=1,
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    print(f"Project created: {project.id}")

    # Characters
    characters_data = [
        {"name": "Alon", "color": "#3b82f6", "desc": "Putra ketiga keluarga Count Palatio yang bereinkarnasi dengan ingatan tentang permainan RPG Psychedelia."},
        {"name": "Evan", "color": "#8b5cf6", "desc": "Seorang kesatria tentara bayaran berbakat yang disewa oleh Alon. Setia dan peka terhadap mana."},
        {"name": "Yutia Bludia", "color": "#ec4899", "desc": "Calon 'Dosa Kemarahan' (Sin of Wrath) di masa depan. Diselamatkan dari fasilitas percobaan manusia."},
        {"name": "Deus Macallian", "color": "#f97316", "desc": "Calon 'Dosa Kemalasan' (Sin of Sloth) di masa depan. Pria dengan mata ungu yang diselamatkan dari pasar budak."},
        {"name": "Tonio", "color": "#10b981", "desc": "Putra kedua dari keluarga Count Palatio, saudara Alon yang menjalankan kartel narkoba Avalon."},
        {"name": "Hidan", "color": "#0ea5e9", "desc": "Anak yatim piatu di panti asuhan Yutia yang pandai bermain permainan perang."},
        {"name": "Yuna", "color": "#f59e0b", "desc": "Anak yatim piatu di panti asuhan Yutia yang hebat dalam petak umpet."}
    ]

    for cdata in characters_data:
        char = models.Character(
            project_id=project.id,
            name=cdata["name"],
            description=cdata["desc"],
            color=cdata["color"],
        )
        db.add(char)
    db.commit()
    
    # Locations
    locations_data = [
        {"name": "Kerajaan Asteria", "color": "#ef4444", "desc": "Kerajaan di sebelah timur pusat benua tempat keluarga Count Palatio berasal."},
        {"name": "Ampelan", "color": "#eab308", "desc": "Nama benua dalam dunia Psychedelia."},
        {"name": "Kediaman Count Palatio", "color": "#22c55e", "desc": "Rumah keluarga bangsawan Alon di wilayah selatan."},
        {"name": "Panti Asuhan", "color": "#06b6d4", "desc": "Fasilitas yang dikelola oleh Yutia untuk menampung anak-anak yatim."},
        {"name": "Fasilitas Percobaan Manusia", "color": "#8b5cf6", "desc": "Fasilitas rahasia di wilayah Baron Alfon tempat Yutia sebelumnya dikurung."},
        {"name": "Kerajaan Kalian", "color": "#14b8a6", "desc": "Negara pusat dari kerajaan-kerajaan yang bersatu, lokasi pasar budak ilegal."}
    ]
    for ldata in locations_data:
        loc = models.Location(
            project_id=project.id,
            name=ldata["name"],
            description=ldata["desc"],
            color=ldata["color"],
        )
        db.add(loc)
        
    db.commit()

    chars_db = db.query(models.Character).filter_by(project_id=project.id).all()
    name_to_id = {c.name.split()[0]: c.id for c in chars_db}
    
    # Pre-defined speaker logic for CH1 and CH2 mapping by exact string match
    dialogue_speakers = {
        "“……Apakah kau berhasil melaksanakan perintah itu?”": "Alon",
        "“Ya, itu benar.”": "Evan",
        "“Seperti yang kau perintahkan, aku telah menyelamatkan anak-anak yatim di desa kecil di bagian timur kerajaan… Tidak, lebih tepatnya, anak-anak yatim di fasilitas percobaan manusia.”": "Evan",
        "“Dan apakah kau memastikan panti asuhan itu dikelola dengan baik?”": "Alon",
        "“Ya, seperti yang kau instruksikan, aku telah menyerahkan panti asuhan itu kepada seorang gadis bernama Yutia.”": "Evan",
        "“…Apakah kau sudah menyelesaikan pembicaraan dengan keluarga baron yang mengelola desa itu?”": "Alon",
        "“Ya, begitu aku menunjukkan dokumen terkait percobaan manusia, mereka dengan patuh menerima semua tuntutan kita, termasuk seluruh kastil.”": "Evan",
        "“Bagus.”": "Alon",
        "“Tuanku Muda, jika boleh aku bertanya satu hal…?”": "Evan",
        "“Apa itu?”": "Alon",
        "“Kau mengatakan alasan kau menyerang fasilitas percobaan manusia di wilayah Baron Alfon adalah untuk menyelamatkan gadis itu, Yutia, kan?”": "Evan",
        "“…Memang, dia luar biasa. Aku sendiri telah hidup lama sebagai seorang tentara bayaran.”": "Evan",
        "“Tetapi sulit untuk memahami mengapa gadis yang begitu kuat dikurung di fasilitas itu.”": "Evan",
        "“Dan?”": "Alon",
        "“…Mengapa kau hanya meninggalkannya di panti asuhan?”": "Evan",
        "“Desah.”": "Alon",
        "“Baiklah… itu saja.”": "Alon",
        "“Cuma saja, waktunya belum tiba.”": "Alon",
        "“…Waktunya belum tiba?”": "Evan",
        "“Ya. Bagaimanapun, pastikan masalah ini tidak bocor ke luar, dan terus dukung panti asuhan seperti yang diminta. Oh, dan satu hal lagi.”": "Alon",
        "“Antarkan surat ini kepadanya.”": "Alon",
        "“…Surat ini?”": "Evan",
        "“Ya.”": "Alon",
        "“Ini suratnya.”": "Evan",
        "“Orang yang mengirim surat ini… apakah itu Tuan Alon?”": "Yutia",
        "“Ya.”": "Evan",
        "“Mengapa dia tidak memanggilku?”": "Yutia",
        "“…Dia mengatakan waktunya belum tepat.”": "Evan",
        "“Aku mengerti.”": "Yutia",
        "“…Aku mengerti.”": "Yutia",
        "“Aku mengerti kehendaknya.”": "Yutia",

        # CH 2
        "“Seperti yang kau perintahkan, aku telah menyelamatkan anak itu dari pasar budak ilegal dan mengirimnya ke panti asuhan yang dikelola oleh Yutia.”": "Evan",
        "“Kau memperlakukan mereka dengan baik, seperti yang kukatakan?”": "Alon",
        "“Ya.”": "Evan",
        "“Tidak ada pertikaian?”": "Alon",
        "“Tentu saja tidak.”": "Evan",
        "“…Tapi bolehkah aku bertanya sesuatu?”": "Evan",
        "“Apa itu?”": "Alon",
        "“Mengapa kau mengirim anak yang kau susah payahkan untuk ditemukan ke panti asuhan…? Aku ragu untuk mengatakannya, tetapi anak yang kau selamatkan kali ini juga memiliki bakat yang luar biasa.”": "Evan",
        "“Ini sama seperti sebelumnya. Waktunya belum tiba.”": "Alon",
        "“Waktu, katamu.”": "Evan",
        "“…Aku mengerti.”": "Evan", # Also overlaps with Yutia from CH1 but is used here
        "“Jadi, kapan kau berencana untuk bertemu dengan mereka yang kau selamatkan?”": "Evan",
        "“Aku tidak memiliki rencana khusus untuk itu.”": "Alon",
        "“…Tapi bukankah lebih baik untuk setidaknya bertemu mereka sekali?”": "Evan",
        "“Hmm.”": "Alon",
        "“…Mungkin dalam sekitar lima tahun.”": "Alon",
        "“Eh, eh, jika bukan Alon!”": "Tonio",
        "“Mengapa saudara butaku ada di sini, hmm?”": "Tonio",
        "“Ketika kakakmu berbicara, bukankah seharusnya kau menjawab?”": "Tonio",
        "“Aku hanya mampir untuk mencari sesuatu.”": "Alon",
        "“Sepertinya kakakku ingin menggunakan ruang studi, jadi aku akan pergi sekarang.”": "Alon",
        "“Setidaknya kau tahu tempatmu.”": "Tonio",
        "“Kali ini, aku membawanya secara pribadi.”": "Evan",
        "“Benarkah?”": "Alon",
        "“Hmm…”": "Alon",
        "“Hmm~”": "Yutia",
        "“Black Goat.”": "Yutia",
        "“!”": "Deus",
        "“Apakah kau tidak ingin membalas dendam?”": "Yutia",
        "“Selamat, ia telah memilihmu. Jadi, kau akan mendapatkan kekuatan.”": "Yutia",
        "“Jadi yang perlu kau lakukan hanyalah tetap setia padanya. Maka kau akan mendapatkan balas dendammu.”": "Yutia",
        "“…Si bajingan itu sudah mati?”": "Alon"
    }

    # Process chapters
    def process_chapter(file_path, chapter_title, order):
        chapter = models.Chapter(
            title=chapter_title, order_index=order, project_id=project.id
        )
        db.add(chapter)
        db.commit()
        db.refresh(chapter)

        with open(file_path, "r", encoding="utf-8") as f:
            content = f.read()

        blocks = re.split(r"\n\s*\n", content.strip())

        y_pos = 100
        prev_node_id = None
        for i, block in enumerate(blocks):
            block = block.strip()
            if not block:
                continue

            node_type = models.NodeType.narration
            title = "Narration"
            metadata_json = {}

            if (block.startswith("“") or block.startswith('"') or block.startswith("‘") or block.startswith("'")):
                node_type = models.NodeType.dialogue
                title = "Dialogue"
                
                # Check dictionary 
                speaker_name = dialogue_speakers.get(block)
                if speaker_name and speaker_name in name_to_id:
                    metadata_json["character"] = name_to_id[speaker_name]

            node = models.StoryNode(
                project_id=project.id,
                chapter_id=chapter.id,
                type=node_type,
                title=title,
                content=block,
                pos_x=100,
                pos_y=y_pos,
                width=500.0,
                metadata_json=metadata_json if metadata_json else None,
            )
            db.add(node)
            db.flush()

            if prev_node_id is not None:
                edge = models.StoryEdge(
                    project_id=project.id,
                    from_node_id=prev_node_id,
                    to_node_id=node.id,
                )
                db.add(edge)

            prev_node_id = node.id
            height_estimate = max(100, (len(block) // 50) * 20 + 50)
            y_pos += height_estimate + 100

        db.commit()
        print(f"Imported {len(blocks)} nodes into {chapter_title}")

    abs_path = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    process_chapter(os.path.join(abs_path, "story-example/story-1/ch1.txt"), "Chapter 1", 1)
    process_chapter(os.path.join(abs_path, "story-example/story-1/ch2.txt"), "Chapter 2", 2)

    db.close()
    print("Import complete.")

if __name__ == "__main__":
    main()
