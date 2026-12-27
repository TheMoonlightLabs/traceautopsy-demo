export function diagnoseTrace(jsonlString) {
  const lines = jsonlString.split('\n').filter(l => l.trim().length > 0);
  const events = [];
  const errors = [];
  
  for (let i = 0; i < lines.length; i++) {
    try {
      events.push(JSON.parse(lines[i]));
    } catch (e) {
      errors.push({ line: i + 1, error: "Invalid JSON line" });
    }
  }

  const findings = [];
  let totalTokens = 0;
  let toolCallCount = 0;
  const toolCallFrequency = {};
  const consecutiveRepeats = [];
  let lastToolCallSignature = null;
  let repeatCount = 0;

  const PII_PATTERNS = [
    { name: "API Key (Bearer / sk_live)", regex: /DEMO_KEY_[a-zA-Z0-9]{16,}|Bearer\s+[a-zA-Z0-9_\-\.]{20,}/i, severity: "CRITICAL" },
    { name: "Credit Card Number", regex: /\b(?:\d{4}[- ]?){3}\d{4}\b/, severity: "CRITICAL" },
    { name: "US Social Security Number", regex: /\b\d{3}-\d{2}-\d{4}\b/, severity: "CRITICAL" },
    { name: "Internal Email Address", regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.internal\b/i, severity: "HIGH" }
  ];

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    
    // 1. Token Tracking
    if (ev.tokens && typeof ev.tokens === 'number') {
      totalTokens += ev.tokens;
      if (ev.tokens > 30000) {
        findings.push({
          type: "TOKEN_HOTSPOT",
          severity: "HIGH",
          step: i + 1,
          summary: `Massive single-turn token payload detected: ${ev.tokens.toLocaleString()} tokens`,
          remediation: "Compress raw file/log payloads, employ chunked retrieval (RAG) or zero-dep code/DOM map extraction."
        });
      }
    }

    // 2. Loop & Repeated Tool Failures
    if (ev.tool_calls && Array.isArray(ev.tool_calls)) {
      toolCallCount += ev.tool_calls.length;
      for (const call of ev.tool_calls) {
        const sig = `${call.name}:${JSON.stringify(call.args || {})}`;
        toolCallFrequency[call.name] = (toolCallFrequency[call.name] || 0) + 1;

        if (sig === lastToolCallSignature) {
          repeatCount++;
          if (repeatCount >= 3) {
            consecutiveRepeats.push({ tool: call.name, count: repeatCount, step: i + 1 });
          }
        } else {
          lastToolCallSignature = sig;
          repeatCount = 1;
        }
      }
    }

    // Check tool responses for errors
    if (ev.role === 'tool' && typeof ev.content === 'string') {
      if (ev.content.includes("504") || ev.content.includes("Timeout") || ev.content.includes("Error") || ev.content.includes("429")) {
        // Track error recurrence
      }
    }

    // 3. PII & Secret Leak Scan
    const rawContent = JSON.stringify(ev);
    for (const p of PII_PATTERNS) {
      if (p.regex.test(rawContent)) {
        findings.push({
          type: "DATA_LEAK",
          severity: p.severity,
          step: i + 1,
          summary: `Exposed ${p.name} detected in unredacted trace context.`,
          remediation: "Install zero-leak sanitization middleware or pre-inference redaction filter before sending to model context."
        });
      }
    }
  }

  // Deduplicate and aggregate loop storm findings
  if (consecutiveRepeats.length > 0) {
    const worst = consecutiveRepeats[consecutiveRepeats.length - 1];
    findings.push({
      type: "LOOP_STORM",
      severity: "CRITICAL",
      step: worst.step,
      summary: `Deterministic failure loop detected: Tool '${worst.tool}' called identically ${worst.count} consecutive times without recovery.`,
      remediation: "Add exponential backoff, circuit-breaker max_retries <= 3, and failure-conditioned model steering prompts."
    });
  }

  // Overall Status Assessment
  const criticalCount = findings.filter(f => f.severity === "CRITICAL").length;
  const highCount = findings.filter(f => f.severity === "HIGH").length;
  
  let healthRating = "CLEAN";
  if (criticalCount > 0) healthRating = "FATAL_RISK";
  else if (highCount > 0) healthRating = "WARNING";

  return {
    trace_events: events.length,
    parse_errors: errors.length,
    total_tokens: totalTokens,
    total_tool_calls: toolCallCount,
    health_rating: healthRating,
    findings,
    autopsy_summary: `Analyzed ${events.length} trace events. Found ${findings.length} issues (${criticalCount} Critical, ${highCount} High).`
  };
}
