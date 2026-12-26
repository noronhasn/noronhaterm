'use strict';
// Baixa para um arquivo temporário ao lado do destino e só troca quando termina inteiro:
// se a conexão cair no meio, não sobra arquivo pela metade nem se perde o que já existia com aquele nome.
const fs = require('fs');

async function viaTemp(local, fn) {
  const tmp = local + '.parcial';
  try {
    const r = await fn(tmp);
    fs.renameSync(tmp, local);
    return r;
  } catch (e) {
    try { fs.rmSync(tmp, { force: true }); } catch { /* ignora */ }
    throw e;
  }
}
module.exports = { viaTemp };
