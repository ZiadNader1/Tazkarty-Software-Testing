/**
 * Turns the Jest JSON report into the execution results table the catalogue
 * asks for: one row per TC id with actual result, status and defect id.
 * Usage: node tools-make-results.mjs /tmp/jest.json results/
 */
import fs from 'fs';
import path from 'path';

const input = process.argv[2] || '/tmp/jest.json';
const outDir = process.argv[3] || 'results';
const report = JSON.parse(fs.readFileSync(input, 'utf8'));

// Defects observed during execution. IDs are local to this run and are mapped
// to the design-document defect register in docs/DEFECTS.md.
const defects = {
  'TC-I-26': { id: 'D-21', note: 're-confirming a booked ticket answers 500; expected a clean 4xx (state invariant holds)' },
  'TC-I-08': { id: 'D-14', note: 'search=( reaches RegExp and answers 500; expected 400 with a validation message' },
};

const rows = [];
for (const suite of report.testResults) {
  for (const t of suite.assertionResults) {
    // Use the test's own title, not the full name: a describe block can name two
    // cases ("TC-I-06 / TC-I-07"), and the full name would then label both rows
    // with the first id.
    const title = t.title;
    const id = (title.match(/TC-[CISA]-\d{2}/) || [])[0];
    if (!id) continue;
    let status;
    if (t.status === 'pending' || t.status === 'skipped' || t.status === 'todo') status = 'Blocked';
    else if (t.status === 'passed') status = 'Pass';
    else status = 'Fail';
    // A test.failing case reports "passed" when the requirement is violated.
    const encodedFailing = (t.failureMessages || []).length === 0 && defects[id] && t.status === 'passed';
    let actual = status === 'Pass'
      ? 'as expected'
      : status === 'Blocked'
        ? 'not executed'
        : 'see failure output';
    if (encodedFailing) {
      status = 'Fail';
      actual = defects[id].note;
    }
    if (id === 'TC-C-10') actual = 'not executed: needs the Angular runtime (@angular/core signals); client Vitest suite is the right runner';
    rows.push({
      id,
      level: id.slice(3, 4),
      title: title.replace(/\s+/g, ' ').slice(0, 120),
      actual,
      status,
      defect: defects[id]?.id || '',
      duration_ms: t.duration ?? '',
    });
  }
}
rows.sort((a, b) => a.id.localeCompare(b.id));

fs.mkdirSync(outDir, { recursive: true });
const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
const csv = ['TC ID,Level,Test,Actual result,Status,Defect ID,Duration (ms)',
  ...rows.map((r) => [r.id, r.level, r.title, r.actual, r.status, r.defect, r.duration_ms].map(esc).join(','))].join('\n');
fs.writeFileSync(path.join(outDir, 'results.csv'), csv + '\n');

const counts = rows.reduce((a, r) => ({ ...a, [r.status]: (a[r.status] || 0) + 1 }), {});
const md = [
  '# CSC411 execution results',
  '',
  `Run date: ${new Date().toISOString()}`,
  `Total cases: ${rows.length} - Pass ${counts.Pass || 0}, Fail ${counts.Fail || 0}, Blocked ${counts.Blocked || 0}, Not run ${counts['Not run'] || 0}`,
  '',
  '| TC ID | Requirement level | Test | Actual result | Status | Defect |',
  '|-------|-------------------|------|---------------|--------|--------|',
  ...rows.map((r) => `| ${r.id} | ${r.level} | ${r.title} | ${r.actual} | ${r.status} | ${r.defect} |`),
  '',
  'Status vocabulary: Pass, Fail, Blocked (prerequisite cannot be met), Not run.',
  '',
  'Note: TC-I-08 is encoded in Jest as `test.failing`, so the suite stays green while the requirement violation is recorded here as a Fail.',
].join('\n');
fs.writeFileSync(path.join(outDir, 'results.md'), md + '\n');
console.log(`wrote ${rows.length} rows to ${outDir}/results.csv and results.md`);
console.log(counts);
