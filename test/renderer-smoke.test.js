'use strict';
// Executa o renderer.js REAL contra um DOM/xterm de mentira e simula o uso (abas, divisões, arrastar e soltar).
// Não prova que o visual está certo, mas pega erros de lógica/JS (variável inexistente, função errada etc.).
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('vm');
const fs = require('fs');
const path = require('path');

function setup() {
  const created = [];
  const elements = {};
  const mkEl = (tag) => {
    const handlers = {};
    const o = {
      tag, style: {}, className: '', value: '', textContent: '', hidden: false, nodeType: 1, children: [], _handlers: handlers,
      classList: { toggle() {}, add() {}, remove() {}, contains: () => false },
      addEventListener(t, f) { (handlers[t] ||= []).push(f); },
      append(...k) { this.children.push(...k); }, replaceChildren() {}, remove() {}, setAttribute() {}, focus() {}, contains: () => true, showModal() {}, close() {}, open: false,
      querySelector: () => mkEl('q'), querySelectorAll: () => [], closest: () => null,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 600 }),
    };
    created.push(o);
    return o;
  };
  const byId = (sel) => (elements[sel] ||= mkEl(sel));

  const log = { open: [], close: [], writes: [] };
  let uuid = 0;
  const events = {};
  const hostRow = { id: 'h1', name: 'sw1', protocol: 'ssh', folderId: null, address: '1.1.1.1', tags: [] };
  const api = {
    version: async () => '9.9.9',
    changelog: async () => [{ version: '9.9.9', date: '2026-01-01', itens: ['teste'] }], updateCheck: async () => ({ available: false }), openExternal: async () => {},
    users: async () => ['u'],
    unlock: async () => ({ folders: [], hosts: [hostRow], identities: [], keys: [] }),
    open: async (o) => { log.open.push(o); return { id: o.id, snapshot: null }; },
    close: (id) => log.close.push(id),
    input: () => {}, resize: () => {}, lock: async () => {},
    on: (ch, cb) => { events[ch] = cb; },
    backupGet: async () => { log.backup = (log.backup || 0) + 1; return { enabled: false, folder: '', intervalMinutes: 360, keep: 20, lastAt: null, lastError: null, lastFiles: 0 }; },
    backupSet: async (p) => ({ ...p, running: !!p.enabled }), backupPickFolder: async () => '/tmp/x', backupPickFile: async () => null, logsGet: async () => ({ enabled: false, folder: '', timestamps: false, effectiveFolder: '/tmp/logs' }), logsSet: async (p) => p, logsPickFolder: async () => null, logsOpenFolder: async () => {}, backupRestore: async () => ({ snapshot: {}, saved: null }), backupNow: async () => ({ files: 1, state: { lastAt: new Date().toISOString(), lastFiles: 1 } }),
    serversStatus: async () => { log.servers = (log.servers || 0) + 1; return { config: { root: '', tftp: { enabled: false, port: 69, allowWrite: true }, ftp: { enabled: false, port: 21, allowWrite: true, user: 'noronha', anonymous: false, hasPassword: false } }, running: { tftp: false, ftp: false }, errors: { tftp: null, ftp: null }, logs: [] }; },
    serversApply: async () => ({}), serversPickRoot: async () => '/tmp/r', serversAddresses: async () => ['192.168.0.10'],
  };

  const terms = [];
  class Terminal {
    constructor() { this.cols = 80; this.rows = 24; }
    loadAddon() {} open() { this.opened = true; } onData(f) { terms.push(this); this.type = f; this.line = ''; this.buffer = { active: { type: 'normal', baseY: 0, cursorY: 0, length: 1, getLine: () => ({ isWrapped: false, translateToString: () => this.line }) } }; } onResize() {} onSelectionChange() {} attachCustomKeyEventHandler() {}
    writeln(m) { log.writes.push(m); } write() {} dispose() { this.disposed = true; } focus() {}
  }
  const winListeners = {};
  const ctx = {
    document: {
      querySelector: byId, querySelectorAll: () => [], getElementById: byId, createElement: mkEl,
      createTextNode: (t) => ({ nodeType: 3, t }), body: mkEl('body'), addEventListener() {},
    },
    console, JSON, Map, Set, Promise, Object, Array, String, Number, Error, Math, Date, clearTimeout,
    // timers do renderer (bloqueio por inatividade, toast) não podem segurar o processo de teste
    setTimeout: (f, ms) => { const h = setTimeout(f, ms); if (h.unref) h.unref(); return h; },
    localStorage: { getItem: () => null, setItem() {} },
    crypto: { randomUUID: () => 'aaaaaaaa-0000-0000-0000-' + String(++uuid).padStart(12, '0') },
    ResizeObserver: class { observe() {} },
    navigator: {}, requestAnimationFrame: (f) => f(),
    Terminal, FitAddon: { FitAddon: class { fit() {} } },
  };
  ctx.window = ctx;
  ctx.addEventListener = (t, f) => { (winListeners[t] ||= []).push(f); };
  Object.defineProperty(ctx, 'api', { value: api, configurable: false, writable: false, enumerable: true });
  vm.createContext(ctx);
  const dir = path.join(__dirname, '..', 'src', 'renderer');
  vm.runInContext(fs.readFileSync(path.join(dir, 'layout.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(dir, 'commands.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(dir, 'renderer.js'), 'utf8'), ctx);
  return { ctx, byId, created, log, events, winListeners, terms };
}

const tick = () => new Promise((r) => setTimeout(r, 10));
const ev = (o = {}) => ({ preventDefault() {}, stopPropagation() {}, ...o });

test('renderer: abas, divisões, soltar host, fechar painéis e reconectar sem erro', async () => {
  const errors = [];
  const onRej = (e) => errors.push(e);
  process.on('unhandledRejection', onRej);
  try {
    const t = setup();
    await tick();

    // desbloquear
    t.byId('#lockUser').value = 'u';
    t.byId('#lockPass').value = 'senha-qualquer';
    await t.byId('#lockForm')._handlers.submit[0](ev());
    assert.equal(t.byId('#lock').hidden, true, 'tela de bloqueio some');

    // conexão rápida -> 1ª aba
    t.byId('#quickInput').value = 'root@10.0.0.1';
    await t.byId('#quick')._handlers.submit[0](ev());
    await tick();
    assert.equal(t.log.open.length, 1);
    assert.deepEqual(t.log.open[0].adhoc && t.log.open[0].adhoc.address, '10.0.0.1');

    // dividir lado a lado e empilhado repete a conexão do painel ativo
    const kd = t.winListeners.keydown.at(-1);
    kd(ev({ ctrlKey: true, shiftKey: true, code: 'KeyD' }));
    await tick();
    kd(ev({ ctrlKey: true, shiftKey: true, code: 'KeyE' }));
    await tick();
    assert.equal(t.log.open.length, 3, 'três conexões abertas na mesma aba');
    assert.equal(new Set(t.log.open.map((o) => o.id)).size, 3, 'ids de sessão únicos');
    t.byId('#btnSplitH').onclick(); // o botão abre a escolha de host (diálogo), sem erro
    await tick();

    // soltar um host da lista fora de qualquer painel -> nova aba
    const drop = t.byId('#terms')._handlers.drop[0];
    const dt = { getData: () => JSON.stringify({ t: 'host', id: 'h1' }), types: ['text/plain'] };
    drop(ev({ dataTransfer: dt, target: { closest: () => null }, clientX: 0, clientY: 0 }));
    await tick();
    assert.equal(t.log.open.length, 4);
    assert.equal(t.log.open[3].hostId, 'h1');

    // soltar na borda direita de um painel -> divide
    const wrap = t.created.filter((e) => /^pane( |$)/.test(e.className)).pop();
    assert.ok(wrap, 'existe um painel renderizado');
    drop(ev({ dataTransfer: dt, target: { closest: () => wrap }, clientX: 990, clientY: 300 }));
    await tick();
    assert.equal(t.log.open.length, 5, 'soltar na borda abriu mais um painel');

    // dragover mostra a dica
    t.byId('#terms')._handlers.dragover[0](ev({ dataTransfer: { types: ['text/plain'] }, target: { closest: () => wrap }, clientX: 990, clientY: 300 }));

    // soltar algo que não é host é ignorado
    drop(ev({ dataTransfer: { getData: () => 'lixo' }, target: { closest: () => null } }));
    drop(ev({ dataTransfer: { getData: () => JSON.stringify({ t: 'folder', id: 'x' }) }, target: { closest: () => null } }));
    assert.equal(t.log.open.length, 5);

    // evento de encerramento + reconectar
    const firstSid = t.log.open[0].id;
    t.events['session:close'](firstSid, 'Conexão encerrada');
    t.events['session:status'](t.log.open[4].id, 'ok');
    t.events['session:data'](t.log.open[4].id, new Uint8Array([65]));
    t.byId('#btnReconnect').onclick();
    await tick();
    assert.equal(t.log.open.length, 6, 'reconectar abriu nova sessão');

    // multi-exec liga e desliga
    t.byId('#btnBroadcast').onclick();
    t.byId('#btnBroadcast').onclick();

    // Ctrl+Shift+D / E dividem; Ctrl+Shift+W fecha painéis até esvaziar tudo
    const keydown = t.winListeners.keydown.at(-1); // o último é o dos atalhos (o primeiro é o do bloqueio por inatividade)
    keydown(ev({ ctrlKey: true, shiftKey: true, code: 'KeyD' }));
    keydown(ev({ ctrlKey: true, shiftKey: true, code: 'KeyE' }));
    await tick();
    assert.equal(t.log.open.length, 8);
    keydown(ev({ ctrlKey: true, code: 'Tab' }));
    for (let i = 0; i < 20; i++) keydown(ev({ ctrlKey: true, shiftKey: true, code: 'KeyW' }));
    assert.ok(t.log.close.length >= 8, 'todas as sessões foram fechadas: ' + t.log.close.length);
    assert.equal(t.byId('#empty').hidden, false, 'mostra o estado vazio quando não há abas');

    // depois de fechar tudo, dividir sem conexão apenas avisa (não quebra)
    t.byId('#btnSplitH').onclick();
  } finally {
    process.off('unhandledRejection', onRej);
  }
  assert.deepEqual(errors.map(String), [], 'nenhuma promessa rejeitada sem tratamento');
});

test('renderer: botões da barra superior ignoram clique de teclado (Enter no terminal não reconecta)', async () => {
  const t = setup();
  await tick();
  const bar = t.byId('.topbar');
  const btn = { closest: (sel) => (sel === 'button' ? {} : null) };
  const notBtn = { closest: () => null };
  let prevented = 0; let stopped = 0;
  const e = (target, detail) => ({ target, detail, preventDefault() { prevented++; }, stopPropagation() { stopped++; } });
  // mouse: não rouba o foco do terminal
  bar._handlers.mousedown[0](e(btn, 1));
  assert.equal(prevented, 1, 'mousedown em botão não pode focar o botão');
  bar._handlers.mousedown[0](e(notBtn, 1));
  assert.equal(prevented, 1, 'mousedown fora de botão segue normal (campo de conexão rápida)');
  // clique de teclado (detail 0) é bloqueado; clique de mouse passa
  bar._handlers.click[0](e(btn, 0));
  assert.equal(stopped, 1, 'Enter/Espaço em botão focado é bloqueado');
  bar._handlers.click[0](e(btn, 1));
  assert.equal(stopped, 1, 'clique de mouse não é bloqueado');
  bar._handlers.click[0](e(notBtn, 0));
  assert.equal(stopped, 1);
});

test('renderer: botão de fonte abre o diálogo sem erro e o painel usa a fonte salva', async () => {
  const errors = [];
  const onRej = (e) => errors.push(e);
  process.on('unhandledRejection', onRej);
  try {
    const t = setup();
    await tick();
    t.byId('#lockUser').value = 'u'; t.byId('#lockPass').value = 'senha-qualquer';
    await t.byId('#lockForm')._handlers.submit[0](ev());
    t.byId('#quickInput').value = 'root@10.0.0.1';
    await t.byId('#quick')._handlers.submit[0](ev());
    await tick();
    t.byId('#btnFont').onclick();
    await tick();
  } finally { process.off('unhandledRejection', onRej); }
  assert.deepEqual(errors.map(String), []);
});

test('renderer: novo host abre o formulário simplificado sem erro', async () => {
  const errors = [];
  const onRej = (e) => errors.push(e);
  process.on('unhandledRejection', onRej);
  try {
    const t = setup();
    await tick();
    t.byId('#lockUser').value = 'u'; t.byId('#lockPass').value = 'senha-qualquer';
    await t.byId('#lockForm')._handlers.submit[0](ev());
    await tick();
    const b = t.byId('#btnNewHost');
    if (b.onclick) { b.onclick(); await tick(); }
  } finally { process.off('unhandledRejection', onRej); }
  assert.deepEqual(errors.map(String), []);
});

function findButton(t, label) {
  return t.created.find((e) => e.tag === 'button' && e.children.some((c) => c && c.nodeType === 3 && c.t === label));
}

test('renderer: telas de backup automático e servidores TFTP/FTP abrem pelo menu sem erro', async () => {
  const errors = [];
  const onRej = (e) => errors.push(e);
  process.on('unhandledRejection', onRej);
  try {
    const t = setup();
    await tick();
    t.byId('#lockUser').value = 'u'; t.byId('#lockPass').value = 'senha-qualquer';
    await t.byId('#lockForm')._handlers.submit[0](ev());
    await tick();
    t.byId('#btnMore').onclick();
    await tick();
    const bk = findButton(t, 'Backup automático do cofre…');
    const sv = findButton(t, 'Servidores TFTP / FTP…');
    assert.ok(bk, 'menu tem o item de backup');
    assert.ok(sv, 'menu tem o item de servidores');
    bk._handlers.click[0]();
    await tick();
    assert.equal(t.log.backup, 1, 'a tela de backup leu a configuração');
    sv._handlers.click[0]();
    await tick();
    assert.equal(t.log.servers, 1, 'a tela de servidores leu o estado');
    assert.ok(findButton(t, 'Fazer backup agora') && findButton(t, 'Salvar e aplicar'));
  } finally { process.off('unhandledRejection', onRej); }
  assert.deepEqual(errors.map(String), []);
});

test('renderer: atalhos Ctrl+L, Ctrl+1…5 e Ctrl+R / Ctrl+Shift+R', async () => {
  const errors = [];
  const onRej = (e) => errors.push(e);
  process.on('unhandledRejection', onRej);
  try {
    const t = setup();
    await tick();
    t.byId('#lockUser').value = 'u';
    t.byId('#lockPass').value = 'senha-qualquer';
    await t.byId('#lockForm')._handlers.submit[0](ev());
    for (const a of ['root@10.0.0.1', 'root@10.0.0.2', 'root@10.0.0.3']) {
      t.byId('#quickInput').value = a;
      await t.byId('#quick')._handlers.submit[0](ev());
      await tick();
    }
    assert.equal(t.log.open.length, 3);
    const keydown = t.winListeners.keydown.at(-1);
    const sid = () => t.ctx.__netdeck.activeSid();
    let prevented = 0;
    const key = (o) => keydown(ev({ ctrlKey: true, preventDefault() { prevented++; }, ...o }));

    key({ code: 'Digit1' }); assert.equal(sid(), t.log.open[0].id);
    key({ code: 'Digit2' }); assert.equal(sid(), t.log.open[1].id);
    key({ code: 'Digit3' }); assert.equal(sid(), t.log.open[2].id);
    key({ code: 'Digit5' }); assert.equal(sid(), t.log.open[2].id, 'não existe a aba 5: nada muda');
    key({ code: 'Digit6' }); // só vão até 5; não deve ser tratado
    assert.equal(prevented, 4);

    const antes = t.log.open.length;
    key({ code: 'KeyR' }); // sessão conectada: Ctrl+R fica para o shell (busca de histórico)
    await tick();
    assert.equal(t.log.open.length, antes);
    assert.equal(prevented, 4, 'Ctrl+R com sessão conectada não é consumido');

    key({ code: 'KeyR', shiftKey: true }); // Ctrl+Shift+R reconecta sempre
    await tick(); await tick();
    assert.equal(t.log.open.length, antes + 1);
    assert.equal(t.log.open.at(-1).adhoc.address, '10.0.0.3');

    key({ code: 'KeyL' }); // terminal local
    await tick(); await tick();
    assert.equal(t.log.open.at(-1).adhoc.protocol, 'local');
    assert.equal(errors.length, 0, String(errors[0]));
  } finally { process.off('unhandledRejection', onRej); }
});

async function unlocked(hosts) {
  const t = setup();
  await tick();
  if (hosts) t.ctx.api.unlock = async () => ({ folders: [], hosts, identities: [], keys: [] });
  t.byId('#lockUser').value = 'u'; t.byId('#lockPass').value = 'senha-qualquer';
  await t.byId('#lockForm')._handlers.submit[0](ev());
  await tick();
  return t;
}
const quick = async (t, text) => { t.byId('#quickInput').value = text; await t.byId('#quick')._handlers.submit[0](ev()); await tick(); };

test('renderer: conexão rápida entende "telnet host porta", IPv6 e [IPv6]:porta', async () => {
  const t = await unlocked();
  for (const x of ['telnet 10.0.0.9 2323', 'admin@10.0.0.1:2222', 'root@2001:db8::1', 'root@[2001:db8::1]:2200']) await quick(t, x);
  assert.deepEqual(t.log.open.map((o) => [o.adhoc.protocol, o.adhoc.address, String(o.adhoc.port || '')]), [
    ['telnet', '10.0.0.9', '2323'], ['ssh', '10.0.0.1', '2222'], ['ssh', '2001:db8::1', ''], ['ssh', '2001:db8::1', '2200'],
  ]);
});

test('renderer: arrastar host RDP para o terminal abre o RDP, não uma sessão SSH', async () => {
  const t = await unlocked([{ id: 'r1', name: 'srv', protocol: 'rdp', folderId: null, address: '1.1.1.1', tags: [] }]);
  const rdp = []; t.ctx.api.rdpOpen = async (id) => { rdp.push(id); return {}; };
  t.byId('#terms')._handlers.drop[0](ev({ dataTransfer: { getData: () => JSON.stringify({ t: 'host', id: 'r1' }), types: ['text/plain'] }, target: { closest: () => null }, clientX: 0, clientY: 0 }));
  await tick();
  assert.equal(t.log.open.length, 0);
  assert.deepEqual(rdp, ['r1']);
});

test('renderer: reconectar durante a tentativa desiste da antiga, e a falha dela não derruba a nova', async () => {
  const t = await unlocked();
  const calls = [];
  t.ctx.api.open = (o) => new Promise((res, rej) => { calls.push({ id: o.id, res: () => res({ id: o.id, snapshot: null }), rej }); });
  await quick(t, 'root@10.0.0.1');
  t.byId('#btnReconnect').onclick();
  await tick();
  assert.equal(calls.length, 2);
  assert.ok(t.log.close.includes(calls[0].id), 'a tentativa antiga foi encerrada');
  calls[1].res(); await tick();
  const n = t.log.writes.length;
  calls[0].rej(new Error('Tempo esgotado')); await tick();
  assert.equal(t.log.writes.length, n, 'a falha antiga não aparece na conexão nova');
});

test('renderer: guia de comandos abre, escolhe comando e só envia com os campos preenchidos', async () => {
  const errors = []; const onRej = (e) => errors.push(e);
  process.on('unhandledRejection', onRej);
  try {
    const t = await unlocked();
    const sent = []; t.ctx.api.input = (id, d) => sent.push(d);
    await quick(t, 'root@10.0.0.1');
    const from = t.created.length;
    t.byId('#btnCmds').onclick();
    await tick();
    const cell = t.created.slice(from).find((e) => e.className === 'cmdg-cmd' && e.children[0] && e.children[0].t === 'show ip route <ip>');
    assert.ok(cell, 'a tabela tem o comando');
    cell._handlers.click[0]();
    const edit = t.created.slice(from).find((e) => e.className === 'cmdg-edit');
    assert.equal(edit.value, 'show ip route <ip>');
    findButton(t, 'Enviar ao terminal')._handlers.click[0]();
    await tick();
    assert.deepEqual(sent, [], 'com campo vazio não envia');
    const input = t.created.slice(from).filter((e) => e.tag === 'input' && e._handlers.input).pop();
    input.value = '8.8.8.8'; input._handlers.input[0]();
    assert.equal(edit.value, 'show ip route 8.8.8.8');
  } finally { process.off('unhandledRejection', onRej); }
  assert.deepEqual(errors.map(String), []);
});

// três sessões abertas; o multi-exec ligado só nas duas primeiras
async function multi() {
  const t = await unlocked();
  const sent = []; t.ctx.api.input = (id, d) => sent.push([t.log.open.findIndex((o) => o.id === id), d]);
  for (const a of ['root@10.0.0.1', 'root@10.0.0.2', 'root@10.0.0.3']) await quick(t, a);
  t.winListeners.keydown.at(-1)(ev({ ctrlKey: true, code: 'Digit1' }));
  t.byId('#btnBroadcast').onclick();
  await tick();
  const boxes = t.created.filter((e) => e.tag === 'label' && e.className === 'check').slice(-3).map((l) => l.children[0]);
  assert.deepEqual(boxes.map((b) => !!b.checked), [true, false, false], 'começa só com a aba atual marcada');
  boxes[1].checked = true;
  findButton(t, 'Ligar')._handlers.click[0]();
  await tick();
  return { t, sent, last: (label) => t.created.filter((e) => e.tag === 'button' && e.children.some((c) => c && c.t === label)).pop() };
}

test('multi-exec: só os marcados recebem; aba nova e resposta automática do terminal não entram', async () => {
  const { t, sent } = await multi();
  t.terms[0].type('d'); t.terms[0].type('\r');
  assert.deepEqual(sent, [[0, 'd'], [1, 'd'], [0, '\r'], [1, '\r']]);
  sent.length = 0;
  t.terms[0].type('\x1b[24;80R'); // o terminal respondendo ao equipamento
  t.terms[1].type('\x1b[?1;2c');
  assert.deepEqual(sent, [[0, '\x1b[24;80R'], [1, '\x1b[?1;2c']]);
  sent.length = 0;
  await quick(t, 'root@10.0.0.4');
  t.terms[3].type('x');
  assert.deepEqual(sent, [[3, 'x']], 'aba aberta depois fica de fora');
});

test('multi-exec: undo interface não sai sem confirmação; cancelar apaga o texto e "só neste" roda em um', async () => {
  const { t, sent, last } = await multi();
  const cmd = 'undo interface Vlanif 100';
  t.terms[0].type(cmd); sent.length = 0;
  t.terms[0].type('\r'); await tick();
  assert.deepEqual(sent, [], 'o Enter fica preso');
  t.terms[0].type('\r'); // Enter repetido enquanto a pergunta está aberta
  last('Cancelar')._handlers.click[0](); await tick();
  assert.deepEqual(sent, [[0, '\x7f'.repeat(cmd.length)], [1, '\x7f'.repeat(cmd.length)]], 'só apaga, nunca manda Enter');

  sent.length = 0;
  t.terms[0].type(cmd); sent.length = 0;
  t.terms[0].type('\r'); await tick();
  last('Só em 10.0.0.1')._handlers.click[0](); await tick();
  assert.deepEqual(sent, [[1, '\x7f'.repeat(cmd.length)], [0, '\r']]);

  t.terms[0].type(cmd); sent.length = 0;
  t.terms[0].type('\r'); await tick();
  last('Enviar para os 2')._handlers.click[0](); await tick();
  assert.deepEqual(sent, [[0, '\r'], [1, '\r']]);
});

test('multi-exec: comando perigoso vindo do histórico (seta) ou de texto colado também é barrado', async () => {
  const { t, sent, last } = await multi();
  t.terms[0].type('\x1b[A');
  t.terms[0].line = '<SW-01>display version'; t.terms[1].line = '<SW-02>undo interface Vlanif 7'; // cada um tem o seu histórico
  sent.length = 0;
  t.terms[0].type('\r'); await new Promise((r) => setTimeout(r, 520));
  assert.deepEqual(sent, [], 'o outro equipamento ia apagar a interface');
  last('Cancelar')._handlers.click[0](); await tick();
  assert.ok(sent.every(([, d]) => !d.includes('\r')));

  t.terms[0].line = '<SW-01>'; t.terms[1].line = '<SW-02>'; sent.length = 0;
  t.terms[0].type('system-view\rundo interface Vlanif 9\r'); await tick();
  assert.deepEqual(sent, []);
  last('Cancelar')._handlers.click[0](); await tick();
  assert.deepEqual(sent, [], 'nada tinha sido digitado: nada a apagar');
});

test('multi-exec: equipamento que cai sai do grupo e o multi-exec desliga quando sobra um', async () => {
  const { t, sent } = await multi();
  t.events['session:close'](t.log.open[1].id, 'Conexão encerrada');
  t.terms[0].type('x');
  assert.deepEqual(sent, [[0, 'x']]);
  assert.equal(t.byId('#btnBroadcast').textContent, 'Multi-exec');
});

test('reconexão: insiste quando a rede cai, para em erro de senha, e não volta depois de exit', async () => {
  const t = await unlocked();
  const timers = [];
  await quick(t, 'root@10.0.0.1');
  const real = t.ctx.setTimeout;
  t.ctx.setTimeout = (f, ms) => (ms >= 5000 && ms <= 15000 ? timers.push(f) : real(f, ms));
  t.terms[0].type('x');
  const close = () => t.events['session:close'](t.log.open.at(-1).id, 'Conexão encerrada');
  const okOpen = t.ctx.api.open;
  close();
  assert.equal(timers.length, 1, 'agendou');
  t.log.writes.length = 0;
  t.ctx.api.open = async (o) => { t.log.open.push(o); t.events['session:close'](o.id, 'Sessão fechada'); throw new Error('connect ECONNREFUSED 10.0.0.1:22'); };
  timers.shift()(); await tick();
  assert.equal(t.log.open.length, 2); assert.equal(t.log.open[1].auto, true);
  assert.equal(timers.length, 1, 'rede: tenta de novo');
  assert.deepEqual(t.log.writes, [], 'tentativa que falha não enche a tela');
  t.ctx.api.open = async (o) => { t.log.open.push(o); throw new Error('All configured authentication methods failed'); };
  timers.shift()(); await tick();
  assert.equal(timers.length, 0, 'senha recusada: para, para não bloquear o usuário');
  t.ctx.api.open = okOpen;
  await new Promise((r) => setTimeout(r, 1050)); // relógio do teste: o do renderer não segura o processo aberto
  t.terms[0].type('\r'); await tick();
  assert.equal(t.log.open.length, 4, 'Enter reconecta'); assert.equal(t.log.open[3].auto, false);
  t.terms[0].type('exit'); t.terms[0].type('\r'); close();
  assert.equal(timers.length, 0, 'saiu com exit: não volta sozinho');
});
