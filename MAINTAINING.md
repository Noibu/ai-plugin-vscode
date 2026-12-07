# Maintaining this plugin

## Install link

The install button uses a `vscode.dev/redirect` URL around VS Code's `vscode://` install link because GitHub and many help centers strip `vscode://` links. The redirect page drops everything after the first `&`, so the `&` before `plugin=` must be double-encoded (`%2526`). Generate the URL with:

```python
from urllib.parse import quote

inner = "vscode://chat-plugin/install?source=" + quote("Noibu/ai-plugin-vscode", safe="") + quote("&", safe="") + "plugin=noibu"
print("https://vscode.dev/redirect?url=" + quote(inner, safe=""))
```

## Syncing upstream skills

The skills are adapted from Noibu's [Copilot Cowork plugin](https://github.com/Noibu/ai-plugin-copilot-cowork) and [Claude plugin](https://github.com/Noibu/ai-plugin). When syncing upstream changes, preserve VS Code-specific changes marked with `<!-- overlay: vscode ... -->` comments. Shared host rules are in [`skills/querying-noibu-data/references/vscode-runtime.md`](./skills/querying-noibu-data/references/vscode-runtime.md).

## Automatic versioning

Pushes to `main` run [`.github/workflows/auto-version-bump.yml`](./.github/workflows/auto-version-bump.yml). The workflow increments the patch version in `plugin.json` and `.github/plugin/marketplace.json`, updates `skillVersion` values across `skills/`, and commits the changes to `main`. A concurrency group serializes version bumps; the retry loop is a backup for competing pushes.

The [validation workflow](./.github/workflows/validate-plugin-version.yml) checks that the manifests and skill tags agree on pull requests and pushes to `main`. Run `node .github/scripts/bump-plugin-version.js --check` locally to perform the same check.

The bump workflow uses the default `GITHUB_TOKEN` to push directly to `main`. If branch protection or a ruleset is added that blocks this push, update the workflow's authentication or ruleset configuration.
