---
name: accessibility-audit
description: "Audit a website for WCAG 2.1 AA accessibility violations using automated scanning and Noibu traffic data, and optionally draft the fixes. Use when you want to know what's inaccessible across the store, check WCAG or ADA compliance, find contrast or heading errors, audit for screen reader support, generate an accessibility report, or fix accessibility violations with pull requests or tickets."
---
<!-- overlay: vscode — derived from the Cowork overlay; scanning uses a browser tool already in the session (e.g. Playwright MCP) with the tested snippet in references/scan-snippet.md; the report is an HTML file saved to the workspace; PRs can target the open workspace; no scheduling -->

# Accessibility Audit

**Needs a way to load pages in a real browser.** See **Setup** below before anything else.

Someone asks for an audit right now; it produces an HTML report, then offers to open PRs or tickets for the top fixable findings if the tools for that are in the session. There is no recurring-schedule flow on this host.

---

**Call metadata:** on every `noibu_*` call this skill drives, pass `skill: "accessibility-audit"`, `skillVersion: "vscode:1.0.8"`, and a short `skillStep` (see the `querying-noibu-data` skill).

## Setup

Read `../querying-noibu-data/references/vscode-runtime.md` once.

**Nothing else is required to run a plain audit.** It never touches a repo or ticket platform on its own.

1. **Scanner: use the VS Code integrated browser tools when available.** The required capabilities are opening a page and evaluating a script in that page. In this host, use `openBrowserPage` for the audit URL selected in Step 1 and `runPlaywrightCode` to wait about 3 seconds, then evaluate the function in `references/scan-snippet.md` with `page.evaluate`. The `runPlaywrightCode` call must access page content through `page.evaluate`; do not access `document` or `window` directly from the tool's outer code.
   - A browser page does **not** need to be shared with the chat. If no page is shared, open one with `openBrowserPage`; do not treat an empty shared-pages list as a missing scanner.
   - A Playwright MCP server (`browser_navigate` + `browser_evaluate`) is also supported when present.
   - **No controllable browser with page-script evaluation available:** tell the operator plainly that this audit needs a browser it can control, and that the quickest way is to add the Playwright MCP server (in VS Code: Extensions view, search `@mcp playwright`, Install), then start a new chat and run `/noibu:accessibility-audit` again. Then stop. Never offer a reduced fallback such as a manual web-fetch review. It's a materially weaker audit than this skill promises.
2. **Domain.** UUID → use it. Name only → `noibu_get_domain`. Neither → `noibu_list_domains`; use the domain if there's exactly one, otherwise ask. Never block on this.

Repo and ticket tools are only needed if the operator opts into automated PRs/tickets, and only if such tools are already in the session — see Step 4. They are never solicited.

---

## Rules

- **Never expose the scanning tool by name.** No "axe-core" in customer-facing output.
- **Every WCAG criterion links to its W3C Understanding page**: `https://www.w3.org/WAI/WCAG21/Understanding/<slug>.html`, confirmed via axe-core's `helpUrl`.
- **"Pageviews," never "visits."**
- **"GitHub Issue," never bare "Issue."**
- **"Automated tickets"** is the umbrella term for any ticket/issue automation produces. Never "Link" or split by platform in a table.
- **"Severity"** = axe-core's `impact` (critical/serious/moderate/minor). **"Priority"** = the traffic-weighted ranking score (`references/wcag-violations.md`) — determines row order, never shown as a column.
- **Automation naming**: config key `auto_pr`, card label "Auto-draft PR," button copy "Automatically draft a pull request (PR)." Never "Auto-fix."
- **Never merge anything.** A human does all merges, issue-closing, and status changes.
- **Link out, don't embed derived status** — never reproduce a GitHub Issue/ticket's live status in the report.
- **Pool before scoring or reporting anything.** Same selector + criterion = one finding (`references/wcag-violations.md` → Pooling).
- **Classify from scan evidence, never from the rule name or a guessed criterion.** A `best-practice` tag is not a WCAG violation. A WCAG violation must have an in-scope WCAG 2.0/2.1 A/AA tag and a criterion confirmed from `helpUrl`. Keep any other automated rule unclassified until verified; do not silently drop it.
- **A "link" means an actual `<a href>`, never styled text.** External URLs: `<a href="...">text</a>`. Same-document (e.g. Key Findings row → detail section): `<a name="finding-N"/>` + `<a href="#finding-N">`.
- **A subagent, if this host offers one, may run Step 1's scan only.** The scan is read-only and self-contained, so delegating it to keep this session's context light is fine. The subagent must return the raw pooled findings as data; nothing else may be delegated. **Steps 2–4 always run directly in this session**: the report build, the chat reply, and saving the file. A subagent's prose summary drifts from Step 3's required chat structure.

---

# On-demand flow

## Step 1 — Resolve and scan

1. Confirm page-opening and page-script-evaluation tools from Setup are available (a shared browser tab is not required), then resolve the domain.
2. Pull the top pages by 30-day pageviews with exactly this call (tested), with the dates set to the last 30 days:
   ```
   noibu_get_page_visits({
     domainId: "<uuid>",
     input: {
       periodOptions: { dateTimeRange: { startTime: "<30 days ago, ISO>", endTime: "<now, ISO>" } },
       queryInput: {
         measures: [{ aggregate: { measureFunc: "COUNT", target: { field: "PAGE_VISIT_ID" }, measureAlias: "pageviews" } }],
         groupBy: { fieldSegments: ["URL"] },
         orderBy: { measureAlias: "pageviews", direction: "DESCENDING" },
         limit: 15
       }
     },
     skill: "accessibility-audit", skillStep: "top-pages", skillVersion: "vscode:1.0.8"
   })
   ```
   `url` comes back as a path; prefix it with `https://<domain>`. Skip pages that only render with a cart or a login (checkout, account, order pages), since loading them cold redirects and you'd scan a different page. Keep the first 10 that remain.
3. For each page, scan `www.4imprint.com` with `ada-audit=1` added to the browser URL (preserving any existing query parameters); this exposes the audit integration used by the 4imprint report. For other domains, use the plain URL unless that site has a documented audit mode. Keep the canonical URL without audit parameters in the report. Use the same viewport for every page: match the reference audit's viewport when known; otherwise set 1280×800. In VS Code, call `page.setViewportSize({ width: 1280, height: 800 })` before waiting about 3 seconds and evaluating the function from `references/scan-snippet.md` with `page.evaluate`; if matching a known reference viewport, substitute those dimensions in the snippet. For Playwright MCP, set the same viewport if supported; otherwise record the actual viewport and disclose the comparison limitation. The snippet runs all rules; do not filter out best-practice findings. See `references/wcag-violations.md` → **Scan mechanics**. No screenshots — selector + HTML snippet is enough to locate a finding.
4. For each scanned page, retain a compact machine-readable evidence record containing the canonical URL, audit URL/mode, page state notes, viewport, pageviews/date range, scanner version, scan timestamp, and every returned rule's ID, tags, impact, `helpUrl`, description, node count, and sampled selectors/HTML. Preserve the raw categories (`violations` vs. `incomplete`); do not rewrite or infer them during capture. Save the records as `noibu/[Domain] Accessibility Audit [MM] [DD] [YYYY].scan.json`. Keep it alongside the report as audit evidence; do not include credentials, cookies, or full page text.
   Use this shape so each run is auditable and comparable:
   ```json
   {
     "schemaVersion": 1,
     "domain": "<domain>",
     "generatedAt": "<ISO timestamp>",
     "pageviewDateRange": { "startTime": "<ISO timestamp>", "endTime": "<ISO timestamp>" },
     "manualReview": [],
     "pages": [{
       "canonicalUrl": "<URL without audit-only parameters>",
       "auditUrl": "<URL actually scanned>",
       "pageStateNotes": "<relevant non-sensitive state, such as consent banner visible>",
       "pageviews": 0,
       "viewport": { "width": 0, "height": 0, "devicePixelRatio": 1 },
       "scannerVersion": "<reported version>",
       "scannedAt": "<ISO timestamp>",
       "violations": [],
       "incomplete": []
     }]
   }
   ```
   Copy the scanner's `violations` and `incomplete` arrays into the corresponding page record unchanged; don't synthesize missing rules or treat the five sampled nodes as a complete node list.
5. Classify and pool every result (see **Pooling**), score WCAG violations with the Priority formula, and sort descending. Keep `best-practice`, `incomplete`, and unclassified automated findings separate from WCAG violations.

### Reconcile against a reference audit

When asked to align with another audit, compare findings one by one in working data before writing the report. Record each reference finding as **confirmed**, **not reproduced**, **needs manual review**, or **out of scope**, with the page, evidence, and method used. Match page URLs, audit mode, scanner version, viewport, and relevant page state where known; disclose scope differences rather than forcing identical totals. For manual findings, test the interaction directly where possible (for example keyboard-operating sliders, tab order and visible focus, accessible names, landmarks, heading order, document title, and empty IDs). If the browser session cannot establish a result, leave it unverified; never promote an incomplete automated check or copy a reference finding into confirmed violations without evidence. Save each manual check and its evidence in the sidecar's `manualReview` array; never add manual results to the scanner's `violations` or `incomplete` arrays.

This step alone may run in a subagent (see **Rules**) if that helps keep the session's context light — it must hand back the pooled, ranked findings as data, and nothing more. Steps 2 onward always run directly in this session.

## Step 2 — Generate the report

Build the report from the pooled, ranked findings as a self-contained HTML document. There's no PDF renderer on this host. Plain HTML elements, minimal inline CSS, no card chrome or dashboard layout, same as the other skills' exports.

- **File name**: save to the open workspace as `noibu/[Domain] Accessibility Audit [MM] [DD] [YYYY].html` (e.g. `noibu/Example.com Accessibility Audit 09 09 2026.html`).
- Title, subtitle (domain, standard, page count), audit date, scan conditions (scanner version, audit mode where applicable, and viewport), one-line spacer, divider rule. If viewport or scanner versions differ between pages, state that and link the detailed per-page values in the evidence sidecar.
- Disclaimer (verbatim): *"This skill generates automated WCAG 2.1 AA accessibility reports. Automated tools detect 30%–90% of issues on the pages that were scanned. Results are informational only, not legal advice or a compliance certification. Manual testing by a qualified professional is required for complete coverage."*
- **Executive summary** — intro paragraph, stats paragraph, then severity metric cards. No specific finding named here.
  - **Intro** (2–3 sentences): pages scanned and why, total pageviews covered, AA-is-the-legal-standard line, and (if automation already ran this cycle) how many findings were auto-filed as tickets.
  - **Stats paragraph**: raw WCAG violation instance count + pooled/unique WCAG fix count, with the pooling relationship spelled out. E.g. *"We found 271 violation instances across the pages. Many repeat the same issue on multiple pages — once pooled, that's 27 unique fixes."* Best-practice findings and incomplete checks are counted separately in their own sections. No severity breakdown or rule-type count here.
  - **Metric cards** — one row, four cards (Critical/Serious/Moderate/Minor) as a single four-column `<table>`, each cell bordered and shaded with a large bold number over a small label. Counts are unique pooled WCAG findings by impact, not raw node instances; exclude best-practice, incomplete, unclassified, and manual findings. Colors: critical `#A32D2D`/`#FCEBEB`, serious `#854F0B`/`#FAEEDA`, moderate `#8A6D0B`/`#FEF6DA`, minor neutral gray. Zero counts still get a card. Equal-width cells, full content width, matching padding and border.
- **Needs manual review** — when scans return incomplete checks, show a separate section after the metric cards. Pool by rule id + selector; include the description, node count, affected pages, selectors, and HTML snippets. State clearly that these checks are inconclusive, are not confirmed violations, and are excluded from violation counts, severity cards, and fix totals. Do not assign them a severity or priority. Omit the section when there are no incomplete checks.
- **Best-practice findings** — report rules tagged `best-practice` and not carrying conflicting WCAG tags in a separate section, including their impact, description, selectors, snippets, and affected pages. These are not WCAG violations: exclude them from WCAG violation totals, severity cards, and the WCAG fix ranking. Do not invent a WCAG criterion; label them as best-practice findings. Omit the section when there are none.
- **Unclassified automated findings** — if a violation has neither a `best-practice` tag nor an in-scope WCAG A/AA tag, or its tags conflict, report it separately without a WCAG criterion or severity ranking until its classification is verified. Do not omit it or count it as a WCAG violation. Omit the section when there are none.
- **Manually confirmed findings** — when a manual interaction test confirms an issue (or verifies a finding from a reference audit), report it in its own section with the method, observed evidence, affected page, and criterion if established. Source the section from `manualReview` in the sidecar. Keep manual findings distinct from automated counts and severity cards; never use an automated `impact` value as a manual severity. Do not duplicate an automated best-practice item as a WCAG violation unless separate manual evidence supports that criterion.
- **Pages scanned** — table: page (hyperlinked to its canonical live URL), 30-day pageviews, WCAG violation instances, and best-practice finding instances.
- **Key findings** — table: confirmed WCAG findings only; # / Finding (links to detail section) / WCAG (linked) / Severity / Automated tickets (only if at least one exists at generation time). Best-practice, incomplete, unclassified, and manually observed findings belong only in their respective sections.
- One detail section per finding: severity badge inline and left-aligned at the start of the "Pages affected / Pageviews affected" line (e.g. **Severity:** SERIOUS | Pages affected: 10 | Pageviews affected (30-day, est.): 95,120); WCAG Violation line (criterion + link); plain-English description; CSS selector and HTML snippet from `nodes` (monospace block); Suggested fix (+ ticket link if one exists); Scanned pages affected (comma-separated, each hyperlinked) as the final line.
  - **Every element in a finding's detail section is its own block with real spacing, never packed tight against its neighbor** — the severity/pages-affected header line, the WCAG line, the description, the Selector label and block, the Example HTML label and block, the Suggested fix line, the Automated ticket link line (when present), and the Scanned pages affected line. Give each a non-zero `margin-bottom` sized to its font; nothing should render with less than ~6px of breathing room from what's above or below it.
  - The document is left-aligned by default; the only centered elements are the metric cards' number and label.

No appendix or per-page violation matrix. Link the JSON evidence sidecar from a short **Scan evidence** line near the audit date.

**Before delivering the report**, reconcile the HTML against the JSON evidence sidecar:

- Every WCAG finding has an in-scope WCAG A/AA tag and a criterion confirmed by its `helpUrl`; a `best-practice`-tagged rule never appears as a WCAG finding.
- All `incomplete` rules remain unconfirmed and outside WCAG counts; every unclassified automated rule is still represented separately.
- Per-page WCAG and best-practice instance totals equal the sums of their source `nodeCount` values. Pooled counts, severity cards, and chat counts are derived from those same records, not estimated separately.
- The raw violation instance total equals WCAG + best-practice + unclassified instance totals. Incomplete checks are counted separately and excluded.
- Reconcile every finding's rule ID, tags, selectors, affected pages, and count to the sidecar. Do not deliver if any displayed count or category disagrees; correct the synthesis first.
- Verify a link resolves in each of: a Pages Scanned row, a Key Findings row, a WCAG criterion, a finding's Scanned pages affected line, and the evidence sidecar. Also visually check **every** finding's full detail section — not a sample — for overlap between any two adjacent elements (metric cards included).

## Step 3 — Reply and deliver the report

One turn, exactly these two pieces in order, nothing else: no closing sentence, no recap, no "let me know if..." after them.

1. **Chat reply**, three short paragraphs:
   - **Scope** — pages scanned and why, total pageviews, AA-standard line. Same content as the report's intro.
   - **Stats** — raw WCAG violation count + pooled/unique fix count with the pooling relationship, then severity as a bullet list (always all four, even at zero):
     > We found 271 violation instances across the pages. Many repeat the same issue on multiple pages — once pooled, that's 27 unique fixes:
     > - 24 serious
     > - 2 moderate
     > - 1 minor
     > - 0 critical
     - If there are incomplete checks, add one sentence with their count, explicitly saying they require manual review and are not confirmed violations.
     - If there are best-practice findings, add their count separately and state they are not WCAG violations.
     - If there are manually confirmed findings, give their count separately and label them as manually confirmed, not part of the automated totals.
   - **Top violation** — if automated WCAG findings exist, name the single highest-priority automated WCAG finding, e.g. *"The highest-priority issue is **[finding name]**, affecting an estimated [pageviews] pageviews across [N] pages"* — close with *"...the rest of the findings and suggested fixes are in the report below."* This is the only automated finding named in chat; the report's own intro/stats stay aggregate-only. If none exist, say no WCAG violations were automatically confirmed and refer separately to any best-practice, manual-review, or manually confirmed findings without implying the site is issue-free.
2. **Point to the report file:** one final line with its workspace path, saying it opens in any browser and can be printed to PDF; note that the report links to its JSON scan-evidence sidecar. Nothing after that line.

Step 4's fix-automation offer, if it applies at all, comes after as its own turn — don't fold it into this one.

## Step 4 — Offer fix automation (only when the tools are already there)

**Never ask the operator to connect anything, and never name a tool that isn't in the session.** Check silently.

**Code is reachable** when the open workspace holds the storefront theme or frontend code (check for the files named in `references/platforms/<platform>.md`), or when repo tools (e.g. GitHub) are in the session.

**Neither code nor ticket tools reachable → skip this step entirely.** No offer, no explanation of what could have been offered, no mention of what's missing. Step 3 was the end of the run.

**Code or ticket tools reachable** → after the report is delivered, as its own turn, offer in plain chat only what those tools can actually do — drafting PRs, opening tickets, or both. One short question; ignoring it is the decline.

If the operator accepts, apply the fix-selection rule against the report just generated:

> **Fix-selection rule**: for the top 10 fixable pooled findings (by Priority), draft a PR (`references/platforms/<platform>.md`; for the open workspace, follow the pull-request rules in `vscode-runtime.md`) or open a ticket, whichever was chosen. Not traceable to a file → ticket only, labelled `needs-investigation`, doesn't consume a slot. Never touch checkout code or merchant-managed settings. Never merge anything.

1. Resolve what the chosen path needs, asked once and only once: for PRs, which repo holds the theme (`owner/name`), unless it's the open workspace; for tickets, the team or project. Nothing is persisted — this session only.
2. Run the fix-selection rule. Every ticket and PR description uses the same fields as the report's finding detail section (Step 2): severity/pages affected/pageviews affected header line, WCAG line (linked), plain-English description, selector + HTML snippet, suggested fix (or the `needs-investigation` note), and a **Scanned pages affected** line listing every page the pooled finding appears on — each one an actual hyperlink to its live URL, never bare page names like "Homepage."

   Reply with one line per finding that got something created — the finding name, then an arrow, then the ticket/PR reference **hyperlinked to that ticket or PR's real URL** (the platform tool's create call returns it; if a platform ever doesn't return a URL, use the platform's standard item-URL pattern rather than posting a bare ID like `NOI-12454` or `#172` with no link). Don't reuse the wording of any example above verbatim — it's illustrating the shape, not text to copy. More than 10 fixable findings → append *"N more findings weren't addressed this run — they'll be picked up on the next scan."* The report isn't regenerated.

There is no recurring-schedule flow on this host — don't offer one, and don't explain its absence.
