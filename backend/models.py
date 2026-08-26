from pydantic import BaseModel
from typing import List, Optional, Dict
from datetime import datetime

class FileTypeBreakdown(BaseModel):
    images: int = 0
    videos: int = 0
    audio: int = 0
    documents: int = 0
    code: int = 0
    archives: int = 0
    other: int = 0

class FolderNode(BaseModel):
    path: str
    name: str
    size: int
    file_count: int
    children: List['FolderNode'] = []
    file_types: FileTypeBreakdown
    oldest_file_date: Optional[float] = None
    newest_file_date: Optional[float] = None
    category: Optional[str] = None
    movability_score: float = 0.0

FolderNode.model_rebuild()

class ScanProgress(BaseModel):
    status: str
    scanned_folders: int
    total_size: int
    current_path: str

class DriveInfo(BaseModel):
    device: str
    mountpoint: str
    fstype: str
    total: int
    used: int
    free: int
    percent: float

class Recommendation(BaseModel):
    action: str # "move", "delete", "junction", "keep"
    path: str
    size: int
    reason: str
    risk_level: str # "low", "medium", "high"
    priority_score: float

class ActionRequest(BaseModel):
    action: str
    source_path: str
    target_path: Optional[str] = None

class DuplicateFile(BaseModel):
    path: str
    size: int
    modified_date: float

class DuplicateGroup(BaseModel):
    hash: str
    size_per_file: int
    files: List[DuplicateFile]
