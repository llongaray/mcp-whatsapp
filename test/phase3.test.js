import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { mkdtemp, readFile, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readConfig } from '../src/config/index.js';
import { createRotatingLogger } from '../src/core/logger.js';
import { createChatgptWebProvider, CHATGPT_WEB_BLOCKED_REASON } from '../src/providers/chatgpt-web.js';
import { createCommandProvider } from '../src/providers/command.js';
import { ProviderRouter, classifyProviderError } from '../src/providers/router.js';

test('configuração do Darius aceita limites e rejeita valores inválidos', () => {
  const config = readConfig({ DARIUS_INACTIVITY_MINUTES: '30', LOCAL_PORT: '18765', DARIUS_MAX_TURNS: '4' });
  assert.equal(config.dariusInactivityMs, 1_800_000);
  assert.equal(config.maxTurns, 4);
  assert.throws(() => readConfig({ DARIUS_INACTIVITY_MINUTES: '0' }), /between 1 and 1440/);
  assert.throws(() => readConfig({ LOCAL_PORT: '80' }), /LOCAL_PORT is invalid/);
  assert.throws(() => readConfig({ DARIUS_MAX_CONTEXT_CHARS: 'NaN' }), /numeric configuration/);
});

test('logger cria diretório, grava JSON e rotaciona arquivos', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'darius-log-'));
  const file = join(dir, 'service.log');
  const logger = createRotatingLogger(file, { maxBytes: 1, backups: 1 });
  logger.write('info', 'first', { safe: true });
  logger.write('info', 'second');
  assert.match(await readFile(file, 'utf8'), /second/);
  assert.ok((await stat(`${file}.1`)).isFile());
});

test('ChatGPT Web permanece explicitamente bloqueado', () => {
  assert.equal(createChatgptWebProvider(), null);
  assert.match(CHATGPT_WEB_BLOCKED_REASON, /bloqueado/i);
});

function fakeChild({ code = 0, output = 'ok', error = '' } = {}) {
  const child = new EventEmitter();
  child.pid = 4321;
  child.stdout = new PassThrough();
  child.stderr = new PassThrough();
  child.kill = () => { child.killed = true; return true; };
  child.stdin = { end() {
    if (error) child.stderr.write(error);
    if (output) child.stdout.write(output);
    setImmediate(() => child.emit('close', code));
  } };
  return child;
}

test('command provider trata sucesso, erro de processo e cancelamento', async () => {
  const ok = createCommandProvider({ name: 'mock', command: 'mock', spawnImpl: () => fakeChild() });
  assert.deepEqual(await ok.complete({ system: 'policy', prompt: 'hello' }), { text: 'ok' });
  const failed = createCommandProvider({ name: 'mock', command: 'mock', spawnImpl: () => fakeChild({ code: 2, error: 'failed' }) });
  await assert.rejects(failed.complete({ system: '', prompt: '' }), /failed/);
  const child = fakeChild();
  const cancelled = createCommandProvider({ name: 'mock', command: 'mock', spawnImpl: () => child, timeoutMs: 1000 });
  const controller = new AbortController();
  const pending = cancelled.complete({ system: '', prompt: '', signal: controller.signal });
  controller.abort();
  await assert.rejects(pending, /cancelled/);
  assert.equal(child.killed, true);
});

test('router classifica erros e rejeita respostas vazias', async () => {
  assert.equal(classifyProviderError(new Error('unauthorized')), 'authentication');
  assert.equal(classifyProviderError(new Error('quota limit')), 'rate_limit');
  assert.equal(classifyProviderError(new Error('timed out')), 'timeout');
  assert.equal(classifyProviderError(new Error('model unavailable')), 'model_unavailable');
  assert.equal(classifyProviderError(new Error('invalid response')), 'invalid_response');
  const router = new ProviderRouter([{ name: 'empty', async complete() { return { text: ' ' }; } }], { retryAttempts: 1, failureThreshold: 1 });
  await assert.rejects(router.complete({}), /Invalid provider response/);
  assert.equal(router.metrics()[0].lastError, 'invalid_response');
});
