"""Backup and restore manager for Tiny Office"""
import os
import shutil
import zipfile
from pathlib import Path
from typing import List, Optional, Dict, Any
from datetime import datetime
import json

from .json_storage import JSONStorage


# Security limits to prevent decompression bomb attacks (CWE-409)
MAX_ZIP_FILE_SIZE = 50 * 1024 * 1024   # 50 MB per file
MAX_ZIP_TOTAL_SIZE = 100 * 1024 * 1024  # 100 MB total
MAX_ZIP_FILE_COUNT = 1000               # max number of entries


def validate_zip_size(zip_path: Path) -> None:
    """Validate ZIP archive size before extraction to prevent decompression bombs.

    Raises ValueError if any limit is exceeded.
    """
    total_size = 0
    file_count = 0
    with zipfile.ZipFile(zip_path, 'r') as zf:
        for info in zf.infolist():
            # Skip directories
            if info.is_dir():
                continue
            file_count += 1
            if file_count > MAX_ZIP_FILE_COUNT:
                raise ValueError(
                    f"ZIP contains too many files ({file_count} > {MAX_ZIP_FILE_COUNT})"
                )
            if info.file_size > MAX_ZIP_FILE_SIZE:
                raise ValueError(
                    f"ZIP entry '{info.filename}' exceeds max size "
                    f"({info.file_size} > {MAX_ZIP_FILE_SIZE} bytes)"
                )
            total_size += info.file_size
            if total_size > MAX_ZIP_TOTAL_SIZE:
                raise ValueError(
                    f"ZIP total size exceeds max ({total_size} > {MAX_ZIP_TOTAL_SIZE} bytes)"
                )


class BackupManager:
    """Manages full system backups and restores"""

    def __init__(self, base_path: str, backup_dir: str):
        self.base_path = Path(base_path)
        self.backup_dir = Path(backup_dir)
        self.backup_dir.mkdir(parents=True, exist_ok=True)

    def create_backup(self, name: Optional[str] = None) -> str:
        """Create a full system backup as ZIP"""
        if name is None:
            name = f"backup_{datetime.now().strftime('%Y%m%d_%H%M%S')}"

        backup_path = self.backup_dir / f"{name}.zip"

        with zipfile.ZipFile(backup_path, 'w', zipfile.ZIP_DEFLATED) as zf:
            # Backup JSON data files
            for json_file in ["data.json", "settings.json", "team.json"]:
                src = self.base_path / json_file
                if src.exists():
                    zf.write(src, f"data/{json_file}")

            # Backup projects
            projects_dir = self.base_path / "projects"
            if projects_dir.exists():
                for file_path in projects_dir.rglob("*"):
                    if file_path.is_file():
                        arcname = file_path.relative_to(self.base_path)
                        zf.write(file_path, str(arcname))

            # Add manifest
            manifest = {
                "name": name,
                "created_at": datetime.now().isoformat(),
                "version": "1.0",
                "includes": ["data", "settings", "team", "projects"]
            }
            zf.writestr("manifest.json", json.dumps(manifest, indent=2))

        return str(backup_path)

    def list_backups(self) -> List[Dict[str, Any]]:
        """List available backups"""
        backups = []
        for backup_file in sorted(self.backup_dir.glob("*.zip"), reverse=True):
            stat = backup_file.stat()
            backups.append({
                "filename": backup_file.name,
                "path": str(backup_file),
                "size": stat.st_size,
                "created_at": datetime.fromtimestamp(stat.st_mtime).isoformat(),
            })
        return backups

    def restore_backup(self, backup_filename: str, confirm: bool = False) -> bool:
        """Restore from a backup ZIP"""
        if not confirm:
            raise ValueError("Restore requires explicit confirmation")

        backup_path = self.backup_dir / backup_filename
        if not backup_path.exists():
            raise FileNotFoundError(f"Backup not found: {backup_filename}")

        # Validate ZIP size before extraction (decompression bomb protection)
        validate_zip_size(backup_path)

        # Extract to temporary location first
        import tempfile
        with tempfile.TemporaryDirectory() as tmpdir:
            tmp_path = Path(tmpdir)
            with zipfile.ZipFile(backup_path, 'r') as zf:
                zf.extractall(tmp_path)

            # Verify manifest
            manifest_path = tmp_path / "manifest.json"
            if not manifest_path.exists():
                raise ValueError("Invalid backup: missing manifest")

            with open(manifest_path, 'r') as f:
                manifest = json.load(f)

            # Restore files
            for extracted in tmp_path.rglob("*"):
                if extracted.is_file():
                    rel_path = extracted.relative_to(tmp_path)
                    if str(rel_path) == "manifest.json":
                        continue
                    target = self.base_path / rel_path
                    target.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(extracted, target)

        return True

    def delete_backup(self, backup_filename: str) -> bool:
        """Delete a backup file"""
        backup_path = self.backup_dir / backup_filename
        if backup_path.exists():
            backup_path.unlink()
            return True
        return False

    def export_project(self, slug: str, output_path: str) -> bool:
        """Export a single project as ZIP"""
        projects_dir = self.base_path / "projects"
        project_path = projects_dir / slug
        if not project_path.exists():
            return False

        with zipfile.ZipFile(output_path, 'w', zipfile.ZIP_DEFLATED) as zf:
            for file_path in project_path.rglob("*"):
                if file_path.is_file():
                    arcname = file_path.relative_to(project_path)
                    zf.write(file_path, f"{slug}/{arcname}")
        return True

    def import_project(self, zip_path: str, slug: Optional[str] = None) -> str:
        """Import a project from ZIP"""
        projects_dir = self.base_path / "projects"
        projects_dir.mkdir(parents=True, exist_ok=True)

        zip_path_obj = Path(zip_path)
        if not zip_path_obj.exists():
            raise FileNotFoundError(f"ZIP file not found: {zip_path}")

        # Validate ZIP size before extraction (decompression bomb protection)
        validate_zip_size(zip_path_obj)

        with zipfile.ZipFile(zip_path, 'r') as zf:
            # Determine slug from first path component
            first_file = zf.namelist()[0]
            detected_slug = first_file.split('/')[0]
            target_slug = slug or detected_slug

            target_dir = projects_dir / target_slug
            if target_dir.exists():
                import shutil
                shutil.rmtree(target_dir)

            zf.extractall(projects_dir)

            # Rename if slug was provided and different
            if slug and slug != detected_slug:
                old_dir = projects_dir / detected_slug
                if old_dir.exists():
                    old_dir.rename(target_dir)

        return target_slug