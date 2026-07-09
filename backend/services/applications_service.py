"""知识点应用场景数据持久化"""

import json
import os
from backend.config import BASE_DIR

APPS_PATH = os.path.join(BASE_DIR, "backend", "data", "applications.json")


def _ensure_file():
    os.makedirs(os.path.dirname(APPS_PATH), exist_ok=True)
    if not os.path.exists(APPS_PATH):
        with open(APPS_PATH, "w", encoding="utf-8") as f:
            json.dump({}, f, ensure_ascii=False, indent=2)


def _load() -> dict:
    _ensure_file()
    with open(APPS_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def _save(data: dict):
    _ensure_file()
    with open(APPS_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def get_application(node_id: int) -> str | None:
    data = _load()
    return data.get(str(node_id))


def save_application(node_id: int, content: str):
    data = _load()
    data[str(node_id)] = content
    _save(data)


def get_all() -> dict:
    return _load()
