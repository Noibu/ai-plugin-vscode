const fs = require("node:fs");
const path = require("node:path");

const root = process.argv[2] ?? path.resolve(__dirname, "../..");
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

const [major, minor, patch] = pluginVersion;
if (patch === Number.MAX_SAFE_INTEGER) {
  throw new Error("Plugin patch version cannot be incremented safely");
}

const nextVersion = `${major}.${minor}.${patch + 1}`;
plugin.manifest.version = nextVersion;
marketplacePlugin.version = nextVersion;
for (const { filePath, manifest } of [plugin, marketplace]) {
  fs.writeFileSync(filePath, `${JSON.stringify(manifest, null, 2)}\n`);
}

console.log(`Bumped plugin version ${currentVersion} -> ${nextVersion}`);
