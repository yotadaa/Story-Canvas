import importlib.util
import os
import sys
from pathlib import Path


def load_workflow_import():
    repo_root = Path(__file__).resolve().parents[1]
    workflow_script = repo_root / "workflow" / "import_story_example.py"
    spec = importlib.util.spec_from_file_location("import_story_example", workflow_script)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Unable to load {workflow_script}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def main():
    repo_root = Path(__file__).resolve().parents[1]
    sys.path.insert(0, str(repo_root))
    os.environ.setdefault(
        "DATABASE_URL",
        "postgresql://postgres:Billah123@localhost:5432/writing_assistant",
    )
    module = load_workflow_import()
    module.main()


if __name__ == "__main__":
    main()
