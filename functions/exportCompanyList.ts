import { createClientFromRequest } from "npm:@base44/sdk@0.8.31";

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);
  const body = await req.json();

  // Use companies passed in the request, or try to read from DB
  let companies = body.companies || [];

  if (companies.length === 0) {
    try {
      const result = await base44.entities.AiCompany.list({ limit: 500 });
      companies = result || [];
    } catch (e) {
      // fallback: try service role
      const result = await base44.asServiceRole.entities.AiCompany.list({ limit: 500 });
      companies = result || [];
    }
  }

  if (!companies || companies.length === 0) {
    return new Response(JSON.stringify({
      success: false,
      message: "No companies found"
    }), { headers: { "Content-Type": "application/json" } });
  }

  // Get Gmail and Google Sheets tokens
  const { accessToken: gmailToken } = await base44.asServiceRole.connectors.getConnection("gmail");
  const { accessToken: sheetsToken } = await base44.asServiceRole.connectors.getConnection("googlesheets");

  // === 1. SEND EMAIL WITH COMPANY LIST ===
  const htmlEmail = buildEmailHtml(companies);
  const emailSubject = `AI Companies List - ${companies.length} Pakistan-based Companies`;

  const rawEmail = buildRawEmail(emailSubject, htmlEmail);
  const emailResponse = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${gmailToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ raw: rawEmail })
  });

  const emailSent = emailResponse.ok;

  // === 2. CREATE GOOGLE SHEET WITH COMPANY LIST ===
  const createSheetResponse = await fetch("https://sheets.googleapis.com/v4/spreadsheets", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${sheetsToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      properties: {
        title: "Pakistan AI Companies - Outreach List"
      },
      sheets: [
        {
          properties: {
            title: "Companies",
            gridProperties: {
              columnCount: 10,
              rowCount: companies.length + 2
            }
          }
        }
      ]
    })
  });

  const sheetData = await createSheetResponse.json();
  const spreadsheetId = sheetData.spreadsheetId;
  const spreadsheetUrl = sheetData.spreadsheetUrl;

  // Populate the sheet with data
  const values = [
    ["Name", "Email", "Website", "Industry", "Country", "Status", "Contact Person", "Notes", "Priority", "Last Contacted"]
  ];

  for (const company of companies) {
    values.push([
      company.name || "",
      company.email || "",
      company.website || "",
      company.industry || "",
      company.country || "",
      company.status || "pending",
      company.contact_person || "",
      company.notes || "",
      company.priority?.toString() || "",
      company.last_contacted_date || ""
    ]);
  }

  // Write values to the sheet
  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Companies!A1:J${values.length}?valueInputOption=RAW`,
    {
      method: "PUT",
      headers: {
        "Authorization": `Bearer ${sheetsToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ values })
    }
  );

  // Format header row (bold + background) and auto-resize columns
  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`,
    {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${sheetsToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        requests: [
          {
            repeatCell: {
              range: {
                sheetId: 0,
                startRowIndex: 0,
                endRowIndex: 1
              },
              cell: {
                userEnteredFormat: {
                  textFormat: { bold: true },
                  backgroundColor: { red: 0.9, green: 0.9, blue: 0.95 }
                }
              },
              fields: "userEnteredFormat.textFormat.bold,userEnteredFormat.backgroundColor"
            }
          },
          {
            autoResizeDimensions: {
              dimensions: {
                sheetId: 0,
                dimension: "COLUMNS",
                startIndex: 0,
                endIndex: 10
              }
            }
          }
        ]
      })
    }
  );

  return new Response(JSON.stringify({
    success: true,
    emailSent,
    spreadsheetUrl,
    spreadsheetId,
    companyCount: companies.length
  }), { headers: { "Content-Type": "application/json" } });
});

function buildRawEmail(subject: string, htmlBody: string): string {
  const raw = [
    `From: me`,
    `To: me`,
    `Subject: ${subject}`,
    `MIME-Version: 1.0`,
    `Content-Type: text/html; charset=UTF-8`,
    ``,
    htmlBody
  ].join("\r\n");

  return btoa(unescape(encodeURIComponent(raw)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function buildEmailHtml(companies: any[]): string {
  const rows = companies.map((c, i) => `
    <tr>
      <td style="padding:10px 16px;border-bottom:1px solid #eee;">${i + 1}</td>
      <td style="padding:10px 16px;border-bottom:1px solid #eee;"><strong>${c.name || ""}</strong></td>
      <td style="padding:10px 16px;border-bottom:1px solid #eee;">${c.email || ""}</td>
      <td style="padding:10px 16px;border-bottom:1px solid #eee;">${c.industry || ""}</td>
      <td style="padding:10px 16px;border-bottom:1px solid #eee;">${c.country || ""}</td>
      <td style="padding:10px 16px;border-bottom:1px solid #eee;">${c.status || "pending"}</td>
    </tr>`).join("");

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:20px;font-family:Arial,sans-serif;background:#f4f5f7;">
  <table width="100%" cellpadding="0" cellspacing="0">
    <tr><td align="center">
      <table width="800" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
        <tr><td style="background:#1a1a2e;padding:24px 32px;">
          <h1 style="margin:0;color:#fff;font-size:20px;">Pakistan AI Companies - ${companies.length} Companies</h1>
        </td></tr>
        <tr><td style="padding:24px 32px;">
          <p style="color:#555;font-size:14px;margin:0 0 16px;">Here's your full list of AI companies ready for outreach:</p>
          <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
            <tr style="background:#1a1a2e;color:#fff;">
              <th style="padding:10px 16px;text-align:left;font-size:13px;">#</th>
              <th style="padding:10px 16px;text-align:left;font-size:13px;">Company</th>
              <th style="padding:10px 16px;text-align:left;font-size:13px;">Email</th>
              <th style="padding:10px 16px;text-align:left;font-size:13px;">Industry</th>
              <th style="padding:10px 16px;text-align:left;font-size:13px;">Country</th>
              <th style="padding:10px 16px;text-align:left;font-size:13px;">Status</th>
            </tr>
            ${rows}
          </table>
        </td></tr>
        <tr><td style="background:#f8f9fa;padding:16px 32px;border-top:1px solid #eee;">
          <p style="color:#888;font-size:12px;margin:0;">Generated by Lyra - Your AI Agent</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}
