# Noibu AI Plugin for VS Code

Official Noibu plugin for GitHub Copilot in VS Code. Ask about your store's sessions, conversion, errors and page speed in Copilot Chat. Because Copilot is working in your store's code, you can go straight from a Noibu finding to a fix in your own files.

## Install

**[Install in VS Code](https://vscode.dev/redirect?url=vscode%3A%2F%2Fchat-plugin%2Finstall%3Fsource%3DNoibu%252Fai-plugin-vscode%2526plugin%3Dnoibu)**

Then open Copilot Chat in **Agent** mode and type:

```
/noibu:setup-noibu
```

It signs you in to Noibu, picks your store and checks that data is flowing. That's the whole setup: no config files, no API keys.

**If the install link doesn't open VS Code:** open the Command Palette (`Cmd+Shift+P` / `Ctrl+Shift+P`), run **Chat: Install Plugin from Source**, and enter `Noibu/ai-plugin-vscode`.

### Updates

`/noibu:setup-noibu` offers to turn on automatic updates for you. To do it yourself, add this to `~/.copilot/settings.json` (`%USERPROFILE%\.copilot\settings.json` on Windows), keeping anything already in the file:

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

Copilot then installs new versions on its own. It doesn't check every time you open a chat, so a new version can take a while to arrive. To get it right away, type `/plugin update noibu@noibu` in Copilot Chat.

Copilot only updates plugins from added marketplaces like this one when `autoUpdate` is on. Admins on Copilot Business or Enterprise can turn it on for everyone by setting `autoUpdate: true` on the `noibu` marketplace in enterprise managed settings.

### Requirements

- VS Code with GitHub Copilot, signed in to GitHub.
- A Noibu login with access to your store.
- **Copilot Business or Enterprise:** your GitHub org admin must turn on the **MCP servers in Copilot** policy (off by default), and allow agent plugins if your org restricts them.

## What's included

| Skill | What it does |
|---|---|
| `/noibu:setup-noibu` | Sign in to Noibu, pick your store, confirm data is flowing, turn on automatic updates |
| `/noibu:store-pulse` | At-a-glance store health for the last 24 hours |
| `/noibu:tech-diagnosis` | Errors and Core Web Vitals, with root cause, and a fix in your code when it's open in VS Code |
| `/noibu:checkout-analysis` | Checkout funnel drop-off, payment and delivery mix, checkout errors |
| `/noibu:product-analysis` | Product and collection performance, views without sales |
| `/noibu:segment-analysis` | Channel, device and country performance |
| `/noibu:accessibility-audit` | WCAG 2.1 AA audit of your top pages, with optional fix PRs |
| `/noibu:ab-testing` | Evidence-backed A/B test ideas, created as Noibu drafts on request |
| `/noibu:build-business-context` | Teaches Noibu about your business so every answer gets sharper |
| `querying-noibu-data` | Shared query rules the other skills load automatically (hidden from the `/` menu) |

Plugin skills are namespaced, so type `/noibu:` to see them all in the chat menu. You don't have to use a slash command, though: ask in plain English ("What's my mobile conversion rate this week?") and Copilot picks the right skill.

Reports and exports are saved in your workspace under `noibu/`.

## Good to know

- Noibu tools only run in **Agent** mode.
- Each teammate signs in with their own Noibu login.
- `/noibu:accessibility-audit` scans pages in VS Code's built-in browser, so there's nothing extra to install. If your VS Code doesn't offer browser tools, it will ask you to add the Playwright MCP server.
- The Noibu skills tell Copilot never to commit, push, merge or deploy unless you ask, and VS Code asks before running terminal commands.

## Troubleshooting

- **Noibu tools missing:** run **MCP: List Servers** → **noibu** → **Start Server**, sign in, then start a new Agent-mode chat.
- **No sign-in prompt:** on Copilot Business or Enterprise, confirm the MCP policy is on for your org.
- **Anything else:** **MCP: List Servers** → **noibu** → **Show Output**. Review the output and redact sensitive information before sharing it with your Noibu contact or support@noibu.com.

## Credits

The skills are adapted from Noibu's [Copilot Cowork plugin](https://github.com/Noibu/ai-plugin-copilot-cowork) and [Claude plugin](https://github.com/Noibu/ai-plugin).

## License

MIT
