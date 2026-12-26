'use strict';
// Erros corrigidos na revisão 0.4.50: cada teste falhava antes da correção.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const net = require('net');
const path = require('path');
const { Store } = require('../src/core/store');
const { Vault } = require('../src/core/vault');
const { BackupScheduler } = require('../src/main/backup');
const { SessionLogger } = require('../src/main/sessionlog');
const { TelnetSession } = require('../src/main/telnet');
const { FtpServer, jail } = require('../src/main/servers');
const { FtpClient } = require('../src/main/ftpclient');

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'nd-reg-'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const store = (data = {}) => new Store({ data, save() {} });
function hostWithPassword(st, folderId = null) {
  const h = st.addHost({ name: 'sw', address: '10.0.0.1', folderId });
  const i = st.addIdentity({ name: 'sw', username: 'admin', password: 'p1', ownerHostId: h.id });
  st.updateHost(h.id, { identityId: i.id });
  return h;
}

test('host duplicado tem a própria senha: apagar o original não afeta a cópia', () => {
  const st = store();
  const h = hostWithPassword(st);
  const d = st.duplicateHost(h.id);
  const own = st.data.identities.find((i) => i.id === st.data.hosts.find((x) => x.id === d.id).identityId);
  assert.equal(own.ownerHostId, d.id);
  st.removeHost(h.id);
  assert.equal(st.resolveHost(d.id).identity.password, 'p1');
  assert.equal(st.data.identities.length, 1);
});

test('cofre antigo com cópia apontando para a senha do original é consertado ao abrir', () => {
  const st = store();
  const h = hostWithPassword(st);
  const data = JSON.parse(JSON.stringify(st.data));
  data.hosts.push({ ...data.hosts[0], id: 'copia', name: 'sw (cópia)' });
  data.identities.push({ id: 'sobra', name: 'x', username: 'x', password: 'x', ownerHostId: 'host-que-nao-existe' });
  const fixed = store(data);
  fixed.removeHost(h.id);
  assert.equal(fixed.resolveHost('copia').identity.password, 'p1');
  assert.ok(!fixed.data.identities.some((i) => i.id === 'sobra'), 'senha de host apagado não fica guardada');
});

test('apagar pasta com tudo dentro também apaga as senhas dos hosts', () => {
  const st = store();
  const f = st.addFolder({ name: 'POP' });
  hostWithPassword(st, f.id);
  st.removeFolder(f.id, { cascade: true });
  assert.equal(st.data.identities.length, 0);
});

test('importar arquivo com itens estragados não quebra nem esconde hosts', () => {
  const st = store();
  st.importData({ format: 'noronhaterm-export', version: 1, hosts: [null, { id: 'a' }, { id: 'b', name: 'ok', address: '1.1.1.1', folderId: 'pasta-que-nao-veio' }], folders: 'lixo' });
  assert.deepEqual(st.data.hosts.map((x) => [x.name, x.folderId]), [['ok', null]]);
});

test('troca de senha que não grava mantém a senha antiga', () => {
  const file = path.join(tmp(), 'u.vault');
  const v = Vault.create(file, 'senha-antiga-1', { a: 1 }, { N: 1 << 10, r: 8, p: 1 });
  const save = v.save;
  v.save = () => { throw new Error('disco cheio'); };
  assert.throws(() => v.changePassword('senha-nova-22'), /disco cheio/);
  v.save = save;
  v.data.a = 2; v.save();
  assert.equal(Vault.open(file, 'senha-antiga-1').data.a, 2);
});

function scheduler(cfg) {
  const dir = tmp();
  fs.mkdirSync(path.join(dir, 'v')); fs.mkdirSync(path.join(dir, 'd'));
  fs.writeFileSync(path.join(dir, 'v', 'u.vault'), 'x');
  fs.writeFileSync(path.join(dir, 'c.json'), JSON.stringify({ enabled: true, folder: path.join(dir, 'd'), keep: 5, ...cfg }));
  const got = { every: null, first: null };
  const b = new BackupScheduler({
    configFile: path.join(dir, 'c.json'), vaultDir: path.join(dir, 'v'),
    setIntervalFn: (f, ms) => { got.every = ms; got.tick = f; return 1; }, clearIntervalFn() {},
    setTimeoutFn: (f, ms) => { got.first = ms; got.run = f; return 2; }, clearTimeoutFn() {},
  });
  b.start();
  return { got, files: () => fs.readdirSync(path.join(dir, 'd')).length };
}
test('backup a cada 30 dias não estoura o temporizador', () => {
  const { got, files } = scheduler({ intervalMinutes: 60 * 24 * 30, lastAt: new Date().toISOString() });
  assert.ok(got.every < 2 ** 31);
  got.tick();
  assert.equal(files(), 0, 'ainda não venceu: a conferência diária não faz backup');
});
test('backup atrasado roda logo depois de abrir o app', () => {
  const { got, files } = scheduler({ intervalMinutes: 360, lastAt: new Date(Date.now() - 7 * 3600e3).toISOString() });
  assert.ok(got.first <= 10000, 'esperado em segundos: ' + got.first);
  got.run();
  assert.equal(files(), 1);
});

test('log: falha ao gravar para o log sem derrubar a sessão', () => {
  const dir = tmp();
  const lg = new SessionLogger({ configFile: path.join(dir, 'c'), defaultFolder: dir });
  lg.set({ enabled: true });
  const l = lg.open({ name: 'x', protocol: 'ssh' });
  fs.closeSync(l.fd);
  assert.doesNotThrow(() => { l.write('abc\n'); l.write('def\n'); l.close('fim'); });
  assert.ok(l.error);
});

test('telnet: 255 colunas vai dobrado na negociação de tamanho', () => {
  const t = new TelnetSession({ host: {}, cols: 255, rows: 50 });
  const out = [];
  t.sock = { write: (b) => out.push(b.toString('hex')) };
  t._sendNaws();
  assert.deepEqual(out, ['fffa1f00ffff0032fff0']);
});

test('servidores: a raiz de um disco pode ser a pasta publicada', { skip: process.platform !== 'win32' }, () => {
  const root = path.parse(os.tmpdir()).root;
  assert.ok(jail(root, 'arquivo-que-nao-existe.cfg'));
  assert.equal(jail(root, '../../x.cfg'), path.join(root, 'x.cfg'), 'os ".." não sobem além da raiz');
});

test('ftp servidor: envio interrompido não vira arquivo e o cliente continua usando a conexão', async (t) => {
  const root = tmp();
  const srv = new FtpServer({ root, port: 0, host: '127.0.0.1', allowWrite: true, user: 'u', password: 'p', pasvMin: 52200, pasvMax: 52300 });
  const port = await srv.start();
  t.after(() => srv.stop());
  const c = await new FtpClient().connect({ host: '127.0.0.1', port, user: 'u', password: 'p' });
  t.after(() => c.close());
  await assert.rejects(c._transfer('STOR /fw.bin', async (d) => { d.write(Buffer.alloc(1000)); await wait(100); d.resetAndDestroy(); throw new Error('caiu'); }));
  await wait(100);
  assert.deepEqual(fs.readdirSync(root), []);
  const [a, b] = await Promise.all([c.list('/'), c.list('/')]); // duas ao mesmo tempo não trocam respostas
  assert.deepEqual([a.path, b.path], ['/', '/']);
});

test('ftp servidor: transferência mais longa que o limite de ociosidade termina', async (t) => {
  const root = tmp();
  const srv = new FtpServer({ root, port: 0, host: '127.0.0.1', allowWrite: true, user: 'u', password: 'p', pasvMin: 52310, pasvMax: 52400, idleMs: 200 });
  const port = await srv.start();
  t.after(() => srv.stop());
  const c = await new FtpClient().connect({ host: '127.0.0.1', port, user: 'u', password: 'p' });
  t.after(() => c.close());
  await c._transfer('STOR /fw.bin', async (d) => { for (let i = 0; i < 6; i++) { d.write(Buffer.alloc(100)); await wait(100); } d.end(); });
  assert.equal(fs.statSync(path.join(root, 'fw.bin')).size, 600);
});

test('ftp cliente: transferência lenta e boas-vindas de várias linhas; download que falha preserva o arquivo antigo', async (t) => {
  const socks = new Set();
  const data = net.createServer((d) => { socks.add(d); d.on('error', () => {}); d.write('AB'); setTimeout(() => d.end('CD'), 500); });
  await new Promise((r) => { data.listen(0, '127.0.0.1', r); });
  const dp = data.address().port;
  let fail = false;
  const ctl = net.createServer((s) => {
    socks.add(s); s.on('error', () => {});
    s.write('220-Bem-vindo\r\n331 isto ainda é o texto\r\n220 ok\r\n');
    s.on('data', (b) => {
      const l = b.toString();
      if (/^USER/.test(l)) s.write('230 ok\r\n');
      else if (/^EPSV/.test(l)) s.write(`229 (|||${dp}|)\r\n`);
      else if (/^PASV/.test(l)) s.write(`227 (127,0,0,1,${dp >> 8},${dp & 255})\r\n`);
      else if (/^RETR/.test(l)) { s.write('150 abrindo\r\n'); setTimeout(() => s.write(fail ? '426 caiu\r\n' : '226 fim\r\n'), 550); } else s.write('200 ok\r\n');
    });
  });
  await new Promise((r) => { ctl.listen(0, '127.0.0.1', r); });
  t.after(() => { for (const s of socks) s.destroy(); ctl.close(); data.close(); });
  // timeoutMs*4 = 1200 ms de limite no canal de dados; o antigo limite do canal de controle era o mesmo
  const c = await new FtpClient().connect({ host: '127.0.0.1', port: ctl.address().port, timeoutMs: 2000 });
  t.after(() => c.close());
  const dest = path.join(tmp(), 'cfg.txt');
  await c.download('/cfg', dest);
  assert.equal(fs.readFileSync(dest, 'utf8'), 'ABCD');
  fail = true;
  await assert.rejects(c.download('/cfg', dest));
  assert.equal(fs.readFileSync(dest, 'utf8'), 'ABCD');
  assert.deepEqual(fs.readdirSync(path.dirname(dest)), ['cfg.txt'], 'sem sobra de arquivo parcial');
});
