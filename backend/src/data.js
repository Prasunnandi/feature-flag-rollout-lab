// Feature Flags & Guardrail Safety Engine Dataset

export const featureFlags = [
  {
    flagKey: "checkout_v3_one_click",
    featureName: "One-Click Express Checkout Flow",
    rolloutPercentage: 25,
    targetCohort: "Beta_VIP",
    state: "CANARY_ACTIVE",
    p99LatencyMs: 145,
    latencyThresholdMs: 250,
    errorRatePct: 0.02,
    errorThresholdPct: 1.0,
    guardrailStatus: "HEALTHY",
    conversionLiftPct: 7.4,
    totalEvaluations24h: 1420000,
    description: "Streamlined single-click checkout bypassing traditional multi-step cart entry"
  },
  {
    flagKey: "ai_smart_search_rerank",
    featureName: "AI Neural Search Query Reranker",
    rolloutPercentage: 10,
    targetCohort: "US_East_Tenants",
    state: "CANARY_ACTIVE",
    p99LatencyMs: 310,
    latencyThresholdMs: 350,
    errorRatePct: 0.48,
    errorThresholdPct: 0.5,
    guardrailStatus: "WARNING",
    conversionLiftPct: 12.1,
    totalEvaluations24h: 890000,
    description: "Embeddings-based semantic reranking of product search results"
  },
  {
    flagKey: "instant_payout_stripe",
    featureName: "Stripe Direct Instant Payouts",
    rolloutPercentage: 50,
    targetCohort: "All_Users",
    state: "GA_HEALTHY",
    p99LatencyMs: 88,
    latencyThresholdMs: 200,
    errorRatePct: 0.01,
    errorThresholdPct: 0.5,
    guardrailStatus: "HEALTHY",
    conversionLiftPct: 5.2,
    totalEvaluations24h: 2100000,
    description: "Real-time debit card disbursements for verified platform sellers"
  },
  {
    flagKey: "realtime_collaborative_cursor",
    featureName: "Websocket Realtime Multiplayer Cursors",
    rolloutPercentage: 0,
    targetCohort: "Internal_Employees",
    state: "KILLSWITCH_TRIPPED",
    p99LatencyMs: 940,
    latencyThresholdMs: 300,
    errorRatePct: 3.85,
    errorThresholdPct: 1.0,
    guardrailStatus: "BREACHED_CRITICAL",
    conversionLiftPct: -14.2,
    totalEvaluations24h: 420000,
    description: "Figma-style multiplayer cursors inside document editor; auto-killed due to Redis socket backpressure"
  },
  {
    flagKey: "modern_dashboard_redesign",
    featureName: "NextGen Analytics Dashboard UI",
    rolloutPercentage: 100,
    targetCohort: "All_Users",
    state: "GA_HEALTHY",
    p99LatencyMs: 64,
    latencyThresholdMs: 200,
    errorRatePct: 0.00,
    errorThresholdPct: 0.5,
    guardrailStatus: "HEALTHY",
    conversionLiftPct: 8.9,
    totalEvaluations24h: 3500000,
    description: "High-performance React 18 / Tailwind analytics experience with instant cached charts"
  }
];

export const userCohorts = [
  { id: "Beta_VIP", name: "Opt-in Beta VIP Customers", userCount: 45000, criteria: "accountTier = 'ENTERPRISE' && betaFlag = true" },
  { id: "Internal_Employees", name: "Internal Staff & QA Dogfooders", userCount: 1200, criteria: "email.endsWith('@company.internal')" },
  { id: "US_East_Tenants", name: "US-East AWS Region Tenants", userCount: 320000, criteria: "geo = 'US-East'" },
  { id: "All_Users", name: "Global Production Traffic", userCount: 2800000, criteria: "100% hash bucketing" }
];
