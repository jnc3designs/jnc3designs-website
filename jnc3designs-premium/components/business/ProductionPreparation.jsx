const settings=[
  ["NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY","Config","Live production Clerk publishable key"],
  ["CLERK_SECRET_KEY","Secret","Live production Clerk server key"],
  ["JNC_OWNER_USER_ID","Config","Your actual production Clerk user ID (may differ from Preview)"],
  ["JNC_BUSINESS_REDIS_URL","Config","Dedicated production business Redis HTTPS REST URL"],
  ["JNC_BUSINESS_REDIS_TOKEN","Secret","Dedicated production business Redis REST token"],
  ["JNC_BACKUP_SIGNING_KEY","Secret","32 random bytes encoded as 64 hex characters; store securely outside Vercel too"],
  ["JNC_ENABLE_PRODUCTION_WRITES","Config","false — keep locked"],
  ["JNC_ENABLE_PROTECTED_RESTORE","Config","false — keep locked"],
];
export default function ProductionPreparation({environment,configuration}){
  return <section className="cc-panel biz-section" id="production-preparation">
    <div className="cc-section-heading"><div><h2>Production environment preparation</h2><p>Forge #141 · owner-approved clean start plan</p></div></div>
    <div className="biz-success"><strong>Clean production workspace selected — January 1, 2027</strong><p>Keep Preview test records. Start Production only after its target and legacy data have been checked. No migration, deletion or activation is authorized by this decision.</p></div>
    {environment==="Preview"?<div className="cc-notice">Preview storage remains unchanged. This page does not inspect Production or change provider configuration.</div>:<div className="release-counts"><div><span>Separate business Redis configuration</span><strong style={{fontSize:"1rem"}}>{configuration.storageBoundary?.dedicated?"Present":"Missing or not distinct"}</strong></div><div><span>Existing legacy store configuration</span><strong style={{fontSize:"1rem"}}>{configuration.storageBoundary?.legacyConfigured?"Present":"Missing"}</strong></div><div><span>Business write configuration</span><strong style={{fontSize:"1rem"}}>{configuration.writesEnabled?"Enabled; runtime checks still apply":"Locked"}</strong></div></div>}
    <h3 className="launch-subheading">Production-only configuration plan</h3>
    <p>Review Clerk production instance and domain, then review existing Redis and Vercel plan limits before configuring a dedicated business database. Do not add production secrets to Preview, Development, code, or chat.</p>
    <div className="biz-table-wrap"><table className="biz-table"><thead><tr><th>Variable name</th><th>Type</th><th>Purpose / initial value</th></tr></thead><tbody>{settings.map(([name,type,purpose])=><tr key={name}><td><code>{name}</code></td><td>{type}</td><td style={{whiteSpace:"normal",minWidth:180}}>{purpose}</td></tr>)}</tbody></table></div>
    <p><strong>Preserve existing Bridge configuration:</strong> <code>KV_REST_API_URL</code>, <code>KV_REST_API_TOKEN</code> and <code>JNC_BRIDGE_API_KEY</code>. Production business storage must have a different endpoint and credential; no fallback to the old store. Preview continues using its original branch-scoped storage.</p>
    <p className="cc-muted">In Production, the safety gate checks the dedicated store and existence of the same owner's legacy workspace key. Writes and restores are blocked if that key exists or the check fails. Other owner IDs and unscoped legacy records require manual review. Configuration presence is not a connectivity, billing or isolation audit. Do not change settings or redeploy until the plan is reviewed.</p>
  </section>;
}
