<!-- overlay: vscode — add — the page script the scanner runs; tested against axe-core 4.13.0 on a page with known violations -->

# Scan snippet

Run this function on each page through the browser tool's page evaluation.
In VS Code, call `openBrowserPage` with the audit URL selected in Step 1, then use
`runPlaywrightCode` with the returned page ID and code shaped like this,
copying the statements inside the function below into the callback:

```js
await page.setViewportSize({ width: 1280, height: 800 });
await page.waitForTimeout(3000);
return await page.evaluate(async () => {
  // Paste the scan function body here.
});
```

A shared browser tab is not required. With the Playwright MCP server,
navigate to the audit URL selected in Step 1, wait about 3 seconds, then
evaluate this function body verbatim. It loads or reuses the page's scanner
and runs all rules, returning a compact result. Keep the result small: the first 5
nodes per violation or incomplete check are examples, not the full result.
Use `nodeCount` for instances. If the samples do not establish whether findings
share a selector or component, collect additional targeted node evidence before
pooling rather than assuming. It reuses the page scanner only when it is
version 4.13.0; otherwise it loads the pinned version below. All rules run so
best-practice findings are not silently excluded. The compact returned
evidence includes the actual scanner version and rule tags so report
classification can be audited.

```js
async () => {
  if (!window.axe || window.axe.version !== '4.13.0') {
    await new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/axe-core@4.13.0/axe.min.js';
      s.onload = resolve;
      s.onerror = () => reject(new Error('axe-core failed to load (likely CSP)'));
      document.head.appendChild(s);
    });
  }
  if (typeof window.axe.run !== 'function' || window.axe.version !== '4.13.0') {
    throw new Error('Could not load the pinned scanner version 4.13.0');
  }
  const context = document.querySelector('noibu-ada-panel')
    ? { exclude: [['noibu-ada-panel']] }
    : document;
  const r = await axe.run(context);
  const sampleNodes = nodes => nodes.slice(0, 5).map(n => {
    const tag = (n.html.match(/^<[^>]*>/) || [n.html])[0];
    const safeTag = tag.replace(/\svalue=(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, ' value="[redacted]"');
    return { target: n.target, html: safeTag.length > 400 ? safeTag.slice(0, 397) + '…>' : safeTag };
  });
  return {
    url: r.url,
    auditUrl: window.location.href,
    viewport: { width: window.innerWidth, height: window.innerHeight, devicePixelRatio: window.devicePixelRatio },
    scannerVersion: axe.version,
    scannedAt: new Date().toISOString(),
    violations: r.violations.map(v => ({
      id: v.id, impact: v.impact, helpUrl: v.helpUrl,
      description: v.description, help: v.help,
      tags: v.tags,
      nodes: sampleNodes(v.nodes),
      nodeCount: v.nodes.length
    })),
    incomplete: r.incomplete.map(v => ({
      id: v.id, impact: v.impact, helpUrl: v.helpUrl,
      description: v.description, help: v.help,
      tags: v.tags,
      nodes: sampleNodes(v.nodes),
      nodeCount: v.nodes.length
    }))
  };
}
```

**If it throws "axe-core failed to load"**, the page's Content Security
Policy blocked the script. Follow `wcag-violations.md` → "If injection
fails": retry once, and if it's site-wide, say so in the report rather
than switching engines.

When pooling, use `nodeCount` (not the length of sampled `nodes`) as the
instance count. Preserve the returned rule IDs, tags, and category unchanged
in the JSON evidence record; the `nodes` array is a sample, not the full
underlying result.
