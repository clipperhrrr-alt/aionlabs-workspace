import json, csv, os, urllib.request

TOKEN = os.environ.get("GOOGLESHEETS_ACCESS_TOKEN")
if not TOKEN:
    print("ERROR: No token found")
    exit(1)

# Read CSV
rows = []
with open("agentic_ai_100_prompts.csv", "r", encoding="utf-8") as f:
    reader = csv.reader(f)
    for row in reader:
        rows.append(row)

headers = rows[0]
data_rows = rows[1:]
print(f"Headers: {headers}")
print(f"Total data rows: {len(data_rows)}")

# Step 1: Create a new spreadsheet
create_url = "https://sheets.googleapis.com/v4/spreadsheets"
create_body = json.dumps({
    "properties": {
        "title": "Agentic AI - 100 Video Prompts"
    }
}).encode("utf-8")

req = urllib.request.Request(
    create_url,
    data=create_body,
    headers={
        "Authorization": f"Bearer {TOKEN}",
        "Content-Type": "application/json"
    },
    method="POST"
)

resp = urllib.request.urlopen(req)
sheet_data = json.loads(resp.read())
spreadsheet_id = sheet_data["spreadsheetId"]
spreadsheet_url = sheet_data["spreadsheetUrl"]
print(f"Spreadsheet created: {spreadsheet_id}")
print(f"URL: {spreadsheet_url}")

# Step 2: Write data in batches (50 rows at a time)
# First batch: headers + first 50 rows
batch1_values = [headers] + data_rows[:50]
batch1_url = f"https://sheets.googleapis.com/v4/spreadsheets/{spreadsheet_id}/values/A1:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS"
batch1_body = json.dumps({
    "values": batch1_values
}).encode("utf-8")

req1 = urllib.request.Request(
    batch1_url,
    data=batch1_body,
    headers={
        "Authorization": f"Bearer {TOKEN}",
        "Content-Type": "application/json"
    },
    method="POST"
)
resp1 = urllib.request.urlopen(req1)
print(f"Batch 1 (headers + 50 rows) written: {json.loads(resp1.read()).get('updates', {}).get('updatedRows', 'unknown')} rows")

# Second batch: remaining 50 rows
batch2_values = data_rows[50:]
batch2_url = f"https://sheets.googleapis.com/v4/spreadsheets/{spreadsheet_id}/values/A52:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS"
batch2_body = json.dumps({
    "values": batch2_values
}).encode("utf-8")

req2 = urllib.request.Request(
    batch2_url,
    data=batch2_body,
    headers={
        "Authorization": f"Bearer {TOKEN}",
        "Content-Type": "application/json"
    },
    method="POST"
)
resp2 = urllib.request.urlopen(req2)
print(f"Batch 2 (50 rows) written: {json.loads(resp2.read()).get('updates', {}).get('updatedRows', 'unknown')} rows")

# Step 3: Format header row (bold + background color)
format_url = f"https://sheets.googleapis.com/v4/spreadsheets/{spreadsheet_id}:batchUpdate"
format_body = json.dumps({
    "requests": [
        {
            "repeatCell": {
                "range": {
                    "startRowIndex": 0,
                    "endRowIndex": 1,
                    "startColumnIndex": 0,
                    "endColumnIndex": len(headers)
                },
                "cell": {
                    "userEnteredFormat": {
                        "textFormat": {"bold": True, "fontSize": 11},
                        "backgroundColor": {"red": 0.2, "green": 0.4, "blue": 0.8}
                    }
                },
                "fields": "userEnteredFormat(textFormat,backgroundColor)"
            }
        },
        {
            "autoResizeDimensions": {
                "dimensions": {
                    "sheetId": 0,
                    "dimension": "COLUMNS",
                    "startIndex": 0,
                    "endIndex": len(headers)
                }
            }
        }
    ]
}).encode("utf-8")

req3 = urllib.request.Request(
    format_url,
    data=format_body,
    headers={
        "Authorization": f"Bearer {TOKEN}",
        "Content-Type": "application/json"
    },
    method="POST"
)
resp3 = urllib.request.urlopen(req3)
print("Header formatting applied!")

print(f"\nDONE! Spreadsheet URL: {spreadsheet_url}")
print(f"Spreadsheet ID: {spreadsheet_id}")
