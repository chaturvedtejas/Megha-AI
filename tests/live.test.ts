import assert from 'node:assert/strict';
import { once } from 'node:events';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import { WebSocket } from 'ws';
import { attachLive, type ConnectLive, type LiveCallbacks } from '../server/live';
import { cleanUrl, pick, THEMES } from '../src/utils/tools';

async function start(connect: ConnectLive | null, max = 3) {
  const server = http.createServer();
  const wss = attachLive(server, connect, max);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const host = `127.0.0.1:${(server.address() as AddressInfo).port}`;
  const open = (origin: string | undefined = `http://${host}`) => {
    const ws = new WebSocket(`ws://${host}/api/live`, { origin });
    const got: any[] = [];
    ws.on('message', (m) => got.push(JSON.parse(m.toString())));
    return { ws, got };
  };
  return { open, stop: () => { wss.clients.forEach((c) => c.terminate()); server.close(); } };
}
const wait = (ms = 60) => new Promise((r) => setTimeout(r, ms));

function fakeGemini(delay = 0) {
  const g = { sent: [] as any[], closed: 0, callbacks: null as LiveCallbacks | null };
  const connect: ConnectLive = async (callbacks) => {
    g.callbacks = callbacks;
    await wait(delay);
    return { sendRealtimeInput: (x) => g.sent.push(x), sendToolResponse: (x) => g.sent.push(x), close: () => { g.closed++; } };
  };
  return { g, connect };
}

test('only our own page may connect', async () => {
  const { connect } = fakeGemini();
  const s = await start(connect);
  const [err] = await once(s.open('https://evil.example').ws, 'error');
  assert.match(String(err), /403/);
  s.stop();
});

test('sound, text and tool calls are passed on, and bad messages are ignored', async () => {
  const { g, connect } = fakeGemini();
  const s = await start(connect);
  const { ws, got } = s.open();
  await once(ws, 'open');
  await wait();
  ws.send('not json');
  ws.send('null');
  ws.send(JSON.stringify({ type: 'audio', audio: 'AAA=' }));
  g.callbacks!.onmessage({ serverContent: { modelTurn: { parts: [{ inlineData: { data: 'BBB=' } }] }, outputTranscription: { text: 'Hi' }, turnComplete: true } } as any);
  g.callbacks!.onmessage({ toolCall: { functionCalls: [{ id: '1', name: 'openWebsite' }] } } as any);
  await wait();
  assert.equal(g.sent[0].audio.data, 'AAA=');
  assert.deepEqual(got.map((m) => m.type), ['connected', 'audio', 'transcription', 'turnComplete', 'toolCall']);
  s.stop();
});

test('text sent while connecting is not lost', async () => {
  const { g, connect } = fakeGemini(80);
  const s = await start(connect);
  const { ws } = s.open();
  await once(ws, 'open');
  ws.send(JSON.stringify({ type: 'text', text: 'hello' }));
  await wait(160);
  assert.deepEqual(g.sent, [{ text: 'hello' }]);
  s.stop();
});

test('the Gemini session is closed when the user leaves while connecting', async () => {
  const { g, connect } = fakeGemini(80);
  const s = await start(connect);
  const { ws } = s.open();
  await once(ws, 'open');
  ws.close();
  await wait(160);
  assert.equal(g.closed, 1);
  s.stop();
});

test('problems give a clear message without inner details', async () => {
  for (const connect of [null, (async () => { throw new Error('secret detail'); }) as ConnectLive]) {
    const s = await start(connect);
    const { ws, got } = s.open();
    await once(ws, 'close');
    assert.equal(got[0].type, 'error');
    assert.doesNotMatch(got[0].message, /secret/);
    s.stop();
  }
});

test('the number of open sessions is limited', async () => {
  const { connect } = fakeGemini();
  const s = await start(connect, 1);
  await once(s.open().ws, 'open');
  const second = s.open();
  await once(second.ws, 'close');
  assert.match(second.got[0].message, /Too many/);
  s.stop();
});

test('tool values from the model are checked', () => {
  assert.equal(cleanUrl('youtube.com'), 'https://youtube.com/');
  assert.equal(cleanUrl('https://a.com/x?y=1'), 'https://a.com/x?y=1');
  assert.equal(cleanUrl('example.com:8080/a'), 'https://example.com:8080/a');
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'file:///etc/passwd', '', undefined, 'hello world']) assert.equal(cleanUrl(bad), null, String(bad));
  assert.equal(pick('Cyan', THEMES), 'cyan');
  assert.equal(pick('black', THEMES), null);
});
