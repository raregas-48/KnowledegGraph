"""知识点例题数据持久化"""

import json, os
from backend.config import BASE_DIR

EXAMPLES_PATH = os.path.join(BASE_DIR, "backend", "data", "examples.json")

def _ensure_file():
    os.makedirs(os.path.dirname(EXAMPLES_PATH), exist_ok=True)
    if not os.path.exists(EXAMPLES_PATH):
        with open(EXAMPLES_PATH, "w", encoding="utf-8") as f:
            json.dump({}, f, ensure_ascii=False, indent=2)

def get_example(node_id: int) -> dict | None:
    _ensure_file()
    with open(EXAMPLES_PATH, "r", encoding="utf-8") as f:
        data = json.load(f)
    return data.get(str(node_id))

def save_example(node_id: int, problem: str, answer: str):
    _ensure_file()
    with open(EXAMPLES_PATH, "r", encoding="utf-8") as f:
        data = json.load(f)
    data[str(node_id)] = {"problem": problem, "answer": answer}
    with open(EXAMPLES_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
