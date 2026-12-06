"""Storage layer for Tiny Office - JSON file persistence with backup/restore"""
from .json_storage import JSONStorage
from .project_storage import ProjectStorage
from .backup_manager import BackupManager

__all__ = ["JSONStorage", "ProjectStorage", "BackupManager"]