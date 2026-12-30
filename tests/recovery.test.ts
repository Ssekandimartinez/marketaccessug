import test from "node:test";
import assert from "node:assert/strict";
import { local } from "../src/local";
import { action } from "../src/actions";
import { digest, type C } from "../src/core";
import { recoverySender } from "../src/recovery";

test("signup sends a verification code without a reset link", async (t) => {
  const env = { DATABASE_URL: "", MEDIA: {} as C["env"]["MEDIA"],
    EGOSMS_USERNAME: "test", EGOSMS_PASSWORD: "dummy", GMAIL_USER: "test@example.org", GMAIL_APP_PASSWORD: "dummy" };
  const send = t.mock.method(globalThis, "fetch", async (_url: string, _init: RequestInit) =>
    Response.json({ Status: "OK" }));
  assert.ok(await recoverySender(env, "0700000000", undefined, true)("01234567"));
  assert.match(JSON.parse(String(send.mock.calls[0].arguments[1]?.body)).msgdata[0].message, /signup code: 01234567/);
  assert.ok(await recoverySender(env, "buyer@example.org", async (_user, _password, to, subject, body) => {
    assert.equal(to, "buyer@example.org");
    assert.match(subject, /Verify/);
    assert.match(body, /01234567/);
    assert.doesNotMatch(body, /reset/i);
  }, true)("01234567"));
});

test("EgoSMS uses one local account number and never retries through another provider", async (t) => {
  const env = { DATABASE_URL: "", MEDIA: {} as C["env"]["MEDIA"],
    EGOSMS_USERNAME: "test-user", EGOSMS_PASSWORD: "dummy",
    AT_USERNAME: "alternative", AT_API_KEY: "unused" };
  const link = "https://market-access-ug.marketaccessug.workers.dev/reset#" + "x".repeat(43);
  const send = t.mock.method(globalThis, "fetch", async (_url: string, _init: RequestInit) =>
    Response.json({ Status: "OK" }));
  assert.equal(await recoverySender(env, "0700000000")(link), true);
  const [url, init] = send.mock.calls[0].arguments;
  assert.ok(init);
  assert.equal(url, "https://comms.egosms.co/api/v1/json/");
  assert.equal(init.redirect, "error");
  const data = JSON.parse(String(init.body));
  assert.equal(data.method, "SendSms");
  assert.deepEqual(data.userdata, { username: "test-user", password: "dummy" });
  assert.equal(data.msgdata.length, 1);
  assert.equal(data.msgdata[0].number, "256700000000");
  assert.ok(data.msgdata[0].message.endsWith(link));
  assert.ok(data.msgdata[0].message.length <= 160);
  assert.equal(data.msgdata[0].senderid, undefined);
  send.mock.mockImplementationOnce(async () => Response.json({ Status: "Failed" }));
  assert.equal(await recoverySender({...env, EGOSMS_SENDER_ID: "MarketUG"}, "+256700000000")(link), false);
  assert.equal(JSON.parse(String(send.mock.calls[1].arguments[1]?.body)).msgdata[0].senderid, "MarketUG");
  assert.equal(send.mock.callCount(), 2);
});

test("SMS recovery targets one registered Uganda number and checks provider acceptance", async (t) => {
  const env = { DATABASE_URL: "", MEDIA: {} as C["env"]["MEDIA"],
    AT_USERNAME: "test-app", AT_API_KEY: "test-key", AT_SENDER_ID: "MarketUG",
    GMAIL_USER: "sender@gmail.com", GMAIL_APP_PASSWORD: "dummy" };
  const link = "https://market-access-ug.marketaccessug.workers.dev/reset#" + "x".repeat(43);
  let statusCode = 101;
  let number = "+256700000000";
  const send = t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(url, "https://api.africastalking.com/version1/messaging");
    assert.equal(new Headers(init.headers).get("apiKey"), "test-key");
    const data = init.body as URLSearchParams;
    assert.equal(data.get("to"), "+256700000000");
    assert.equal(data.get("from"), "MarketUG");
    assert.ok(data.get("message")!.endsWith(link));
    assert.ok(data.get("message")!.length <= 160);
    return Response.json({ SMSMessageData: { Recipients: [{ number, statusCode }] } });
  });
  for (const login of ["0700000000", "256700000000", "+256700000000"]) {
    assert.equal(await recoverySender(env, login)(link), true);
  }
  number = "+256700000001";
  assert.equal(await recoverySender(env, "0700000000")(link), false);
  number = "+256700000000";
  statusCode = 401;
  assert.equal(await recoverySender(env, number)(link), false);
  assert.throws(() => recoverySender({...env, AT_USERNAME: "sandbox"}, number), /Phone recovery/);
  assert.equal(send.mock.callCount(), 5);
});

test("Gmail sends one reset link to one mailbox and never handles phone numbers", async () => {
  const env = { DATABASE_URL: "", MEDIA: {} as C["env"]["MEDIA"],
    GMAIL_USER: "sender@gmail.com", GMAIL_APP_PASSWORD: "aaaa bbbb cccc dddd" };
  const calls: string[][] = [];
  const smtp = async (...args: string[]) => { calls.push(args); };
  const link = "https://example.org/reset#example";
  await recoverySender(env, "buyer@example.org", smtp)(link);
  await recoverySender(env, "other,buyer@example.org", smtp)(link);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].slice(0,3), [env.GMAIL_USER, "aaaabbbbccccdddd", "buyer@example.org"]);
  assert.ok(calls[0][4].includes(link));
  assert.throws(() => recoverySender(env, "256700000000"), /Phone recovery/);
});

test("recovery sends one private email only to an eligible account", async (t) => {
  const { pg, bindings } = await local(".work/recovery-test");
  t.after(() => pg.close());
  const env = { ...bindings, LOCAL: undefined, RESEND_API_KEY: "test", RECOVERY_FROM: "reset@example.org" };
  const login = "buyer@example.org";
  const url = new URL("https://example.org/api/forgot");
  const jobs: Promise<void>[] = [];
  const request = (value: string) => action({
    url, q: bindings.LOCAL,
    c: {
      env, req: { formData: async () => new URLSearchParams({ login: value }) },
      executionCtx: { waitUntil: (job: Promise<void>) => jobs.push(job) },
    } as unknown as C,
  }, "forgot");
  const send = t.mock.method(globalThis, "fetch", async () => new Response("{}"));
  await pg.query("insert into users(login,hash,name,kind) values($1,'disabled','Test','Individual')",[login]);
  assert.equal(await request("unknown@example.org"), "/forgot?sent=1");
  assert.equal(jobs.length, 0);
  assert.equal(await request(login), "/forgot?sent=1");
  assert.equal(await request(login), "/forgot?sent=1");
  await Promise.all(jobs);
  assert.equal(send.mock.callCount(), 1);
  const [endpoint, init] = send.mock.calls[0].arguments as unknown as [string, RequestInit];
  assert.equal(endpoint, "https://api.resend.com/emails");
  assert.equal(init.redirect, "error");
  const body = JSON.parse(String(init.body));
  assert.deepEqual(body.to, [login]);
  const token = body.text.match(/https:\/\/example\.org\/reset#(\S+)/)?.[1];
  assert.ok(token);
  assert.equal((await pg.query("select owner from tokens where key=$1 and purpose='reset' and expires>now()", [await digest(token)])).rows.length, 1);
  assert.equal((await pg.query("select * from notices")).rows.length, 1);
  const failed = "failed@example.org";
  await pg.query("insert into users(login,hash,name,kind) values($1,'disabled','Test','Individual')",[failed]);
  send.mock.mockImplementationOnce(async () => new Response(null, { status: 503 }));
  assert.equal(await request(failed), "/forgot?sent=1");
  await Promise.all(jobs);
  assert.equal((await pg.query("select * from tokens")).rows.length, 1);
  assert.equal((await pg.query("select * from notices")).rows.length, 1);
  await request(failed);
  await Promise.all(jobs);
  assert.equal((await pg.query("select * from notices")).rows.length, 2);
  assert.throws(() => recoverySender(env, "256700000000"), /Phone recovery/);
  assert.throws(() => recoverySender({...env, RESEND_API_KEY: undefined}, login), /Email recovery/);
});
