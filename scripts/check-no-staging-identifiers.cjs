// Fails when a tracked file contains a hosted-environment identifier.
// Staging/production Supabase refs, publishable keys, Vercel hosts and project IDs live only
// in ignored local files (mobile/.env.local, backend/.env.local) and hosting settings.
// Patterns are generic so this file never contains a real value. Run locally, it also looks
// for the exact CHEF_STAGING_* values from your ignored .env.local files.
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')

const PATTERNS = [
  ['Supabase project host', /(?<![A-Za-z0-9-])[a-z0-9]{20}\.supabase\.co/g],
  ['Supabase API key', /\bsb_(?:publishable|secret)_(?!synthetic)[A-Za-z0-9_-]{20,}/g],
  ['Vercel project ID', /\bprj_[A-Za-z0-9]{20,}/g],
  ['Vercel team deployment host', /[a-z0-9-]+-projects\.vercel\.app/g],
  ['Chef-AI staging host', /chef-ai-staging[a-z0-9-]*\.vercel\.app/g],
]

function localValues(root) {
  const values = new Set()
  for (const file of ['mobile/.env.local', 'backend/.env.local']) {
    let text
    try { text = fs.readFileSync(path.join(root, file), 'utf8') } catch { continue }
    for (const line of text.split(/\r?\n/)) {
      const match = /^(CHEF_STAGING_[A-Z_]+)=(.+)$/.exec(line.trim())
      if (!match) continue
      const value = match[2].trim().replace(/^['"]|['"]$/g, '')
      if (value.length < 8) continue
      values.add(value)
      try { values.add(new URL(value).host) } catch {}
    }
  }
  return [...values]
}

function scan(root, files, exact = []) {
  const findings = []
  for (const file of files) {
    let text
    try { text = fs.readFileSync(path.join(root, file)) } catch { continue }
    if (text.length > 5_000_000 || text.includes(0)) continue
    text = text.toString('utf8')
    for (const [label, pattern] of PATTERNS) {
      pattern.lastIndex = 0
      if (pattern.test(text)) findings.push(`${file}: ${label}`)
    }
    if (exact.some(value => text.includes(value))) findings.push(`${file}: value from a local .env.local`)
  }
  return findings
}

module.exports = { PATTERNS, scan }

if (require.main === module) {
  const root = path.resolve(__dirname, '..')
  const files = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean)
  const findings = scan(root, files, localValues(root))
  if (findings.length) {
    console.error('Hosted-environment identifiers found in tracked files (values hidden):')
    for (const finding of findings) console.error('  ' + finding)
    console.error('Move them to an ignored .env.local file or hosting settings, or use a <placeholder>.')
    process.exit(1)
  }
  console.log(`No hosted-environment identifiers in ${files.length} tracked files.`)
}
