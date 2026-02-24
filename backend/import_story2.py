import sys
import os
import re

from sqlalchemy.orm import Session
from backend.databases.database import SessionLocal
from backend.databases import models
from backend.auth import get_password_hash
from datetime import datetime


def main():
    db = SessionLocal()

    # Clean up existing project with same name to avoid duplicates
    existing_projects = (
        db.query(models.Project).filter(models.Project.title == "story-example-2").all()
    )
    for p in existing_projects:
        db.delete(p)
    db.commit()

    # Project
    project = models.Project(
        title="story-example-2",
        description="Cerita yang diimpor dari file txt, dipetakan paragraf demi paragraf.",
        user_id=1,
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    print(f"Project created: {project.id}")

    # Characters
    characters_data = [
        {
            "name": "Alon",
            "color": "#3b82f6",
            "desc": "Putra ketiga keluarga Count Palatio yang bereinkarnasi dengan ingatan tentang permainan RPG Psychedelia.",
        },
        {
            "name": "Evan",
            "color": "#8b5cf6",
            "desc": "Seorang kesatria tentara bayaran berbakat yang disewa oleh Alon. Setia dan peka terhadap mana.",
        },
        {
            "name": "Yutia Bludia",
            "color": "#ec4899",
            "desc": "Calon 'Dosa Kemarahan' (Sin of Wrath) di masa depan. Diselamatkan dari fasilitas percobaan manusia.",
        },
        {
            "name": "Deus Macallian",
            "color": "#f97316",
            "desc": "Calon 'Dosa Kemalasan' (Sin of Sloth) di masa depan. Pria dengan mata ungu yang diselamatkan dari pasar budak.",
        },
        {
            "name": "Tonio",
            "color": "#10b981",
            "desc": "Putra kedua dari keluarga Count Palatio, saudara Alon yang menjalankan kartel narkoba Avalon.",
        },
        {
            "name": "Hidan",
            "color": "#0ea5e9",
            "desc": "Anak yatim piatu di panti asuhan Yutia yang pandai bermain permainan perang.",
        },
        {
            "name": "Yuna",
            "color": "#f59e0b",
            "desc": "Anak yatim piatu di panti asuhan Yutia yang hebat dalam petak umpet.",
        },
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
    print("Characters created.")

    # Locations
    locations_data = [
        {
            "name": "Kerajaan Asteria",
            "color": "#ef4444",
            "desc": "Kerajaan di sebelah timur pusat benua tempat keluarga Count Palatio berasal.",
        },
        {
            "name": "Ampelan",
            "color": "#eab308",
            "desc": "Nama benua dalam dunia Psychedelia.",
        },
        {
            "name": "Kediaman Count Palatio",
            "color": "#22c55e",
            "desc": "Rumah keluarga bangsawan Alon di wilayah selatan.",
        },
        {
            "name": "Panti Asuhan",
            "color": "#06b6d4",
            "desc": "Fasilitas yang dikelola oleh Yutia untuk menampung anak-anak yatim.",
        },
        {
            "name": "Fasilitas Percobaan Manusia",
            "color": "#8b5cf6",
            "desc": "Fasilitas rahasia di wilayah Baron Alfon tempat Yutia sebelumnya dikurung.",
        },
        {
            "name": "Kerajaan Kalian",
            "color": "#14b8a6",
            "desc": "Negara pusat dari kerajaan-kerajaan yang bersatu, lokasi pasar budak ilegal.",
        },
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
    print("Locations created.")

    chars_db = db.query(models.Character).filter_by(project_id=project.id).all()
    name_to_id = {c.name.split()[0].lower(): c.id for c in chars_db}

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

            # Simple heuristic for dialogue vs narration
            if (
                block.startswith("“")
                or block.startswith('"')
                or block.startswith("‘")
                or block.startswith("'")
            ):
                node_type = models.NodeType.dialogue
                title = "Dialogue"

                # Guess speaker from context (prev, curr, next block)
                context = ""
                if i > 0:
                    context += blocks[i - 1].lower() + " "
                context += block.lower() + " "
                if i < len(blocks) - 1:
                    context += blocks[i + 1].lower()

                best_char_id = None
                max_mentions = 0
                for cname, cid in name_to_id.items():
                    mentions = context.count(cname)
                    if mentions > max_mentions:
                        max_mentions = mentions
                        best_char_id = cid

                if best_char_id:
                    metadata_json["character"] = best_char_id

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
            db.flush()  # Ensure node.id is populated

            if prev_node_id is not None:
                edge = models.StoryEdge(
                    project_id=project.id,
                    from_node_id=prev_node_id,
                    to_node_id=node.id,
                )
                db.add(edge)

            prev_node_id = node.id

            # Add dynamic vertical spacing based roughly on text length so they don't overlap as much
            height_estimate = max(100, (len(block) // 50) * 20 + 50)
            y_pos += height_estimate + 100  # vertical spacing

        db.commit()
        print(f"Imported {len(blocks)} nodes into {chapter_title}")

    abs_path = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    process_chapter(
        os.path.join(abs_path, "story-example/story-1/ch1.txt"), "Chapter 1", 1
    )
    process_chapter(
        os.path.join(abs_path, "story-example/story-1/ch2.txt"), "Chapter 2", 2
    )

    db.close()
    print("Import complete.")


if __name__ == "__main__":
    main()
