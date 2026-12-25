const $ = (id) => document.getElementById(id);
const make = (tag, props = {}, ...children) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children.filter((c) => c != null));
  return el;
};
const when = (iso) => new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const REPO = "Rekko-Screen/website";
let state;
let busy = false;

async function call(name, body) {
  const r = await fetch(`/admin/api/${name}`, body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({ error: "The server did not answer properly. Try again in a minute." }));
  if (r.status === 401 && name !== "sign-in") show(null);
  return { ok: r.ok, data };
}
function say(text, ok = true) {
  $("message").textContent = text;
  $("message").className = ok ? "" : "bad";
}
function site(el, title, host, b, empty) {
  el.replaceChildren(
    make("h2", {}, `${title}: `, make("a", { href: `https://${host}`, target: "_blank", rel: "noopener", textContent: host })),
    ...(b
      ? [
          make("p", { className: "what", textContent: b.message }),
          make("p", {}, `Build ${b.id}, by ${b.author}, here since ${when(b.since)}`),
          make("p", {}, make("a", { href: `https://github.com/${REPO}/commit/${b.commit}`, target: "_blank", rel: "noopener", textContent: "See the change on GitHub" })),
        ]
      : [make("p", { textContent: empty })]),
  );
}
function show(s) {
  state = s;
  $("sign-in").hidden = !!s;
  $("app").hidden = !s;
  if (!s) return $("password").focus();
  site($("preview"), "Preview", s.hosts.preview, s.preview, "No build has arrived yet.");
  site($("live"), "Live", s.hosts.live, s.live, "Nothing has been published yet.");
  $("publish-text").textContent = !s.preview ? "Waiting for the first build." : s.upToDate ? "The live site shows the same build as the preview." : "The preview has a build that is not live yet.";
  $("publish").disabled = busy || !s.preview || s.upToDate;
  $("auto").checked = s.autoPublish;
  $("log").replaceChildren(...(s.log.length ? s.log.slice(0, 15).map((x) => make("li", {}, make("span", { className: `dot ${x.ok ? "good" : "bad"}` }), make("div", { textContent: x.text }), make("time", { dateTime: x.at, textContent: when(x.at) }))) : [make("li", { textContent: "Nothing yet." })]));
}
async function act(name, body = {}) {
  if (busy) return;
  busy = true;
  const buttons = document.querySelectorAll("#app main button, #auto");
  for (const b of buttons) b.disabled = true;
  say("Working…");
  try {
    const { ok, data } = await call(name, body);
    say(ok ? data.message : data.error, ok);
    if (data.hosts) state = data;
  } catch {
    say("The server could not be reached. Check your connection and try again.", false);
  }
  busy = false;
  for (const b of buttons) b.disabled = false;
  if (state) { show(state); void loadChecks(); }
}
async function loadChecks() {
  const { ok, data } = await call("checks").catch(() => ({ ok: false }));
  if (!ok) return void $("checks").replaceChildren(make("li", { textContent: "The checks could not run." }));
  $("checks").replaceChildren(...data.map((c) => make("li", {}, make("span", { className: `dot ${c.ok ? "good" : "bad"}` }), make("div", {}, make("b", { textContent: c.name }), make("p", { textContent: c.text })))));
}
/* Asked from this browser, so the server's share of GitHub requests stays free. */
async function loadRuns() {
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/deploy.yml/runs?branch=main&per_page=5`);
    if (!r.ok) throw new Error();
    const { workflow_runs: runs } = await r.json();
    const words = { success: ["good", "Built"], failure: ["bad", "Failed"], cancelled: ["", "Cancelled"] };
    $("runs").replaceChildren(...(runs.length ? runs.map((x) => {
      const [dot, text] = words[x.conclusion] ?? ["", x.status === "completed" ? "Stopped" : "In progress"];
      return make("li", {}, make("span", { className: `dot ${dot}` }), make("div", {}, make("a", { href: x.html_url, target: "_blank", rel: "noopener", textContent: x.display_title }), make("p", { textContent: text })), make("time", { dateTime: x.created_at, textContent: when(x.created_at) }));
    }) : [make("li", { textContent: "No build yet." })]));
  } catch {
    $("runs").replaceChildren(make("li", {}, make("a", { href: `https://github.com/${REPO}/actions`, target: "_blank", rel: "noopener", textContent: "See the builds on GitHub" })));
  }
}
function open(s) {
  show(s);
  void loadChecks();
  void loadRuns();
}

$("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("sign-in-error").textContent = "";
  const { ok, data } = await call("sign-in", { password: $("password").value }).catch(() => ({ ok: false, data: { error: "The server could not be reached." } }));
  if (!ok) return void ($("sign-in-error").textContent = data.error);
  $("password").value = "";
  open(data);
});
$("sign-out").addEventListener("click", async () => { await call("sign-out", {}); show(null); });
$("publish").addEventListener("click", () => {
  if (confirm(`Publish "${state.preview.message}" to ${state.hosts.live}?`)) void act("publish", { id: state.preview.id });
});
$("auto").addEventListener("change", (e) => void act("auto", { on: e.target.checked }));
for (const b of document.querySelectorAll("[data-do]")) b.addEventListener("click", () => void act(b.dataset.do));

setInterval(async () => {
  if (!state || busy || document.hidden) return;
  const { ok, data } = await call("state").catch(() => ({ ok: false }));
  if (ok && !busy) show(data);
}, 15_000);
const first = await call("state").catch(() => ({ ok: false }));
first.ok ? open(first.data) : show(null);
