// Create Google Sheet and send email with company list
const companies = [
  { name: "Arbisoft", email: "contact@arbisoft.com", website: "https://arbisoft.com", industry: "AI & Software Development", country: "Pakistan", status: "pending", notes: "750+ tech experts, Lahore HQ", priority: 1 },
  { name: "10Pearls", email: "info@10pearls.com", website: "https://10pearls.com", industry: "AI-Native Software Development", country: "Pakistan", status: "pending", notes: "700+ employees, Karachi", priority: 2 },
  { name: "Tezeract", email: "contact@tezeract.ai", website: "https://tezeract.ai", industry: "AI Development", country: "Pakistan", status: "pending", notes: "Karachi HQ", priority: 3 },
  { name: "CodeNinja", email: "hello@codeninjaconsulting.com", website: "https://codeninjaconsulting.com", industry: "AI Delivery", country: "Pakistan", status: "pending", notes: "Lahore HQ", priority: 4 },
  { name: "Folio3", email: "info@folio3.com", website: "https://folio3.com", industry: "Digital Transformation & AI", country: "Pakistan", status: "pending", notes: "Karachi HQ, 501-1000 employees", priority: 5 },
  { name: "Revolve AI", email: "support@revolveai.com", website: "https://revolveai.com", industry: "Machine Learning Solutions", country: "Pakistan", status: "pending", notes: "Islamabad", priority: 6 },
  { name: "Pixelette Technologies", email: "sales@pixelettetech.com", website: "https://pixelettetech.com", industry: "AI & Blockchain", country: "Pakistan", status: "pending", notes: "Lahore HQ", priority: 7 },
  { name: "Cubix", email: "info@cubix.co", website: "https://cubix.co", industry: "Software & AI Development", country: "Pakistan", status: "pending", notes: "Karachi HQ", priority: 8 },
  { name: "InvoZone", email: "sales@invozone.com", website: "https://invozone.com", industry: "Software Development", country: "Pakistan", status: "pending", notes: "Lahore HQ", priority: 9 },
  { name: "Hashlogics", email: "accounts@hashlogics.com", website: "https://hashlogics.com", industry: "Agentic AI Development", country: "Pakistan", status: "pending", notes: "Lahore", priority: 10 },
  { name: "Code District", email: "sales@codedistrict.com", website: "https://codedistrict.com", industry: "AI-First Tech Partner", country: "Pakistan", status: "pending", notes: "Lahore", priority: 11 },
  { name: "NetSol Technologies", email: "info@netsoltech.com", website: "https://netsoltech.com", industry: "IT & AI Solutions", country: "Pakistan", status: "pending", notes: "Lahore HQ, 1200+ employees", priority: 12 },
  { name: "Tintash", email: "hello@tintash.com", website: "https://tintash.com", industry: "Design & Engineering / AI", country: "Pakistan", status: "pending", notes: "Lahore, Stanford alumni led", priority: 13 },
  { name: "Bramerz", email: "hello@bramerz.com", website: "https://bramerz.com", industry: "Digital & AI Solutions", country: "Pakistan", status: "pending", notes: "Lahore", priority: 14 }
];

const gmailToken = process.env.GMAIL_ACCESS_TOKEN;
const sheetsToken = process.env.GOOGLESHEETS_ACCESS_TOKEN;

async function main() {
  // === 1. CREATE GOOGLE SHEET ===
  console.log("Creating Google Sheet...");
  const sheetRes = await fetch("https://sheets.googleapis.com/v4/spreadsheets", {
    method: "POST",
    headers: { "Authorization": `Bearer ${sheetsToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      properties: { title: "Pakistan AI Companies - Outreach List" },
      sheets: [{ properties: { title: "Companies" } }]
    })
  });
  
  const sheetData = await sheetRes.json();
  console.log("Sheet response status:", sheetRes.status);
  
  if (!sheetData.spreadsheetId) {
    console.error("Sheet creation failed:", JSON.stringify(sheetData));
  } else {
    console.log("Sheet created:", sheetData.spreadsheetUrl);
    
    // Populate with data
    const values = [
      ["Name", "Email", "Website", "Industry", "Country", "Status", "Contact Person", "Notes", "Priority", "Last Contacted"]
    ];
    for (const c of companies) {
      values.push([
        c.name, c.email, c.website, c.industry, c.country, c.status, "", c.notes, c.priority.toString(), ""
      ]);
    }
    
    const updateRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${sheetData.spreadsheetId}/values/Companies!A1:J${values.length}?valueInputOption=RAW`,
      {
        method: "PUT",
        headers: { "Authorization": `Bearer ${sheetsToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ values })
      }
    );
    console.log("Data update status:", updateRes.status);
    
    // Format header row
    await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${sheetData.spreadsheetId}:batchUpdate`, {
      method: "POST",
      headers: { "Authorization": `Bearer ${sheetsToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        requests: [
          {
            repeatCell: {
              range: { sheetId: 0, startRowIndex: 0, endRowIndex: 1 },
              cell: { userEnteredFormat: { textFormat: { bold: true }, backgroundColor: { red: 0.9, green: 0.9, blue: 0.95 } } },
              fields: "userEnteredFormat.textFormat.bold,userEnteredFormat.backgroundColor"
            }
          },
          { autoResizeDimensions: { dimensions: { sheetId: 0, dimension: "COLUMNS", startIndex: 0, endIndex: 10 } } }
        ]
      })
    });
    
    console.log("SHEET_URL:" + sheetData.spreadsheetUrl);
  }

  // === 2. SEND EMAIL ===
  console.log("\nSending email...");
  
  const rows = companies.map((c, i) => 
    `<tr><td style="padding:8px 12px;border-bottom:1px solid #eee;">${i+1}</td><td style="padding:8px 12px;border-bottom:1px solid #eee;"><strong>${c.name}</strong></td><td style="padding:8px 12px;border-bottom:1px solid #eee;">${c.email}</td><td style="padding:8px 12px;border-bottom:1px solid #eee;">${c.industry}</td><td style="padding:8px 12px;border-bottom:1px solid #eee;">${c.country}</td><td style="padding:8px 12px;border-bottom:1px solid #eee;">${c.status}</td></tr>`
  ).join("");

  const htmlBody = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body style="margin:0;padding:20px;font-family:Arial,sans-serif;background:#f4f5f7;">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table width="800" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
<tr><td style="background:#1a1a2e;padding:24px 32px;"><h1 style="margin:0;color:#fff;font-size:20px;">Pakistan AI Companies - ${companies.length} Companies</h1></td></tr>
<tr><td style="padding:24px 32px;">
<p style="color:#555;font-size:14px;margin:0 0 16px;">Here's your full list of AI companies ready for outreach:</p>
<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
<tr style="background:#1a1a2e;color:#fff;">
<th style="padding:8px 12px;text-align:left;font-size:13px;">#</th>
<th style="padding:8px 12px;text-align:left;font-size:13px;">Company</th>
<th style="padding:8px 12px;text-align:left;font-size:13px;">Email</th>
<th style="padding:8px 12px;text-align:left;font-size:13px;">Industry</th>
<th style="padding:8px 12px;text-align:left;font-size:13px;">Country</th>
<th style="padding:8px 12px;text-align:left;font-size:13px;">Status</th>
</tr>
${rows}
</table>
</td></tr>
<tr><td style="background:#f8f9fa;padding:16px 32px;border-top:1px solid #eee;"><p style="color:#888;font-size:12px;margin:0;">Generated by Lyra - Your AI Agent</p></td></tr>
</table>
</td></tr></table>
</body></html>`;

  const rawEmail = [
    "From: me",
    "To: me",
    `Subject: AI Companies List - ${companies.length} Pakistan-based Companies`,
    "MIME-Version: 1.0",
    "Content-Type: text/html; charset=UTF-8",
    "",
    htmlBody
  ].join("\r\n");

  const encoded = Buffer.from(rawEmail, "utf-8").toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

  const emailRes = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: { "Authorization": `Bearer ${gmailToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ raw: encoded })
  });
  
  console.log("Email response status:", emailRes.status);
  const emailData = await emailRes.json();
  if (emailData.id) {
    console.log("EMAIL_SENT: true, ID:", emailData.id);
  } else {
    console.error("Email failed:", JSON.stringify(emailData));
  }
}

main().catch(console.error);
