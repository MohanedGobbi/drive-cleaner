import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
    MAX_SCAN_DEPTH = int(os.getenv("MAX_SCAN_DEPTH", "6"))
    EXCLUDED_PATHS = os.getenv("EXCLUDED_PATHS", "C:\\Windows,C:\\Program Files,C:\\Program Files (x86)").split(",")
    MIN_DUPLICATE_SIZE = int(os.getenv("MIN_DUPLICATE_SIZE", "1048576")) # 1MB default

config = Config()
