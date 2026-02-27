import sys
import traceback
from dotenv import load_dotenv

load_dotenv()

try:
    from services.ai import suggest_next_complex

    context = "The room was deadly silent. Detective Miller stared at the broken glass on the floor."
    print("Starting generator...")
    for step in suggest_next_complex(
        context=context, instruction="Push the tension higher."
    ):
        print(f"[{step.get('step')}] {step.get('label')}:\n{step.get('content')}\n---")
except Exception as e:
    traceback.print_exc()
