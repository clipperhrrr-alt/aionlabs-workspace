"""
YouTube Video Upload & Schedule Script
========================================
Handles OAuth 2.0 authentication, video upload, and scheduled publishing
to YouTube via the YouTube Data API v3.

PREREQUISITES:
    pip install google-auth-oauthlib google-auth-httplib2 google-api-python-client

SETUP:
    1. Go to https://console.cloud.google.com/
    2. Create a project and enable "YouTube Data API v3"
    3. Create OAuth 2.0 credentials (Desktop app type)
    4. Download the JSON and save it as 'client_secret.json' in this folder
    5. Run this script

USAGE:
    # Upload and publish immediately
    python youtube_upload.py --file video.mp4 --title "My Video" --description "Desc" --tags "tag1,tag2"

    # Upload and schedule for a specific time
    python youtube_upload.py --file video.mp4 --title "My Video" --description "Desc" --schedule "2026-08-20T15:00:00"

    # Upload with privacy status (public, unlisted, private)
    python youtube_upload.py --file video.mp4 --title "My Video" --privacy private

    # Check authentication status
    python youtube_upload.py --check-auth
"""

import os
import sys
import time
import json
import argparse
import httplib2
from datetime import datetime

from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from google.auth.transport.requests import Request
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

# YouTube API scopes needed for upload
SCOPES = [
    "https://www.googleapis.com/auth/youtube.upload",
    "https://www.googleapis.com/auth/youtube",
]

CLIENT_SECRET_FILE = "client_secret.json"
TOKEN_FILE = "youtube_token.json"


def authenticate():
    """
    Handle OAuth 2.0 authentication flow.
    Opens a browser for the user to authorize, then saves the token.
    Returns valid credentials.
    """
    creds = None

    # Load saved token if it exists
    if os.path.exists(TOKEN_FILE):
        with open(TOKEN_FILE, "r") as f:
            creds = Credentials.from_authorized_user_info(json.load(f), SCOPES)

    # Refresh token if expired
    if creds and creds.expired and creds.refresh_token:
        print("Refreshing expired token...")
        creds.refresh(Request())
        _save_token(creds)
        return creds

    # If no valid credentials, run the OAuth flow
    if not creds or not creds.valid:
        if not os.path.exists(CLIENT_SECRET_FILE):
            print(f"\nERROR: {CLIENT_SECRET_FILE} not found!")
            print("Download your OAuth credentials from Google Cloud Console")
            print("and save as 'client_secret.json' in this folder.\n")
            sys.exit(1)

        print("\nStarting OAuth authentication flow...")
        print("A browser window will open for you to authorize access.\n")

        flow = InstalledAppFlow.from_client_secrets_file(CLIENT_SECRET_FILE, SCOPES)
        creds = flow.run_local_server(port=8080, prompt="consent")

        _save_token(creds)
        print("Authentication successful! Token saved.\n")

    return creds


def _save_token(creds):
    """Save credentials to token file for future use."""
    with open(TOKEN_FILE, "w") as f:
        json.dump(json.loads(creds.to_json()), f, indent=2)


def get_youtube_service():
    """Build and return an authenticated YouTube service object."""
    creds = authenticate()
    youtube = build("youtube", "v3", credentials=creds)
    return youtube


def upload_video(youtube, file_path, title, description, tags, privacy="private", publish_time=None):
    """
    Upload a video to YouTube.
    If publish_time is provided, the video is scheduled for that time.
    """
    if not os.path.exists(file_path):
        print(f"ERROR: File '{file_path}' not found.")
        return None

    # Build the video metadata
    body = {
        "snippet": {
            "title": title,
            "description": description,
            "tags": tags,
            "categoryId": "22",  # People & Blogs category
        },
        "status": {
            "privacyStatus": privacy,
            "selfDeclaredMadeForKids": False,
        },
    }

    # Add scheduled publish time if provided
    if publish_time:
        body["status"]["privacyStatus"] = "private"  # Must be private to schedule
        body["status"]["publishAt"] = publish_time
        print(f"Video scheduled for: {publish_time}")
    else:
        if privacy == "public":
            body["status"]["publishAt"] = None

    # Create the media upload
    media = MediaFileUpload(
        file_path,
        mimetype="video/*",
        resumable=True,
        chunksize=10 * 1024 * 1024,  # 10MB chunks
    )

    # Execute the upload
    print(f"\nUploading '{title}'...")
    request = youtube.videos().insert(
        part=",".join(body.keys()),
        body=body,
        media_body=media,
    )

    response = None
    while response is None:
        status, response = request.next_chunk()
        if status:
            print(f"Upload progress: {int(status.progress() * 100)}%")

    video_id = response.get("id")
    video_url = f"https://www.youtube.com/watch?v={video_id}"

    print(f"\n✅ Upload complete!")
    print(f"   Video ID: {video_id}")
    print(f"   URL: {video_url}")

    if publish_time:
        print(f"   Scheduled for: {publish_time}")
    else:
        print(f"   Privacy: {privacy}")

    return response


def check_auth_status():
    """Check if authentication is valid without full flow."""
    if os.path.exists(TOKEN_FILE):
        with open(TOKEN_FILE, "r") as f:
            creds = Credentials.from_authorized_user_info(json.load(f), SCOPES)
        if creds.valid:
            print("✅ Authenticated — token is valid.")
            print(f"   Expires: {creds.expiry}")
            return True
        elif creds.expired and creds.refresh_token:
            print("⚠️  Token expired but can be refreshed.")
            creds.refresh(Request())
            _save_token(creds)
            print("✅ Token refreshed successfully.")
            return True
        else:
            print("❌ Token invalid — re-authentication needed.")
            return False
    else:
        print("❌ No token found — authentication needed.")
        return False


def main():
    parser = argparse.ArgumentParser(description="YouTube Video Upload & Scheduling Tool")
    parser.add_argument("--file", help="Path to the video file to upload")
    parser.add_argument("--title", default="My Video", help="Video title")
    parser.add_argument("--description", default="", help="Video description")
    parser.add_argument("--tags", default="", help="Comma-separated tags")
    parser.add_argument("--privacy", default="private", choices=["public", "unlisted", "private"], help="Privacy status")
    parser.add_argument("--schedule", help="Schedule publish time (ISO format: 2026-08-20T15:00:00)")
    parser.add_argument("--check-auth", action="store_true", help="Check authentication status")

    args = parser.parse_args()

    # Check auth mode
    if args.check_auth:
        check_auth_status()
        return

    # Upload mode
    if not args.file:
        print("ERROR: --file is required for upload. Use --help for usage.")
        return

    # Validate schedule time format
    publish_time = None
    if args.schedule:
        try:
            dt = datetime.fromisoformat(args.schedule)
            publish_time = dt.isoformat() + "Z" if dt.utcoffset() is None else dt.isoformat()
            if dt < datetime.now():
                print("WARNING: Schedule time is in the past — YouTube may publish immediately.")
        except ValueError:
            print("ERROR: Invalid schedule format. Use ISO format: 2026-08-20T15:00:00")
            return

    # Authenticate and upload
    youtube = get_youtube_service()
    tags_list = [t.strip() for t in args.tags.split(",") if t.strip()] if args.tags else []

    result = upload_video(
        youtube=youtube,
        file_path=args.file,
        title=args.title,
        description=args.description,
        tags=tags_list,
        privacy=args.privacy,
        publish_time=publish_time,
    )

    if result:
        print("\n🎉 Done! Your video has been processed by YouTube.\n")
    else:
        print("\n❌ Upload failed. Check the errors above.\n")


if __name__ == "__main__":
    main()
