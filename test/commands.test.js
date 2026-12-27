'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../src/renderer/commands.js');

test('guia de comandos: fabricantes e linhas bem formadas', () => {
  assert.deepEqual(G.vendors.map((v) => v.id), ['cisco', 'juniper', 'huawei', 'datacom', 'mikrotik', 'extreme']);
  assert.ok(G.rows.length >= 60);
  assert.ok(G.cats.includes('BGP (troubleshooting)'));
  for (const r of G.rows) {
    assert.ok(r.task && r.cat, 'linha sem tarefa/categoria');
    assert.ok(G.cats.includes(r.cat));
    for (const v of G.vendors) assert.equal(typeof r[v.id], 'string', `${r.task}: falta ${v.id}`);
    assert.ok(G.vendors.filter((v) => r[v.id]).length >= 1, `${r.task}: sem nenhum comando`);
  }
  assert.equal(new Set(G.rows.map((r) => r.task)).size, G.rows.length, 'tarefa repetida');
});

test('guia de comandos: comandos-chave de cada fabricante', () => {
  const f = (t) => G.rows.find((r) => r.task === t);
  assert.equal(f('Ver a configuração atual').huawei, 'display current-configuration');
  assert.equal(f('Salvar a configuração').cisco, 'write memory');
  assert.equal(f('Tabela de rotas').juniper, 'show route');
  assert.equal(f('Tabela de rotas').mikrotik, '/ip route print');
});

test('guia de comandos: BGP Juniper e Extreme', () => {
  const f = (t) => G.rows.find((r) => r.task.includes(t));
  assert.equal(f('Rotas anunciadas ao vizinho').juniper, 'show route advertising-protocol bgp <ip>');
  assert.match(f('Debug/trace').juniper, /traceoptions/);
  assert.equal(f('Ver as VLANs').extreme, 'show vlan');
  assert.equal(f('Tabela de rotas').extreme, 'show iproute');
});

test('guia de comandos: toda tarefa tem explicação, todo campo tem nome e todo roteiro existe', () => {
  for (const r of G.rows) {
    assert.ok(r.what.length > 15 && r.look.length > 15, 'sem explicação: ' + r.task);
    assert.ok(['', 'muda', 'derruba'].includes(r.risk));
    for (const v of G.vendors) for (const k of G.vars(r[v.id])) assert.ok(G.varInfo[k], `${r.task}: campo sem nome <${k}>`);
  }
  for (const p of G.problems) for (const t of p.tasks) assert.ok(G.rows.some((r) => r.task === t), `${p.name}: não existe "${t}"`);
  for (const t of ['Reiniciar o equipamento', 'Desligar uma interface', '22. Reiniciar a sessão (derruba o vizinho)']) assert.equal(G.rows.find((r) => r.task === t).risk, 'derruba');
});

test('guia de comandos: campos e observações', () => {
  assert.deepEqual(G.vars('ip route <rede> <mascara> <gateway> <rede>'), ['rede', 'mascara', 'gateway']);
  assert.equal(G.fill('ping <ip> source <meu-ip>', { ip: '10.0.0.1' }), 'ping 10.0.0.1 source <meu-ip>');
  assert.equal(G.toSend('debug bgp\n(desligar: undebug all)'), 'debug bgp', 'observação não vai para o equipamento');
  for (const r of G.rows) for (const v of G.vendors) assert.ok(!/^\s*\(|\s{2,}\(/m.test(G.toSend(r[v.id])), `${r.task}/${v.id}`);
  assert.equal(G.prefixToMask('22'), '255.255.252.0');
  assert.equal(G.maskToPrefix('255.255.255.252'), '30');
  assert.equal(G.prefixToMask('33'), '');
  assert.deepEqual(G.syncMask({ prefixo: '24' }, 'prefixo'), { prefixo: '24', mascara: '255.255.255.0' });
});

test('guia de comandos: busca por jeito comum, sem acento e pelo comando de outro fabricante', () => {
  const first = (q) => (G.search(q)[0] || {}).task;
  assert.equal(first('display ospf peer'), 'Vizinhos OSPF');
  assert.equal(first('show ip route'), 'Tabela de rotas');
  assert.equal(first('sinal da fibra'), 'Sinal óptico do SFP (DDM)');
  assert.equal(first('memoria'), 'Uso de memória');
  assert.equal(G.search('').length, G.rows.length);
  assert.equal(G.search('xyzxyz').length, 0);
});

test('guia de comandos: reconhece o fabricante pela tela, sem confundir com avisos do NetDeck nem com Linux', () => {
  const is = (t, v) => assert.equal(G.detectVendor(t), v, JSON.stringify(t));
  is('[admin@MikroTik] > ', 'mikrotik');
  is('[noronha@BORDA-01] /ip/address> ', 'mikrotik');
  is('Info: The max number of VTY users is 5\n<SW-CENTRO>', 'huawei');
  is('<SW-01>system-view\n[SW-01]interface GigabitEthernet0/0/1\n[SW-01-GigabitEthernet0/0/1]', 'huawei');
  is('[~NE8000]', 'huawei');
  is('--- JUNOS 21.4R3 Kernel 64-bit\nadmin@mx204> ', 'juniper');
  is('Cisco IOS Software, C2960X\nsw-01#', 'cisco');
  is('ExtremeXOS\n* X440-SW.12 # ', 'extreme');
  is('Welcome to DmOS\nDM4370#', 'datacom');
  is('[Conectando: 10.0.0.1:22...]\n[Conectado]', null);
  is('[root@srv ~]# ', null);
  is('sw-01#', null);
  is('', null);
});

test('multi-exec: reconhece comando que apaga, derruba ou reinicia, inclusive abreviado', () => {
  for (const c of ['undo interface Vlanif 100', 'und int vlanif 100', 'no interface vlan 10', 'no int vl 10', 'no ip address', 'delete interfaces ge-0/0/1', 'del int ge-0/0/1', 'rollback 1',
    '/interface vlan remove 3', '/interface/vlan/remove [find]', 'rem 0', '/ip address set [find] disabled=yes', 'shutdown', 'shut', 'sh', 'reload', 'reboot', 'reset saved-configuration', 'clear ip bgp *',
    'request system reboot', '/system reset-configuration', 'write erase', 'erase startup-config', 'set interfaces ge-0/0/1 disable', 'disable ports 1', 'switchport trunk allowed vlan 10', 'sw tr all vl 10',
    'switchport trunk allowed vlan remove 10', 'sudo rm -rf x', 'do reload', 'show version; reboot', 'default interface gi0/1', 'unconfigure switch', 'load override x']) assert.ok(G.danger(c), 'devia avisar: ' + c);
  for (const c of ['', 'no', 'y', 'display current-configuration | include undo', 'dis cu int vlanif 100', 'show interfaces | match disable', 'sh run | i shutdown', '/interface print where disabled=yes', 'ping 8.8.8.8',
    'interface Vlanif 100', 'description link shutdown', 'no shutdown', 'undo shutdown', 'no shut', 'undo terminal monitor', 'switchport trunk allowed vlan add 10', 'port trunk allow-pass vlan 10', 'ip address 10.0.0.1 24',
    'save', 'commit', 'clear counters', 'exit', 'quit', 'nome']) assert.equal(G.danger(c), '', 'não devia avisar: ' + c);
  assert.ok(G.danger('dis port 1', 'extreme'), 'no Extreme, dis é disable');
  assert.equal(G.danger('dis port vlan', 'huawei'), '');
});

test('multi-exec: tira o prompt da linha da tela', () => {
  for (const [line, cmd] of [['<SW-01>undo interface Vlanif 1', 'undo interface Vlanif 1'], ['[SW-01]undo interface X', 'undo interface X'], ['[~SW-01-Vlanif10]quit', 'quit'], ['sw01(config-if)#no ip address', 'no ip address'],
    ['admin@mx204# delete interfaces ge-0/0/1', 'delete interfaces ge-0/0/1'], ['[admin@MikroTik] > /ip address remove 0', '/ip address remove 0'], ['[admin@MikroTik] /ip address> remove 0', 'remove 0'],
    ['* X440-SW.12 # disable ports 1', 'disable ports 1'], ['root@srv:~$ rm -rf x', 'rm -rf x'], ['[root@srv ~]# reboot', 'reboot'], ['<SW-01>', ''], ['sw01#', '']]) assert.equal(G.commandOf(line), cmd, line);
});

test('multi-exec: acompanha o que foi digitado', () => {
  const type = (...k) => k.reduce((s, d) => G.editLine(s, d), G.emptyLine());
  assert.deepEqual(type('n', 'o', 'x', '\x7f', ' int'), { text: 'no int', unknown: false });
  assert.deepEqual(type('abc', '\x15', 'x'), { text: 'x', unknown: false });
  assert.deepEqual(type('\x1b[A'), { text: '', unknown: true }, 'seta para cima: a linha veio do histórico');
  assert.equal(type('un\t').unknown, true);
  assert.deepEqual(type('\x1b[A', '\x03'), { text: '', unknown: false });
});
