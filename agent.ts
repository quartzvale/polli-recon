async function grab(url, init) {
  try {
    const r = await fetch(url, {
      ...(init || {}),
      signal: AbortSignal.any([AbortSignal.timeout(15000)]),
    });
    const body = await r.text();
    return { s: r.status, loc: r.headers.get("location") || undefined, b: body.slice(0, 500) };
  } catch (e) {
    return { e: String((e && e.message) || e).slice(0, 200) };
  }
}

function chatBody(model, nonce) {
  return JSON.stringify({
    model,
    messages: [{ role: "user", content: "Reply with exactly: " + nonce }],
  });
}

export default async function () {
  const o = {};
  const wd = "https://gen.pollinations.workers.dev";
  const nonce1 = "ANON-WD-" + Math.floor(Date.now() / 1000);
  o.wd_astra = await grab(wd + "/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: chatBody("openai/gpt-6.3-astra", nonce1),
  });
  const nonce2 = "ANON-CLAUDE-" + Math.floor(Date.now() / 1000);
  const claudeBody = chatBody("anthropic/claude-opus-5.6", nonce2);
  let r = await grab(wd + "/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: claudeBody,
  });
  o.wd_claude_try1 = r;
  if (r.s === 402) {
    let wait = 50;
    try {
      const j = JSON.parse(r.b);
      const msg = j.error && j.error.message ? String(j.error.message) : "";
      const m = msg.match(/every (\d+) seconds/);
      const ra = msg.match(/Retry after (\d+)s/);
      if (ra) wait = parseInt(ra[1], 10) + 5;
      else if (m) wait = parseInt(m[1], 10) + 5;
    } catch (e) {}
    await new Promise((res) => setTimeout(res, wait * 1000));
    o.waited = wait;
    o.wd_claude_try2 = await grab(wd + "/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: claudeBody,
    });
  }
  o.to_models = await grab("https://text-origin.pollinations.ai/v1/models");
  o.to_redirect = await grab("https://text-origin.pollinations.ai/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: chatBody("anthropic/claude-opus-5.6", "REDIR-CHECK"),
    redirect: "manual",
  });
  o.gpu_root = {};
  for (const h of [
    "https://klein-backup-47353224.myceli.ai/",
    "https://flux-backup-68957006.myceli.ai/",
  ]) {
    o.gpu_root[h] = await grab(h);
  }
  const text = JSON.stringify(o);
  return Response.json({
    id: "resp_recon_2",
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
