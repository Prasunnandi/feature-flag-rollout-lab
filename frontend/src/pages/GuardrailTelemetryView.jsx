import React from 'react';
import { 
  Activity, 
  ShieldAlert, 
  CheckCircle2, 
  AlertTriangle, 
  Zap, 
  Clock, 
  TrendingUp,
  Server
} from 'lucide-react';

export default function GuardrailTelemetryView({ flags }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center space-x-2">
            <Activity className="w-5 h-5 text-blue-400" />
            <span>Guardrail Performance & Anomaly Telemetry</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Real-time circuit breakers monitoring service SLAs and automated rollout halting.
          </p>
        </div>

        <div className="flex items-center space-x-2 text-xs">
          <span className="font-mono bg-blue-950/80 text-blue-300 border border-blue-800/60 px-2.5 py-1 rounded-lg">
            Evaluation Engine: Low-Latency Bloom Filter
          </span>
        </div>
      </div>

      {/* Flag Telemetry Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-mono text-[11px]">
                <th className="py-3 px-4 font-semibold">Flag Key</th>
                <th className="py-3 px-4 font-semibold">Rollout Traffic</th>
                <th className="py-3 px-4 font-semibold">p99 Latency</th>
                <th className="py-3 px-4 font-semibold">Latency Threshold</th>
                <th className="py-3 px-4 font-semibold">5xx Error Rate</th>
                <th className="py-3 px-4 font-semibold">Circuit Breaker</th>
                <th className="py-3 px-4 font-semibold text-right">Conversion Lift</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
              {flags.map((flag) => {
                const isBreached = flag.guardrailStatus === 'BREACHED_CRITICAL';
                const isWarning = flag.guardrailStatus === 'WARNING';

                return (
                  <tr key={flag.flagKey} className="hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-bold text-slate-200">
                      {flag.flagKey}
                      <span className="text-slate-500 font-sans block text-[10px]">{flag.featureName}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 font-semibold">
                        {flag.rolloutPercentage}%
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={flag.p99LatencyMs > flag.latencyThresholdMs ? 'text-rose-400 font-bold' : 'text-slate-300'}>
                        {flag.p99LatencyMs} ms
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-400">
                      &lt; {flag.latencyThresholdMs} ms
                    </td>
                    <td className="py-3 px-4">
                      <span className={flag.errorRatePct > flag.errorThresholdPct ? 'text-rose-400 font-bold' : 'text-emerald-400'}>
                        {flag.errorRatePct}%
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        isBreached 
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          : isWarning
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      }`}>
                        {flag.guardrailStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className={`font-bold ${
                        flag.conversionLiftPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}>
                        {flag.conversionLiftPct > 0 ? `+${flag.conversionLiftPct}%` : `${flag.conversionLiftPct}%`}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
