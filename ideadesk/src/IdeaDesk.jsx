import React, { useState, useEffect, useRef } from "react";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from "recharts";
import { storage } from "./storage";

/* ------------------------------------------------------------------ */
/*  Idea Desk — daily startup-idea feed + dossier browser              */
/*  Serves a fresh batch of ideas; tap one to build the full dossier.  */
/* ------------------------------------------------------------------ */

const DEFAULT_PROFILE =
  "Technical solo founder in San Diego. Ships fast with React, Python, Supabase. Bootstrapped, no outside capital. Strong at building, historically weak at distribution. Interests: no-code founder tools, solo service providers, BJJ, faith/church communities, natural health, quantitative finance.";

const IDEAS_KEY = "ideadesk-ideas-v1";
const PROFILE_KEY = "ideadesk-profile-v1";
const FEED_KEY = "ideadesk-feed-v1";

const css = `
@import url('https://fonts.googleapis.com/css2?family=Archivo:wght@500;700;800&family=IBM+Plex+Mono:wght@400;500;600&display=swap');

.idk-root {
  --bg: #EDF0F2;
  --surface: #FFFFFF;
  --ink: #131C26;
  --muted: #5C6B7A;
  --line: #D4DAE0;
  --accent: #1F4FD8;
  --good: #0B8A4D;
  --mid: #C77B12;
  --bad: #C2362B;
  background: var(--bg);
  color: var(--ink);
  min-height: 100vh;
  font-family: 'Archivo', system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
}
.idk-root * { box-sizing: border-box; }
.idk-root button { font-family: inherit; cursor: pointer; }
.idk-root :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.mono { font-family: 'IBM Plex Mono', monospace; }
.eyebrow {
  font-family: 'IBM Plex Mono', monospace;
  font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase;
  color: var(--muted); font-weight: 600;
}
.fadein { animation: idkFade .35s ease both; }
@media (prefers-reduced-motion: reduce) { .fadein { animation: none; } }
@keyframes idkFade { from { opacity: 0; transform: translateY(4px);} to { opacity: 1; transform: none;} }
.pulse { animation: idkPulse 1.2s ease-in-out infinite; }
@keyframes idkPulse { 0%,100% { opacity: 1;} 50% { opacity: .45;} }
`;

/* ---------- helpers ---------- */

const num = (v) => (typeof v === "number" && isFinite(v) ? v : 0);

function composite(idea) {
  const sc = idea?.scorecard || {};
  const vals = ["opportunity", "problem", "feasibility", "whyNow"]
    .map((k) => num(sc[k]?.s));
  const avg = vals.reduce((a, b) => a + b, 0) / (vals.length || 1);
  return Math.round(avg * 10) / 10;
}

function scoreColor(s, invert) {
  const v = invert ? 11 - s : s;
  if (v >= 7) return "var(--good)";
  if (v >= 4) return "var(--mid)";
  return "var(--bad)";
}

async function loadKey(key, fallback) {
  try {
    const r = await storage.get(key);
    return r ? JSON.parse(r.value) : fallback;
  } catch {
    return fallback;
  }
}

function extractJSON(text, opener, closer) {
  const clean = text.replace(/```json|```/g, "").trim();
  const start = clean.indexOf(opener);
  const end = clean.lastIndexOf(closer);
  if (start === -1 || end === -1) throw new Error("No JSON in response");
  return JSON.parse(clean.slice(start, end + 1));
}

async function callClaude(prompt, maxTokens = 1500) {
  const response = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, maxTokens }),
  });
  if (!response.ok) {
    let msg = "AI request failed";
    try {
      const err = await response.json();
      if (err?.error) msg = err.error;
    } catch {
      /* ignore */
    }
    throw new Error(msg);
  }
  const data = await response.json();
  return (data.content || [])
    .map((b) => (b.type === "text" ? b.text : ""))
    .join("\n");
}

/* ---------- Claude calls ---------- */

async function generateFeedBatch({ profile, theme, avoidTitles }) {
  const prompt = `You are a startup scout serving a daily idea feed to one founder.

FOUNDER PROFILE: ${profile}
${theme ? `THEME FOCUS: ${theme}` : ""}
ALREADY SHOWN (do not repeat or closely resemble): ${avoidTitles.slice(0, 40).join("; ") || "none"}

Generate 5 SPECIFIC, non-obvious, bootstrappable startup ideas. Mix themes: some matched to the founder's interests, some outside them for serendipity. No generic ideas (no "AI chatbot for X", no "marketplace for Y" unless sharply specific).

Respond ONLY with a valid JSON array, no markdown fences, no preamble:
[{"title":str (punchy, max 8 words),"hook":str (1 sentence: the pain + the wedge),"category":str (2-3 words),"score":1-10 (overall promise)}]`;
  const text = await callClaude(prompt, 1500);
  const arr = extractJSON(text, "[", "]");
  if (!Array.isArray(arr) || !arr.length) throw new Error("Bad feed");
  return arr.map((t, i) => ({ ...t, id: Date.now() + i }));
}

async function generateDossier({ profile, seed }) {
  const prompt = `You are a startup analyst producing a research dossier.

FOUNDER PROFILE (use for "rightForMe" scoring): ${profile}

TASK: Produce a full dossier for this idea: "${seed}". Keep its framing but sharpen it.

Respond ONLY with valid JSON, no markdown fences, no preamble. Be TERSE: every text field max 2 short sentences. Schema:
{"title":str,"description":str,"whyIdea":str,
"seoTrend":[12 items {"m":"Jul","v":0-100}] — your ESTIMATE of monthly search interest for the core keyword over the last 12 months ending Jun 2026,
"scorecard":{"opportunity":{"s":1-10,"n":str},"problem":{"s":1-10,"n":str},"feasibility":{"s":1-10,"n":str},"whyNow":{"s":1-10,"n":str}},
"businessFit":{"revenuePotential":{"s":1-10,"n":str},"executionDifficulty":{"s":1-10,"n":str,"_note":"10 = hardest"},"goToMarket":{"s":1-10,"n":str},"rightForMe":{"s":1-10,"n":str}},
"type":{"market":str,"target":str,"mainCompetition":str,"trendAnalysis":str},
"offer":{"leadMagnet":str,"frontEnd":str,"core":str,"backEnd":str},
"valueLadder":str,"whyItWorks":str,
"communitySignals":{"socialMedia":{"s":1-10,"n":str},"facebook":{"s":1-10,"n":str},"reddit":{"s":1-10,"n":str}},
"proofSignals":str,"marketGap":str,
"executionPlan":[5 short steps]}`;
  const text = await callClaude(prompt, 3000);
  const parsed = extractJSON(text, "{", "}");
  if (!parsed.title) throw new Error("Malformed dossier");
  return parsed;
}

/* ---------- small components ---------- */

function ScoreBar({ label, item, invert }) {
  const s = num(item?.s);
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <span style={{ fontSize: 13, fontWeight: 700 }}>{label}</span>
        <span className="mono" style={{ fontSize: 13, fontWeight: 600, color: scoreColor(s, invert) }}>
          {s}/10
        </span>
      </div>
      <div style={{ height: 6, background: "var(--line)", borderRadius: 3, marginTop: 5 }}>
        <div style={{
          height: "100%", width: `${s * 10}%`, borderRadius: 3,
          background: scoreColor(s, invert), transition: "width .3s ease",
        }} />
      </div>
      {item?.n && <p style={{ fontSize: 12.5, color: "var(--muted)", margin: "6px 0 0", lineHeight: 1.45 }}>{item.n}</p>}
    </div>
  );
}

function Section({ kicker, title, children }) {
  return (
    <section style={{
      background: "var(--surface)", border: "1px solid var(--line)",
      borderRadius: 10, padding: "16px 16px 14px", marginBottom: 12,
    }}>
      <div className="eyebrow" style={{ marginBottom: 2 }}>{kicker}</div>
      <h3 style={{ margin: "0 0 10px", fontSize: 16, fontWeight: 800, letterSpacing: "-0.01em" }}>{title}</h3>
      {children}
    </section>
  );
}

function KV({ k, v }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div className="eyebrow" style={{ color: "var(--accent)" }}>{k}</div>
      <p style={{ margin: "3px 0 0", fontSize: 13.5, lineHeight: 1.5 }}>{v || "—"}</p>
    </div>
  );
}

/* ---------- detail view ---------- */

function DetailView({ idea, index, onBack, onToggleStar }) {
  const comp = composite(idea);
  return (
    <div className="fadein" style={{ position: "relative", paddingLeft: 26 }}>
      <div style={{
        position: "absolute", left: 0, top: 0, bottom: 0, width: 18,
        borderRight: "1px solid var(--line)", display: "flex",
        alignItems: "flex-start", justifyContent: "center", paddingTop: 8,
      }}>
        <span className="mono" style={{
          writingMode: "vertical-rl", fontSize: 9.5, letterSpacing: "0.18em",
          color: "var(--muted)", textTransform: "uppercase", whiteSpace: "nowrap",
        }}>
          Dossier Nº{String(index + 1).padStart(3, "0")} · Score {comp.toFixed(1)}
        </span>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <button onClick={onBack} style={btnGhost}>← Feed</button>
        <button onClick={onToggleStar} style={btnGhost}>
          {idea.starred ? "★ Starred" : "☆ Star"}
        </button>
      </div>

      <h2 style={{ margin: "0 0 6px", fontSize: 24, fontWeight: 800, lineHeight: 1.15, letterSpacing: "-0.02em" }}>
        {idea.title}
      </h2>
      <p style={{ margin: "0 0 6px", fontSize: 14.5, lineHeight: 1.55 }}>{idea.description}</p>
      <p style={{ margin: "0 0 16px", fontSize: 13, color: "var(--muted)", lineHeight: 1.5 }}>
        <span className="mono" style={{ color: "var(--accent)", fontSize: 11 }}>WHY THIS IDEA — </span>
        {idea.whyIdea}
      </p>

      {Array.isArray(idea.seoTrend) && idea.seoTrend.length > 0 && (
        <Section kicker="Demand" title="Search interest">
          <div style={{ height: 140 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={idea.seoTrend} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                <defs>
                  <linearGradient id="seoFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1F4FD8" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#1F4FD8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="m" tick={{ fontSize: 10, fontFamily: "IBM Plex Mono" }} tickLine={false} axisLine={{ stroke: "#D4DAE0" }} />
                <YAxis tick={{ fontSize: 10, fontFamily: "IBM Plex Mono" }} tickLine={false} axisLine={false} domain={[0, 100]} />
                <Tooltip contentStyle={{ fontSize: 12, fontFamily: "IBM Plex Mono" }} />
                <Area type="monotone" dataKey="v" stroke="#1F4FD8" strokeWidth={2} fill="url(#seoFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p style={{ fontSize: 11, color: "var(--muted)", margin: "6px 0 0" }}>
            AI-estimated trend shape — directional only, not real keyword data.
          </p>
        </Section>
      )}

      <Section kicker="Scorecard" title="Core scores">
        <ScoreBar label="Opportunity" item={idea.scorecard?.opportunity} />
        <ScoreBar label="Problem" item={idea.scorecard?.problem} />
        <ScoreBar label="Feasibility" item={idea.scorecard?.feasibility} />
        <ScoreBar label="Why now" item={idea.scorecard?.whyNow} />
      </Section>

      <Section kicker="Business fit" title="Fit analysis">
        <ScoreBar label="Revenue potential" item={idea.businessFit?.revenuePotential} />
        <ScoreBar label="Execution difficulty" item={idea.businessFit?.executionDifficulty} invert />
        <ScoreBar label="Go to market" item={idea.businessFit?.goToMarket} />
        <ScoreBar label="Right for me?" item={idea.businessFit?.rightForMe} />
      </Section>

      <Section kicker="Type" title="Market shape">
        <KV k="Market" v={idea.type?.market} />
        <KV k="Target" v={idea.type?.target} />
        <KV k="Main competition" v={idea.type?.mainCompetition} />
        <KV k="Trend analysis" v={idea.type?.trendAnalysis} />
      </Section>

      <Section kicker="Offer" title="Value ladder">
        <KV k="Lead magnet" v={idea.offer?.leadMagnet} />
        <KV k="Front end" v={idea.offer?.frontEnd} />
        <KV k="Core" v={idea.offer?.core} />
        <KV k="Back end" v={idea.offer?.backEnd} />
        {idea.valueLadder && (
          <p style={{ fontSize: 13, color: "var(--muted)", margin: "4px 0 0", lineHeight: 1.5, borderTop: "1px solid var(--line)", paddingTop: 10 }}>
            {idea.valueLadder}
          </p>
        )}
      </Section>

      <Section kicker="Thesis" title="Why it would work">
        <p style={{ fontSize: 13.5, margin: 0, lineHeight: 1.55 }}>{idea.whyItWorks}</p>
      </Section>

      <Section kicker="Signals" title="Community signals">
        <ScoreBar label="Social media" item={idea.communitySignals?.socialMedia} />
        <ScoreBar label="Facebook" item={idea.communitySignals?.facebook} />
        <ScoreBar label="Reddit" item={idea.communitySignals?.reddit} />
        <KV k="Proof & signals" v={idea.proofSignals} />
      </Section>

      <Section kicker="Gap" title="Understanding the market gap">
        <p style={{ fontSize: 13.5, margin: 0, lineHeight: 1.55 }}>{idea.marketGap}</p>
      </Section>

      <Section kicker="Plan" title="Execution plan">
        <ol style={{ margin: 0, padding: "0 0 0 20px" }}>
          {(idea.executionPlan || []).map((step, i) => (
            <li key={i} style={{ fontSize: 13.5, lineHeight: 1.55, marginBottom: 6 }}>{step}</li>
          ))}
        </ol>
      </Section>
    </div>
  );
}

/* ---------- shared button styles ---------- */

const btnGhost = {
  background: "transparent", border: "1px solid var(--line)", color: "var(--ink)",
  borderRadius: 8, padding: "7px 12px", fontSize: 13, fontWeight: 600,
};
const btnPrimary = {
  background: "var(--accent)", border: "1px solid var(--accent)", color: "#fff",
  borderRadius: 8, padding: "10px 16px", fontSize: 14, fontWeight: 700,
};

/* ---------- main app ---------- */

export default function IdeaDesk() {
  const [ideas, setIdeas] = useState([]);
  const [feed, setFeed] = useState([]);
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState("home");
  const [selected, setSelected] = useState(null);
  const [theme, setTheme] = useState("");
  const [feedBusy, setFeedBusy] = useState(false);
  const [buildingId, setBuildingId] = useState(null);
  const [error, setError] = useState(null);
  const [sortBy, setSortBy] = useState("newest");
  const [showProfile, setShowProfile] = useState(false);
  const [showAnalyze, setShowAnalyze] = useState(false);
  const [ownIdea, setOwnIdea] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(null);
  const autoRan = useRef(false);

  useEffect(() => {
    (async () => {
      const [savedIdeas, savedProfile, savedFeed] = await Promise.all([
        loadKey(IDEAS_KEY, []),
        loadKey(PROFILE_KEY, DEFAULT_PROFILE),
        loadKey(FEED_KEY, []),
      ]);
      setIdeas(savedIdeas);
      setProfile(savedProfile);
      setFeed(savedFeed);
      setLoaded(true);
    })();
  }, []);

  // First open with an empty feed: serve today's batch automatically.
  useEffect(() => {
    if (loaded && feed.length === 0 && !autoRan.current) {
      autoRan.current = true;
      refreshFeed();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  async function persistIdeas(next) {
    setIdeas(next);
    try { await storage.set(IDEAS_KEY, JSON.stringify(next)); }
    catch (e) { console.error("Save failed", e); }
  }
  async function persistFeed(next) {
    setFeed(next);
    try { await storage.set(FEED_KEY, JSON.stringify(next)); }
    catch (e) { console.error("Save failed", e); }
  }
  async function persistProfile(p) {
    setProfile(p);
    try { await storage.set(PROFILE_KEY, JSON.stringify(p)); }
    catch (e) { console.error("Save failed", e); }
  }

  async function refreshFeed() {
    setFeedBusy(true); setError(null);
    try {
      const avoid = [
        ...ideas.map((i) => i.title),
        ...feed.map((t) => t.title),
      ].filter(Boolean);
      const batch = await generateFeedBatch({ profile, theme: theme.trim(), avoidTitles: avoid });
      await persistFeed(batch);
    } catch (e) {
      console.error(e);
      setError("Couldn't load a fresh batch — try again.");
    } finally {
      setFeedBusy(false);
    }
  }

  async function buildDossier(teaser) {
    setBuildingId(teaser.id); setError(null);
    try {
      const dossier = await generateDossier({
        profile,
        seed: `${teaser.title} — ${teaser.hook}`,
      });
      const entry = { ...dossier, id: Date.now(), createdAt: new Date().toISOString(), starred: false };
      await persistIdeas([entry, ...ideas]);
      await persistFeed(feed.filter((t) => t.id !== teaser.id));
      setSelected(entry.id);
      setView("detail");
    } catch (e) {
      console.error(e);
      setError("Dossier build failed — try again.");
    } finally {
      setBuildingId(null);
    }
  }

  async function analyzeOwn() {
    if (!ownIdea.trim()) return;
    setBuildingId("own"); setError(null);
    try {
      const dossier = await generateDossier({ profile, seed: ownIdea.trim() });
      const entry = { ...dossier, id: Date.now(), createdAt: new Date().toISOString(), starred: false };
      await persistIdeas([entry, ...ideas]);
      setOwnIdea(""); setShowAnalyze(false);
      setSelected(entry.id);
      setView("detail");
    } catch (e) {
      console.error(e);
      setError("Dossier build failed — try again.");
    } finally {
      setBuildingId(null);
    }
  }

  async function toggleStar(id) {
    await persistIdeas(ideas.map((i) => (i.id === id ? { ...i, starred: !i.starred } : i)));
  }
  async function deleteIdea(id) {
    await persistIdeas(ideas.filter((i) => i.id !== id));
    setConfirmDelete(null);
  }
  async function dismissTeaser(id) {
    await persistFeed(feed.filter((t) => t.id !== id));
  }

  const sorted = [...ideas].sort((a, b) => {
    if (sortBy === "score") return composite(b) - composite(a);
    if (sortBy === "starred") return (b.starred ? 1 : 0) - (a.starred ? 1 : 0) || b.id - a.id;
    return b.id - a.id;
  });

  const current = ideas.find((i) => i.id === selected);
  const currentIndex = ideas.findIndex((i) => i.id === selected);
  const [todayPick, ...moreIdeas] = feed;

  return (
    <div className="idk-root">
      <style>{css}</style>
      <div style={{ maxWidth: 640, margin: "0 auto", padding: "20px 16px 60px" }}>

        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 18 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, letterSpacing: "-0.02em" }}>
              Idea Desk
            </h1>
            <div className="eyebrow">Daily idea feed · {ideas.length} dossiers on file</div>
          </div>
          <button onClick={() => setShowProfile(!showProfile)} style={btnGhost}>Profile</button>
        </header>

        {showProfile && (
          <div className="fadein" style={{ background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 10, padding: 14, marginBottom: 14 }}>
            <div className="eyebrow" style={{ marginBottom: 6 }}>Founder profile — shapes the feed and "Right for me?" scoring</div>
            <textarea
              value={profile}
              onChange={(e) => persistProfile(e.target.value)}
              rows={5}
              style={{ width: "100%", border: "1px solid var(--line)", borderRadius: 8, padding: 10, fontSize: 13, fontFamily: "inherit", lineHeight: 1.5, resize: "vertical" }}
            />
          </div>
        )}

        {view === "detail" && current ? (
          <DetailView
            idea={current}
            index={currentIndex}
            onBack={() => setView("home")}
            onToggleStar={() => toggleStar(current.id)}
          />
        ) : (
          <div className="fadein">

            {/* feed controls */}
            <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
              <input
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                placeholder="Steer the feed (optional) — e.g. BJJ, church tools"
                style={{ flex: 1, border: "1px solid var(--line)", borderRadius: 8, padding: "9px 10px", fontSize: 13, fontFamily: "inherit", background: "var(--surface)" }}
              />
              <button onClick={refreshFeed} disabled={feedBusy} style={{ ...btnPrimary, opacity: feedBusy ? 0.55 : 1, whiteSpace: "nowrap" }}>
                {feedBusy ? "Scouting…" : "New batch"}
              </button>
            </div>
            {error && <p style={{ fontSize: 12.5, color: "var(--bad)", margin: "0 0 10px" }}>{error}</p>}

            {/* today's pick */}
            {feedBusy && feed.length === 0 ? (
              <div className="pulse" style={{ border: "1px dashed var(--line)", borderRadius: 10, padding: 24, textAlign: "center", marginBottom: 12 }}>
                <span className="mono" style={{ fontSize: 12, color: "var(--muted)" }}>Scouting today's ideas…</span>
              </div>
            ) : todayPick ? (
              <div style={{
                background: "var(--surface)", border: "1.5px solid var(--accent)",
                borderRadius: 10, padding: 16, marginBottom: 12, position: "relative",
              }}>
                <div className="eyebrow" style={{ color: "var(--accent)", marginBottom: 4 }}>Today's pick</div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start" }}>
                  <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800, lineHeight: 1.2, letterSpacing: "-0.01em" }}>
                    {todayPick.title}
                  </h2>
                  <span className="mono" style={{ fontSize: 17, fontWeight: 600, color: scoreColor(num(todayPick.score)) }}>
                    {num(todayPick.score)}
                  </span>
                </div>
                <p style={{ margin: "6px 0 4px", fontSize: 13.5, lineHeight: 1.5 }}>{todayPick.hook}</p>
                <div className="eyebrow" style={{ marginBottom: 12 }}>{todayPick.category}</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    onClick={() => buildDossier(todayPick)}
                    disabled={buildingId !== null}
                    style={{ ...btnPrimary, flex: 1, opacity: buildingId !== null ? 0.55 : 1 }}
                  >
                    {buildingId === todayPick.id ? "Building dossier…" : "Open full dossier →"}
                  </button>
                  <button onClick={() => dismissTeaser(todayPick.id)} style={btnGhost}>Pass</button>
                </div>
              </div>
            ) : null}

            {/* more from the batch */}
            {moreIdeas.length > 0 && (
              <>
                <div className="eyebrow" style={{ margin: "16px 0 8px" }}>More from this batch</div>
                {moreIdeas.map((t) => (
                  <div key={t.id} style={{
                    background: "var(--surface)", border: "1px solid var(--line)",
                    borderRadius: 10, padding: "12px 14px", marginBottom: 8,
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                      <div style={{ fontSize: 14.5, fontWeight: 700, lineHeight: 1.25 }}>{t.title}</div>
                      <span className="mono" style={{ fontSize: 14, fontWeight: 600, color: scoreColor(num(t.score)) }}>
                        {num(t.score)}
                      </span>
                    </div>
                    <p style={{ margin: "4px 0 2px", fontSize: 12.5, color: "var(--muted)", lineHeight: 1.45 }}>{t.hook}</p>
                    <div className="eyebrow" style={{ marginBottom: 8 }}>{t.category}</div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        onClick={() => buildDossier(t)}
                        disabled={buildingId !== null}
                        style={{ ...btnGhost, color: "var(--accent)", borderColor: "var(--accent)", opacity: buildingId !== null && buildingId !== t.id ? 0.55 : 1 }}
                      >
                        {buildingId === t.id ? "Building…" : "Full dossier →"}
                      </button>
                      <button onClick={() => dismissTeaser(t.id)} style={{ ...btnGhost, color: "var(--muted)" }}>Pass</button>
                    </div>
                  </div>
                ))}
              </>
            )}

            {/* analyze your own — tucked away */}
            <div style={{ margin: "16px 0" }}>
              <button onClick={() => setShowAnalyze(!showAnalyze)} style={{ ...btnGhost, fontSize: 12, color: "var(--muted)" }}>
                {showAnalyze ? "Hide" : "Have your own idea? Analyze it"}
              </button>
              {showAnalyze && (
                <div className="fadein" style={{ marginTop: 8 }}>
                  <textarea
                    value={ownIdea}
                    onChange={(e) => setOwnIdea(e.target.value)}
                    placeholder="Describe your idea in a sentence or two…"
                    rows={3}
                    style={{ width: "100%", border: "1px solid var(--line)", borderRadius: 8, padding: 10, fontSize: 13.5, fontFamily: "inherit", lineHeight: 1.5, resize: "vertical", marginBottom: 8 }}
                  />
                  <button
                    onClick={analyzeOwn}
                    disabled={buildingId !== null || !ownIdea.trim()}
                    style={{ ...btnPrimary, width: "100%", opacity: buildingId !== null || !ownIdea.trim() ? 0.55 : 1 }}
                  >
                    {buildingId === "own" ? "Building dossier…" : "Build dossier"}
                  </button>
                </div>
              )}
            </div>

            {/* library */}
            {ideas.length > 0 && (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "20px 0 8px" }}>
                  <div className="eyebrow">Your dossiers</div>
                  <div style={{ display: "flex", gap: 6 }}>
                    {[["newest", "New"], ["score", "Score"], ["starred", "★"]].map(([k, label]) => (
                      <button
                        key={k}
                        onClick={() => setSortBy(k)}
                        style={{ ...btnGhost, fontSize: 11, padding: "4px 9px", ...(sortBy === k ? { borderColor: "var(--accent)", color: "var(--accent)" } : {}) }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                {sorted.map((idea) => {
                  const comp = composite(idea);
                  const n = ideas.findIndex((i) => i.id === idea.id);
                  return (
                    <div
                      key={idea.id}
                      style={{
                        background: "var(--surface)", border: "1px solid var(--line)",
                        borderRadius: 10, padding: "12px 14px", marginBottom: 8,
                        display: "flex", gap: 12, alignItems: "center",
                      }}
                    >
                      <button
                        onClick={() => { setSelected(idea.id); setView("detail"); }}
                        style={{ background: "none", border: "none", textAlign: "left", flex: 1, padding: 0, color: "inherit" }}
                      >
                        <div className="eyebrow">
                          Nº{String(n + 1).padStart(3, "0")} {idea.starred ? "· ★" : ""}
                        </div>
                        <div style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.25, margin: "2px 0" }}>
                          {idea.title}
                        </div>
                        <div style={{ fontSize: 12, color: "var(--muted)" }}>
                          {idea.type?.target || idea.type?.market || ""}
                        </div>
                      </button>
                      <div style={{ textAlign: "right" }}>
                        <div className="mono" style={{ fontSize: 18, fontWeight: 600, color: scoreColor(Math.round(comp)) }}>
                          {comp.toFixed(1)}
                        </div>
                        {confirmDelete === idea.id ? (
                          <button onClick={() => deleteIdea(idea.id)} style={{ ...btnGhost, fontSize: 11, padding: "3px 8px", color: "var(--bad)", borderColor: "var(--bad)" }}>
                            Confirm?
                          </button>
                        ) : (
                          <button onClick={() => setConfirmDelete(idea.id)} style={{ ...btnGhost, fontSize: 11, padding: "3px 8px", color: "var(--muted)" }}>
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
