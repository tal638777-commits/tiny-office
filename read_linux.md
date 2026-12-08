# Linux Quick Reference

## Run AppImage

```bash
chmod +x Tiny-Office-*.AppImage
./Tiny-Office-*.AppImage
```

## Install .deb

```bash
sudo dpkg -i tiny-office_*.deb
```

## Install .rpm

```bash
sudo rpm -i tiny-office-*.rpm
```

## Dependencies

```bash
# Ubuntu/Debian
sudo apt install libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 \
  libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 libasound2

# Fedora/RHEL
sudo dnf install nss atk at-spi2-atk cups-libs libdrm libxkbcommon \
  libXcomposite libXdamage libXfixes libXrandr mesa-libgbm alsa-lib
```

## Wayland

```bash
./Tiny-Office-*.AppImage --ozone-platform=x11
```

## Auto-start

App adds `~/.config/autostart/tiny-office.desktop` on first run.
