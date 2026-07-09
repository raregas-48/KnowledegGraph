"""项目配置"""

import os
from dotenv import load_dotenv

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# 加载 .env 文件（API 密钥等敏感信息）
load_dotenv(os.path.join(BASE_DIR, ".env"))

# 数据文件路径
TOPIC_TREE_PATH = os.path.join(BASE_DIR, "topictree.json")
CUSTOM_RELATIONS_PATH = os.path.join(BASE_DIR, "backend", "data", "custom_relations.json")

# 前端静态文件目录
FRONTEND_DIR = os.path.join(BASE_DIR, "frontend")

# DeepSeek API 配置（从环境变量读取，安全不上传 GitHub）
DEEPSEEK_API_KEY = os.getenv("DEEPSEEK_API_KEY", "")
DEEPSEEK_BASE_URL = os.getenv("DEEPSEEK_BASE_URL", "https://api.deepseek.com")
DEEPSEEK_MODEL = os.getenv("DEEPSEEK_MODEL", "deepseek-chat")
