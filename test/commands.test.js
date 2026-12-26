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
