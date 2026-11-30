/**
 * Dynamic Boolean Rule Evaluation Engine
 * Evaluates complex boolean targeting expressions against user context in microsecond latency.
 * Supports: ==, !=, >, >=, <, <=, IN, NOT IN, CONTAINS, ENDS_WITH, STARTS_WITH, SEMVER_GTE,
 * along with AND, OR, NOT logical operators and nested parentheses ( ).
 */

export class RulesEngine {
  constructor() {
    this.astCache = new Map();
  }

  /**
   * Tokenizes an expression string into structured tokens
   */
  tokenize(expr) {
    const tokens = [];
    let i = 0;
    const len = expr.length;

    while (i < len) {
      const char = expr[i];

      // Skip whitespace
      if (/\s/.test(char)) {
        i++;
        continue;
      }

      // Parentheses
      if (char === '(' || char === ')') {
        tokens.push({ type: 'PAREN', value: char });
        i++;
        continue;
      }

      // Array brackets
      if (char === '[') {
        let bracketEnd = expr.indexOf(']', i);
        if (bracketEnd === -1) throw new Error(`Unclosed bracket '[' at pos ${i}`);
        const rawArray = expr.substring(i + 1, bracketEnd);
        const items = rawArray
          .split(',')
          .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
          .filter((s) => s.length > 0);
        tokens.push({ type: 'LITERAL_ARRAY', value: items });
        i = bracketEnd + 1;
        continue;
      }

      // Two-character operators
      const twoChars = expr.substr(i, 2);
      if (['==', '!=', '>=', '<='].includes(twoChars)) {
        tokens.push({ type: 'OPERATOR', value: twoChars });
        i += 2;
        continue;
      }

      // Single-character comparison
      if (['>', '<'].includes(char)) {
        tokens.push({ type: 'OPERATOR', value: char });
        i++;
        continue;
      }

      // String literals ('...' or "...")
      if (char === "'" || char === '"') {
        const quote = char;
        let strVal = '';
        i++;
        while (i < len && expr[i] !== quote) {
          strVal += expr[i];
          i++;
        }
        if (i >= len) throw new Error(`Unclosed string literal starting with ${quote}`);
        i++; // skip closing quote
        tokens.push({ type: 'LITERAL_STRING', value: strVal });
        continue;
      }

      // Identifiers, keywords, booleans, or numbers
      let word = '';
      while (i < len && /[a-zA-Z0-9_.-]/.test(expr[i])) {
        word += expr[i];
        i++;
      }

      if (word.length > 0) {
        const upper = word.toUpperCase();
        if (['AND', 'OR', 'NOT'].includes(upper)) {
          tokens.push({ type: 'LOGICAL', value: upper });
        } else if (
          [
            'IN',
            'NOT_IN',
            'CONTAINS',
            'STARTS_WITH',
            'ENDS_WITH',
            'SEMVER_GTE',
            'SEMVER_LTE',
          ].includes(upper)
        ) {
          tokens.push({ type: 'OPERATOR', value: upper });
        } else if (upper === 'TRUE' || upper === 'FALSE') {
          tokens.push({ type: 'LITERAL_BOOL', value: upper === 'TRUE' });
        } else if (!isNaN(Number(word))) {
          tokens.push({ type: 'LITERAL_NUM', value: Number(word) });
        } else {
          tokens.push({ type: 'IDENTIFIER', value: word });
        }
        continue;
      }

      throw new Error(`Unexpected character '${char}' at index ${i}`);
    }

    return tokens;
  }

  /**
   * Recursive descent parser to build AST from tokens
   */
  parse(expr) {
    if (this.astCache.has(expr)) {
      return this.astCache.get(expr);
    }

    const tokens = this.tokenize(expr);
    let current = 0;

    const peek = () => tokens[current];
    const consume = (expectedType, expectedVal) => {
      const tok = tokens[current++];
      if (!tok) throw new Error('Unexpected end of expression');
      if (expectedType && tok.type !== expectedType) {
        throw new Error(`Expected token type ${expectedType}, got ${tok.type}`);
      }
      if (expectedVal && tok.value !== expectedVal) {
        throw new Error(`Expected token value ${expectedVal}, got ${tok.value}`);
      }
      return tok;
    };

    // Precedence: parseOr -> parseAnd -> parseNot -> parseComparison -> parsePrimary

    const parsePrimary = () => {
      const tok = peek();
      if (!tok) throw new Error('Expected primary token, got EOF');

      if (tok.type === 'PAREN' && tok.value === '(') {
        consume('PAREN', '(');
        const node = parseOr();
        consume('PAREN', ')');
        return node;
      }

      if (tok.type === 'IDENTIFIER') {
        return consume();
      }

      if (
        tok.type === 'LITERAL_STRING' ||
        tok.type === 'LITERAL_NUM' ||
        tok.type === 'LITERAL_BOOL' ||
        tok.type === 'LITERAL_ARRAY'
      ) {
        return consume();
      }

      throw new Error(`Unexpected token in primary position: ${tok.value}`);
    };

    const parseComparison = () => {
      const left = parsePrimary();
      const nextTok = peek();

      if (nextTok && nextTok.type === 'OPERATOR') {
        const op = consume();
        const right = parsePrimary();
        return {
          type: 'BINARY_OP',
          operator: op.value,
          left,
          right,
        };
      }

      return left;
    };

    const parseNot = () => {
      const tok = peek();
      if (tok && tok.type === 'LOGICAL' && tok.value === 'NOT') {
        consume();
        const expr = parseComparison();
        return {
          type: 'UNARY_OP',
          operator: 'NOT',
          argument: expr,
        };
      }
      return parseComparison();
    };

    const parseAnd = () => {
      let node = parseNot();
      while (peek() && peek().type === 'LOGICAL' && peek().value === 'AND') {
        consume();
        const right = parseNot();
        node = {
          type: 'LOGICAL_OP',
          operator: 'AND',
          left: node,
          right,
        };
      }
      return node;
    };

    const parseOr = () => {
      let node = parseAnd();
      while (peek() && peek().type === 'LOGICAL' && peek().value === 'OR') {
        consume();
        const right = parseAnd();
        node = {
          type: 'LOGICAL_OP',
          operator: 'OR',
          left: node,
          right,
        };
      }
      return node;
    };

    const ast = parseOr();
    if (current < tokens.length) {
      throw new Error(`Unexpected trailing token '${tokens[current].value}' at pos ${current}`);
    }

    this.astCache.set(expr, ast);
    return ast;
  }

  /**
   * Semantic Version comparison helper: returns 1 if v1 > v2, -1 if v1 < v2, 0 if equal
   */
  compareSemver(v1, v2) {
    const parts1 = String(v1).replace(/^v/, '').split('.').map(Number);
    const parts2 = String(v2).replace(/^v/, '').split('.').map(Number);

    for (let i = 0; i < 3; i++) {
      const p1 = parts1[i] || 0;
      const p2 = parts2[i] || 0;
      if (p1 > p2) return 1;
      if (p1 < p2) return -1;
    }
    return 0;
  }

  /**
   * Evaluates AST against user context
   */
  evaluateNode(node, context) {
    if (!node) return false;

    // Direct literals
    if (
      node.type === 'LITERAL_STRING' ||
      node.type === 'LITERAL_NUM' ||
      node.type === 'LITERAL_BOOL' ||
      node.type === 'LITERAL_ARRAY'
    ) {
      return node.value;
    }

    // Context field identifier lookup
    if (node.type === 'IDENTIFIER') {
      const val = context[node.value];
      return val !== undefined ? val : null;
    }

    // Unary NOT
    if (node.type === 'UNARY_OP' && node.operator === 'NOT') {
      return !this.evaluateNode(node.argument, context);
    }

    // Logical AND / OR
    if (node.type === 'LOGICAL_OP') {
      if (node.operator === 'AND') {
        return Boolean(
          this.evaluateNode(node.left, context) && this.evaluateNode(node.right, context)
        );
      }
      if (node.operator === 'OR') {
        return Boolean(
          this.evaluateNode(node.left, context) || this.evaluateNode(node.right, context)
        );
      }
    }

    // Binary Comparison Operators
    if (node.type === 'BINARY_OP') {
      const leftVal = this.evaluateNode(node.left, context);
      const rightVal = this.evaluateNode(node.right, context);
      const op = node.operator;

      switch (op) {
        case '==':
          return leftVal == rightVal;
        case '!=':
          return leftVal != rightVal;
        case '>':
          return leftVal > rightVal;
        case '>=':
          return leftVal >= rightVal;
        case '<':
          return leftVal < rightVal;
        case '<=':
          return leftVal <= rightVal;
        case 'IN':
          if (Array.isArray(rightVal)) {
            return rightVal.map(String).includes(String(leftVal));
          }
          return false;
        case 'NOT_IN':
          if (Array.isArray(rightVal)) {
            return !rightVal.map(String).includes(String(leftVal));
          }
          return true;
        case 'CONTAINS':
          return String(leftVal || '').includes(String(rightVal || ''));
        case 'STARTS_WITH':
          return String(leftVal || '').startsWith(String(rightVal || ''));
        case 'ENDS_WITH':
          return String(leftVal || '').endsWith(String(rightVal || ''));
        case 'SEMVER_GTE':
          return this.compareSemver(leftVal, rightVal) >= 0;
        case 'SEMVER_LTE':
          return this.compareSemver(leftVal, rightVal) <= 0;
        default:
          throw new Error(`Unsupported operator '${op}'`);
      }
    }

    // Fallback if node evaluates to truthy
    return Boolean(node);
  }

  /**
   * High-level evaluation of rule expression against user context
   */
  evaluate(ruleExpr, context = {}) {
    const start = process.hrtime.bigint();
    const ast = this.parse(ruleExpr);
    const matched = Boolean(this.evaluateNode(ast, context));
    const end = process.hrtime.bigint();

    return {
      match: matched,
      expression: ruleExpr,
      evaluatedFields: Object.keys(context),
      latencyNs: Number(end - start),
    };
  }
}

// Automated unit tests
export function runRulesEngineVerification() {
  console.log('[RulesEngine] Running automated boolean rules evaluation suite...');

  const engine = new RulesEngine();

  // Test 1: country == 'US' AND beta_tester == true
  const rule1 = "country == 'US' AND beta_tester == true";
  const user1 = { country: 'US', beta_tester: true, userId: 'usr-01' };
  const user2 = { country: 'DE', beta_tester: true, userId: 'usr-02' };
  const user3 = { country: 'US', beta_tester: false, userId: 'usr-03' };

  if (!engine.evaluate(rule1, user1).match) throw new Error('Test 1 failed for user1');
  if (engine.evaluate(rule1, user2).match) throw new Error('Test 1 failed for user2');
  if (engine.evaluate(rule1, user3).match) throw new Error('Test 1 failed for user3');
  console.log('  ✓ Test 1: Basic equality & AND logic passed');

  // Test 2: (tier == 'ENTERPRISE' OR mrr >= 1000) AND NOT region == 'APAC'
  const rule2 = "(tier == 'ENTERPRISE' OR mrr >= 1000) AND NOT region == 'APAC'";
  const user4 = { tier: 'GROWTH', mrr: 1500, region: 'EU' };
  const user5 = { tier: 'ENTERPRISE', mrr: 500, region: 'APAC' };
  const user6 = { tier: 'FREE', mrr: 0, region: 'US' };

  if (!engine.evaluate(rule2, user4).match) throw new Error('Test 2 failed for user4');
  if (engine.evaluate(rule2, user5).match) throw new Error('Test 2 failed for user5 (APAC should be blocked)');
  if (engine.evaluate(rule2, user6).match) throw new Error('Test 2 failed for user6');
  console.log('  ✓ Test 2: Nested OR with NOT operator passed');

  // Test 3: Set membership and string methods: country IN ['US', 'CA', 'UK'] AND email ENDS_WITH '@acme.com'
  const rule3 = "country IN ['US', 'CA', 'UK'] AND email ENDS_WITH '@acme.com'";
  const user7 = { country: 'CA', email: 'alice@acme.com' };
  const user8 = { country: 'FR', email: 'bob@acme.com' };
  const user9 = { country: 'US', email: 'charlie@gmail.com' };

  if (!engine.evaluate(rule3, user7).match) throw new Error('Test 3 failed for user7');
  if (engine.evaluate(rule3, user8).match) throw new Error('Test 3 failed for user8');
  if (engine.evaluate(rule3, user9).match) throw new Error('Test 3 failed for user9');
  console.log('  ✓ Test 3: IN array set membership & ENDS_WITH passed');

  // Test 4: Semver targeting
  const rule4 = "app_version SEMVER_GTE '2.5.0'";
  if (!engine.evaluate(rule4, { app_version: '2.5.0' }).match) throw new Error('Semver eq failed');
  if (!engine.evaluate(rule4, { app_version: '3.1.2' }).match) throw new Error('Semver gte failed');
  if (engine.evaluate(rule4, { app_version: '2.4.9' }).match) throw new Error('Semver lt failed');
  console.log('  ✓ Test 4: Semantic versioning SEMVER_GTE passed');

  console.log('✅ [RulesEngine] 100% test assertions passed successfully.');
  return true;
}

if (process.argv[1] && process.argv[1].endsWith('rulesEngine.js')) {
  runRulesEngineVerification();
}
