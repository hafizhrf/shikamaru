import fs from "node:fs/promises";
import path from "node:path";

const repoRoot = process.cwd();
const vembraceWidgetsRoot = path.join(repoRoot, "..", "vembrace", "lib", "widgets");
const cornucopiaRoot = path.join(repoRoot, "widget_documentation", "cornucopia", "lib");
const cornucopiaWidgetsRoot = path.join(cornucopiaRoot, "widgets");

async function listFiles(root) {
  const entries = await fs.readdir(root, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const fullPath = path.join(root, entry.name);
      if (entry.isDirectory()) {
        return listFiles(fullPath);
      }
      return fullPath;
    }),
  );

  return files.flat();
}

async function ensureDirectory(filePath) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
}

async function main() {
  const cornucopiaFiles = await listFiles(cornucopiaRoot);
  const existingNames = new Set(
    cornucopiaFiles.map((filePath) => path.basename(filePath).toLowerCase()),
  );

  const widgetFiles = await listFiles(vembraceWidgetsRoot);
  const missingFiles = widgetFiles.filter(
    (filePath) => !existingNames.has(path.basename(filePath).toLowerCase()),
  );

  if (!missingFiles.length) {
    console.log("No missing widget files detected.");
    return;
  }

  let copied = 0;

  for (const sourcePath of missingFiles) {
    const relativePath = path.relative(vembraceWidgetsRoot, sourcePath);
    const targetPath = path.join(cornucopiaWidgetsRoot, relativePath);
    await ensureDirectory(targetPath);
    await fs.copyFile(sourcePath, targetPath);
    copied += 1;
    console.log(`Copied ${relativePath}`);
  }

  console.log(`Copied ${copied} widget file(s) into Cornucopia.`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
