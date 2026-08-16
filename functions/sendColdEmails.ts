import { createClientFromRequest } from "npm:@base44/sdk@0.8.31";

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);
  const body = await req.json();

  // Get Gmail access token
  const { accessToken } = await base44.asServiceRole.connectors.getConnection("gmail");

  // Read up to 50 pending companies based in Pakistan
  const companies = await base44.asServiceRole.entities.AiCompany.list({
    filter: { status: "pending", country: "Pakistan" },
    limit: 50,
  });

  if (!companies || companies.length === 0) {
    return new Response(JSON.stringify({
      success: true,
      message: "No pending Pakistan-based companies to email",
      sent: 0,
      failed: 0,
      total: 0
    }), { headers: { "Content-Type": "application/json" } });
  }

  const senderName = body.senderName || "Umair Hashn";
  const subjectTemplate = body.subjectTemplate || "Exploring AI collaboration opportunities with {{company_name}}";
  const bodyTemplate = body.bodyTemplate || getDefaultTemplate();

  let sent = 0;
  let failed = 0;
  const errors: string[] = [];

  for (const company of companies) {
    try {
      const emailContent = composeEmail(company, subjectTemplate, bodyTemplate, senderName);
      const rawMessage = buildHtmlRawMessage(company.email, senderName, emailContent.subject, emailContent.body);

      const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${accessToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ raw: rawMessage })
      });

      if (response.ok) {
        await base44.asServiceRole.entities.AiCompany.update(company.id, {
          status: "sent",
          last_contacted_date: new Date().toISOString(),
          email_subject: emailContent.subject
        });
        sent++;
      } else {
        const errorText = await response.text();
        errors.push(`${company.name}: ${errorText}`);
        await base44.asServiceRole.entities.AiCompany.update(company.id, {
          status: "failed",
          notes: `Send failed: ${errorText.substring(0, 200)}`
        });
        failed++;
      }

      // 1.5 second delay between sends to protect sender reputation
      await new Promise(resolve => setTimeout(resolve, 1500));

    } catch (error) {
      errors.push(`${company.name}: ${error.message}`);
      failed++;
    }
  }

  return new Response(JSON.stringify({
    success: true,
    sent,
    failed,
    total: companies.length,
    errors: errors.slice(0, 10)
  }), { headers: { "Content-Type": "application/json" } });
});

function composeEmail(company: any, subjectTemplate: string, bodyTemplate: string, senderName: string) {
  const companyName = company.name || "your company";
  const contactPerson = company.contact_person || "there";
  const industry = company.industry || "AI";
  const website = company.website || "";

  const replacements: Record<string, string> = {
    "{{company_name}}": companyName,
    "{{contact_person}}": contactPerson,
    "{{industry}}": industry,
    "{{website}}": website,
    "{{sender_name}}": senderName
  };

  let subject = subjectTemplate;
  let body = bodyTemplate;
  for (const [key, value] of Object.entries(replacements)) {
    subject = subject.replace(new RegExp(key, "g"), value);
    body = body.replace(new RegExp(key, "g"), value);
  }

  return { subject, body };
}

function buildHtmlRawMessage(to: string, senderName: string, subject: string, htmlBody: string): string {
  const raw = [
    `From: ${senderName} <me>`,
    `To: ${to}`,
    `Subject: ${subject}`,
    `MIME-Version: 1.0`,
    `Content-Type: text/html; charset=UTF-8`,
    ``,
    htmlBody
  ].join("\r\n");

  const encoded = btoa(unescape(encodeURIComponent(raw)));
  return encoded.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function getDefaultTemplate(): string {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:0;background-color:#f4f5f7;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.08);">

          <!-- Header -->
          <tr>
            <td style="background-color:#1a1a2e;padding:32px 48px;">
              <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:600;letter-spacing:0.5px;">Exploring AI Collaboration</h1>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:40px 48px;">
              <p style="margin:0 0 20px;color:#2d2d2d;font-size:15px;line-height:1.6;">
                Dear {{contact_person}},
              </p>
              <p style="margin:0 0 20px;color:#2d2d2d;font-size:15px;line-height:1.6;">
                I hope this email finds you well. I've been following <strong>{{company_name}}</strong> and I'm genuinely impressed by the work your team is doing in the <strong>{{industry}}</strong> space.
              </p>
              <p style="margin:0 0 20px;color:#2d2d2d;font-size:15px;line-height:1.6;">
                I specialize in helping AI-driven companies in Pakistan accelerate their growth through strategic partnerships and tailored solutions. Given your focus and trajectory, I believe there could be strong synergies worth exploring.
              </p>
              <p style="margin:0 0 20px;color:#2d2d2d;font-size:15px;line-height:1.6;">
                I'd welcome the opportunity to arrange a brief 15-minute call at your convenience to discuss how we might collaborate. Please feel free to suggest a time that works for you.
              </p>

              <!-- CTA -->
              <table cellpadding="0" cellspacing="0" style="margin:28px 0;">
                <tr>
                  <td style="background-color:#1a1a2e;border-radius:6px;">
                    <a href="#" style="display:inline-block;padding:14px 32px;color:#ffffff;text-decoration:none;font-size:14px;font-weight:500;letter-spacing:0.3px;">Schedule a Call</a>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 8px;color:#2d2d2d;font-size:15px;line-height:1.6;">
                Thank you for your time and consideration. I look forward to the possibility of working together.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#f8f9fa;padding:24px 48px;border-top:1px solid #e8e8e8;">
              <p style="margin:0;color:#888888;font-size:13px;line-height:1.5;">
                Best regards,<br>
                <strong>{{sender_name}}</strong>
              </p>
              <p style="margin:10px 0 0;color:#aaaaaa;font-size:12px;line-height:1.5;">
                If you'd prefer not to receive further emails, please reply with "unsubscribe" and I'll remove you from my contact list.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
