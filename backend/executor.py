import os
import shutil
import send2trash
import subprocess
from backend.models import ActionRequest

class Executor:
    def __init__(self, websocket=None):
        self.websocket = websocket
        
    async def report_progress(self, status: str, details: str = ""):
        if self.websocket:
            await self.websocket.send_json({"type": "action_progress", "status": status, "details": details})

    async def execute(self, request: ActionRequest):
        await self.report_progress("started", f"Executing {request.action} on {request.source_path}")
        
        try:
            if request.action == "move":
                if not request.target_path:
                    raise ValueError("target_path required for move action")
                await self._move_with_junction(request.source_path, request.target_path)
            elif request.action == "delete":
                await self._safe_delete(request.source_path)
            else:
                raise ValueError(f"Unknown action: {request.action}")
                
            await self.report_progress("completed", f"Successfully executed {request.action}")
            return {"status": "success"}
        except Exception as e:
            await self.report_progress("failed", str(e))
            return {"status": "error", "message": str(e)}

    async def _move_with_junction(self, src: str, dest: str):
        if not os.path.exists(src):
            raise FileNotFoundError(f"Source not found: {src}")
            
        base_name = os.path.basename(src.rstrip('\\/'))
        dest_path = os.path.join(dest, base_name)
        
        if os.path.exists(dest_path):
            raise FileExistsError(f"Destination already exists: {dest_path}")
            
        # Move the folder
        await self.report_progress("moving", f"Moving {src} to {dest_path}")
        shutil.move(src, dest_path)
        
        # Create junction using mklink /J
        await self.report_progress("symlinking", f"Creating junction at {src} pointing to {dest_path}")
        # Note: mklink is a cmd internal command
        result = subprocess.run(['cmd', '/c', 'mklink', '/J', src, dest_path], capture_output=True, text=True)
        if result.returncode != 0:
            raise RuntimeError(f"Failed to create junction: {result.stderr}")

    async def _safe_delete(self, path: str):
        if not os.path.exists(path):
            raise FileNotFoundError(f"Path not found: {path}")
            
        await self.report_progress("deleting", f"Sending {path} to Recycle Bin")
        send2trash.send2trash(path)
