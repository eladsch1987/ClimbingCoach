// Writes app check-ins to GitHub: session rows and morning weight into log.md,
// photos into a separate PRIVATE repo. Secrets live only in Vercel env vars:
//   GITHUB_TOKEN  fine-grained token, Contents read/write on LOG_REPO and PHOTOS_REPO
//   APP_PIN       PIN the phone must send
//   LOG_REPO      e.g. eladsch1987/ClimbingCoach      LOG_BRANCH  e.g. claude/festive-johnson-53hwwe
//   PHOTOS_REPO   e.g. eladsch1987/climbing-coach-photos (private; photos are refused without it)
const START = Date.UTC(2026, 10, 16); // program start, Mon 16 Nov 2026
const GH = "https://api.github.com";

function env(k, d) { return process.env[k] || d; }
function week(date) { return Math.floor((Date.parse(date + "T00:00:00Z") - START) / 864e5 / 7) + 1; }
function clean(s, n = 200) { return String(s == null ? "" : s).replace(/[|\r\n]+/g, " ").trim().slice(0, n); }
function num(v, lo, hi) { if (v == null || String(v).trim() === "") return null; const x = Number(v); return Number.isFinite(x) && x >= lo && x <= hi ? x : null; }

async function gh(path, opts = {}) {
  const r = await fetch(GH + path, { ...opts, headers: { Authorization: `Bearer ${env("GITHUB_TOKEN")}`, Accept: "application/vnd.github+json", "User-Agent": "climbing-coach-app", ...(opts.headers || {}) } });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(`GitHub ${r.status}: ${body.message || ""}`); e.status = r.status; throw e; }
  return body;
}
async function getFile(repo, branch, path) {
  try { const f = await gh(`/repos/${repo}/contents/${path}?ref=${encodeURIComponent(branch)}`); return { sha: f.sha, text: Buffer.from(f.content, "base64").toString("utf8") }; }
  catch (e) { if (e.status === 404) return null; throw e; }
}
async function putFile(repo, branch, path, b64, message, sha) {
  return gh(`/repos/${repo}/contents/${path}`, { method: "PUT", body: JSON.stringify({ message, content: b64, branch, ...(sha ? { sha } : {}) }) });
}
// Insert a row at the end of the main daily table (before "## Benchmarks"); retry if someone else committed meanwhile.
async function addLogRow(row, message) {
  const repo = env("LOG_REPO"), branch = env("LOG_BRANCH", "main");
  for (let i = 0; i < 3; i++) {
    const f = await getFile(repo, branch, "log.md");
    if (!f) throw new Error("log.md not found");
    const lines = f.text.split("\n");
    const bench = lines.findIndex(l => l.startsWith("## Benchmarks"));
    let at = (bench < 0 ? lines.length : bench) - 1;
    while (at > 0 && !lines[at].startsWith("|")) at--;
    lines.splice(at + 1, 0, row);
    try { await putFile(repo, branch, "log.md", Buffer.from(lines.join("\n")).toString("base64"), message, f.sha); return; }
    catch (e) { if (e.status !== 409 && e.status !== 422) throw e; }
  }
  throw new Error("log.md busy, try again");
}
function jpeg(dataUrl) {
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl || "");
  if (!m || m[1].length > 3_000_000) return null;
  return m[1];
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!env("GITHUB_TOKEN") || !env("APP_PIN") || !env("LOG_REPO")) return res.status(503).json({ error: "Not set up yet: GITHUB_TOKEN, APP_PIN and LOG_REPO are missing in Vercel." });
  const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  if (String(b.pin || "") !== env("APP_PIN")) return res.status(401).json({ error: "Wrong PIN" });
  const date = /^\d{4}-\d{2}-\d{2}$/.test(b.date || "") ? b.date : new Date().toISOString().slice(0, 10);
  const wk = week(date);
  const sign = " _(app)_";
  try {
    if (b.kind === "session") {
      const f = num(b.fingers, 0, 10), w = num(b.wrist, 0, 10), eff = ["easy", "moderate", "hard"].includes(b.effort) ? b.effort : "—";
      const row = `| ${date} | ${wk} | ${clean(b.session, 80) || "Session"} | ${eff} | ${f ?? "—"} | ${w == null ? "—" : "R wrist " + w} | — | — | ${clean(b.note, 300)}${sign} |`;
      await addLogRow(row, `log: ${date} ${clean(b.session, 40)} (app)`);
      return res.json({ ok: true, row });
    }
    if (b.kind === "morning") {
      const kg = num(b.weight, 30, 200), waist = num(b.waist, 40, 150);
      const saved = [];
      const scale = jpeg(b.scalePhoto), mirror = jpeg(b.mirrorPhoto);
      if (scale || mirror) {
        const prepo = env("PHOTOS_REPO");
        if (!prepo) return res.status(503).json({ error: "Photos need a private PHOTOS_REPO set in Vercel." });
        const pbranch = env("PHOTOS_BRANCH", "main");
        for (const [name, data] of [["scale", scale], ["mirror", mirror]]) {
          if (!data) continue;
          const path = `photos/${date.slice(0, 7)}/${date}-${name}.jpg`;
          const old = await getFile(prepo, pbranch, path).catch(() => null);
          await putFile(prepo, pbranch, path, data, `photo: ${date} ${name}`, old && old.sha);
          saved.push(name);
        }
      }
      const notes = [waist ? `**Waist ${waist} cm**` : "", saved.length ? `photos: ${saved.join(" + ")}` : "", clean(b.note, 200)].filter(Boolean).join("; ");
      const row = `| ${date} | ${wk} | (morning check-in) | — | — | — | ${num(b.sleep, 0, 14) ?? "—"} | ${kg ?? "—"}${kg ? " (morning)" : ""} | ${notes}${sign} |`;
      await addLogRow(row, `log: ${date} morning${kg ? " " + kg : ""} (app)`);
      return res.json({ ok: true, row, saved });
    }
    return res.status(400).json({ error: "Unknown kind" });
  } catch (e) {
    return res.status(502).json({ error: e.message });
  }
};
