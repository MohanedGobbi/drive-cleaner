import os
import hashlib
from collections import defaultdict
from backend.models import DuplicateFile, DuplicateGroup
from backend.config import config

class DuplicateFinder:
    def __init__(self, websocket=None):
        self.websocket = websocket
        
    async def report_progress(self, status: str, count: int):
        if self.websocket:
            await self.websocket.send_json({"type": "duplicate_progress", "status": status, "count": count})

    def _get_partial_hash(self, filepath: str, chunk_size: int = 4096) -> str:
        try:
            size = os.path.getsize(filepath)
            with open(filepath, 'rb') as f:
                if size <= chunk_size * 2:
                    return hashlib.md5(f.read()).hexdigest()
                
                # Read first and last chunk
                first_chunk = f.read(chunk_size)
                f.seek(size - chunk_size)
                last_chunk = f.read(chunk_size)
                
                hasher = hashlib.md5()
                hasher.update(first_chunk)
                hasher.update(last_chunk)
                return hasher.hexdigest()
        except OSError:
            return None

    def _get_full_hash(self, filepath: str, chunk_size: int = 8192) -> str:
        try:
            hasher = hashlib.sha256()
            with open(filepath, 'rb') as f:
                for chunk in iter(lambda: f.read(chunk_size), b""):
                    hasher.update(chunk)
            return hasher.hexdigest()
        except OSError:
            return None

    async def find_duplicates(self, root_path: str) -> list[DuplicateGroup]:
        size_dict = defaultdict(list)
        
        # Pass 1: Group by size
        file_count = 0
        for dirpath, _, filenames in os.walk(root_path):
            for filename in filenames:
                filepath = os.path.join(dirpath, filename)
                try:
                    size = os.path.getsize(filepath)
                    if size >= config.MIN_DUPLICATE_SIZE:
                        size_dict[size].append(filepath)
                except OSError:
                    continue
                
                file_count += 1
                if file_count % 1000 == 0:
                    await self.report_progress("Pass 1: Grouping by size", file_count)

        # Filter sizes with >1 file
        potential_dupes = {size: paths for size, paths in size_dict.items() if len(paths) > 1}
        
        # Pass 2: Partial Hash
        partial_hash_dict = defaultdict(list)
        count = 0
        for size, paths in potential_dupes.items():
            for path in paths:
                phash = self._get_partial_hash(path)
                if phash:
                    partial_hash_dict[phash].append(path)
                count += 1
                if count % 100 == 0:
                    await self.report_progress("Pass 2: Partial hashing", count)

        potential_dupes2 = {phash: paths for phash, paths in partial_hash_dict.items() if len(paths) > 1}

        # Pass 3: Full Hash
        full_hash_dict = defaultdict(list)
        count = 0
        for phash, paths in potential_dupes2.items():
            for path in paths:
                fhash = self._get_full_hash(path)
                if fhash:
                    full_hash_dict[fhash].append(path)
                count += 1
                if count % 10 == 0:
                    await self.report_progress("Pass 3: Full hashing", count)

        # Build results
        results = []
        for fhash, paths in full_hash_dict.items():
            if len(paths) > 1:
                size = os.path.getsize(paths[0])
                files = []
                for p in paths:
                    try:
                        mtime = os.path.getmtime(p)
                        files.append(DuplicateFile(path=p, size=size, modified_date=mtime))
                    except OSError:
                        pass
                
                if len(files) > 1:
                    results.append(DuplicateGroup(hash=fhash, size_per_file=size, files=files))

        await self.report_progress("Complete", len(results))
        return results
