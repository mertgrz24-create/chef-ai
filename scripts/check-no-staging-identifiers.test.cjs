const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs'), os = require('node:os'), path = require('node:path')
const { scan } = require('./check-no-staging-identifiers.cjs')

// Fixtures are assembled at runtime so this file never matches the patterns itself.
const join = (...parts) => parts.join('')
const leaks = {
  'supabase.md': join('url: https://', 'abcdefghij', 'klmnopqrst', '.supabase.co'),
  'key.json': join('{"anon":"sb_', 'publishable_', 'A1b2C3d4E5f6G7h8I9j0K"}'),
  'vercel.cjs': join("const id='prj_", 'A1b2C3d4E5f6G7h8I9j0K', "'"),
  'preview.txt': join('https://app-abc123-owner', '-projects.vercel.app'),
  'staging.txt': join('https://chef-ai-', 'staging-xyz.vercel.app'),
  'exact.txt': 'contains my-local-only-value',
}
const allowed = {
  'placeholder.md': 'https://<staging-project-ref>.supabase.co and <staging-api-host>',
  'fixture.cjs': join("'https://fixture-staging-ref", ".supabase.co' 'https://other-project", ".supabase.co'"),
  'synthetic.json': join('"sb_', 'publishable_synthetic_local_artifact_only"'),
  'site.md': 'https://example.vercel.app',
}

test('flags hosted identifiers and exact local values, allows placeholders and fixtures', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'chef-identifiers-'))
  try {
    for (const [name, text] of Object.entries({ ...leaks, ...allowed })) fs.writeFileSync(path.join(dir, name), text)
    const findings = scan(dir, [...Object.keys(leaks), ...Object.keys(allowed)], ['my-local-only-value'])
    for (const name of Object.keys(leaks)) assert.ok(findings.some(f => f.startsWith(name + ':')), name)
    for (const name of Object.keys(allowed)) assert.ok(!findings.some(f => f.startsWith(name + ':')), name)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
