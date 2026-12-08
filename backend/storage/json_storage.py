"""JSON file storage with atomic writes and backup"""
import os
import json
import shutil
import threading
from pathlib import Path
from typing import Any, Dict, List, Optional
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

# Maximum file size for JSON storage (10 MB)
MAX_FILE_SIZE = 10 * 1024 * 1024


class JSONStorage:
    """Thread-safe JSON file storage with atomic writes"""

    def __init__(self, base_path: str, backup_dir: Optional[str] = None):
        self.base_path = Path(base_path)
        self.base_path.mkdir(parents=True, exist_ok=True)

        self.backup_dir = Path(backup_dir) if backup_dir else self.base_path / "backups"
        self.backup_dir.mkdir(parents=True, exist_ok=True)

        self._locks: Dict[str, threading.Lock] = {}
        self._global_lock = threading.Lock()

    def _get_lock(self, filename: str) -> threading.Lock:
        with self._global_lock:
            if filename not in self._locks:
                self._locks[filename] = threading.Lock()
            return self._locks[filename]

    def _get_path(self, filename: str) -> Path:
        return self.base_path / filename

    def _get_backup_path(self, filename: str) -> Path:
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        stem = Path(filename).stem
        suffix = Path(filename).suffix
        return self.backup_dir / f"{stem}_{timestamp}{suffix}"

    def load(self, filename: str, default: Any = None) -> Any:
        """Load JSON from file"""
        path = self._get_path(filename)
        if not path.exists():
            return default

        lock = self._get_lock(filename)
        with lock:
            try:
                # Check file size to prevent DoS
                file_size = path.stat().st_size
                if file_size > MAX_FILE_SIZE:
                    logger.error(f"File {filename} exceeds maximum size ({MAX_FILE_SIZE} bytes)")
                    return default

                with open(path, 'r', encoding='utf-8') as f:
                    return json.load(f)
            except json.JSONDecodeError as e:
                logger.error(f"Failed to parse {filename}: {e}")
                # Try to restore from backup
                return self._restore_from_backup(filename, default)

    def save(self, filename: str, data: Any) -> bool:
        """Save JSON to file atomically"""
        path = self._get_path(filename)
        lock = self._get_lock(filename)

        with lock:
            try:
                # Serialize to check size before writing
                content = json.dump(data, f, ensure_ascii=False, indent=2, default=str)
                # Check serialized size
                temp_check = json.dumps(data, ensure_ascii=False, indent=2, default=str)
                if len(temp_check.encode('utf-8')) > MAX_FILE_SIZE:
                    logger.error(f"Data for {filename} exceeds maximum size ({MAX_FILE_SIZE} bytes)")
                    return False

                # Create backup before writing
                if path.exists():
                    backup_path = self._get_backup_path(filename)
                    shutil.copy2(path, backup_path)
                    self._cleanup_old_backups(filename, keep=10)

                # Write to temp file then atomic rename
                temp_path = path.with_suffix('.tmp')
                with open(temp_path, 'w', encoding='utf-8') as f:
                    json.dump(data, f, ensure_ascii=False, indent=2, default=str)

                temp_path.replace(path)
                return True
            except Exception as e:
                logger.error(f"Failed to save {filename}: {e}")
                return False

    def _cleanup_old_backups(self, filename: str, keep: int = 10):
        """Remove old backup files"""
        stem = Path(filename).stem
        suffix = Path(filename).suffix
        backups = sorted(
            self.backup_dir.glob(f"{stem}_*{suffix}"),
            key=lambda p: p.stat().st_mtime,
            reverse=True
        )
        for old_backup in backups[keep:]:
            try:
                old_backup.unlink()
            except Exception:
                pass

    def _restore_from_backup(self, filename: str, default: Any = None) -> Any:
        """Try to restore from most recent backup"""
        stem = Path(filename).stem
        suffix = Path(filename).suffix
        backups = sorted(
            self.backup_dir.glob(f"{stem}_*{suffix}"),
            key=lambda p: p.stat().st_mtime,
            reverse=True
        )
        for backup in backups:
            try:
                with open(backup, 'r', encoding='utf-8') as f:
                    return json.load(f)
            except Exception:
                continue
        return default

    def delete(self, filename: str) -> bool:
        """Delete a file"""
        path = self._get_path(filename)
        lock = self._get_lock(filename)
        with lock:
            try:
                if path.exists():
                    # Backup before delete
                    backup_path = self._get_backup_path(filename)
                    shutil.copy2(path, backup_path)
                    path.unlink()
                return True
            except Exception as e:
                logger.error(f"Failed to delete {filename}: {e}")
                return False

    def list_files(self, pattern: str = "*") -> List[str]:
        """List stored files"""
        return [f.name for f in self.base_path.glob(pattern) if f.is_file()]

    def get_file_info(self, filename: str) -> Optional[Dict[str, Any]]:
        """Get file metadata"""
        path = self._get_path(filename)
        if not path.exists():
            return None
        stat = path.stat()
        return {
            "filename": filename,
            "size": stat.st_size,
            "modified": datetime.fromtimestamp(stat.st_mtime).isoformat(),
            "created": datetime.fromtimestamp(stat.st_ctime).isoformat(),
        }
