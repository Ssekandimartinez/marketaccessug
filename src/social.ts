export const platforms = [
  ["instagram", "Instagram"],
  ["facebook", "Facebook"],
  ["tiktok", "TikTok"],
  ["youtube", "YouTube"],
] as const;
type Platform = typeof platforms[number][0];

// Also handle legacy listings that store only the username.
export function socialLink(platform: Platform, value: unknown): string {
  if (typeof value !== "string") return "";
  const input = value.trim();
  if (!input || /[\s\\]/.test(input)) return "";
  const instagram = platform === "instagram";
  const base = "https://www." + platform + ".com/";
  let name = input.replace(/^@/, "");
  if (/[/:?#]/.test(input)) {
    let url: URL;
    try {
      url = new URL(/^https?:\/\//i.test(input) ? input : "https://" + input);
    } catch {
      return "";
    }
    const hosts = platform === "facebook" ? ["facebook.com", "www.facebook.com", "m.facebook.com", "web.facebook.com", "fb.com"] : [platform + ".com", "www." + platform + ".com", "m." + platform + ".com"];
    if (!hosts.includes(url.hostname) || url.username || url.password || url.port) return "";
    const path = url.pathname.slice(1).replace(/\/$/, "");
    if (platform === "youtube" || platform === "tiktok") {
      if (platform === "youtube" && /^channel\/UC[\w-]{22}$/.test(path)) return base + path;
      if (!path.startsWith("@")) return "";
      name = path.slice(1);
    } else if (!instagram) {
      if (path === "profile.php") {
        const id = url.searchParams.get("id");
        return id && /^\d+$/.test(id) ? base + "profile.php?id=" + id : "";
      }
      if (/^share\/[a-z0-9_-]+$/i.test(path)) return base + path + "/";
      const page = path.match(/^(?:people|pages)\/[^/]+\/(\d+)$/i);
      if (page) return base + "profile.php?id=" + page[1];
      name = path;
    } else name = path.replace(/^_u\//, "");
  }
  if (name.includes("..") || name.endsWith(".")) return "";
  if (platform === "tiktok") return /^[a-z0-9_.]{2,24}$/i.test(name) ? base + "@" + name : "";
  if (platform === "youtube") return /^[a-z0-9][a-z0-9_.-]{1,28}[a-z0-9]$/i.test(name) ? base + "@" + name : "";
  if (instagram) {
    if (!/^[a-z0-9_][a-z0-9_.]{0,29}$/i.test(name) ||
        /^(?:p|reels?|stories|explore|accounts|direct)$/i.test(name)) return "";
    return base + name + "/";
  }
  if (!/^[a-z0-9][a-z0-9.]{3,48}[a-z0-9]$/i.test(name) ||
      /\.php$|^(?:share|login|groups|watch|marketplace|events|pages|people|reels)$/i.test(name)) return "";
  return base + name;
}
