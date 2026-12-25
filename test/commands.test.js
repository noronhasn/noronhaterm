'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../src/renderer/commands.js');

test('guia de comandos: fabricantes e linhas bem formadas', () => {
  assert.deepEqual(G.vendors.map((v) => v.id), ['cisco', 'juniper', 'huawei', 'datacom', 'mikrotik']);
  assert.ok(G.rows.length >= 30);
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
