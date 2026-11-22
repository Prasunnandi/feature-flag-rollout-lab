import React, { useState } from 'react';
import { 
  Sliders, 
  Flag, 
  Zap, 
  AlertTriangle, 
  CheckCircle2, 
  Users, 
  Activity, 
  Flame, 
  TrendingUp,
  Percent,
  Search
} from 'lucide-react';

export default function FlagControlCenterView({ flags, onUpdateRollout, onKillswitch }) {
  const [selectedFlag, setSelectedFlag] = useState(flags[0] || null);
  const [sliderVal, setSliderVal] = useState(flags[0]?.rolloutPercentage || 25);
  const [search, setSearch] = useState('');

  const filtered = flags.filter(f => 
    f.featureName.toLowerCase().includes(search.toLowerCase()) ||
    f.flagKey.toLowerCase().includes(search.toLowerCase()) ||
    f.targetCohort.toLowerCase().includes(search.toLowerCase())
  );

  const handleSelect = (flag) => {
    setSelectedFlag(flag);
    setSliderVal(flag.rolloutPercentage);
  };

  const handleSliderChange = (e) => {
    const val = Number(e.target.value);
    setSliderVal(val);
    if (selectedFlag) {
      onUpdateRollout(selectedFlag.flagKey, val);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner KPI Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Active Canary Rollouts</span>
            <Flag className="w-4 h-4 text-blue-400" />
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-blue-400 font-mono">
              {flags.filter(f => f.state === 'CANARY_ACTIVE').length} Flags
            </span>
            <span className="text-xs text-blue-500/80 font-medium">Gradual Stage</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-400">
            Evaluating on user hash cohorts
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>General Availability (GA)</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-emerald-400 font-mono">
              {flags.filter(f => f.state === 'GA_HEALTHY').length} Flags
            </span>
            <span className="text-xs text-emerald-500/80 font-medium">100% Production</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-400">
            Zero active guardrail breaches
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Avg Conversion Lift</span>
            <TrendingUp className="w-4 h-4 text-purple-400" />
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-purple-400 font-mono">+7.8%</span>
            <span className="text-xs text-purple-400/80 font-medium">Aggregated</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-400">
            Statistically significant revenue gains
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Tripped Killswitches</span>
            <Zap className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-rose-400 font-mono">
              {flags.filter(f => f.state === 'KILLSWITCH_TRIPPED').length} Active
            </span>
            <span className="text-xs text-rose-400/80 font-medium">Auto-Contained</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-400">
            Breached p99 or 5xx threshold
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Flag List */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Feature Flag Directory ({flags.length})
            </span>
            <input
              type="text"
              placeholder="Search flags..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-slate-900 border border-slate-800 text-xs text-slate-200 px-2.5 py-1 rounded-lg w-40 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="space-y-3 max-h-[580px] overflow-y-auto pr-1">
            {filtered.map((flag) => {
              const isSelected = selectedFlag?.flagKey === flag.flagKey;
              const isKillswitched = flag.state === 'KILLSWITCH_TRIPPED';
              const isGa = flag.state === 'GA_HEALTHY';

              return (
                <div
                  key={flag.flagKey}
                  onClick={() => handleSelect(flag)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-slate-900 border-blue-500/80 shadow-md ring-1 ring-blue-500/40'
                      : 'bg-slate-900/60 border-slate-800 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-mono text-cyan-400 font-bold text-[11px]">{flag.flagKey}</span>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      isKillswitched 
                        ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                        : isGa
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        : 'bg-blue-500/15 text-blue-300 border border-blue-500/30'
                    }`}>
                      {flag.state}
                    </span>
                  </div>

                  <h4 className="text-xs font-bold text-white leading-snug">{flag.featureName}</h4>

                  <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                    <span className="text-slate-300 font-bold">{flag.rolloutPercentage}% Traffic</span>
                    <span>Cohort: {flag.targetCohort}</span>
                  </div>

                  <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden mt-2">
                    <div 
                      className={`h-full rounded-full transition-all duration-300 ${
                        isKillswitched ? 'bg-rose-500' : isGa ? 'bg-emerald-500' : 'bg-blue-500'
                      }`}
                      style={{ width: `${flag.rolloutPercentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Interactive Rollout Controller & Safety Killswitch */}
        <div className="lg:col-span-7 space-y-4">
          {selectedFlag ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5">
              <div className="flex items-start justify-between border-b border-slate-800 pb-3">
                <div>
                  <div className="flex items-center space-x-2 text-xs">
                    <span className="font-mono text-blue-400 bg-blue-950/60 border border-blue-800/60 px-2 py-0.5 rounded">
                      {selectedFlag.flagKey}
                    </span>
                    <span className="text-slate-400">Target: {selectedFlag.targetCohort}</span>
                  </div>
                  <h3 className="text-base font-bold text-white mt-1.5">{selectedFlag.featureName}</h3>
                  <p className="text-xs text-slate-400 mt-1">{selectedFlag.description}</p>
                </div>

                {selectedFlag.state !== 'KILLSWITCH_TRIPPED' ? (
                  <button
                    onClick={() => onKillswitch(selectedFlag.flagKey)}
                    className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-600/20 transition"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Emergency Killswitch</span>
                  </button>
                ) : (
                  <span className="text-xs text-rose-400 font-semibold px-2.5 py-1 rounded bg-rose-950/50 border border-rose-800/60">
                    Killswitch Engaged (0%)
                  </span>
                )}
              </div>

              {/* Dynamic Rollout Slider Control */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-bold flex items-center space-x-1.5">
                    <Sliders className="w-4 h-4 text-blue-400" />
                    <span>Canary Traffic Allocation Slider</span>
                  </span>
                  <span className="text-xl font-bold font-mono text-blue-400">
                    {sliderVal}%
                  </span>
                </div>

                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={sliderVal}
                  onChange={handleSliderChange}
                  disabled={selectedFlag.state === 'KILLSWITCH_TRIPPED'}
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500 disabled:opacity-50"
                />

                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>0% (Off)</span>
                  <span>10% (Canary)</span>
                  <span>25% (Beta)</span>
                  <span>50% (Cohort)</span>
                  <span>100% (GA)</span>
                </div>
              </div>

              {/* Guardrail Status Card */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 text-xs">
                  <span className="text-slate-400 block text-[11px]">p99 Service Latency</span>
                  <div className="flex items-baseline space-x-2 mt-1">
                    <span className="text-lg font-bold font-mono text-white">{selectedFlag.p99LatencyMs}ms</span>
                    <span className="text-[10px] text-slate-500">Max: {selectedFlag.latencyThresholdMs}ms</span>
                  </div>
                </div>

                <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 text-xs">
                  <span className="text-slate-400 block text-[11px]">5xx Error Rate</span>
                  <div className="flex items-baseline space-x-2 mt-1">
                    <span className={`text-lg font-bold font-mono ${
                      selectedFlag.errorRatePct > selectedFlag.errorThresholdPct ? 'text-rose-400' : 'text-emerald-400'
                    }`}>
                      {selectedFlag.errorRatePct}%
                    </span>
                    <span className="text-[10px] text-slate-500">Max: {selectedFlag.errorThresholdPct}%</span>
                  </div>
                </div>
              </div>

              {/* Conversion Lift */}
              <div className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between text-xs">
                <div>
                  <span className="text-slate-400 block text-[11px]">24-Hour Evaluations:</span>
                  <span className="font-mono text-slate-200 font-bold">{selectedFlag.totalEvaluations24h.toLocaleString()} calls</span>
                </div>
                <div className="text-right">
                  <span className="text-slate-400 block text-[11px]">Conversion Impact:</span>
                  <span className={`font-mono font-bold text-sm ${
                    selectedFlag.conversionLiftPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}>
                    {selectedFlag.conversionLiftPct > 0 ? `+${selectedFlag.conversionLiftPct}%` : `${selectedFlag.conversionLiftPct}%`}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center text-slate-400 text-xs">
              Select a flag to adjust rollout percentages or view guardrails.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
