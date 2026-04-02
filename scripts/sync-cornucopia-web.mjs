import fs from "node:fs/promises";
import path from "node:path";

const repoRoot = process.cwd();
const sourceRoot = path.join(repoRoot, "widget_documentation", "cornucopia", "build", "web");
const targetRoot = path.join(repoRoot, "public", "widget-doc");

async function copyDirectory(source, target) {
  await fs.mkdir(target, { recursive: true });
  const entries = await fs.readdir(source, { withFileTypes: true });

  for (const entry of entries) {
    const sourcePath = path.join(source, entry.name);
    const targetPath = path.join(target, entry.name);

    if (entry.isDirectory()) {
      await copyDirectory(sourcePath, targetPath);
      continue;
    }

    await fs.copyFile(sourcePath, targetPath);
  }
}

async function removeChildren(target) {
  const entries = await fs.readdir(target, { withFileTypes: true }).catch(() => []);

  for (const entry of entries) {
    await fs.rm(path.join(target, entry.name), { recursive: true, force: true }).catch(() => {});
  }
}

async function main() {
  const hasBuild = await fs
    .access(sourceRoot)
    .then(() => true)
    .catch(() => false);

  if (!hasBuild) {
    console.log("Cornucopia build/web not found. Keeping placeholder page.");
    return;
  }

  await fs.mkdir(targetRoot, { recursive: true });
  await removeChildren(targetRoot);
  await copyDirectory(sourceRoot, targetRoot);
  const indexPath = path.join(targetRoot, "index.html");
  const indexHtml = await fs.readFile(indexPath, "utf8");
  const patchedHtml = indexHtml
    .replace('<base href="/">', '<base href="/widget-doc/">')
    .replace(
      /var serviceWorkerVersion = .*?;\r?\n/,
      "",
    )
    .replace(
      /if \('serviceWorker' in navigator\) \{[\s\S]*?\} else \{\r?\n\s*\/\/ Service workers not supported\. Just drop the <script> tag\.\r?\n\s*loadMainDartJs\(\);\r?\n\s*\}/,
      "loadMainDartJs();",
    );
  await fs.writeFile(indexPath, patchedHtml, "utf8");
  console.log(`Synced Cornucopia web assets to ${targetRoot}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
