---
name: setup-noibu
description: "Connect Noibu in VS Code and confirm your site is sending data. Run this first after installing the Noibu plugin: it signs you in to Noibu, picks your store, checks that sessions are flowing, and shows what to ask next. Use for 'set up Noibu', 'connect Noibu', 'is Noibu working', sign-in problems, or turning on automatic updates for the Noibu plugin."
argument-hint: "[your store domain, e.g. www.example.com]"
---
<!-- overlay: vscode — rewritten for VS Code: sign-in through the bundled MCP server's prompt; derived from the Cowork setup-noibu skill -->

You're running the Noibu onboarding flow in VS Code: confirm Noibu is signed in, pick the store, then confirm the site is actually sending data.

Run every step on every invocation. Don't assume prior state.

Read `../querying-noibu-data/references/vscode-runtime.md` for what this host can do.

---

**Call metadata:** on every `noibu_*` call this skill drives, pass `skill: "setup-noibu"`, `skillVersion: "vscode:1.0.8"`, and a short `skillStep` (see the `querying-noibu-data` skill).

## 1. Check the sign-in

If you're not in Agent mode (no tools available), say: "Switch the chat to **Agent** mode, then run `/noibu:setup-noibu` again." Stop.

Call `noibu_get_current_user`.

**If it succeeds:** say Noibu is connected and greet them by first name if the result has one. Go to step 2.

**If the Noibu tools aren't in the session, or the call fails because they aren't signed in:** explain in one or two sentences what connecting unlocks: plain-English questions about their store's errors, checkout drop-off, page speed and conversion. Then give these steps exactly:

> To sign in:
> 1. Open the Command Palette (**Cmd+Shift+P** on Mac, **Ctrl+Shift+P** on Windows) and run **MCP: List Servers**.
> 2. Select **noibu**, then **Start Server**.
> 3. When VS Code asks to allow the sign-in, select **Allow** and sign in to Noibu in the browser window that opens.
>
> Then reply **done** and I'll pick up from here.

When they reply, call `noibu_get_current_user` once more.
- If it succeeds, go to step 2.
- If the Noibu tools still aren't in the session, ask them to open a **new chat** in Agent mode and run `/noibu:setup-noibu` again. VS Code sometimes only picks up a newly started server in a new chat.
- If it still fails, go to **Still not connecting** below. Don't keep retrying.

## 2. Pick the store

If the user named a domain (for example in the slash command), resolve it with `noibu_get_domain`.

Otherwise call `noibu_list_domains` (it returns up to 50 stores by default; `flatLimit` raises that). Each row carries its own `companyId`.
- Exactly one domain: use it.
- 2–10: ask in plain text which store to set up, listing them by name. Don't guess.
- More than 10: don't list them. Ask them to type the store's domain (e.g. `www.example.com`) and resolve it with `noibu_get_domain`.
- None: say their Noibu login isn't linked to any store yet, and they should ask their Noibu admin or Noibu contact to add them. Stop.

Keep the domain's UUID `id` and its `companyId`. The next step needs both.

## 3. Confirm data is flowing

Call `noibu_check_data_connection`:

```
noibu_check_data_connection({
  domainId: "<resolved-domain-uuid>",
  companyId: <companyId from the domain lookup>,
  rationale: "Onboarding — confirming the customer's site is sending session data to Noibu",
  skill: "setup-noibu",
  skillStep: "check-data-connection"
})
```

**If `isReceivingData` is true:** confirm it plainly, then go to step 4.

**If `isReceivingData` is false:** say the connection works but you're not seeing recent sessions from [domain]. That usually means the Noibu script isn't on the live site yet, or it was just added and hasn't caught up. Suggest they check the install with their dev team and run `/noibu:setup-noibu` again later. Then do step 4 and stop there (skip step 5).

Keep this step short. It's a connectivity check, not a diagnosis.

## 4. Keep Noibu up to date

Noibu ships improvements to this plugin regularly, but Copilot only installs them automatically for plugins the user has opted in. Offer to turn that on once.

1. Find the user's Copilot settings file: `~/.copilot/settings.json` on Mac and Linux, `%USERPROFILE%\.copilot\settings.json` on Windows. If the `COPILOT_HOME` environment variable is set, it's `settings.json` inside that folder instead.
2. Read it if it exists. If `extraKnownMarketplaces` already has an entry whose `source.repo` is `Noibu/ai-plugin-vscode` with `"autoUpdate": true`, say in one line that automatic updates are already on and move on. Don't ask.
3. Otherwise ask with the question tool: **"Turn on automatic updates for Noibu? Copilot will install new versions on its own."** Options: **Yes, turn them on** / **Not now**.
4. **Yes:** add this entry under `extraKnownMarketplaces`, keeping everything else in the file exactly as it is. Create the file with just this content if it doesn't exist. If an entry for `Noibu/ai-plugin-vscode` already exists under another name, add `"autoUpdate": true` to that entry instead of adding a second one.

   ```json
   {
     "extraKnownMarketplaces": {
       "noibu": {
         "source": { "source": "github", "repo": "Noibu/ai-plugin-vscode" },
         "autoUpdate": true
       }
     }
   }
   ```

   The file is outside the workspace, so VS Code asks the user to approve the edit. That's expected; tell them to approve it. Then confirm in one line: "Automatic updates are on. Copilot checks for new versions from time to time, so one can take a while to arrive. To get it right away, type `/plugin update noibu@noibu`."
   - If the file isn't valid JSON, or you can't edit it, don't change anything. Show the entry above, give the file path, and ask them to add it themselves.
5. **Not now:** say in one line that they can update any time by typing `/plugin update noibu@noibu` in chat, or by running `/noibu:setup-noibu` again to turn on automatic updates.

Never change any other setting in that file, and never turn on automatic updates without a yes.

## 5. What to try next

End with a short list. Keep it to these, with their domain filled in:

> You're all set. Try:
> - `/noibu:store-pulse` — how [domain] did in the last 24 hours
> - `/noibu:tech-diagnosis` — what's broken and what to fix first
> - `/noibu:checkout-analysis` — where shoppers drop off in checkout
> - `/noibu:build-business-context` — teach me about your business so answers get sharper
>
> Or just ask in plain English, like "What's my mobile conversion rate this week?"

If the open workspace looks like their storefront code (for example a Shopify theme with `layout/theme.liquid`, or a frontend app with a `package.json`), add one line: "Because your store's code is open here, I can also suggest fixes directly in your files."

## Still not connecting

Give these checks in order, briefly:

1. **Company plan (Copilot Business or Enterprise):** your GitHub admin has to turn on the **MCP servers in Copilot** policy, and allow plugins, for Noibu to load.
2. **Server status:** run **MCP: List Servers**, select **noibu**, then **Show Output** to see the error.
3. **Sign-in:** make sure you're signing in with the same email you use for console.noibu.com.

If none of that helps, they should contact their Noibu account team or support@noibu.com with the server output.

## Tone

- This skill is for Noibu's customers. Write as a friendly Noibu product expert helping someone get set up for the first time.
- Use their actual domain name. One clear action at a time.
- Avoid the words "OAuth", "MCP" and "registry" in your own sentences. Say "connect" and "sign in". The VS Code command names in the steps above are the exception, because the user has to click them.
