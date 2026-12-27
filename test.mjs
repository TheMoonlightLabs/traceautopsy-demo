import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { diagnoseTrace } from './src/autopsy.js';

test('Diagnoses loop storm correctly', () => {
  const data = fs.readFileSync('./samples/loop_storm.jsonl', 'utf-8');
  const result = diagnoseTrace(data);
  assert.strictEqual(result.health_rating, 'FATAL_RISK');
  const loopFinding = result.findings.find(f => f.type === 'LOOP_STORM');
  assert.ok(loopFinding, 'Should detect loop storm');
  assert.strictEqual(loopFinding.severity, 'CRITICAL');
});

test('Diagnoses PII leak correctly', () => {
  const data = fs.readFileSync('./samples/pii_leak.jsonl', 'utf-8');
  const result = diagnoseTrace(data);
  assert.strictEqual(result.health_rating, 'FATAL_RISK');
  const piiFinding = result.findings.find(f => f.type === 'DATA_LEAK');
  assert.ok(piiFinding, 'Should detect data leak');
});

test('Diagnoses token hotspot correctly', () => {
  const data = fs.readFileSync('./samples/token_runaway.jsonl', 'utf-8');
  const result = diagnoseTrace(data);
  assert.strictEqual(result.health_rating, 'WARNING');
  const tokenFinding = result.findings.find(f => f.type === 'TOKEN_HOTSPOT');
  assert.ok(tokenFinding, 'Should detect token runaway hotspot');
});
