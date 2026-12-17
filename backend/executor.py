import os
import re
import shutil
import send2trash
import subprocess
from backend.models import ActionRequest
from backend.config import config

DRIVE_ROOT_RE = re.compile(r'^[A-Za-z]:\\?$')


class Executor:
    def __init__(self, websocket=None):
        self.websocket = websocket

    async def report_progress(self, status: str, details: str = ""):
        if self.websocket:
            await self.websocket.send_json({"type": "action_progress", "status": status, "details": details})

    def _validate_path(self, path: str):
        if not path:
            raise ValueError("No path given")
        if DRIVE_ROOT_RE.match(path.strip()):
            raise ValueError(f"Refusing to act on a drive root: {path}")
        for excluded in config.EXCLUDED_PATHS:
            if path.startswith(excluded):
                raise ValueError(f"Refusing to act on an excluded system path: {path}")

    async def execute(self, request: ActionRequest):
        await self.report_progress("started", f"Executing {request.action}")

        try:
            if request.action == "move":
                if not request.target_path:
                    raise ValueError("target_path required for move action")
                self._validate_path(request.source_path)
                await self._move_with_junction(request.source_path, request.target_path)

            elif request.action == "batch_move":
                if not request.target_path:
                    raise ValueError("target_path required for batch_move action")
                if not request.source_paths:
                    raise ValueError("source_paths required for batch_move action")
                for p in request.source_paths:
                    self._validate_path(p)
                await self._batch_move(request.source_paths, request.target_path)

            elif request.action == "delete":
                self._validate_path(request.source_path)
                await self._safe_delete(request.source_path)

            elif request.action == "batch_delete":
                if not request.source_paths:
                    raise ValueError("source_paths required for batch_delete action")
                for p in request.source_paths:
                    self._validate_path(p)
                await self._batch_delete(request.source_paths)

            elif request.action == "uninstall_app":
                if not request.uninstall_command:
                    raise ValueError("uninstall_command required for uninstall_app action")
                await self._uninstall_app(request.uninstall_command, request.app_name or "the app")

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

    async def _batch_move(self, paths: list[str], dest: str):
        total = len(paths)
        for i, path in enumerate(paths):
            await self.report_progress("moving", f"({i + 1}/{total}) {path}")
            await self._move_with_junction(path, dest)

    async def _safe_delete(self, path: str):
        if not os.path.exists(path):
            raise FileNotFoundError(f"Path not found: {path}")

        await self.report_progress("deleting", f"Sending {path} to Recycle Bin")
        send2trash.send2trash(path)

    async def _batch_delete(self, paths: list[str]):
        total = len(paths)
        for i, path in enumerate(paths):
            await self.report_progress("deleting", f"({i + 1}/{total}) {path}")
            await self._safe_delete(path)

    async def _uninstall_app(self, uninstall_command: str, app_name: str):
        # Uninstallers are usually their own GUI wizard (MSI or NSIS/Inno Setup), so we
        # launch and return rather than block waiting for the user to click through it.
        await self.report_progress("launching", f"Launching uninstaller for {app_name}")
        try:
            subprocess.Popen(uninstall_command, shell=True)
        except OSError as e:
            raise RuntimeError(f"Failed to launch uninstaller: {e}")
        await self.report_progress("launched", f"Uninstaller for {app_name} launched — follow any prompts it shows")
