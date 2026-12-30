import { check, email, normalize, phone, type Env } from "./core";

export function smsSettings(env: Env["Bindings"]) {
  const egoUser = env.EGOSMS_USERNAME?.trim();
  const password = env.EGOSMS_PASSWORD?.trim();
  if (egoUser && password) {
    return { provider: "egosms" as const, username: egoUser, password, from: env.EGOSMS_SENDER_ID?.trim() };
  }
  const username = env.AT_USERNAME?.trim();
  const apiKey = env.AT_API_KEY?.trim();
  if (!username || username.toLowerCase() === "sandbox" || !apiKey) return;
  return { provider: "at" as const, username, apiKey, from: env.AT_SENDER_ID?.trim() };
}

async function sendSms(settings: NonNullable<ReturnType<typeof smsSettings>>, login: string, message: string) {
  const number = normalize(login);
  if (settings.provider === "egosms") {
    const response = await fetch("https://comms.egosms.co/api/v1/json/", {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(12000),
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        method: "SendSms",
        userdata: { username: settings.username, password: settings.password },
        msgdata: [{ number, message, senderid: settings.from || undefined, priority: 1 }],
      }),
    });
    if (!response.ok) return false;
    const result = await response.json() as { Status?: string };
    return result?.Status === "OK";
  }
  const to = "+" + number;
  const body = new URLSearchParams({
    username: settings.username,
    to,
    message,
  });
  if (settings.from) body.set("from", settings.from);
  const response = await fetch("https://api.africastalking.com/version1/messaging", {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(12000),
    headers: { apiKey: settings.apiKey, Accept: "application/json" },
    body,
  });
  if (!response.ok) return false;
  const result = await response.json() as {
    SMSMessageData?: { Recipients?: { number: string; statusCode: number }[] };
  };
  const recipients = result.SMSMessageData?.Recipients;
  return Array.isArray(recipients) && recipients.length === 1 &&
    normalize(recipients[0].number) === normalize(login) &&
    [100, 101, 102].includes(Number(recipients[0].statusCode));
}

async function sendGmail(username: string, password: string, to: string, subject: string, text: string) {
  const { WorkerMailer, LogLevel } = await import("worker-mailer");
  await WorkerMailer.send({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    startTls: false,
    authType: "plain",
    logLevel: LogLevel.NONE,
    credentials: { username, password },
  }, { from: { name: "Market Access UG", email: username }, to, subject, text });
}

export function recoverySender(env: Env["Bindings"], login: string, smtp = sendGmail, signup = false) {
  const { RESEND_API_KEY: key, RECOVERY_FROM: from, RECOVERY_URL: url, RECOVERY_TOKEN: token } = env;
  const user = env.GMAIL_USER;
  const password = env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  const gmail = email(login) && user && password;
  const useEmail = gmail || (email(login) && key && from);
  const webhook = !signup && url?.startsWith("https://") && token;
  const sms = phone(login) && smsSettings(env);
  check(sms || useEmail || webhook, signup ? "Verification is unavailable for this contact method. Try another or contact support." : email(login)
    ? "Email recovery is unavailable. Contact support."
    : "Phone recovery is unavailable. Please contact support.", 503);
  return async (link: string) => {
    // Accept only a single mailbox, never an address list or a display name.
    if (useEmail && /[\x00-\x20\x7f<>,;:"\\()[\]]/.test(login)) return false;
    const payload = useEmail ? {
      from: `Market Access UG <${from}>`,
      to: [login],
      subject: signup ? "Verify your Market Access UG account" : "Reset your Market Access UG password",
      text: signup ? `Your Market Access UG signup code is ${link}. It expires in 10 minutes. Never share it. If you did not request it, ignore this message.` : [
        "We received a request to reset your Market Access UG password.",
        "Use this link within 15 minutes to choose a new password:",
        link,
        "This link works once. Do not share it with anyone.",
        "If you did not request this change, ignore this email. Your password will stay the same.",
      ].join("\n\n"),
    } : { login, link };
    try {
      if (sms) return await sendSms(sms, login, signup
        ? `Market Access UG signup code: ${link}. Expires in 10 min. Never share it.`
        : `Market Access UG: Password reset (15 min). Never share. ${link}`);
      if (gmail && user && password && payload.text) {
        await smtp(user, password, login, payload.subject, payload.text);
        return true;
      }
      const response = await fetch(useEmail ? "https://api.resend.com/emails" : url!, {
        method: "POST",
        redirect: "error",
        headers: {
          Authorization: "Bearer " + (useEmail ? key : token),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      if (!response.ok) console.error("Recovery delivery failed", response.status);
      return response.ok;
    } catch {
      console.error("Recovery delivery request failed");
      return false;
    }
  };
}
