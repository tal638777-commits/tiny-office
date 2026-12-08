# Linux Installation Guide - Tiny Office

## AppImage (Recommended)

Download the latest `.AppImage` from GitHub Releases:

```bash
chmod +x Tiny-Office-*.AppImage
./Tiny-Office-*.AppImage
```

## Debian/Ubuntu (.deb)

```bash
sudo dpkg -i tiny-office_*.deb
sudo apt-get install -f  # Fix dependencies if needed
```

## RPM (Fedora/RHEL)

```bash
sudo rpm -i tiny-office-*.rpm
```

## Dependencies

The AppImage includes all dependencies. For .deb/.rpm, ensure:
- `libnss3`
- `libatk1.0-0`
- `libatk-bridge2.0-0`
- `libcups2`
- `libdrm2`
- `libxkbcommon0`
- `libxcomposite1`
- `libxdamage1`
- `libxfixes3`
- `libxrandr2`
- `libgbm1`
- `libasound2`

## Wayland

Electron 35+ supports Wayland natively. If issues occur:

```bash
./Tiny-Office-*.AppImage --ozone-platform=x11
```

## Auto-start

The app adds a `.desktop` file to `~/.config/autostart/` on first run.

## Tray Icon

Requires a system tray implementation (AppIndicator, KStatusNotifierItem).
