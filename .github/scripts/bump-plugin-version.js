const fs = require("node:fs");
const path = require("node:path");

const args = process.argv.slice(2);
const rootArgs = args.filter((arg) => arg !== "--check");
const checkArgs = args.filter((arg) => arg === "--check");
if (
  args.some((arg) => arg.startsWith("--") && arg !== "--check") ||
  rootArgs.length > 1 ||
  checkArgs.length > 1
) {
  throw new Error("Usage: node bump-plugin-version.js [root] [--check]");
}
const rootArg = rootArgs[0];
const root = rootArg ?? path.resolve(__dirname, "../..");
const checkOnly = args.includes("--check");

function readManifest(manifestPath) {
  const filePath = path.join(root, manifestPath);
  const manifest = JSON.parse(fs.readFileSync(filePath, "utf8"));

  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    throw new Error(`${manifestPath} must contain a JSON object`);
  }

  return { filePath, manifest };
}

function parseVersion(version, manifestPath) {
  const match =
    typeof version === "string" &&
    /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(version);
  if (!match) {
    throw new Error(`${manifestPath} must contain a stable x.y.z version`);
  }

  const [major, minor, patch] = match.slice(1).map(Number);
  if (![major, minor, patch].every(Number.isSafeInteger)) {
    throw new Error(`${manifestPath} version components must be safe integers`);
  }

  return [major, minor, patch];
}

function skillMarkdownFiles(directory) {
  return fs
    .readdirSync(directory, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((entry) => {
      const filePath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        return skillMarkdownFiles(filePath);
      }
      return entry.isFile() && entry.name.endsWith(".md") ? [filePath] : [];
    });
}

function assertSkillVersions(expectedVersion) {
  const pattern = /(\bskillVersion\s*:\s*["'])([^"']*)(["'])/g;
  const mismatches = [];

  for (const filePath of skillMarkdownFiles(path.join(root, "skills"))) {
    const contents = fs.readFileSync(filePath, "utf8");
    for (const match of contents.matchAll(pattern)) {
      if (match[2] !== `vscode:${expectedVersion}`) {
        const line = contents.slice(0, match.index).split("\n").length;
        mismatches.push(
          `${path.relative(root, filePath)}:${line} has ${match[2]}`,
        );
      }
    }
  }

  if (mismatches.length > 0) {
    throw new Error(
      `Skill version tags must match plugin.json (${expectedVersion}):\n${mismatches.join("\n")}`,
    );
  }
}

function updateSkillVersions(version) {
  const pattern = /(\bskillVersion\s*:\s*["'])[^"']*(["'])/g;
  for (const filePath of skillMarkdownFiles(path.join(root, "skills"))) {
    const contents = fs.readFileSync(filePath, "utf8");
    const updated = contents.replace(
      pattern,
      (_match, prefix, quote) => `${prefix}vscode:${version}${quote}`,
    );
    if (updated !== contents) {
      fs.writeFileSync(filePath, updated);
    }
  }
}

const plugin = readManifest("plugin.json");
const marketplace = readManifest(".github/plugin/marketplace.json");
const marketplacePlugin = Array.isArray(marketplace.manifest.plugins)
  ? marketplace.manifest.plugins.find(
      ({ name }) => name === plugin.manifest.name,
    )
  : undefined;
if (!marketplacePlugin) {
  throw new Error("Marketplace must contain the plugin declared in plugin.json");
}

const pluginVersion = parseVersion(plugin.manifest.version, "plugin.json");
const marketplaceVersion = parseVersion(
  marketplacePlugin.version,
  ".github/plugin/marketplace.json",
);
const currentVersion = pluginVersion.join(".");
if (marketplaceVersion.join(".") !== currentVersion) {
  throw new Error("Plugin manifests must have matching versions before bumping");
}

if (checkOnly) {
  assertSkillVersions(currentVersion);
  console.log(`Plugin manifests and skill tags match ${currentVersion}`);
  process.exit(0);
}

const [major, minor, patch] = pluginVersion;
if (patch === Number.MAX_SAFE_INTEGER) {
  throw new Error("Plugin patch version cannot be incremented safely");
}

const nextVersion = `${major}.${minor}.${patch + 1}`;
plugin.manifest.version = nextVersion;
marketplacePlugin.version = nextVersion;
updateSkillVersions(nextVersion);
assertSkillVersions(nextVersion);
for (const { filePath, manifest } of [plugin, marketplace]) {
  fs.writeFileSync(filePath, `${JSON.stringify(manifest, null, 2)}\n`);
}

console.log(`Bumped plugin version ${currentVersion} -> ${nextVersion}`);
