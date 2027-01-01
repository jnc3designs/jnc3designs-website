export function estimateDailyOperations({bridgeHours,watchHours,watchTabs,workspaceReads,mutations,production=false}){
  const limit=(n,max)=>Math.min(max,Math.max(0,Number.isFinite(Number(n))?Number(n):0));
  const bridge=Math.round(limit(bridgeHours,24)*60),watch=Math.round(limit(watchHours,24)*60*limit(watchTabs,20));
  const reads=Math.round(limit(workspaceReads,10000)),writes=Math.round(limit(mutations,10000));
  // Mutation uses GET + EVAL; EVAL internally performs GET + SET. Provider billing may differ.
  return {bridge,watch,reads,writes,requests:bridge+watch+reads+writes,redisCalls:bridge+watch+reads+(production?3:2)*writes};
}
