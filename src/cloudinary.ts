import { check, digest, type Bucket, type Env } from "./core";

// Tickets remember their destination even when configuration changes.
export function photoStore(env: Env["Bindings"], key: string): Bucket | undefined {
  if (!key.startsWith("cld-")) return env.MEDIA;
  check(env.CLOUDINARY_URL, "Photo storage unavailable.", 503);
  return cloudinary(env.CLOUDINARY_URL);
}

export function cloudinary(credentials: string, send: typeof fetch = fetch): Bucket {
  const url = new URL(credentials);
  const secret = decodeURIComponent(url.password);
  check(url.protocol === "cloudinary:" && /^[\w-]+$/.test(url.hostname) &&
    url.username && secret, "Invalid photo storage configuration.", 503);

  function id(key: string) {
    check(/^cld-[a-f0-9]{64}$/.test(key), "Invalid photo key.");
    return "market-access-ug/" + key;
  }

  async function write(key: string, data?: ArrayBuffer) {
    const params = new URLSearchParams({
      public_id: id(key),
      timestamp: String(Math.floor(Date.now() / 1000)),
      type: "authenticated",
    });
    if (data) params.set("overwrite", "false");
    else params.set("invalidate", "true");
    params.sort();
    const body = new FormData();
    const parts: string[] = [];
    params.forEach((value, name) => {
      body.set(name, value);
      parts.push(name + "=" + value);
    });
    body.set("signature", await digest(parts.join("&") + secret));
    body.set("api_key", decodeURIComponent(url.username));
    if (data) body.set("file", new Blob([data], { type: "image/webp" }), "photo.webp");
    const response = await send("https://api.cloudinary.com/v1_1/" + url.hostname +
      "/image/" + (data ? "upload" : "destroy"), { method: "POST", body, redirect: "error" });
    check(response.ok, "Photo storage unavailable.", 503);
    const result = await response.json() as Record<string, unknown>;
    check(data ? result.public_id === id(key) && result.type === "authenticated" &&
      result.format === "webp" && !result.existing :
      result.result === "ok" || result.result === "not found", "Photo storage failed.", 503);
  }

  return {
    put: write,
    delete: (key) => write(key),
    async get(key) {
      const path = "v1/" + id(key) + ".webp";
      const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(path + secret));
      const signature = btoa(String.fromCharCode(...new Uint8Array(hash)))
        .slice(0, 8).replaceAll("+", "-").replaceAll("/", "_");
      const response = await send("https://res.cloudinary.com/" + url.hostname +
        "/image/authenticated/s--" + signature + "--/" + path, { redirect: "error" });
      if (response.status === 404) return null;
      check(response.ok && response.body && response.headers.get("content-type") === "image/webp",
        "Photo unavailable.", 503);
      return { body: response.body };
    },
  };
}
