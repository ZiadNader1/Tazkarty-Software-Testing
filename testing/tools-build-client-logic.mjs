/**
 * Transpiles the pure client logic files the catalogue needs (TC-C-08, TC-C-09)
 * from TypeScript to ES modules, so the Jest suite can import the real client
 * functions instead of a copy. Run: node tools-build-client-logic.mjs
 */
import ts from '../Frontend/tazkarty-frontend/node_modules/typescript/lib/typescript.js';
import fs from 'fs';
import path from 'path';

const files = [
  'Frontend/tazkarty-frontend/src/app/core/models/seat-map.types.ts',
  'Frontend/tazkarty-frontend/src/app/core/logic/seat-validation.ts',
];
const root = path.resolve('..');
const outDir = path.resolve('.tsbuild');

for (const rel of files) {
  const src = fs.readFileSync(path.join(root, rel), 'utf8');
  const out = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, verbatimModuleSyntax: false },
    fileName: rel,
  });
  const dest = path.join(outDir, path.basename(rel).replace('.ts', '.mjs'));
  fs.mkdirSync(outDir, { recursive: true });
  // rewrite the type import to the transpiled sibling
  fs.writeFileSync(dest, out.outputText.replace("'../models/seat-map.types'", "'./seat-map.types.mjs'"));
  console.log('wrote', dest);
}
