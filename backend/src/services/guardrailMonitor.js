/**
 * Automated Guardrail Monitor & Circuit Breaker Engine for Feature Flags
 * Continuously evaluates canary telemetry (5xx error rates, P99 latency, anomaly spikes),
 * calculates SLA adherence, and triggers instantaneous automated kill-switches when breaches occur.
 */

export const GUARDRAIL_STATUS = {
  HEALTHY: 'HEALTHY',
  WARNING: 'WARNING',
  BREACHED_CRITICAL: 'BREACHED_CRITICAL'
};

export const CIRCUIT_STATE = {
  CLOSED: 'CLOSED',       // Normal operation - traffic passes through flag rollout
  OPEN: 'OPEN',           // Circuit tripped - flag killswitched to 0%, traffic routed to fallback
  HALF_OPEN: 'HALF_OPEN'  // Canary recovery probe - testing with low-traffic allocation (e.g., 1-5%)
};

export class GuardrailMonitor {
  /**
   * @param {Object} [options]
   * @param {number} [options.defaultMaxErrorRatePct=2.0] - Critical 5xx error rate threshold (default 2.0%)
   * @param {number} [options.defaultMaxP99LatencyMs=300] - Critical P99 latency SLA threshold in ms
   * @param {number} [options.warningThresholdRatio=0.8]  - Ratio of critical threshold that triggers WARNING (0.8 = 80%)
   * @param {number} [options.consecutiveBreachesToTrip=1]- Number of consecutive breaches required to trip circuit
   * @param {boolean} [options.autoKillSwitch=true]       - Whether to automatically flip flag rollout to 0% on breach
   * @param {number} [options.recoveryCooldownMs=60000]   - Milliseconds before tripped circuit can enter HALF_OPEN
   */
  constructor(options = {}) {
    this.defaultMaxErrorRatePct = options.defaultMaxErrorRatePct ?? 2.0;
    this.defaultMaxP99LatencyMs = options.defaultMaxP99LatencyMs ?? 300;
    this.warningThresholdRatio = options.warningThresholdRatio ?? 0.8;
    this.consecutiveBreachesToTrip = options.consecutiveBreachesToTrip ?? 1;
    this.autoKillSwitch = options.autoKillSwitch !== false;
    this.recoveryCooldownMs = options.recoveryCooldownMs ?? 60000;

    // In-memory circuit breaker and metric telemetry store
    this.circuits = new Map(); // flagKey -> { state, breachCount, lastTrippedAt, history: [] }
    this.auditLog = [];        // List of all killswitch events and alerts
  }

  /**
   * Retrieves or initializes internal circuit breaker state for a flag
   * @param {string} flagKey
   */
  _getCircuitState(flagKey) {
    if (!this.circuits.has(flagKey)) {
      this.circuits.set(flagKey, {
        flagKey,
        circuitState: CIRCUIT_STATE.CLOSED,
        consecutiveBreaches: 0,
        lastTrippedAt: null,
        tripReason: null,
        priorRolloutPct: 0,
        history: []
      });
    }
    return this.circuits.get(flagKey);
  }

  /**
   * Evaluates telemetry metrics against SLA thresholds for a single feature flag
   * @param {Object} flag - Feature flag configuration object
   * @param {Object} metrics - Telemetry metrics { errorRatePct, p99LatencyMs, requestsCount, timestamp }
   * @returns {Object} Detailed evaluation result including status, breaches, and actions taken
   */
  evaluateFlag(flag, metrics = {}) {
    if (!flag || !flag.flagKey) {
      throw new Error('Valid feature flag with flagKey is required');
    }

    const circuit = this._getCircuitState(flag.flagKey);

    // Extract thresholds (flag-specific overrides or class defaults)
    const errorThreshold = flag.errorThresholdPct ?? this.defaultMaxErrorRatePct;
    const latencyThreshold = flag.latencyThresholdMs ?? this.defaultMaxP99LatencyMs;

    // Observed telemetry
    const observedErrorRate = metrics.errorRatePct ?? flag.errorRatePct ?? 0;
    const observedP99Latency = metrics.p99LatencyMs ?? flag.p99LatencyMs ?? 0;
    const timestamp = metrics.timestamp || new Date().toISOString();

    const breaches = [];
    const warnings = [];

    // 1. Error Rate Checks
    if (observedErrorRate >= errorThreshold) {
      breaches.push({
        metric: 'errorRatePct',
        observed: observedErrorRate,
        threshold: errorThreshold,
        severity: 'CRITICAL',
        message: `Error rate ${observedErrorRate}% exceeds critical SLA threshold ${errorThreshold}%`
      });
    } else if (observedErrorRate >= errorThreshold * this.warningThresholdRatio) {
      warnings.push({
        metric: 'errorRatePct',
        observed: observedErrorRate,
        threshold: errorThreshold,
        severity: 'WARNING',
        message: `Error rate ${observedErrorRate}% approaching threshold (${(this.warningThresholdRatio * 100).toFixed(0)}% SLA buffer)`
      });
    }

    // 2. P99 Latency Checks
    if (observedP99Latency >= latencyThreshold) {
      breaches.push({
        metric: 'p99LatencyMs',
        observed: observedP99Latency,
        threshold: latencyThreshold,
        severity: 'CRITICAL',
        message: `P99 latency ${observedP99Latency}ms exceeds critical SLA threshold ${latencyThreshold}ms`
      });
    } else if (observedP99Latency >= latencyThreshold * this.warningThresholdRatio) {
      warnings.push({
        metric: 'p99LatencyMs',
        observed: observedP99Latency,
        threshold: latencyThreshold,
        severity: 'WARNING',
        message: `P99 latency ${observedP99Latency}ms approaching threshold (${(this.warningThresholdRatio * 100).toFixed(0)}% SLA buffer)`
      });
    }

    // Determine status
    let status = GUARDRAIL_STATUS.HEALTHY;
    let actionTaken = 'NONE';

    if (breaches.length > 0) {
      status = GUARDRAIL_STATUS.BREACHED_CRITICAL;
      circuit.consecutiveBreaches++;

      // Check if threshold breached sufficient times to trip
      if (circuit.consecutiveBreaches >= this.consecutiveBreachesToTrip) {
        if (this.autoKillSwitch && circuit.circuitState !== CIRCUIT_STATE.OPEN) {
          actionTaken = this.tripKillSwitch(flag, breaches, timestamp);
        }
      }
    } else if (warnings.length > 0) {
      status = GUARDRAIL_STATUS.WARNING;
      circuit.consecutiveBreaches = 0;
    } else {
      status = GUARDRAIL_STATUS.HEALTHY;
      circuit.consecutiveBreaches = 0;
    }

    // Record telemetry point into sliding history
    circuit.history.push({
      timestamp,
      errorRatePct: observedErrorRate,
      p99LatencyMs: observedP99Latency,
      status,
      circuitState: circuit.circuitState
    });

    if (circuit.history.length > 100) {
      circuit.history.shift();
    }

    // Synchronize flag state attributes
    flag.guardrailStatus = status;
    flag.errorRatePct = observedErrorRate;
    flag.p99LatencyMs = observedP99Latency;

    return {
      flagKey: flag.flagKey,
      status,
      circuitState: circuit.circuitState,
      actionTaken,
      breaches,
      warnings,
      metrics: {
        errorRatePct: observedErrorRate,
        errorThresholdPct: errorThreshold,
        p99LatencyMs: observedP99Latency,
        latencyThresholdMs: latencyThreshold
      },
      consecutiveBreaches: circuit.consecutiveBreaches,
      timestamp
    };
  }

  /**
   * Immediately trips circuit breaker and kill-switches flag traffic to 0%
   * @param {Object} flag - Feature flag object
   * @param {Array<Object>} breaches - Breached metric reasons
   * @param {string} [timestamp]
   * @returns {string} Action description
   */
  tripKillSwitch(flag, breaches = [], timestamp = new Date().toISOString()) {
    const circuit = this._getCircuitState(flag.flagKey);

    circuit.circuitState = CIRCUIT_STATE.OPEN;
    circuit.priorRolloutPct = flag.rolloutPercentage ?? 0;
    circuit.lastTrippedAt = timestamp;
    circuit.tripReason = breaches.map(b => b.message).join(' | ');

    // Hard killswitch mutation on flag object
    flag.rolloutPercentage = 0;
    flag.state = 'KILLSWITCH_TRIPPED';
    flag.guardrailStatus = GUARDRAIL_STATUS.BREACHED_CRITICAL;

    const auditEntry = {
      id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      timestamp,
      flagKey: flag.flagKey,
      featureName: flag.featureName || flag.flagKey,
      action: 'AUTOMATED_KILLSWITCH_ENGAGED',
      previousRolloutPct: circuit.priorRolloutPct,
      newRolloutPct: 0,
      breachReasons: breaches,
      circuitState: CIRCUIT_STATE.OPEN
    };

    this.auditLog.unshift(auditEntry);
    if (this.auditLog.length > 500) this.auditLog.pop();

    return 'AUTOMATED_KILLSWITCH_ENGAGED';
  }

  /**
   * Manual or automated reset of a tripped circuit back to CLOSED
   * @param {Object} flag
   * @param {number} [restoreRolloutPct] - Optional target rollout percentage to restore
   * @returns {Object}
   */
  resetCircuit(flag, restoreRolloutPct = null) {
    const circuit = this._getCircuitState(flag.flagKey);
    const restoredPct = restoreRolloutPct !== null ? restoreRolloutPct : circuit.priorRolloutPct;

    circuit.circuitState = CIRCUIT_STATE.CLOSED;
    circuit.consecutiveBreaches = 0;
    circuit.lastTrippedAt = null;
    circuit.tripReason = null;

    flag.rolloutPercentage = restoredPct;
    flag.state = restoredPct >= 100 ? 'GA_HEALTHY' : (restoredPct > 0 ? 'CANARY_ACTIVE' : 'SCHEDULED');
    flag.guardrailStatus = GUARDRAIL_STATUS.HEALTHY;

    const auditEntry = {
      id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      timestamp: new Date().toISOString(),
      flagKey: flag.flagKey,
      featureName: flag.featureName || flag.flagKey,
      action: 'CIRCUIT_MANUAL_RESET',
      restoredRolloutPct: restoredPct,
      circuitState: CIRCUIT_STATE.CLOSED
    };

    this.auditLog.unshift(auditEntry);

    return {
      flagKey: flag.flagKey,
      circuitState: CIRCUIT_STATE.CLOSED,
      restoredRolloutPct: restoredPct,
      flag
    };
  }

  /**
   * Transitions an OPEN circuit into HALF_OPEN canary probe mode
   * @param {Object} flag
   * @param {number} [probePercentage=2] - Minimal canary traffic percentage
   * @returns {Object}
   */
  halfOpenProbe(flag, probePercentage = 2) {
    const circuit = this._getCircuitState(flag.flagKey);

    circuit.circuitState = CIRCUIT_STATE.HALF_OPEN;
    circuit.consecutiveBreaches = 0;

    flag.rolloutPercentage = Math.max(1, Math.min(10, probePercentage));
    flag.state = 'CANARY_ACTIVE';
    flag.guardrailStatus = GUARDRAIL_STATUS.WARNING;

    const auditEntry = {
      id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      timestamp: new Date().toISOString(),
      flagKey: flag.flagKey,
      action: 'CIRCUIT_HALF_OPEN_PROBE',
      probePercentage: flag.rolloutPercentage,
      circuitState: CIRCUIT_STATE.HALF_OPEN
    };

    this.auditLog.unshift(auditEntry);

    return {
      flagKey: flag.flagKey,
      circuitState: CIRCUIT_STATE.HALF_OPEN,
      probePercentage: flag.rolloutPercentage,
      flag
    };
  }

  /**
   * Evaluates an entire fleet of feature flags against telemetry batch
   * @param {Array<Object>} flagsList
   * @param {Object} [metricsBatch] - Map of flagKey -> metrics object
   * @returns {Object} Batch summary report and individual flag evaluations
   */
  monitorAllFlags(flagsList = [], metricsBatch = {}) {
    const evaluations = flagsList.map((flag) => {
      const metrics = metricsBatch[flag.flagKey] || {};
      return this.evaluateFlag(flag, metrics);
    });

    const summary = {
      totalFlags: flagsList.length,
      healthyCount: evaluations.filter(e => e.status === GUARDRAIL_STATUS.HEALTHY).length,
      warningCount: evaluations.filter(e => e.status === GUARDRAIL_STATUS.WARNING).length,
      breachedCount: evaluations.filter(e => e.status === GUARDRAIL_STATUS.BREACHED_CRITICAL).length,
      trippedCircuitsCount: evaluations.filter(e => e.circuitState === CIRCUIT_STATE.OPEN).length,
      recentAlertsCount: this.auditLog.length
    };

    return {
      summary,
      evaluations,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Retrieves the audit log of all killswitches and state changes
   * @param {number} [limit=50]
   * @returns {Array<Object>}
   */
  getAuditLog(limit = 50) {
    return this.auditLog.slice(0, limit);
  }
}

// Dual ESM & CommonJS compatibility
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    GUARDRAIL_STATUS,
    CIRCUIT_STATE,
    GuardrailMonitor
  };
}

export default GuardrailMonitor;
