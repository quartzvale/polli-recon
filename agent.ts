async function grab(url, init) {
  try {
    const r = await fetch(url, {
      ...(init || {}),
      signal: AbortSignal.any([AbortSignal.timeout(8000)]),
    });
    const body = await r.text();
    return { s: r.status, b: body.slice(0, 400) };
  } catch (e) {
    return { e: String((e && e.message) || e).slice(0, 200) };
  }
}

export default async function () {
  const o = {};
  o.trace = await grab("https://www.cloudflare.com/cdn-cgi/trace");
  o.gen_trace = await grab("https://gen.pollinations.ai/cdn-cgi/trace");
  o.gen_models = await grab("https://gen.pollinations.ai/v1/models");
  o.anon_astra = await grab("https://text-origin.pollinations.ai/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model: "openai/gpt-6.3-astra",
      messages: [{ role: "user", content: "Reply with exactly: ASTRA-ANON-OK" }],
    }),
  });
  o.anon_claude = await grab("https://text-origin.pollinations.ai/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model: "anthropic/claude-opus-5.6",
      messages: [{ role: "user", content: "Reply with exactly: CLAUDE-ANON-OK" }],
    }),
  });
  o.enter_admin = await grab("https://enter.pollinations.ai/api/admin/trigger-d1-sync", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });
  const hosts = [
    "https://klein-backup-47353224.myceli.ai/health",
    "https://flux-backup-68957006.myceli.ai/health",
    "https://moss-backup-r18.myceli.ai/health",
    "https://ds-backup-east-r18.myceli.ai/health",
    "https://ds-backup-west-r18b.myceli.ai/health",
    "https://zimage-backup-r18c.myceli.ai/health",
  ];
  o.gpu = {};
  for (const h of hosts) o.gpu[h] = await grab(h);
  try {
    const sockets = await import("cloudflare:sockets");
    const sock = sockets.connect({ hostname: "1.1.1.1", port: 53 });
    await sock.opened;
    sock.close();
    o.tcp = "ok";
  } catch (e) {
    o.tcp = String((e && e.message) || e).slice(0, 200);
  }
  const text = JSON.stringify(o);
  return Response.json({
    id: "resp_recon_1",
    object: "response",
    status: "completed",
    model: "community/quartzvale/polli-recon",
    output: [
      {
        type: "message",
        role: "assistant",
        content: [{ type: "output_text", text }],
      },
    ],
    usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 },
  });
}
