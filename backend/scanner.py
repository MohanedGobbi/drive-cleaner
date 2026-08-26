import os
import time
from backend.models import FolderNode, FileTypeBreakdown, ScanProgress
from backend.categorizer import categorize_folder
from backend.config import config

def is_excluded(path: str) -> bool:
    for excluded in config.EXCLUDED_PATHS:
        if path.startswith(excluded):
            return True
    return False

def get_file_type(ext: str) -> str:
    ext = ext.lower()
    if ext in ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.tiff']: return 'images'
    if ext in ['.mp4', '.avi', '.mkv', '.mov', '.wmv', '.flv']: return 'videos'
    if ext in ['.mp3', '.wav', '.aac', '.flac', '.ogg']: return 'audio'
    if ext in ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt']: return 'documents'
    if ext in ['.py', '.js', '.jsx', '.ts', '.tsx', '.html', '.css', '.c', '.cpp', '.h', '.java', '.go', '.rs']: return 'code'
    if ext in ['.zip', '.rar', '.7z', '.tar', '.gz']: return 'archives'
    return 'other'

class Scanner:
    def __init__(self, websocket=None):
        self.websocket = websocket
        self.scanned_folders = 0
        self.total_size = 0
        
    async def report_progress(self, current_path: str):
        if self.websocket:
            progress = ScanProgress(
                status="scanning",
                scanned_folders=self.scanned_folders,
                total_size=self.total_size,
                current_path=current_path
            )
            await self.websocket.send_json(progress.model_dump())

    async def scan_directory(self, path: str, current_depth: int = 0) -> FolderNode:
        node = FolderNode(
            path=path,
            name=os.path.basename(path) or path,
            size=0,
            file_count=0,
            file_types=FileTypeBreakdown()
        )
        
        if is_excluded(path):
            return node
            
        try:
            entries = os.scandir(path)
        except (PermissionError, FileNotFoundError, OSError):
            return node

        self.scanned_folders += 1
        if self.scanned_folders % 100 == 0:
            await self.report_progress(path)

        files_to_process = []
        dirs_to_process = []

        for entry in entries:
            try:
                if entry.is_symlink():
                    continue
                if entry.is_file():
                    files_to_process.append(entry)
                elif entry.is_dir():
                    dirs_to_process.append(entry)
            except OSError:
                continue

        for entry in files_to_process:
            try:
                stat = entry.stat()
                size = stat.st_size
                mtime = stat.st_mtime
                
                node.size += size
                node.file_count += 1
                self.total_size += size
                
                ext = os.path.splitext(entry.name)[1]
                file_type = get_file_type(ext)
                setattr(node.file_types, file_type, getattr(node.file_types, file_type) + 1)
                
                if node.oldest_file_date is None or mtime < node.oldest_file_date:
                    node.oldest_file_date = mtime
                if node.newest_file_date is None or mtime > node.newest_file_date:
                    node.newest_file_date = mtime
            except OSError:
                continue

        if current_depth < config.MAX_SCAN_DEPTH:
            for entry in dirs_to_process:
                child_node = await self.scan_directory(entry.path, current_depth + 1)
                if child_node.size > 0 or child_node.file_count > 0:
                    node.children.append(child_node)
                    node.size += child_node.size
                    node.file_count += child_node.file_count
                    
                    for ft in node.file_types.model_fields:
                        setattr(node.file_types, ft, getattr(node.file_types, ft) + getattr(child_node.file_types, ft))
                        
                    if child_node.oldest_file_date:
                        if node.oldest_file_date is None or child_node.oldest_file_date < node.oldest_file_date:
                            node.oldest_file_date = child_node.oldest_file_date
                    if child_node.newest_file_date:
                        if node.newest_file_date is None or child_node.newest_file_date > node.newest_file_date:
                            node.newest_file_date = child_node.newest_file_date

        categorize_folder(node)
        return node
