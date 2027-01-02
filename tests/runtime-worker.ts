import app from "../src/worker";
import { password, type Env } from "../src/core";
export default {
  async fetch(request: Request, env: Env["Bindings"]) {
    await password("local runtime smoke test");
    const key = "test-" + crypto.randomUUID();
    if (!env.MEDIA) throw Error("R2 binding missing");
    await env.MEDIA.put(key, new Uint8Array([1]).buffer);
    if (!(await env.MEDIA.get(key))) throw Error("R2 read");
    await env.MEDIA.delete(key);
    return app.fetch(request, {
      ...env,
      LOCAL: async () => [
        {
          id: "test",
          images: ["photo"],
          name: "Example",
          slug: "other",
          subs: ["General"],
          demo: false,
          n: 0,
        },
      ],
    });
  },
};
