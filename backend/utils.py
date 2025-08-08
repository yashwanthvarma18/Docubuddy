import os
import shutil
from pathlib import Path
from typing import List, Dict, Any

def cleanup_temp_files(file_paths: List[str]):
    """Clean up temporary files"""
    for file_path in file_paths:
        try:
            if os.path.exists(file_path):
                os.unlink(file_path)
        except Exception as e:
            print(f"Error cleaning up {file_path}: {e}")

def ensure_directory(directory: str):
    """Ensure directory exists"""
    Path(directory).mkdir(parents=True, exist_ok=True)

def get_file_size(file_path: str) -> int:
    """Get file size in bytes"""
    return os.path.getsize(file_path)

def validate_file_type(filename: str, allowed_extensions: List[str]) -> bool:
    """Validate if file type is allowed"""
    return any(filename.lower().endswith(ext) for ext in allowed_extensions)
