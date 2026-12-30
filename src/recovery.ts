import { check, email, type Env } from "./core";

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

export function recoverySender(env: Env["Bindings"], login: string, smtp = sendGmail) {
  const { RESEND_API_KEY: key, RECOVERY_FROM: from, RECOVERY_URL: url, RECOVERY_TOKEN: token } = env;
  const user = env.GMAIL_USER;
  const password = env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  const gmail = email(login) && user && password;
  const useEmail = gmail || (email(login) && key && from);
  const webhook = url?.startsWith("https://") && token;
  check(useEmail || webhook, email(login)
    ? "Email recovery is unavailable. Contact support."
    : "Phone recovery is unavailable. Please contact support.", 503);
  return async (link: string) => {
    // Accept only a single mailbox, never an address list or a display name.
    if (useEmail && /[\x00-\x20\x7f<>,;:"\\()[\]]/.test(login)) return false;
    const payload = useEmail ? {
      from: `Market Access UG <${from}>`,
      to: [login],
      subject: "Reset your Market Access UG password",
      text: [
        "We received a request to reset your Market Access UG password.",
        "Use this link within 15 minutes to choose a new password:",
        link,
        "This link works once. Do not share it with anyone.",
        "If you did not request this change, ignore this email. Your password will stay the same.",
      ].join("\n\n"),
    } : { login, link };
    try {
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
