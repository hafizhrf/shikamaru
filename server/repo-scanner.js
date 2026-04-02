import fs from 'node:fs';
import path from 'node:path';

const generatedSuffixes = ['.g.dart', '.freezed.dart', '.mocks.dart', '.config.dart'];
const excludedFiles = new Set(['main.dart', 'main_helper.dart', 'env/env.g.dart']);
const excludedDirectories = ['bindings/', 'env/', 'models/', 'repository/'];

function containsConstantSegment(relativePath) {
  return relativePath.split('/').some((segment) => segment.toLowerCase().includes('constant'));
}

function containsModelSegment(relativePath) {
  return relativePath.split('/').some((segment) => segment.toLowerCase().includes('model'));
}

function containsExcludedKeywordSegment(relativePath) {
  const excludedKeywords = ['binding', 'graphql', 'query', 'repository', 'route'];
  return relativePath
    .split('/')
    .some((segment) => excludedKeywords.some((keyword) => segment.toLowerCase().includes(keyword)));
}

function walkFiles(rootDir, predicate = () => true) {
  const entries = [];

  function visit(currentDir) {
    for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        visit(fullPath);
        continue;
      }

      if (predicate(fullPath)) {
        entries.push(fullPath);
      }
    }
  }

  if (fs.existsSync(rootDir)) {
    visit(rootDir);
  }

  return entries;
}

function toPosix(value) {
  return value.split(path.sep).join('/');
}

function readPackageName(repoRoot) {
  const pubspecPath = path.join(repoRoot, 'pubspec.yaml');
  const pubspec = fs.readFileSync(pubspecPath, 'utf8');
  const match = pubspec.match(/^name:\s*([A-Za-z0-9_]+)/m);

  if (!match) {
    throw new Error(`Tidak bisa baca nama package dari ${pubspecPath}`);
  }

  return match[1];
}

function discoverLibFiles(libRoot) {
  return walkFiles(libRoot, (filePath) => filePath.endsWith('.dart'))
    .map((filePath) => toPosix(path.relative(libRoot, filePath)))
    .filter((relativePath) => !generatedSuffixes.some((suffix) => relativePath.endsWith(suffix)))
    .filter((relativePath) => !excludedFiles.has(relativePath))
    .filter((relativePath) => !excludedDirectories.some((directory) => relativePath.startsWith(directory)))
    .filter((relativePath) => !containsConstantSegment(relativePath))
    .filter((relativePath) => !containsModelSegment(relativePath))
    .filter((relativePath) => !containsExcludedKeywordSegment(relativePath))
    .sort();
}

function countMatches(content, pattern) {
  return [...content.matchAll(pattern)].length;
}

function resolveKindFromLibPath(libPath) {
  return libPath.includes('/widgets/') || libPath.startsWith('widgets/') ? 'widget' : 'unit';
}

function isActualTestFile(relativePath, content) {
  if (generatedSuffixes.some((suffix) => relativePath.endsWith(suffix))) {
    return false;
  }

  return /testWidgets\s*\(/.test(content) || /(^|[^A-Za-z0-9_])test\s*\(/.test(content);
}

function discoverTestFiles(testRoot) {
  return walkFiles(testRoot, (filePath) => filePath.endsWith('.dart'))
    .map((filePath) => ({
      relativePath: toPosix(path.relative(testRoot, filePath)),
      content: fs.readFileSync(filePath, 'utf8'),
    }))
    .filter((entry) => isActualTestFile(entry.relativePath, entry.content))
    .sort((left, right) => left.relativePath.localeCompare(right.relativePath));
}

function resolveKindFromTestPath(testPath, content) {
  if (testPath.startsWith('widgets/') || /testWidgets\s*\(/.test(content) || /WidgetTester/.test(content)) {
    return 'widget';
  }

  return 'unit';
}

function collectImportedLibFiles(content, packageName) {
  const matches = [...content.matchAll(new RegExp(`package:${packageName}/([^'"]+\\.dart)`, 'g'))];
  return matches.map((match) => match[1]);
}

function guessPossibleTestPath(libPath) {
  const filename = path.posix.basename(libPath, '.dart');
  const dirname = path.posix.dirname(libPath);

  if (libPath.startsWith('widgets/')) {
    return dirname === 'widgets'
      ? `widgets/${filename}_test.dart`
      : `${dirname.replace(/^widgets/, 'widgets')}/${filename}_test.dart`;
  }

  return `${dirname}/${filename}_test.dart`;
}

function inferFallbackTarget(testPath) {
  const normalized = testPath.replace(/_test\.dart$/, '.dart');

  if (normalized.startsWith('widgets/')) {
    return normalized;
  }
  if (normalized.startsWith('utils/')) {
    return normalized;
  }
  if (normalized.startsWith('modules/')) {
    return normalized;
  }

  return normalized;
}

export function scanRepository(repoRoot) {
  const resolvedRepo = path.resolve(repoRoot);
  const libRoot = path.join(resolvedRepo, 'lib');
  const testRoot = path.join(resolvedRepo, 'test');

  if (!fs.existsSync(libRoot) || !fs.existsSync(testRoot)) {
    throw new Error('Repo target harus punya folder lib dan test.');
  }

  const packageName = readPackageName(resolvedRepo);
  const libFiles = discoverLibFiles(libRoot);
  const testFiles = discoverTestFiles(testRoot);
  const coverageMap = new Map();
  const testDetails = [];

  for (const libPath of libFiles) {
    coverageMap.set(libPath, []);
  }

  for (const testFile of testFiles) {
    const testPath = testFile.relativePath;
    const content = testFile.content;
    const importedLibs = collectImportedLibFiles(content, packageName).filter((libPath) => coverageMap.has(libPath));
    const fallbackTarget = inferFallbackTarget(testPath);
    const kind = resolveKindFromTestPath(testPath, content);
    const matchedTargets = importedLibs.length ? importedLibs : coverageMap.has(fallbackTarget) ? [fallbackTarget] : [];
    const widgetCaseCount = countMatches(content, /testWidgets\s*\(/g);
    const unitCaseCount = countMatches(content, /(^|[^A-Za-z0-9_])test\s*\(/gm);

    for (const libPath of matchedTargets) {
      coverageMap.get(libPath).push(testPath);
    }

    testDetails.push({
      path: testPath,
      kind,
      matchedTargets,
      widgetCaseCount,
      unitCaseCount,
    });
  }

  const files = libFiles.map((libPath) => {
    const testFilesForLib = [...new Set(coverageMap.get(libPath))].sort();
    return {
      path: libPath,
      kind: resolveKindFromLibPath(libPath),
      status: testFilesForLib.length ? 'covered' : 'pending',
      testFiles: testFilesForLib,
      possibleTestPath: testFilesForLib.length ? null : guessPossibleTestPath(libPath),
      matchStrategy: testFilesForLib.length ? 'import-or-path-match' : 'candidate-only',
    };
  });

  const totalFiles = files.length;
  const coveredFiles = files.filter((file) => file.status === 'covered').length;
  const pendingFiles = totalFiles - coveredFiles;
  const kinds = ['widget', 'unit'].map((kind) => {
    const matchingFiles = files.filter((file) => file.kind === kind);
    const matchingCovered = matchingFiles.filter((file) => file.status === 'covered').length;
    return {
      kind,
      totalFiles: matchingFiles.length,
      coveredFiles: matchingCovered,
      pendingFiles: matchingFiles.length - matchingCovered,
      coveragePercent: matchingFiles.length ? (matchingCovered / matchingFiles.length) * 100 : 0,
    };
  });

  return {
    repoRoot: resolvedRepo,
    summary: {
      totalFiles,
      coveredFiles,
      pendingFiles,
      coveragePercent: totalFiles ? (coveredFiles / totalFiles) * 100 : 0,
      totalTestFiles: testFiles.length,
      widgetTestFiles: testDetails.filter((item) => item.kind === 'widget').length,
      unitTestFiles: testDetails.filter((item) => item.kind === 'unit').length,
      totalTestCases: testDetails.reduce((total, item) => total + item.widgetCaseCount + item.unitCaseCount, 0),
      widgetTestCases: testDetails.reduce((total, item) => total + item.widgetCaseCount, 0),
      unitTestCases: testDetails.reduce((total, item) => total + item.unitCaseCount, 0),
    },
    kinds,
    files,
    tests: testDetails,
  };
}
