# YouTube Upload & Schedule Script

## Quick Start

### 1. Install dependencies
```bash
pip install -r requirements.txt
```

### 2. Get your Google OAuth credentials
1. Go to https://console.cloud.google.com/
2. Create a project (or pick existing)
3. Enable **YouTube Data API v3** (APIs & Services → Library → search "YouTube Data API")
4. Go to **APIs & Services → Credentials**
5. Click **Create Credentials → OAuth client ID**
6. Choose **Desktop app** as the type
7. Download the JSON file
8. Rename it to `client_secret.json` and put it in this folder

### 3. Check authentication
```bash
python youtube_upload.py --check-auth
```

### 4. Upload a video (private by default)
```bash
python youtube_upload.py --file myvideo.mp4 --title "My Awesome Video" --description "Check this out!" --tags "ai,tech,pakistan"
```

### 5. Upload and schedule for a future time
```bash
python youtube_upload.py --file myvideo.mp4 --title "My Awesome Video" --description "Check this out!" --schedule "2026-08-20T15:00:00"
```

### 6. Upload as public immediately
```bash
python youtube_upload.py --file myvideo.mp4 --title "My Awesome Video" --description "Check this out!" --privacy public
```

## How It Works

1. **First run** — Opens a browser for Google OAuth login, saves token to `youtube_token.json`
2. **Future runs** — Uses saved token automatically, refreshes if expired
3. **Upload** — Streams the video file in 10MB chunks with progress tracking
4. **Schedule** — Sets video as private with a `publishAt` timestamp (YouTube publishes it automatically at that time)

## Files
- `youtube_upload.py` — Main script
- `client_secret.json` — Your Google OAuth credentials (you provide this)
- `youtube_token.json` — Auto-generated auth token (created on first run)
- `requirements.txt` — Python dependencies

## Notes
- Scheduled videos must be private — YouTube makes them public at the scheduled time
- The script handles resumable uploads (large files continue if interrupted)
- Token refresh happens automatically — you only authenticate once
