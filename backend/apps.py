import winreg
from backend.models import AppInfo

# Registry locations Windows itself uses to populate Settings > Apps > Installed apps.
UNINSTALL_KEYS = [
    (winreg.HKEY_LOCAL_MACHINE, r"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall", winreg.KEY_WOW64_64KEY),
    (winreg.HKEY_LOCAL_MACHINE, r"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall", winreg.KEY_WOW64_32KEY),
    (winreg.HKEY_CURRENT_USER, r"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall", 0),
]

SKIP_RELEASE_TYPES = {"Update", "Hotfix", "Security Update", "Update Rollup", "Service Pack"}


def _read_value(key, name, default=None):
    try:
        value, _ = winreg.QueryValueEx(key, name)
        return value
    except FileNotFoundError:
        return default


def _format_install_date(raw):
    # Registry stores this as YYYYMMDD text when present.
    if not raw or len(raw) != 8 or not raw.isdigit():
        return None
    return f"{raw[0:4]}-{raw[4:6]}-{raw[6:8]}"


def list_installed_apps() -> list[AppInfo]:
    apps = {}

    for hive, subkey_path, access_flag in UNINSTALL_KEYS:
        try:
            uninstall_key = winreg.OpenKey(hive, subkey_path, 0, winreg.KEY_READ | access_flag)
        except OSError:
            continue

        try:
            index = 0
            while True:
                try:
                    subkey_name = winreg.EnumKey(uninstall_key, index)
                except OSError:
                    break
                index += 1

                try:
                    with winreg.OpenKey(uninstall_key, subkey_name) as entry:
                        name = _read_value(entry, "DisplayName")
                        if not name:
                            continue
                        if _read_value(entry, "SystemComponent", 0) == 1:
                            continue
                        if _read_value(entry, "ParentKeyName"):
                            continue  # subcomponent of another product, not standalone
                        if _read_value(entry, "ReleaseType") in SKIP_RELEASE_TYPES:
                            continue

                        uninstall_command = _read_value(entry, "QuietUninstallString") or _read_value(entry, "UninstallString")
                        if not uninstall_command:
                            continue

                        size_kb = _read_value(entry, "EstimatedSize", 0) or 0

                        app = AppInfo(
                            name=name,
                            publisher=_read_value(entry, "Publisher"),
                            version=_read_value(entry, "DisplayVersion"),
                            install_location=_read_value(entry, "InstallLocation") or None,
                            install_date=_format_install_date(_read_value(entry, "InstallDate")),
                            estimated_size=int(size_kb) * 1024,
                            uninstall_command=uninstall_command,
                        )
                        # Same app can appear in multiple hives/views; keep the one with more info.
                        existing = apps.get(name)
                        if existing is None or app.estimated_size > existing.estimated_size:
                            apps[name] = app
                except OSError:
                    continue
        finally:
            winreg.CloseKey(uninstall_key)

    return sorted(apps.values(), key=lambda a: a.estimated_size, reverse=True)
