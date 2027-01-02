import { guides } from "./footer";
import { getCookie } from "hono/cookie";
import { smsSettings } from "./recovery";
import { type State, check, email } from "./core";
import { Form, Field, Select, type Result } from "./ui";
export function Password({ optional = false }) {
  return (
    <>
      <Field
        k="password"
        label="Password (12–128 characters)"
        type="password"
        max={128}
        optional={optional}
      />
      <Field
        k="confirm"
        label="Confirm password"
        type="password"
        max={128}
        optional={optional}
      />
    </>
  );
}
export function PostingGuide({ links = false, expanded = false }: { links?: boolean; expanded?: boolean }) {
  const steps = [
    ["Choose a category", "Pick the closest match, then choose a subcategory."],
    ["Describe your offer", "Use a specific title like \"Samsung Galaxy A14, 64 GB\". Mention what is included and any faults."],
    ["Add specifications", "Select the condition. Fill in any details you know, such as storage or colour."],
    ["Set a price", "Enter the amount in UGX, such as 350000. Choose Fixed or Negotiable."],
    ["Upload photos", "Add 1 to 8 of your own photos. Show the whole item in daylight and take close-ups of any damage."],
    ["Add your location", "Enter the district and town where buyers can find the item."],
    ["Check your contact details", "Use a phone number you are happy to share publicly. You can hide WhatsApp."],
    ["Preview and submit", "Choose Preview to check your ad, then Submit for review. Choose Save draft to finish later."],
  ];
  return (
    <details className="posting-guide" open={expanded}>
      <summary>How to post an ad</summary>
      <p>
        Choose {expanded ? <a href="/post">Advertise</a> : <strong>Advertise</strong>} or{" "}
        <strong>Post an Ad</strong> to open the same form. On mobile, tap{" "}
        <strong>Advertise</strong> in the bottom menu.
        {expanded && " Sign in or register, then enter your seller code if prompted."}
      </p>
      <ol>
        {steps.map(([title, tip], index) => (
          <li key={title}>
            {links ? <a href={`#ad-step-${index + 1}`}>{title}</a> : <strong>{title}</strong>}
            <div>{tip}</div>
          </li>
        ))}
      </ol>
    </details>
  );
}

export function info({ url, c }: State): Result {
  const page = url.pathname.slice(1),
    p = url.searchParams;
  const names: Record<string, string> = {
    contact: "Contact support",
    safety: "Safety tips",
    terms: "Terms and Conditions",
    privacy: "Privacy Policy",
    login: "Login",
    register: "Register",
    forgot: "Forgot password",
    reset: "Reset password",
  };
  if (page === "how-to-post-an-ad" || page === "how-to-sell")
    return {
      title: "How to post an ad",
      body: (
        <main className="narrow">
          <section className="panel">
            <h1>How to post an ad</h1>
            <PostingGuide expanded />
            <a href="/post">Post an Ad →</a>
          </section>
        </main>
      ),
    };
  const guide = guides.get(page);
  if (guide)
    return {
      title: guide.label,
      body: (
        <main className="narrow">
          <section className="panel">
            <h1>{guide.label}</h1>
            {guide.body?.split("\n").map((paragraph, i) => (
              <p
                key={paragraph}
                id={page === "mobile" ? ["iPhone", "Android"][i] : undefined}
              >
                {paragraph}
              </p>
            ))}
            {guide.action && <a href={guide.action[0]}>{guide.action[1]} →</a>}
          </section>
        </main>
      ),
    };
  check(Object.hasOwn(names, page), "Page not found.", 404);
  const title = names[page];
  const login = <Field k="login" label="Email or Ugandan phone" max={254} />;
  const gateway = c.env.LOCAL || (c.env.RECOVERY_URL?.startsWith("https://") && c.env.RECOVERY_TOKEN);
  const recoveryPhone = gateway || smsSettings(c.env);
  const recoveryEmail = (c.env.GMAIL_USER && c.env.GMAIL_APP_PASSWORD) ||
    (c.env.RESEND_API_KEY && c.env.RECOVERY_FROM);
  const next = p.get("next") || "";
  const selling = p.has("seller") || (!p.has("buyer") && /^\/post(\?|$)/.test(next));
  const signupAvailable = c.env.LOCAL || recoveryEmail;
  const contact = signupAvailable ? <Field k="login" label="Email address" type="email" max={254} /> :
    <p>Registration is temporarily unavailable. <a href="/contact">Contact support</a></p>;
  let pending = "";
  if (page === "register" && p.has("verify")) {
    try {
      const value = JSON.parse(getCookie(c, "signup") || "null");
      if (Array.isArray(value) && typeof value[1] === "string" && email(value[1])) pending = value[1];
    } catch { /* Start a fresh challenge for invalid cookies. */ }
  }
  return {
    title,
    body: (
      <main className="narrow">
        <section className="panel">
          <h1>{page === "login" ? "Welcome back" : page === "register" ? "Create your account" : title}</h1>
          {page === "login" && <p>Log in to manage your ads, messages and saved listings.</p>}
          {page === "register" && !pending && !selling && (
            <Form a="buyer">
              <p>Save favorites and message sellers. No code needed.</p>
              <input type="hidden" name="next" value={next} />
              <Field k="name" label="Your name" max={80} />
              {contact}
              <label>Password (12–128 characters)
                <input name="password" type="password" required minLength={12} maxLength={128} autoComplete="new-password" />
              </label>
              <label className="tick"><input type="checkbox" name="consent" required />I accept the{" "}
                <a href="/terms">terms</a> and <a href="/privacy">privacy policy</a>
              </label>
              {signupAvailable && <button>Create buyer account</button>}
              <a href={"/register?seller=1&next=" + encodeURIComponent(next)}>Register as a seller</a>
              <a href={"/login?next=" + encodeURIComponent(next)}>Already registered? Log in</a>
            </Form>
          )}
          {page === "register" && !pending && selling && (
            <Form a="signup-code">
              <h2>Seller registration</h2>
              <input type="hidden" name="next" value={p.get("next") || ""} />
              <p>Verify your email address before creating an account. We’ll send an eight-digit code that expires in 10 minutes.</p>
              {contact}
              {signupAvailable && <button>Send signup code</button>}
              <a href="/register?buyer=1">Register as a buyer</a>
              <a href="/login?next=/post">Already registered? Log in to sell</a>
            </Form>
          )}
          {page === "register" && pending && (
            <Form a="register">
              <p>Enter the code for {pending}. {c.env.LOCAL && "Local test code 12345678"}</p>
              <input type="hidden" name="login" value={pending} />
              <label>Verification code<input name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{8}" maxLength={8} /></label>
              <a href={"/register?seller=1&next=" + encodeURIComponent(next)}>Request another code or change email</a>
              <input type="hidden" name="next" value={p.get("next") || ""} />
              <Field
                k="name"
                label="Full name or public business name"
                max={80}
              />
              <Password />
              <Select
                k="kind"
                label="Register as"
                items={["Individual", "Business"]}
              />
              <label className="tick">
                <input type="checkbox" name="consent" required />I accept the{" "}
                <a href="/terms">terms</a> and{" "}
                <a href="/privacy">privacy policy</a>
              </label>
              <button>Create account</button>
              <a href="/login">Already registered? Login</a>
            </Form>
          )}
          {page === "login" && (
            <Form a="login">
              {p.has("registered") && "Account created. Sign in to continue."}
              {login}
              <Field k="password" label="Password" type="password" />
              <input type="hidden" name="next" value={p.get("next") || ""} />
              <button>Login</button>
              <a href="/forgot">Forgot password?</a>
              <a href={p.has("next") ? "/register?next=" + encodeURIComponent(p.get("next")!) : "/register"}>Register</a>
            </Form>
          )}
          {page === "forgot" &&
            (p.has("sent") ? (
              <p>If an eligible account exists, a recovery link has been requested. It expires in 15 minutes. If it doesn’t arrive, <a href="/contact">contact support</a>.</p>
            ) : recoveryPhone || recoveryEmail ? (
              <Form a="forgot">
                {gateway || (recoveryPhone && recoveryEmail) ? <>
                  {login}
                  <p>Use the email address or Ugandan phone number you registered with. We’ll send a reset link by email or SMS.</p>
                </> : recoveryPhone ? <Field k="login" label="Registered Ugandan phone number" max={13} /> : <>
                  <Field k="login" type="email" label="Account email" max={254} />
                  <p>Registered with a phone number? <a href="/contact">Contact support</a> for help.</p>
                </>}
                <button>Request recovery link</button>
              </Form>
            ) : (
              <p>Automatic password recovery is unavailable. <a href="/contact">Contact support</a> for help. Never send your password to support.</p>
            ))}
          {page === "reset" && (
            <Form a="reset">
              <input type="hidden" name="token" />
              <Password />
              <button>Reset password</button>
            </Form>
          )}
          {page === "contact" &&
            (p.has("sent") ? (
              "Your message has been recorded for support."
            ) : (
              <Form a="support">
                <Field k="name" />
                <Field k="email" type="email" max={254} />
                <Field k="subject" />
                <Field k="message" type="area" max={3000} />
                <input hidden name="website" autoComplete="off" />
                <button>Send message</button>
              </Form>
            ))}
          {page === "safety" && (
            <>
              <h3>Before meeting</h3>
              <p>
                Check the seller’s identity and ownership documents
                independently. Compare prices. An unusually low price or
                pressure to send a deposit deserves extra care. Never share
                mobile money PINs, passwords or one-time codes.
              </p>
              <h3>When making a deal</h3>
              <p>
                Meet in a busy public place where appropriate. Inspect and test
                the product before payment. Avoid suspicious advance payments.
                As a seller, confirm funds independently before handing over
                goods.
              </p>
              <p>
                Use Report listing on the ad to flag suspicious activity. Keep
                receipts and contact <a href="/contact">support</a> with
                concerns.
              </p>
            </>
          )}
          {["terms", "privacy"].includes(page) && (
            <mark>Draft for Ugandan legal review before launch</mark>
          )}
          {page === "terms" && (
            <>
              <h3>Accounts and conduct</h3>
              <p>
                Provide accurate information and keep credentials secure. Report
                misuse promptly. One account can buy and sell. Do not
                impersonate others, scrape personal data, harass people or
                bypass account restrictions.
              </p>
              <h3>Advertising and rights</h3>
              <p>
                Only offer lawful goods or services you have authority to sell.
                State the real price, location, condition and material defects.
                Use your own photographs with permission. You retain ownership
                and grant permission to host, resize and display submissions to
                operate the service.
              </p>
              <p>
                Fraud, duplicates, stolen or counterfeit goods, illegal or
                dangerous items, discriminatory or exploitative content and
                intellectual property violations are prohibited. Report
                violations on the listing or send ownership evidence through
                support.
              </p>
              <h3>Review and enforcement</h3>
              <p>
                Standard ads are free, limited to five active per
                seller. Edits require fresh review. We may
                reject, remove or request changes to ads and suspend accounts
                for abuse or safety concerns. Contact support with the ad
                reference to request review.
              </p>
              <h3>Transactions and disputes</h3>
              <p>
                Buyers and sellers arrange inspection, payment, delivery and
                returns directly. We offer no checkout, escrow or guarantee of
                identity, quality or availability. Verification does not
                guarantee performance. Resolve disputes directly where safe and
                seek appropriate local remedies. Mandatory rights remain
                unaffected.
              </p>
              <h3>Updates</h3>
              <p>
                Revised terms will be posted here with notice of material
                changes. Contact support before continuing if you have
                questions.
              </p>
            </>
          )}
          {page === "privacy" && (
            <>
              <p>AI support may send your latest four questions to Cloudflare Workers AI to generate a reply. Avoid sharing personal or sensitive information. Closing the chat clears the conversation from the widget.</p>
              <h3>Information and purposes</h3>
              <p>
                We use sign-in details, password hashes, profile data and
                preferences to manage accounts. Listings expose the seller name,
                photos, location, description and contact number to visitors and
                search engines. Public profiles are optional. Avoid personal
                information in images.
              </p>
              <p>
                We store buyer and seller conversations, favorites, support messages, reports, verification
                decisions and audit logs to deliver the service and prevent
                abuse. We count ad views and contact clicks. We cannot see
                whether phone calls or external messages succeeded.
              </p>
              <h3>Cookies, security and providers</h3>
              <p>
                A seven-day session cookie keeps you signed in. We use access
                controls, hashed credentials and temporary rate limit
                identifiers. Hosting, database, storage and recovery providers
                may process data outside Uganda. WhatsApp and telephone
                providers apply their own terms when you contact sellers.
              </p>
              <h3>Retention and control</h3>
              <p>
                Deactivating your account hides
                content but does not erase records. Retention periods for images,
                backups, messages and audit records need approval before launch.
                Some records may be needed for disputes and security.
              </p>
              <p>
                Sellers without staff roles can permanently delete their account
                in Account Settings. This removes listing conversations for both
                participants. Protected administrator audit records remain.
                To request access,
                correction, deletion, an objection or review, send a{" "}
                <a href="/contact">privacy request</a> through support. Identity
                checks may be required. The official privacy contact and
                regulatory complaint details await confirmation.
              </p>
            </>
          )}
        </section>
      </main>
    ),
  };
}
