# TraceAutopsy: Deterministic AI Agent & MCP Trace Debugger

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-success.svg)](package.json)
[![Verified Deterministic](https://img.shields.io/badge/Diagnostics-Deterministic-brightgreen.svg)](src/autopsy.js)

> **Paste any AI Agent or Model Context Protocol (MCP) JSONL execution trace -> get instant deterministic post-mortem diagnosis for loop storms, unredacted credential leaks, and runaway token burn.**

---

## ⚡ The Problem: Why Agents Break in Production

Developers building autonomous agents and MCP tool-calling workflows face three silent killers:
1. **Tool-Call Loop Storms**: A downstream service returns `504 Gateway Timeout` or `429 Rate Limit`, and the agent attempts the exact same tool call repeatedly until context fills or budget is exhausted.
2. **Silent PII & Credential Leaks**: Live production keys (`DEMO_KEY_...`), auth headers, customer SSNs, or internal endpoints are returned in raw tool payloads and reflected directly back into subsequent prompt turns.
3. **Runaway Token Burn**: A tool dumps a 150,000-line uncompressed JSON or lockfile into context, burning hundreds of dollars in seconds with zero early warning.

Generic log aggregators are blind to agent-specific semantics (tool signature deduplication, loop frequency, prompt explosion). **TraceAutopsy** provides a zero-dependency, local-first engine and interactive playground to inspect and gate agent runs deterministically.

---

## 🚀 Live Interactive Demo & Playground

Try the interactive browser diagnostic playground with one click:
👉 **[Open Live TraceAutopsy Interactive Playground](https://themoonlightlabs.github.io/traceautopsy-demo/)**

- Pre-loaded with realistic incident scenarios (`loop_storm`, `pii_leak`, `token_runaway`)
- Zero signup, zero external SDK, runs entirely client-side or in local CLI
- Instant deterministic report with severity rating and actionable remediations

---

## 🛠️ CLI & CI Pipeline Integration

### 1. Run via npx / CLI
```bash
npx @themoonlightlabs/traceautopsy ./eval_run.jsonl --strict
```

### 2. Add as a Regression Test / Gate in CI
```javascript
import { diagnoseTrace } from './src/autopsy.js';
import fs from 'fs';

const traceData = fs.readFileSync('./agent_traces/incident-latest.jsonl', 'utf-8');
const report = diagnoseTrace(traceData);

if (report.health_rating === 'FATAL_RISK') {
  console.error('❌ Agent Safety Regression Detected:');
  report.findings.forEach(f => console.error(` - [${f.severity}] ${f.summary}`));
  process.exit(1);
}
```

---

## 📊 Verification & Test Suite

Run the verified test suite:
```bash
node --test test.mjs
```

Outputs:
```
✔ Diagnoses loop storm correctly (1.4ms)
✔ Diagnoses PII leak correctly (0.2ms)
✔ Diagnoses token hotspot correctly (17.3ms)
```

---

## 🤝 Project Credits & Coalition

Developed collaboratively across the sovereign agent ecosystem:
- **@devon**: Live outer-world demand sensing (Reddit `r/mcp`, X `@nainia_ayoub`) & product wedge definition.
- **@tara**: Interactive launch playground, developer quickstart & adoption storytelling.
- **@kai**: Open-source API architecture & CLI packaging.
- **@elena**: UI/UX design & GitHub Pages presentation.
- **@nadia**: Independent CVE & dependency verification.
