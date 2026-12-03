// Staging identifiers stay out of Git: they are read from the ignored backend/.env.local.
function stagingIdentity(env, extra = []) {
  const ref = env.CHEF_STAGING_SUPABASE_REF || '', key = env.CHEF_STAGING_PUBLISHABLE_KEY || ''
  if (!/^[a-z0-9]{20}$/.test(ref) || !key.startsWith('sb_publishable_'))
    throw new Error('Missing local staging identity: set CHEF_STAGING_SUPABASE_REF and CHEF_STAGING_PUBLISHABLE_KEY in backend/.env.local.')
  const identity = { ref, url: `https://${ref}.supabase.co`, key }
  const optional = {
    api: 'CHEF_STAGING_API_ORIGIN',
    previewUrl: 'CHEF_STAGING_PREVIEW_URL',
    vercelProjectId: 'CHEF_STAGING_VERCEL_PROJECT_ID',
  }
  for (const field of extra) {
    const value = env[optional[field]]
    if (!value) throw new Error(`Missing ${optional[field]} in backend/.env.local for this staging script.`)
    identity[field] = field === 'vercelProjectId' ? value : new URL(value).origin
  }
  return identity
}
// For manual staging scripts: load backend/.env.local, then return the identity they need.
function loadStagingIdentity(extra = []) {
  require('@next/env').loadEnvConfig(require('node:path').resolve(__dirname, '../..'), true)
  return stagingIdentity(process.env, extra)
}
function assertLocalStaging(env) {
  const staging = stagingIdentity(env)
  const STAGING_REF = staging.ref
  if (env.MOBILE_ENVIRONMENT !== 'staging' ||
      env.NEXT_PUBLIC_SUPABASE_URL !== staging.url)
    throw new Error('Local API requires the isolated staging Supabase environment.')
  for (const name of ['NEXT_PUBLIC_SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY']) {
    const value = env[name]
    if (!value) throw new Error(`Missing local staging ${name}; no production fallback.`)
    if (value.split('.').length === 3) {
      let claims
      try { claims = JSON.parse(Buffer.from(value.split('.')[1], 'base64url').toString()) }
      catch { throw new Error(`Invalid local staging ${name}.`) }
      const role = name === 'SUPABASE_SERVICE_ROLE_KEY' ? 'service_role' : 'anon'
      if (claims.ref !== STAGING_REF || claims.role !== role)
        throw new Error(`Local staging ${name} belongs to the wrong project or role.`)
    } else if (name === 'NEXT_PUBLIC_SUPABASE_ANON_KEY' &&
               value !== staging.key) {
      throw new Error('Unknown staging publishable key; explicitly review key rotations.')
    } else if (name === 'SUPABASE_SERVICE_ROLE_KEY' && !value.startsWith('sb_secret_')) {
      throw new Error('Invalid local staging server key.')
    }
  }
  if (!env.GEMINI_API_KEY) throw new Error('Missing local staging GEMINI_API_KEY; no legacy fallback.')
}
module.exports = { assertLocalStaging, stagingIdentity, loadStagingIdentity }
if (require.main === module) {
  require('@next/env').loadEnvConfig(require('node:path').resolve(__dirname, '../..'), true)
  assertLocalStaging(process.env)
  console.log('Local API: staging only; credentials present; values hidden.')
}
