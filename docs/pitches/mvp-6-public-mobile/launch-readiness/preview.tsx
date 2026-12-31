// Launch readiness — UI preview (design.md §1–§9). Self-contained: inline
// GainPeak Balanced token values (o2-e-gainpeak/design.md §4.1) and mock data
// only; no app imports, no data modules, no network.
//
// Frames (switch at the top; each drawn light and dark at 390 px, the
// admin frame at 1024 px):
// 1. Sign-up additions: date of birth (three empty fields), the guardian line
//    (appears for a minor's date), the two acknowledgements, Create account.
// 2. Under 13 at sign-up: the refusal card (no retry).
// 3. The gate for an existing account: "Before you continue".
// 4. The Terms-only variant: "We've updated our Terms".
// 5. Account unavailable (recorded under 13).
// 6. Report dialog: reasons, note, footnote; then the sent state with Block.
// 7. Admin → Reports: list and detail with the actions.
// 8. Safety line inside the call "why" popover.
// 9. /terms page head.
//
// Decisions carried: neutral age screen (no default date, no picker at an
// eligible year); acknowledgements never pre-ticked; reasons single-choice;
// reporter never named to the reported person; OD-15 no glow; Lucide Flag
// stands in for SF flag (icon map `report`).
//
// Excluded from type-checking, linting, formatting checks and the production
// build (docs/pitches/**/preview.*).
import { useState, type CSSProperties, type ReactNode } from "react";
import { Flag, ChevronRight, ExternalLink, Info } from "lucide-react";

const T = {
  light: {
    canvas: "#f5f5f5",
    surface: "#ffffff",
    surfaceRaised: "#f7f7f8",
    edge: "#10111414",
    edgeStrong: "#1011141f",
    text: "#101114",
    textSecondary: "#566074",
    primary: "#2563eb",
    primaryText: "#ffffff",
    accentText: "#1d4ed8",
    danger: "#b91c1c",
    cardShadow:
      "0 0 0 1px #10111414, 0 1px 2px 0 #1011140a, 0 14px 32px -20px #1011144d",
  },
  dark: {
    canvas: "#101114",
    surface: "#181a1f",
    surfaceRaised: "#202228",
    edge: "#ffffff14",
    edgeStrong: "#ffffff21",
    text: "#f5f5f5",
    textSecondary: "#9aa3b2",
    primary: "#2563eb",
    primaryText: "#ffffff",
    accentText: "#60a5fa",
    danger: "#f87171",
    cardShadow:
      "inset 0 1px 0 #ffffff0f, 0 0 0 1px #ffffff14, 0 18px 40px -22px #000000d9",
  },
};
type Th = typeof T.light;
const FONT = "Geist, system-ui, -apple-system, sans-serif";
const ty = {
  title: { fontSize: 23, lineHeight: "28px", fontWeight: 500, letterSpacing: "-0.022em" },
  body: { fontSize: 15, lineHeight: "20px" },
  caption: { fontSize: 13.5, lineHeight: "18px" },
  label: { fontSize: 14, lineHeight: "18px", fontWeight: 500 },
} satisfies Record<string, CSSProperties>;

function Card({ t, children, width = 390 }: { t: Th; children: ReactNode; width?: number }) {
  return (
    <div style={{ background: t.canvas, padding: 16, width, fontFamily: FONT, color: t.text }}>
      <div style={{ background: t.surface, borderRadius: 24, boxShadow: t.cardShadow, padding: 20, display: "grid", gap: 16 }}>
        {children}
      </div>
    </div>
  );
}
const Title = ({ children }: { children: ReactNode }) => <h1 style={{ ...ty.title, margin: 0 }}>{children}</h1>;
const Muted = ({ t, children }: { t: Th; children: ReactNode }) => (
  <p style={{ ...ty.caption, color: t.textSecondary, margin: 0 }}>{children}</p>
);
function Btn({ t, children, kind = "primary", disabled }: { t: Th; children: ReactNode; kind?: "primary" | "outline" | "ghost"; disabled?: boolean }) {
  const base: CSSProperties = { height: 44, borderRadius: 12, width: "100%", ...ty.label, border: "none", cursor: "pointer" };
  if (kind === "primary") return <button disabled={disabled} style={{ ...base, background: t.primary, color: t.primaryText, opacity: disabled ? 0.5 : 1 }}>{children}</button>;
  if (kind === "outline") return <button style={{ ...base, background: "transparent", color: t.text, boxShadow: `inset 0 0 0 1px ${t.edgeStrong}` }}>{children}</button>;
  return <button style={{ ...base, background: "transparent", color: t.text }}>{children}</button>;
}
function Field({ t, label, placeholder, w }: { t: Th; label: string; placeholder: string; w: number }) {
  return (
    <label style={{ display: "grid", gap: 6, width: w }}>
      <span style={{ ...ty.caption, color: t.textSecondary }}>{label}</span>
      <input placeholder={placeholder} inputMode="numeric" style={{ height: 44, borderRadius: 12, border: `1px solid ${t.edgeStrong}`, background: t.surface, color: t.text, padding: "0 12px", ...ty.body }} />
    </label>
  );
}
function DateOfBirth({ t }: { t: Th }) {
  return (
    <fieldset style={{ border: "none", padding: 0, margin: 0, display: "grid", gap: 8 }}>
      <legend style={{ ...ty.label, marginBottom: 8 }}>Date of birth</legend>
      <div style={{ display: "flex", gap: 8 }}>
        <Field t={t} label="Month" placeholder="MM" w={72} />
        <Field t={t} label="Day" placeholder="DD" w={72} />
        <Field t={t} label="Year" placeholder="YYYY" w={104} />
      </div>
      <Muted t={t}>Used once to check you're 13 or older. GainPeak doesn't keep it.</Muted>
    </fieldset>
  );
}
function Check({ t, children }: { t: Th; children: ReactNode }) {
  return (
    <label style={{ display: "flex", gap: 10, alignItems: "flex-start", ...ty.body }}>
      <input type="checkbox" style={{ width: 20, height: 20, marginTop: 0 }} />
      <span>{children}</span>
    </label>
  );
}
const A = ({ t, children }: { t: Th; children: ReactNode }) => (
  <a style={{ color: t.accentText, textDecoration: "underline" }}>{children}</a>
);
function Acks({ t }: { t: Th }) {
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <Check t={t}>I agree to the <A t={t}>Terms of Service</A>.</Check>
      <Check t={t}>I've read the <A t={t}>Privacy Policy</A>.</Check>
    </div>
  );
}
const QuietLinks = ({ t, items }: { t: Th; items: string[] }) => (
  <p style={{ ...ty.caption, color: t.textSecondary, textAlign: "center", margin: 0 }}>
    {items.map((x, i) => (<span key={x}>{i ? " · " : ""}<A t={t}>{x}</A></span>))}
  </p>
);

const FRAMES: Record<string, (t: Th) => ReactNode> = {
  "Sign-up additions": (t) => (
    <Card t={t}>
      <Muted t={t}>…names, username, email, password and confirm above…</Muted>
      <DateOfBirth t={t} />
      <Check t={t}>My parent or guardian has given me permission to use GainPeak.</Check>
      <Muted t={t}>(The line above appears only for a date between 13 and 17 years ago.)</Muted>
      <Acks t={t} />
      <Btn t={t}>Create account</Btn>
    </Card>
  ),
  "Under 13 at sign-up": (t) => (
    <Card t={t}>
      <Title>You can't create an account</Title>
      <Muted t={t}>GainPeak is for people 13 and older.</Muted>
      <Btn t={t} kind="outline">Back to sign in</Btn>
    </Card>
  ),
  "Gate: before you continue": (t) => (
    <Card t={t}>
      <Title>Before you continue</Title>
      <Muted t={t}>GainPeak asks everyone to confirm their age and agree to its Terms of Service.</Muted>
      <DateOfBirth t={t} />
      <Acks t={t} />
      <Btn t={t}>Continue</Btn>
      <QuietLinks t={t} items={["Help", "Download your data", "Delete account", "Sign out"]} />
    </Card>
  ),
  "Gate: updated Terms": (t) => (
    <Card t={t}>
      <Title>We've updated our Terms</Title>
      <Muted t={t}>Read what changed and agree to continue.</Muted>
      <Acks t={t} />
      <Btn t={t}>Continue</Btn>
      <QuietLinks t={t} items={["Help", "Download your data", "Delete account", "Sign out"]} />
    </Card>
  ),
  "Account unavailable": (t) => (
    <Card t={t}>
      <Title>This account isn't available</Title>
      <Muted t={t}>GainPeak is for people 13 and older, so this account can't be used. Nothing has been deleted. If this is a mistake, email support@gainpeak.app.</Muted>
      <Btn t={t} kind="outline">Contact support</Btn>
      <Btn t={t} kind="ghost">Delete your account</Btn>
      <Btn t={t} kind="outline">Sign out</Btn>
    </Card>
  ),
  "Report dialog": (t) => <ReportDialog t={t} />,
  "Admin: Reports": (t) => <AdminReports t={t} />,
  "Safety line": (t) => (
    <Card t={t}>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}><Info size={16} strokeWidth={2} /><span style={ty.label}>Why progress?</span></div>
      <p style={{ ...ty.body, margin: 0 }}>You hit 8 reps on every set at 185 lb in your last two Upper A workouts. Next time: 190 lb.</p>
      <p style={{ ...ty.caption, color: t.textSecondary, margin: 0, borderTop: `1px solid ${t.edge}`, paddingTop: 12 }}>
        Calls and suggested weights are estimates from your log, not medical advice. Lift only what you can do safely today. <A t={t}>Learn more</A>
      </p>
    </Card>
  ),
  "/terms": (t) => (
    <Card t={t}>
      <Title>Terms of Service</Title>
      <Muted t={t}>Last updated January 1, 2027</Muted>
      <ol style={{ ...ty.caption, color: t.accentText, margin: 0, paddingLeft: 20, display: "grid", gap: 4 }}>
        {["Who can use GainPeak", "Your account", "What GainPeak does", "Health and safety", "…"].map((s) => <li key={s}>{s}</li>)}
      </ol>
    </Card>
  ),
};

const REASONS = ["Harassment or bullying", "Hate or discrimination", "Sexual content", "Pretending to be someone else", "Spam or scams", "Something else"];
function ReportDialog({ t }: { t: Th }) {
  const [reason, setReason] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  if (sent)
    return (
      <Card t={t}>
        <Title>Thanks. We'll review it.</Title>
        <Btn t={t} kind="outline">Block @jordan_lee</Btn>
        <Btn t={t} onClick={() => setSent(false)}>Done</Btn>
      </Card>
    );
  return (
    <Card t={t}>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}><Flag size={20} strokeWidth={1.75} /><Title>Report @jordan_lee</Title></div>
      <div role="radiogroup" style={{ display: "grid", gap: 2 }}>
        {REASONS.map((r) => (
          <label key={r} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44, ...ty.body }}>
            <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} /> {r}
          </label>
        ))}
      </div>
      <label style={{ display: "grid", gap: 6 }}>
        <span style={ty.label}>Anything else we should know? <span style={{ color: t.textSecondary, fontWeight: 400 }}>(optional)</span></span>
        <textarea rows={3} maxLength={500} style={{ borderRadius: 12, border: `1px solid ${t.edgeStrong}`, background: t.surface, color: t.text, padding: 12, ...ty.body }} />
      </label>
      <Muted t={t}>They won't be told who reported them. We aim to review reports within 24 hours.</Muted>
      <div style={{ display: "flex", gap: 8 }}>
        <Btn t={t} kind="outline">Cancel</Btn>
        <span style={{ width: "100%" }} onClick={() => reason && setSent(true)}><Btn t={t} disabled={!reason}>Send report</Btn></span>
      </div>
    </Card>
  );
}

const ROWS = [
  { when: "Dec 29, 9:14 PM", kind: "Profile", who: "@spam_acct_22", reason: "Spam or scams", by: "@sam_lifts" },
  { when: "Dec 30, 7:02 AM", kind: "Share link", who: "@marcusb", reason: "Something else", by: "@tess_ng" },
];
function AdminReports({ t }: { t: Th }) {
  return (
    <Card t={t} width={1024}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <Title>Reports</Title>
        <div style={{ display: "flex", gap: 4, ...ty.label }}>
          {["Open (2)", "Actioned", "Dismissed"].map((x, i) => (
            <span key={x} style={{ padding: "6px 12px", borderRadius: 999, background: i === 0 ? t.surfaceRaised : "transparent", boxShadow: i === 0 ? `inset 0 0 0 1px ${t.edge}` : undefined }}>{x}</span>
          ))}
        </div>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse", ...ty.caption }}>
        <thead><tr style={{ color: t.textSecondary, textAlign: "left" }}>{["When", "What", "Reported", "Reason", "Reporter", ""].map((h) => <th key={h} style={{ fontWeight: 500, padding: 8 }}>{h}</th>)}</tr></thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.when} style={{ borderTop: `1px solid ${t.edge}` }}>
              <td style={{ padding: 8 }}>{r.when}</td><td style={{ padding: 8 }}>{r.kind}</td><td style={{ padding: 8 }}>{r.who}</td>
              <td style={{ padding: 8 }}>{r.reason}</td><td style={{ padding: 8 }}>{r.by}</td><td style={{ padding: 8 }}><ChevronRight size={16} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ borderTop: `1px solid ${t.edge}`, paddingTop: 16, display: "grid", gap: 12 }}>
        <span style={ty.label}>Report detail — @spam_acct_22 (Profile, Spam or scams)</span>
        <div style={{ background: t.surfaceRaised, borderRadius: 16, padding: 12, ...ty.caption }}>
          <div><b>What was reported</b> (copied Dec 29, 9:14 PM)</div>
          <div>Display name: “FREE PROTEIN click my bio”</div>
          <div>Bio: “cheap supps at example-shop dot com”</div>
          <div style={{ color: t.textSecondary, marginTop: 8 }}>Reporter's note: “Sent me a friend request with this.”</div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {["Clear display name", "Clear bio", "Suspend account"].map((x) => <span key={x} style={{ width: 180 }}><Btn t={t} kind="outline">{x}</Btn></span>)}
        </div>
        <label style={{ display: "grid", gap: 6, ...ty.caption }}>Resolution note (required)<input style={{ height: 40, borderRadius: 12, border: `1px solid ${t.edgeStrong}`, background: t.surface, color: t.text, padding: "0 12px" }} /></label>
        <div style={{ display: "flex", gap: 8 }}><span style={{ width: 180 }}><Btn t={t}>Resolve: actioned</Btn></span><span style={{ width: 180 }}><Btn t={t} kind="outline">Resolve: dismissed</Btn></span></div>
      </div>
    </Card>
  );
}

export default function LaunchReadinessPreview() {
  const [frame, setFrame] = useState<string>("Sign-up additions");
  return (
    <div style={{ fontFamily: FONT, padding: 16, display: "grid", gap: 16 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {Object.keys(FRAMES).map((k) => (
          <button key={k} onClick={() => setFrame(k)} style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #ccc", fontWeight: frame === k ? 600 : 400 }}>{k}</button>
        ))}
        <ExternalLink size={16} />
      </div>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-start" }}>
        {FRAMES[frame](T.light)}
        {FRAMES[frame](T.dark)}
      </div>
    </div>
  );
}
