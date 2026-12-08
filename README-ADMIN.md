# Admin Guide - Tiny Office

## Admin Role

The admin can configure shared API keys (Google Drive) via the in-app Settings panel.

## Setup

1. Set `ADMIN_USERNAME` environment variable to the username of the admin user
2. Deploy the backend
3. The admin user logs in and sees the Settings menu
4. Configure Google Drive:
   - Create OAuth client ID (Desktop) in Google Cloud Console
   - Run `node auth_setup.js` to get refresh token
   - Enter Client ID, Client Secret, Refresh Token, Drive Folder ID in Settings
   - Click Save, then Test Connection

## Admin Capabilities

- Configure Google Drive upload for the entire team
- View analytics (if enabled)
- Manage user permissions (future)

## Security Notes

- API keys stored encrypted on server (`runtime-config.enc`)
- Never sent to client browsers
- Only admin can access Settings panel
- Keys persist across deploys (Turso) or in `userData` (Electron)
