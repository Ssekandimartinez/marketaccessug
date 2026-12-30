import { check, email, type Env } from "./core";

export function recoverySender(env: Env["Bindings"], login: string) {
  const { RESEND_API_KEY: key, RECOVERY_FROM: from, RECOVERY_URL: url, RECOVERY_TOKEN: token } = env;
  const useEmail = email(login) && key && from;
  const webhook = url?.startsWith("https://") && token;
  check(useEmail || webhook, email(login)
    ? "Email recovery is unavailable. Contact support."
    : "Phone recovery is unavailable. Please contact support.", 503);
  return async (link: string) => {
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
    } catch {
      console.error("Recovery delivery request failed");
    }
  };
}
