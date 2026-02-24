#!/usr/bin/env python3
import argparse
import json
import os
import re
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional


@dataclass
class CharacterDef:
    name: str
    description: str
    aliases: List[str]


CHARACTERS: List[CharacterDef] = [
    CharacterDef(
        name="Alon",
        description=(
            "Putra ketiga Count Palatio, bereinkarnasi di dunia Psychedelia dan "
            "berusaha mencegah kehancuran dengan menyelamatkan Lima Dosa Besar."
        ),
        aliases=["Alon"],
    ),
    CharacterDef(
        name="Evan",
        description=(
            "Kesatria/tentara bayaran yang direkrut Alon; peka mana dan loyal, "
            "sering mempertanyakan motivasi Alon."
        ),
        aliases=["Evan"],
    ),
    CharacterDef(
        name="Yutia",
        description=(
            "Yutia Bludia, gadis sangat kuat yang diselamatkan dari fasilitas percobaan manusia; "
            "calon Dosa Kemarahan (Sin of Wrath)."
        ),
        aliases=["Yutia", "Yutia Bludia"],
    ),
    CharacterDef(
        name="Deus",
        description=(
            "Deus Macallian, diselamatkan dari pasar budak ilegal; calon Sin of Sloth dan "
            "menyimpan trauma berat."
        ),
        aliases=["Deus", "Deus Macallian"],
    ),
    CharacterDef(
        name="Tonio",
        description=(
            "Putra kedua Count Palatio, saudara Alon yang bermusuhan dan menjalankan kartel Avalon."
        ),
        aliases=["Tonio"],
    ),
    CharacterDef(
        name="Count Palatio",
        description="Kepala keluarga Palatio dan ayah Alon.",
        aliases=["Count Palatio"],
    ),
    CharacterDef(
        name="Baron Alfon",
        description="Baron yang mengelola desa/fasilitas percobaan manusia di wilayahnya.",
        aliases=["Baron Alfon"],
    ),
    CharacterDef(
        name="Hidan",
        description="Anak yatim yang disebut sangat baik dalam permainan perang.",
        aliases=["Hidan"],
    ),
    CharacterDef(
        name="Yuna",
        description="Anak yatim yang disebut sangat hebat dalam petak umpet.",
        aliases=["Yuna"],
    ),
]


def parse_chapter_title(stem: str) -> str:
    match = re.match(r"^(ch|chapter)(\d+)$", stem, re.IGNORECASE)
    if match:
        number = int(match.group(2))
        return f"Chapter {number}"
    return stem.replace("_", " ").strip()


def split_paragraphs(text: str) -> List[str]:
    raw_paragraphs = re.split(r"\n\s*\n", text)
    paragraphs = [p.strip() for p in raw_paragraphs if p.strip()]
    return paragraphs


def classify_paragraph(text: str) -> str:
    stripped = text.strip()
    if stripped == "***":
        return "narration"
    if stripped.startswith("\u201c") or stripped.startswith('"'):
        return "dialogue"
    if stripped.startswith("\u2018") or stripped.startswith("'"):
        return "thought"
    return "narration"


def find_character_mentions(text: str, character_defs: List[CharacterDef]) -> List[str]:
    mentions: List[str] = []
    for character in character_defs:
        for alias in character.aliases:
            if " " in alias:
                if alias.lower() in text.lower():
                    mentions.append(character.name)
                    break
            else:
                pattern = rf"\b{re.escape(alias)}\b"
                if re.search(pattern, text, flags=re.IGNORECASE):
                    mentions.append(character.name)
                    break
    return sorted(set(mentions))


def build_mapping(story_dir: Path) -> Dict:
    chapters: List[Dict] = []
    nodes: List[Dict] = []
    edges: List[Dict] = []

    chapter_files = sorted(story_dir.glob("*.txt"))
    node_global_index = 0

    for chapter_index, chapter_file in enumerate(chapter_files):
        text = chapter_file.read_text(encoding="utf-8")
        paragraphs = split_paragraphs(text)
        chapter_title = parse_chapter_title(chapter_file.stem)
        chapter_id = f"chapter_{chapter_index+1}"
        chapters.append(
            {
                "chapter_id": chapter_id,
                "order_index": chapter_index,
                "title": chapter_title,
                "source_file": chapter_file.name,
                "paragraph_count": len(paragraphs),
            }
        )

        prev_node_id: Optional[str] = None
        for idx, paragraph in enumerate(paragraphs):
            node_global_index += 1
            node_id = f"node_{node_global_index}"
            node_type = classify_paragraph(paragraph)
            mentions = find_character_mentions(paragraph, CHARACTERS)

            node = {
                "node_id": node_id,
                "chapter_id": chapter_id,
                "paragraph_index": idx + 1,
                "type": node_type,
                "title": f"P{idx + 1:03d}",
                "content": paragraph,
                "character_mentions": mentions,
                "source_file": chapter_file.name,
            }
            nodes.append(node)

            if prev_node_id is not None:
                edges.append(
                    {
                        "from_node_id": prev_node_id,
                        "to_node_id": node_id,
                        "order_index": idx,
                        "chapter_id": chapter_id,
                    }
                )
            prev_node_id = node_id

    mapping = {
        "project": {
            "title": "story-example-1",
            "source_dir": str(story_dir),
        },
        "chapters": chapters,
        "characters": [
            {
                "name": c.name,
                "description": c.description,
                "aliases": c.aliases,
            }
            for c in CHARACTERS
        ],
        "nodes": nodes,
        "edges": edges,
    }
    return mapping


def write_outputs(mapping: Dict, output_json: Path, output_md: Path) -> None:
    output_json.parent.mkdir(parents=True, exist_ok=True)
    output_json.write_text(json.dumps(mapping, ensure_ascii=False, indent=2), encoding="utf-8")

    lines: List[str] = []
    lines.append("# Story Mapping: story-example-1")
    lines.append("")
    for chapter in mapping["chapters"]:
        lines.append(f"## {chapter['title']} ({chapter['source_file']})")
        lines.append("")
        chapter_nodes = [
            n for n in mapping["nodes"] if n["chapter_id"] == chapter["chapter_id"]
        ]
        for node in chapter_nodes:
            mentions = ", ".join(node["character_mentions"]) or "-"
            lines.append(f"- P{node['paragraph_index']:03d} | {node['type']} | {mentions}")
            lines.append(f"  {node['content']}")
        lines.append("")

    output_md.write_text("\n".join(lines), encoding="utf-8")


def import_to_db(
    mapping: Dict,
    user_name: str,
    user_email: Optional[str],
    create_user: bool,
) -> None:
    from sqlalchemy import select
    from backend.databases import models
    from backend.databases.database import SessionLocal
    from backend.auth import get_password_hash

    with SessionLocal() as db:
        user = None
        if user_email:
            user = db.execute(select(models.User).where(models.User.email == user_email)).scalar_one_or_none()
        if user is None:
            user = db.execute(select(models.User).where(models.User.name == user_name)).scalar_one_or_none()

        if user is None:
            if not create_user:
                raise RuntimeError(
                    "User not found. Provide --user-email and --create-user to create one."
                )
            if not user_email:
                raise RuntimeError("--user-email is required when --create-user is set.")
            user = models.User(
                name=user_name,
                email=user_email,
                password=get_password_hash("changeme"),
            )
            db.add(user)
            db.commit()
            db.refresh(user)

        project = models.Project(
            user_id=user.id,
            title=mapping["project"]["title"],
            description="Imported from story-example/story-1",
        )
        db.add(project)
        db.commit()
        db.refresh(project)

        chapter_id_map: Dict[str, int] = {}
        for chapter in mapping["chapters"]:
            chapter_model = models.Chapter(
                project_id=project.id,
                title=chapter["title"],
                order_index=chapter["order_index"],
            )
            db.add(chapter_model)
            db.commit()
            db.refresh(chapter_model)
            chapter_id_map[chapter["chapter_id"]] = chapter_model.id

        character_id_map: Dict[str, models.Character] = {}
        for character in mapping["characters"]:
            character_model = models.Character(
                project_id=project.id,
                name=character["name"],
                description=character["description"],
            )
            db.add(character_model)
            db.commit()
            db.refresh(character_model)
            character_id_map[character["name"]] = character_model

        node_id_map: Dict[str, models.StoryNode] = {}
        for node in mapping["nodes"]:
            chapter_db_id = chapter_id_map.get(node["chapter_id"])
            pos_x = 0.0
            if node["type"] == "dialogue":
                pos_x = 400.0
            elif node["type"] == "thought":
                pos_x = 800.0
            pos_y = (node["paragraph_index"] - 1) * 140.0

            node_model = models.StoryNode(
                project_id=project.id,
                chapter_id=chapter_db_id,
                type=node["type"],
                title=node["title"],
                content=node["content"],
                pos_x=pos_x,
                pos_y=pos_y,
                metadata_json={
                    "source_file": node["source_file"],
                    "paragraph_index": node["paragraph_index"],
                    "character_mentions": node["character_mentions"],
                },
            )
            db.add(node_model)
            db.commit()
            db.refresh(node_model)

            for character_name in node["character_mentions"]:
                character_model = character_id_map.get(character_name)
                if character_model:
                    node_model.characters.append(character_model)
            db.commit()

            node_id_map[node["node_id"]] = node_model

        for edge in mapping["edges"]:
            from_node = node_id_map[edge["from_node_id"]]
            to_node = node_id_map[edge["to_node_id"]]
            edge_model = models.StoryEdge(
                project_id=project.id,
                from_node_id=from_node.id,
                to_node_id=to_node.id,
                order_index=edge["order_index"],
            )
            db.add(edge_model)

        db.commit()


def main() -> None:
    parser = argparse.ArgumentParser(description="Import story-example into the system database.")
    parser.add_argument("--story-dir", default="story-example/story-1", help="Directory with chapter txt files")
    parser.add_argument("--project-title", default="story-example-1", help="Project title")
    parser.add_argument("--user-name", default="mukhtada", help="Target user name")
    parser.add_argument("--user-email", default=None, help="Target user email (optional)")
    parser.add_argument("--create-user", action="store_true", help="Create user if missing")
    parser.add_argument("--dry-run", action="store_true", help="Only write mapping outputs, no DB writes")
    parser.add_argument(
        "--output-json",
        default="outputs/story-example-1-mapping.json",
        help="Path for mapping JSON",
    )
    parser.add_argument(
        "--output-md",
        default="outputs/story-example-1-mapping.md",
        help="Path for mapping Markdown",
    )

    args = parser.parse_args()

    story_dir = Path(args.story_dir)
    if not story_dir.exists():
        raise SystemExit(f"Story directory not found: {story_dir}")

    mapping = build_mapping(story_dir)
    mapping["project"]["title"] = args.project_title

    output_json = Path(args.output_json)
    output_md = Path(args.output_md)
    write_outputs(mapping, output_json, output_md)

    if args.dry_run:
        print(f"Dry run complete. Mapping written to {output_json} and {output_md}.")
        return

    import_to_db(
        mapping=mapping,
        user_name=args.user_name,
        user_email=args.user_email,
        create_user=args.create_user,
    )
    print("Import complete.")


if __name__ == "__main__":
    main()
