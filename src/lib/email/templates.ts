function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function welcomeEmailHtml(input: { name: string; appUrl: string }) {
  const name = escapeHtml(input.name);
  const appUrl = escapeHtml(input.appUrl);
  return `<!doctype html>
<html>
  <body style="font-family:Segoe UI,Helvetica,Arial,sans-serif;color:#1f2937;line-height:1.5;">
    <p>Hi ${name},</p>
    <p>Your a_daptive account is ready. Open your dashboard to see assigned tests.</p>
    <p><a href="${appUrl}/login" style="color:#0f766e;">Log in</a></p>
    <p style="color:#6b7280;font-size:13px;">— a_daptive</p>
  </body>
</html>`;
}

export function welcomeEmailText(input: { name: string; appUrl: string }) {
  return `Hi ${input.name},

Your a_daptive account is ready. Open your dashboard to see assigned tests.

Log in: ${input.appUrl}/login

— a_daptive`;
}

export function inviteEmailHtml(input: {
  groupName: string;
  registerUrl: string;
  invitedBy?: string;
}) {
  const groupName = escapeHtml(input.groupName);
  const registerUrl = escapeHtml(input.registerUrl);
  const by = input.invitedBy
    ? `<p>${escapeHtml(input.invitedBy)} invited you to join <strong>${groupName}</strong> on a_daptive.</p>`
    : `<p>You are invited to join <strong>${groupName}</strong> on a_daptive.</p>`;
  return `<!doctype html>
<html>
  <body style="font-family:Segoe UI,Helvetica,Arial,sans-serif;color:#1f2937;line-height:1.5;">
    ${by}
    <p><a href="${registerUrl}" style="display:inline-block;background:#0f766e;color:#fff;text-decoration:none;padding:10px 16px;border-radius:6px;font-weight:600;">Sign up</a></p>
    <p style="color:#6b7280;font-size:13px;">Or paste this link:<br>${registerUrl}</p>
  </body>
</html>`;
}

export function inviteEmailText(input: {
  groupName: string;
  registerUrl: string;
  invitedBy?: string;
}) {
  const lead = input.invitedBy
    ? `${input.invitedBy} invited you to join ${input.groupName} on a_daptive.`
    : `You are invited to join ${input.groupName} on a_daptive.`;
  return `${lead}

Sign up: ${input.registerUrl}

— a_daptive`;
}
