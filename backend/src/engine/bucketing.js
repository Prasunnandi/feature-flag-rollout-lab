/**
 * Deterministic User Bucketing Engine via MurmurHash3 (32-bit)
 * Produces uniform, stable 0-100% rollout allocations and multi-variant A/B test distributions.
 */

export class MurmurHash3Bucketer {
  /**
   * @param {Object} [options]
   * @param {number} [options.globalSeed=0] - Default MurmurHash3 seed
   */
  constructor(options = {}) {
    this.globalSeed = options.globalSeed || 0;
  }

  /**
   * 32-bit MurmurHash3 implementation
   * @param {string} key - String to hash
   * @param {number} [seed=0] - Seed integer
   * @returns {number} 32-bit unsigned hash integer
   */
  hash32(key, seed = this.globalSeed) {
    let remainder = key.length & 3; // key.length % 4
    let bytes = key.length - remainder;
    let h1 = seed;
    let c1 = 0xcc9e2d51;
    let c2 = 0x1b873593;
    let i = 0;

    while (i < bytes) {
      let k1 =
        ((key.charCodeAt(i) & 0xff)) |
        ((key.charCodeAt(++i) & 0xff) << 8) |
        ((key.charCodeAt(++i) & 0xff) << 16) |
        ((key.charCodeAt(++i) & 0xff) << 24);
      ++i;

      k1 = ((((k1 & 0xffff) * c1) + ((((k1 >>> 16) * c1) & 0xffff) << 16))) & 0xffffffff;
      k1 = (k1 << 15) | (k1 >>> 17);
      k1 = ((((k1 & 0xffff) * c2) + ((((k1 >>> 16) * c2) & 0xffff) << 16))) & 0xffffffff;

      h1 ^= k1;
      h1 = (h1 << 13) | (h1 >>> 19);
      let h1b = ((((h1 & 0xffff) * 5) + ((((h1 >>> 16) * 5) & 0xffff) << 16))) & 0xffffffff;
      h1 = (((h1b & 0xffff) + 0x6b64) + ((((h1b >>> 16) + 0xe654) & 0xffff) << 16));
    }

    let k1 = 0;
    switch (remainder) {
      case 3: k1 ^= (key.charCodeAt(i + 2) & 0xff) << 16;
      case 2: k1 ^= (key.charCodeAt(i + 1) & 0xff) << 8;
      case 1:
        k1 ^= (key.charCodeAt(i) & 0xff);
        k1 = (((k1 & 0xffff) * c1) + ((((k1 >>> 16) * c1) & 0xffff) << 16)) & 0xffffffff;
        k1 = (k1 << 15) | (k1 >>> 17);
        k1 = (((k1 & 0xffff) * c2) + ((((k1 >>> 16) * c2) & 0xffff) << 16)) & 0xffffffff;
        h1 ^= k1;
    }

    h1 ^= key.length;
    h1 ^= h1 >>> 16;
    h1 = (((h1 & 0xffff) * 0x85ebca6b) + ((((h1 >>> 16) * 0x85ebca6b) & 0xffff) << 16)) & 0xffffffff;
    h1 ^= h1 >>> 13;
    h1 = ((((h1 & 0xffff) * 0xc2b2ae35) + ((((h1 >>> 16) * 0xc2b2ae35) & 0xffff) << 16))) & 0xffffffff;
    h1 ^= h1 >>> 16;

    return h1 >>> 0;
  }

  /**
   * Deterministically map a user and flag key to a normalized score in [0.00, 100.00)
   * @param {string} userId - User identifier
   * @param {string} flagKey - Unique feature flag key
   * @returns {number} Float value in range [0.00, 100.00)
   */
  getBucketValue(userId, flagKey) {
    const combinedKey = `${flagKey}:${userId}`;
    const hash = this.hash32(combinedKey);
    const normalized = (hash / 0xffffffff) * 100;
    return Number(normalized.toFixed(2));
  }

  /**
   * Evaluate flag assignment for a specific user
   * @param {Object} flagConfig
   * @param {string} flagConfig.key - Feature flag key
   * @param {number} [flagConfig.rolloutPct=0] - Percentage rollout (0-100)
   * @param {Array<string>} [flagConfig.whitelist=[]] - Explicitly enabled user IDs
   * @param {Array<Object>} [flagConfig.variants] - Optional multi-variant definitions [{ name, weightPct }]
   * @param {string} userId - Target user identifier
   * @returns {Object} Evaluation result
   */
  evaluate(flagConfig, userId) {
    if (!flagConfig || !userId) {
      throw new Error('flagConfig and userId are required');
    }

    // 1. Check explicit whitelist
    if (Array.isArray(flagConfig.whitelist) && flagConfig.whitelist.includes(userId)) {
      return {
        flagKey: flagConfig.key,
        userId,
        isEnabled: true,
        variant: flagConfig.variants ? flagConfig.variants[0]?.name : 'enabled',
        reason: 'WHITELIST_MATCH',
        bucketValue: null
      };
    }

    const bucketVal = this.getBucketValue(userId, flagConfig.key);

    // 2. Multi-variant split evaluation
    if (Array.isArray(flagConfig.variants) && flagConfig.variants.length > 0) {
      let cumulative = 0;
      let assignedVariant = 'control';

      for (const v of flagConfig.variants) {
        cumulative += v.weightPct;
        if (bucketVal < cumulative) {
          assignedVariant = v.name;
          break;
        }
      }

      return {
        flagKey: flagConfig.key,
        userId,
        isEnabled: assignedVariant !== 'control',
        variant: assignedVariant,
        reason: 'ROLLOUT_BUCKET',
        bucketValue: bucketVal
      };
    }

    // 3. Simple boolean percentage rollout
    const rolloutThreshold = flagConfig.rolloutPct || 0;
    const isEnabled = bucketVal < rolloutThreshold;

    return {
      flagKey: flagConfig.key,
      userId,
      isEnabled,
      variant: isEnabled ? 'on' : 'off',
      reason: 'ROLLOUT_BUCKET',
      bucketValue: bucketVal
    };
  }
}

export default MurmurHash3Bucketer;
if (typeof module !== 'undefined' && module.exports) {
  module.exports = MurmurHash3Bucketer;
  module.exports.MurmurHash3Bucketer = MurmurHash3Bucketer;
}
