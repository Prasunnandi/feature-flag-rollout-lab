import React, { useState, useMemo } from 'react';
import { Sliders, Plus, Trash2, CheckCircle2, AlertCircle, RefreshCw, Shield, Sparkles } from 'lucide-react';

/**
 * Multivariate Flag Configuration View with Traffic Sliders
 * Allows engineers to configure multi-variant A/B/n tests, adjust traffic split percentages
 * with automatic 100% normalization, define target cohorts, and preview deterministic MurmurHash allocations.
 */

const DEFAULT_VARIANTS = [
  { id: 'control', name: 'Control (Base)', key: 'control', weightPct: 50, color: '#64748b', payload: '{"theme":"light","buttonStyle":"solid"}' },
  { id: 'variant_a', name: 'Variant A (Express)', key: 'variant_a', weightPct: 25, color: '#3b82f6', payload: '{"theme":"dark","buttonStyle":"gradient"}' },
  { id: 'variant_b', name: 'Variant B (AI Assist)', key: 'variant_b', weightPct: 25, color: '#8b5cf6', payload: '{"theme":"ai_glow","buttonStyle":"glow_pulse"}' }
];

export default function FlagConfigurator({
  flag = { flagKey: 'checkout_v3_one_click', featureName: 'One-Click Express Checkout' },
  onSave = () => {}
}) {
  const [variants, setVariants] = useState(DEFAULT_VARIANTS);
  const [targetCohort, setTargetCohort] = useState('Beta_VIP');
  const [isSaved, setIsSaved] = useState(false);

  // Total allocation percentage
  const totalWeight = useMemo(() => {
    return variants.reduce((sum, v) => sum + (Number(v.weightPct) || 0), 0);
  }, [variants]);

  const isNormalized = Math.abs(totalWeight - 100) < 0.01;

  // Handle individual slider adjustments
  const handleWeightChange = (id, newWeight) => {
    const val = Math.max(0, Math.min(100, Number(newWeight)));
    setVariants(prev => prev.map(v => (v.id === id ? { ...v, weightPct: val } : v)));
    setIsSaved(false);
  };

  // Quick Preset Split
  const applyPreset = presetType => {
    if (presetType === '50_50') {
      setVariants([
        { id: 'control', name: 'Control (Base)', key: 'control', weightPct: 50, color: '#64748b', payload: '{"mode":"control"}' },
        { id: 'variant_a', name: 'Variant A', key: 'variant_a', weightPct: 50, color: '#3b82f6', payload: '{"mode":"variant_a"}' }
      ]);
    } else if (presetType === 'CANARY_10') {
      setVariants([
        { id: 'control', name: 'Control (Base)', key: 'control', weightPct: 90, color: '#64748b', payload: '{"mode":"control"}' },
        { id: 'variant_a', name: 'Canary Probe', key: 'variant_a', weightPct: 10, color: '#10b981', payload: '{"mode":"canary"}' }
      ]);
    } else if (presetType === 'THREE_WAY_EQUAL') {
      setVariants([
        { id: 'control', name: 'Control', key: 'control', weightPct: 34, color: '#64748b', payload: '{"mode":"control"}' },
        { id: 'variant_a', name: 'Variant A', key: 'variant_a', weightPct: 33, color: '#3b82f6', payload: '{"mode":"a"}' },
        { id: 'variant_b', name: 'Variant B', key: 'variant_b', weightPct: 33, color: '#8b5cf6', payload: '{"mode":"b"}' }
      ]);
    } else if (presetType === 'GA_100') {
      setVariants([
        { id: 'control', name: 'Control', key: 'control', weightPct: 0, color: '#64748b', payload: '{"mode":"control"}' },
        { id: 'variant_a', name: 'Winning Variant', key: 'variant_a', weightPct: 100, color: '#10b981', payload: '{"mode":"rollout_100"}' }
      ]);
    }
    setIsSaved(false);
  };

  // Add new variant
  const addVariant = () => {
    if (variants.length >= 6) return;
    const newIdx = variants.length + 1;
    const newId = `variant_${String.fromCharCode(96 + newIdx)}`;
    const colors = ['#f59e0b', '#ec4899', '#06b6d4', '#10b981'];
    const assignedColor = colors[(newIdx - 3) % colors.length] || '#3b82f6';

    setVariants(prev => [
      ...prev,
      {
        id: newId,
        name: `Variant ${String.fromCharCode(64 + newIdx)}`,
        key: newId,
        weightPct: 0,
        color: assignedColor,
        payload: '{}'
      }
    ]);
    setIsSaved(false);
  };

  // Remove variant
  const removeVariant = id => {
    if (variants.length <= 2) return; // Keep at least 2 variants for experiment
    setVariants(prev => prev.filter(v => v.id !== id));
    setIsSaved(false);
  };

  // Auto-normalize to 100%
  const autoNormalize = () => {
    if (variants.length === 0) return;
    const currentSum = variants.reduce((s, v) => s + v.weightPct, 0) || 1;
    let distributed = 0;
    const updated = variants.map((v, i) => {
      if (i === variants.length - 1) {
        const remaining = 100 - distributed;
        return { ...v, weightPct: Math.max(0, remaining) };
      }
      const proportional = Math.round((v.weightPct / currentSum) * 100);
      distributed += proportional;
      return { ...v, weightPct: proportional };
    });
    setVariants(updated);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center space-x-2">
            <Sliders className="w-5 h-5 text-blue-400" />
            <h3 className="text-base font-bold text-white">Multivariate Experiment Traffic Allocator</h3>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Configure dynamic split percentages across multi-arm variants for <span className="text-blue-300 font-mono">{flag.flagKey}</span>.
          </p>
        </div>

        {/* Quick Presets */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-slate-400 font-mono text-[11px] mr-1">Presets:</span>
          <button
            onClick={() => applyPreset('50_50')}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1 rounded text-[11px] font-mono transition"
          >
            50 / 50
          </button>
          <button
            onClick={() => applyPreset('CANARY_10')}
            className="bg-slate-800 hover:bg-slate-700 text-emerald-300 px-2.5 py-1 rounded text-[11px] font-mono transition"
          >
            10% Canary
          </button>
          <button
            onClick={() => applyPreset('THREE_WAY_EQUAL')}
            className="bg-slate-800 hover:bg-slate-700 text-purple-300 px-2.5 py-1 rounded text-[11px] font-mono transition"
          >
            33 / 33 / 34
          </button>
          <button
            onClick={() => applyPreset('GA_100')}
            className="bg-slate-800 hover:bg-slate-700 text-blue-300 px-2.5 py-1 rounded text-[11px] font-mono transition"
          >
            100% GA
          </button>
        </div>
      </div>

      {/* Visual Proportional Traffic Bar */}
      <div>
        <div className="flex items-center justify-between text-xs font-mono mb-2">
          <span className="text-slate-300 font-semibold">Live Traffic Distribution:</span>
          <span className={isNormalized ? 'text-emerald-400' : 'text-amber-400 font-bold'}>
            Total: {totalWeight}% {isNormalized ? '(Balanced)' : `(Needs ${100 - totalWeight > 0 ? '+' : ''}${100 - totalWeight}%)`}
          </span>
        </div>

        <div className="w-full h-4 bg-slate-950 rounded-full overflow-hidden flex border border-slate-800">
          {variants.map(v => (
            <div
              key={v.id}
              style={{ width: `${v.weightPct}%`, backgroundColor: v.color }}
              className="h-full transition-all duration-300 relative group"
              title={`${v.name}: ${v.weightPct}%`}
            />
          ))}
        </div>
      </div>

      {/* Variant Sliders List */}
      <div className="space-y-4">
        {variants.map((v, idx) => (
          <div key={v.id} className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center space-x-2.5">
                <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: v.color }} />
                <input
                  type="text"
                  value={v.name}
                  onChange={e => {
                    const name = e.target.value;
                    setVariants(prev => prev.map(item => (item.id === v.id ? { ...item, name } : item)));
                  }}
                  className="bg-transparent text-sm font-semibold text-white focus:outline-none focus:border-b border-blue-500 font-mono"
                />
                <span className="text-xs text-slate-500 font-mono">({v.key})</span>
              </div>

              <div className="flex items-center space-x-3">
                <span className="text-sm font-bold text-white font-mono w-14 text-right">
                  {v.weightPct}%
                </span>
                {variants.length > 2 && (
                  <button
                    onClick={() => removeVariant(v.id)}
                    className="text-slate-500 hover:text-rose-400 p-1 transition"
                    title="Remove Variant"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Slider */}
            <input
              type="range"
              min="0"
              max="100"
              step="1"
              value={v.weightPct}
              onChange={e => handleWeightChange(v.id, e.target.value)}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
          </div>
        ))}
      </div>

      {/* Target Cohort & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-800">
        <div className="flex items-center space-x-3 text-xs">
          <span className="text-slate-400 font-mono">Target Cohort:</span>
          <select
            value={targetCohort}
            onChange={e => setTargetCohort(e.target.value)}
            className="bg-slate-950 border border-slate-700 text-xs text-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-blue-500 font-mono"
          >
            <option value="Beta_VIP">Beta VIP Customers (Early Access)</option>
            <option value="US_East_Tenants">US-East Enterprise Tenants</option>
            <option value="Internal_Employees">Internal Employee Testing</option>
            <option value="All_Users">100% Global User Base</option>
          </select>
        </div>

        <div className="flex items-center space-x-2.5">
          {variants.length < 6 && (
            <button
              onClick={addVariant}
              className="flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg text-xs font-mono transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Variant</span>
            </button>
          )}

          {!isNormalized && (
            <button
              onClick={autoNormalize}
              className="flex items-center space-x-1.5 bg-amber-950/80 hover:bg-amber-900 border border-amber-700/60 text-amber-200 px-3 py-1.5 rounded-lg text-xs font-mono transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Balance to 100%</span>
            </button>
          )}

          <button
            onClick={() => {
              setIsSaved(true);
              onSave({ flagKey: flag.flagKey, targetCohort, variants });
            }}
            disabled={!isNormalized}
            className={`flex items-center space-x-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold font-mono transition ${
              isNormalized
                ? 'bg-blue-600 hover:bg-blue-500 text-white'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            {isSaved ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>{isSaved ? 'Allocations Applied' : 'Apply Traffic Split'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
