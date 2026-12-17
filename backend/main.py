from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import psutil
import json

from backend.scanner import Scanner
from backend.analyzer import GeminiAnalyzer
from backend.duplicates import DuplicateFinder
from backend.executor import Executor
from backend.models import ActionRequest
from backend.apps import list_installed_apps

app = FastAPI(title="Drive Cleaner API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/status")
def get_status():
    return {"status": "ok", "message": "Drive Cleaner backend is running"}

@app.get("/api/drives")
def get_drives():
    drives = []
    for partition in psutil.disk_partitions():
        if partition.fstype:
            try:
                usage = psutil.disk_usage(partition.mountpoint)
                drives.append({
                    "device": partition.device,
                    "mountpoint": partition.mountpoint,
                    "fstype": partition.fstype,
                    "total": usage.total,
                    "used": usage.used,
                    "free": usage.free,
                    "percent": usage.percent
                })
            except OSError:
                continue
    return drives

@app.get("/api/apps")
def get_apps():
    return [app.model_dump() for app in list_installed_apps()]

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            action = message.get("action")
            
            if action == "scan":
                path = message.get("path", "C:\\")
                scanner = Scanner(websocket)
                tree = await scanner.scan_directory(path)
                await websocket.send_json({"type": "scan_complete", "tree": tree.model_dump()})
                
            elif action == "analyze":
                tree_dict = message.get("tree")
                # In a real app we'd deserialize back to FolderNode or pass it directly.
                # For now, we will assume we have it or the frontend sends it back.
                await websocket.send_json({"type": "error", "message": "Not implemented yet"})
                
            elif action == "find_duplicates":
                path = message.get("path", "C:\\")
                finder = DuplicateFinder(websocket)
                dupes = await finder.find_duplicates(path)
                await websocket.send_json({"type": "duplicates_complete", "duplicates": [d.model_dump() for d in dupes]})
                
            elif action == "execute":
                req_data = message.get("request")
                req = ActionRequest(**req_data)
                executor = Executor(websocket)
                result = await executor.execute(req)
                await websocket.send_json({"type": "execution_result", "result": result})
                
    except WebSocketDisconnect:
        print("Client disconnected")
