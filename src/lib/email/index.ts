import { Resend } from "resend";
import { getAppUrl, getEmailFrom, isEmailConfigured } from "@/lib/env";
import {
  inviteEmailHtml,
  inviteEmailText,
  welcomeEmailHtml,
  welcomeEmailText,
} from "@/lib/email/templates";

export type SendEmailResult =
  | { ok: true; id: string | null; skipped?: boolean }
  | { ok: false; error: string };

function getClient(): Resend | null {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return null;
  return new Resend(key);
}

export async function sendEmail(input: {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  idempotencyKey?: string;
}): Promise<SendEmailResult> {
  const to = Array.isArray(input.to) ? input.to : [input.to];
  const client = getClient();

  if (!client) {
    if (process.env.NODE_ENV === "production") {
      return { ok: false, error: "RESEND_API_KEY is not configured" };
    }
    console.info("[email:dev]", {
      to,
      subject: input.subject,
      text: input.text,
    });
    return { ok: true, id: null, skipped: true };
  }

  const { data, error } = await client.emails.send(
    {
      from: getEmailFrom(),
      to,
      subject: input.subject,
      html: input.html,
      text: input.text,
    },
    input.idempotencyKey
      ? { idempotencyKey: input.idempotencyKey }
      : undefined,
  );

  if (error) {
    console.error("[email]", error);
    return { ok: false, error: error.message };
  }
  return { ok: true, id: data?.id ?? null };
}

export async function sendWelcomeEmail(input: {
  to: string;
  name: string;
  userId: string;
}): Promise<SendEmailResult> {
  const appUrl = getAppUrl();
  return sendEmail({
    to: input.to,
    subject: "Welcome to a_daptive",
    html: welcomeEmailHtml({ name: input.name, appUrl }),
    text: welcomeEmailText({ name: input.name, appUrl }),
    idempotencyKey: `welcome-user/${input.userId}`,
  });
}

export async function sendInviteEmail(input: {
  to: string;
  groupName: string;
  token: string;
  invitedBy?: string;
}): Promise<SendEmailResult> {
  const appUrl = getAppUrl();
  const registerUrl = `${appUrl}/register?invite=${encodeURIComponent(input.token)}`;
  return sendEmail({
    to: input.to,
    subject: `Join ${input.groupName} on a_daptive`,
    html: inviteEmailHtml({
      groupName: input.groupName,
      registerUrl,
      invitedBy: input.invitedBy,
    }),
    text: inviteEmailText({
      groupName: input.groupName,
      registerUrl,
      invitedBy: input.invitedBy,
    }),
    idempotencyKey: `invite/${input.token}/${input.to.toLowerCase()}`,
  });
}

export { isEmailConfigured };
