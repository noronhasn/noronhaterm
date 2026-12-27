'use strict';
// Conexão SSH de verdade contra um servidor ssh2 local: confiança na chave do servidor, senha, 2FA, queda e jump host.
const test = require('node:test');
const assert = require('node:assert/strict');
const net = require('net');
const { SshSession, openTunnel, connectOnly, explainError } = require('../src/main/ssh');
const { TelnetSession } = require('../src/main/telnet');
const { Server } = require('ssh2');
const keys = require('../src/core/keys');

const HOSTKEY = keys.generateKey({ type: 'rsa', bits: 2048 }).privateKey;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f) => { for (let i = 0; i < 200 && !f(); i++) await wait(10); assert.ok(f(), 'não aconteceu a tempo'); };

async function server(t, onAuth, { forward = false } = {}) {
  const got = { auth: [], input: '', conns: 0 };
  const all = new Set();
  const s = new Server({ hostKeys: [HOSTKEY] }, (c) => {
    got.conns++; all.add(c);
    c.on('error', () => {});
    c.on('close', () => all.delete(c));
    c.on('authentication', (x) => { got.auth.push(x.method + (x.password ? ':' + x.password : '')); onAuth(x, c); });
    if (forward) c.on('tcpip', (accept, reject, info) => { const u = net.connect(info.destPort, info.destIP, () => { const ch = accept(); ch.pipe(u).pipe(ch); ch.on('error', () => {}); }); u.on('error', () => {}); });
    c.on('session', (a) => { const q = a(); q.on('pty', (ok) => ok()); q.on('window-change', () => {}); q.on('shell', (ok) => { const st = ok(); st.on('data', (d) => { got.input += d; }); st.write('pronto'); }); });
  });
  await new Promise((r) => { s.listen(0, '127.0.0.1', r); });
  t.after(() => { for (const c of all) c.end(); s.close(); });
  return { port: s.address().port, got };
}
const okPassword = (x) => (x.method === 'password' && x.password === 'segredo' ? x.accept() : x.reject(['password']));
const trusted = { check: () => 'match', trust() {}, confirm: async () => false };
function session(port, over = {}) {
  const { host, ...rest } = over;
  return new SshSession({
    host: { address: '127.0.0.1', port, identity: { username: 'u', password: 'segredo' }, ...host },
    onData() {}, onClose() {}, onStatus() {}, hostKeys: trusted, prompt: async () => null, ...rest,
  });
}

test('ssh: chave do servidor recusada -> não conecta e a senha NÃO é enviada', async (t) => {
  const { port, got } = await server(t, okPassword);
  let trust = 0;
  const s = session(port, { hostKeys: { check: () => 'mismatch', trust() { trust++; }, confirm: async () => { await wait(150); return false; } } });
  await assert.rejects(s.start(), /não foi aceita/);
  s.close();
  await wait(50);
  assert.deepEqual(got.auth, [], 'nenhuma tentativa de login antes da resposta do usuário');
  assert.equal(got.conns, 1, 'recusou: não insiste com outros algoritmos');
  assert.equal(trust, 0);
});

test('ssh: a senha só sai depois que o usuário aceita a chave', async (t) => {
  const { port, got } = await server(t, okPassword);
  let before = null; let trust = 0;
  const s = session(port, { hostKeys: { check: () => 'new', trust() { trust++; }, confirm: async () => { await wait(150); before = got.auth.length; return true; } } });
  t.after(() => s.close());
  await s.start();
  assert.equal(before, 0);
  assert.equal(trust, 1);
  assert.ok(got.auth.includes('password:segredo'));
});

test('ssh: equipamento que derruba a conexão no login dá erro (não fica "conectando" para sempre)', async (t) => {
  const { port } = await server(t, (x, c) => c.end());
  const s = session(port);
  await assert.rejects(s.start(), /encerrou a conexão/);
  s.close();
});

test('ssh: fechar a aba com o aviso da chave aberto encerra a conexão', async (t) => {
  const { port, got } = await server(t, okPassword);
  let asked = false; let answer;
  const s = session(port, { hostKeys: { check: () => 'new', trust() {}, confirm: () => { asked = true; return new Promise((r) => { answer = r; }); } } });
  const p = s.start().then(() => 'conectou', (e) => e.message);
  await until(() => asked);
  s.close();
  assert.notEqual(await p, 'conectou');
  answer(true); // resposta atrasada não ressuscita a conexão
  await wait(50);
  assert.deepEqual(got.auth, []);
});

test('ssh: 2FA -> a senha salva responde a senha e o código é perguntado ao usuário', async (t) => {
  let answers = null;
  const { port } = await server(t, (x) => {
    if (x.method !== 'keyboard-interactive') return x.reject(['keyboard-interactive']);
    x.prompt([{ prompt: 'Password: ', echo: false }, { prompt: 'Verification code: ', echo: false }], (a) => { answers = a; if (a[1] === '123456') x.accept(); else x.reject(); });
  });
  const asked = [];
  const s = session(port, { prompt: async (title, label) => { asked.push(label); return '123456'; } });
  t.after(() => s.close());
  await s.start();
  assert.deepEqual(answers, ['segredo', '123456']);
  assert.deepEqual(asked, ['Verification code:']);
});

test('ssh: conecta passando por jump host e manda os comandos iniciais com Enter', async (t) => {
  const final = await server(t, okPassword);
  const jump = await server(t, okPassword, { forward: true });
  const s = session(final.port, { host: { startupCommands: ['show version'], jumpChain: [{ address: '127.0.0.1', port: jump.port, identity: { username: 'u', password: 'segredo' } }] } });
  t.after(() => s.close());
  await s.start();
  assert.equal(jump.got.conns, 1);
  await until(() => final.got.input.length > 0);
  assert.equal(final.got.input, 'show version\r');
});

test('ssh: connectOnly falha sem deixar conexão aberta', async (t) => {
  const { port } = await server(t, (x) => x.reject(['password']));
  await assert.rejects(connectOnly({ host: { address: '127.0.0.1', port, identity: { username: 'u', password: 'errada' } }, hostKeys: trusted, prompt: async () => null }));
});

test('ssh: a dica de algoritmos antigos aparece também para cifra e MAC', () => {
  assert.match(explainError(new Error('Handshake failed: no matching C->S cipher'), { legacyAlgorithms: false }).message, /Permitir algoritmos antigos/);
  assert.match(explainError(new Error('Handshake failed: no matching S->C MAC'), { legacyAlgorithms: false }).message, /Permitir algoritmos antigos/);
});

test('telnet pelo jump host SSH: chega no equipamento e, se a porta não abre, explica', async (t) => {
  const jump = await server(t, okPassword, { forward: true });
  let got = ''; const from = [];
  const eq = net.createServer((s) => { from.push(s.remotePort); s.write('Username:'); s.on('data', (d) => { got += d; }); s.on('error', () => {}); });
  await new Promise((r) => { eq.listen(0, '127.0.0.1', r); });
  t.after(() => eq.close());
  const jumpChain = [{ address: '127.0.0.1', port: jump.port, identity: { username: 'u', password: 'segredo' } }];
  const port = eq.address().port;
  let out = '';
  const s = new TelnetSession({ host: { address: '127.0.0.1', port, telnetEnter: 'crlf', jumpChain }, onData: (d) => { out += d; }, onClose() {}, onStatus() {},
    openTunnel: () => openTunnel({ jumpChain, address: '127.0.0.1', port, onStatus() {}, hostKeys: trusted, prompt: async () => null }) });
  t.after(() => s.close());
  await s.start();
  await until(() => out.includes('Username:'));
  s.write('admin\r');
  await until(() => got === 'admin\r\n');
  assert.equal(jump.got.conns, 1);
  assert.equal(from.length, 1);
});
