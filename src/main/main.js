'use strict';
// Aberto pelo menu não há terminal: escrever em stdout/stderr pode dar EPIPE/EIO e derrubar o app. Ignora esses erros.
for (const st of [process.stdout, process.stderr]) { try { st.on('error', () => {}); } catch { /* sem stream */ } }
process.on('uncaughtException', (e) => {
  try { require('fs').appendFileSync(require('path').join(require('os').tmpdir(), 'netdeck-erro.log'), `${new Date().toISOString()} ${e && e.stack || e}\n`); } catch { /* ignora */ }
});
const { app, BrowserWindow, ipcMain, dialog, shell, safeStorage, Menu, clipboard, nativeTheme, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const { Vault } = require('../core/vault');
const { Store } = require('../core/store');
const { SshSession, connectOnly, openTunnel: sshTunnel } = require('./ssh');
const { TelnetSession } = require('./telnet');
const { SerialSession, listPorts } = require('./serial');
const { BackupScheduler, restoreVault } = require('./backup');
const { Remember } = require('./remember');
const rdp = require('./rdp');
const { ToolSession } = require('./nettools');
const { LocalShellSession, availableShells, resolveShell } = require('./localshell');
const { checkUpdate, canAutoUpdate } = require('./updater');
const { FtpClient } = require('./ftpclient');
const { ServerManager } = require('./servers');
const { SessionLogger } = require('./sessionlog');

let win = null;
let store = null;
let backup = null;
let servers = null;
let sessionLog = null;
const logs = new Map(); // sessionId -> arquivo de log aberto
const sessions = new Map();
const pendingPrompts = new Map();

const vaultDir = () => path.join(app.getPath('userData'), 'vaults');
const validUser = (u) => typeof u === 'string' && /^[\p{L}\p{N}_.-]{1,40}$/u.test(u);
const vaultFile = (u) => {
  if (!validUser(u)) throw new Error('Nome de usuário inválido (use letras, números, _ . -)');
  return path.join(vaultDir(), u + '.vault');
};
const requireStore = () => { if (!store) throw new Error('Cofre bloqueado'); return store; };

// preferência de transparência (Linux): a janela transparente só pode ser pedida na criação, por isso fica num arquivo lido ao abrir
const winPrefFile = () => path.join(app.getPath('userData'), 'window.json');
const readWinPref = () => { try { return JSON.parse(fs.readFileSync(winPrefFile(), 'utf8')) || {}; } catch { return {}; } };
let winTransparent = false;
const win11 = () => process.platform === 'win32' && Number((os.release().split('.')[2]) || 0) >= 22621;

function createWindow() {
  nativeTheme.themeSource = 'dark'; // barra de título e acrílico escuros, combinando com o programa (no tema claro do Windows ficavam esbranquiçados)
  const pref = readWinPref();
  const wantTr = Number(pref.opacity) < 100;
  // Linux: sempre fundo translúcido. Windows: só se o modo "só o fundo" (experimental) estiver ligado; senão a opacidade da janela inteira
  winTransparent = wantTr && (process.platform === 'linux' || (process.platform === 'win32' && pref.bgOnly === true));
  // sem o menu padrão do Electron: nele Ctrl+R recarrega a janela e derrubaria todas as conexões abertas
  if (process.platform === 'darwin') Menu.setApplicationMenu(Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]));
  else Menu.setApplicationMenu(null);
  win = new BrowserWindow({
    width: 1280, height: 800, minWidth: 900, minHeight: 560, resizable: true, maximizable: true, minimizable: true, title: 'NetDeck',
    ...(winTransparent ? { transparent: true, backgroundColor: '#00000000' } : { backgroundColor: '#14161b' }),
    ...(process.platform === 'win32' ? { titleBarStyle: 'hidden', titleBarOverlay: { color: winTransparent ? '#00000000' : '#14161b', symbolColor: '#d7dae0', height: 32 } } : {}),
    icon: path.join(__dirname, '..', '..', 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.setMenuBarVisibility(false);
  // garante que a janela continue redimensionável e maximizável (janelas transparentes às vezes perdem isso)
  try { win.setResizable(true); win.setMaximizable(true); win.setMinimizable(true); } catch { /* ignora */ }
  // janela maximizada/tela cheia pode passar da área útil da tela (sem moldura/transparente): avisa o renderer para recuar o conteúdo
  const sendInsets = () => {
    try {
      if (!win || win.isDestroyed()) return;
      let ins = { l: 0, t: 0, r: 0, b: 0 };
      const bb = win.getBounds(); const wa = screen.getDisplayMatching(bb).workArea;
      // janela transparente nem sempre responde isMaximized(): vale também quando ela ocupa a área útil inteira
      if (!win.isFullScreen() && (win.isMaximized() || (bb.width >= wa.width && bb.height >= wa.height))) {
        const b = win.getBounds(); const w = screen.getDisplayMatching(b).workArea;
        ins = { l: Math.max(0, w.x - b.x), t: Math.max(0, w.y - b.y), r: Math.max(0, b.x + b.width - (w.x + w.width)), b: Math.max(0, b.y + b.height - (w.y + w.height)) };
      }
      win.webContents.send('win:insets', ins);
    } catch { /* ignora */ }
  };
  for (const ev of ['maximize', 'unmaximize', 'resize', 'enter-full-screen', 'leave-full-screen', 'move', 'moved']) win.on(ev, sendInsets);
  win.webContents.on('did-finish-load', sendInsets);
  win.once('ready-to-show', () => { try { win.setResizable(true); win.setMaximizable(true); } catch { /* ignora */ } });
  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  // diagnóstico: erros da interface aparecem no terminal; F12 abre as ferramentas do desenvolvedor
  const wc = win.webContents;
  wc.on('console-message', (_e, level, message, line, source) => console.log(`[interface:${level}] ${message} (${source}:${line})`));
  wc.on('preload-error', (_e, p, err) => console.error('[preload-error]', p, err));
  wc.on('render-process-gone', (_e, d) => console.error('[render-process-gone]', d));
  wc.on('did-fail-load', (_e, code, desc, url) => console.error('[did-fail-load]', code, desc, url));
  wc.on('before-input-event', (_e, input) => {
    if (input.type === 'keyDown' && (input.key === 'F12' || (input.control && input.shift && String(input.key).toLowerCase() === 'i'))) wc.toggleDevTools();
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
}

// ---- Dados enviados à interface: nunca incluem senhas nem chaves privadas ----
function snapshot() {
  const d = requireStore().data;
  return {
    folders: d.folders,
    hosts: d.hosts,
    identities: d.identities.map(({ password, ...i }) => ({ ...i, hasPassword: !!password })),
    keys: d.keys.map(({ privateKey, passphrase, ...k }) => ({ ...k, hasPassphrase: !!passphrase })),
  };
}

const CALLABLE = new Set([
  'addFolder', 'updateFolder', 'removeFolder', 'moveFolder',
  'addHost', 'updateHost', 'removeHost', 'moveHost', 'duplicateHost',
  'addIdentity', 'updateIdentity', 'removeIdentity',
  'generateKey', 'importKey', 'removeKey',
]);

const send = (ch, ...a) => { if (win && !win.isDestroyed()) win.webContents.send(ch, ...a); };

function askRenderer(title, label, secret) {
  return new Promise((resolve) => {
    const id = crypto.randomUUID();
    pendingPrompts.set(id, resolve);
    send('prompt:ask', id, title, label, !!secret);
  });
}

const hostKeys = {
  check: (hp, fp) => requireStore().checkHostKey(hp, fp),
  trust: (hp, algo, fp) => requireStore().trustHostKey(hp, algo, fp),
  async confirm({ hostport, algo, fingerprint, changed }) {
    const r = await dialog.showMessageBox(win, {
      type: changed ? 'warning' : 'question',
      title: changed ? 'ALERTA: a chave do servidor mudou' : 'Servidor desconhecido',
      message: changed
        ? `A chave de ${hostport} é diferente da registrada.\nIsso pode indicar um ataque (man-in-the-middle) ou reinstalação do servidor.`
        : `Primeira conexão com ${hostport}.`,
      detail: `${algo}\n${fingerprint}\n\nConfirme o fingerprint por um canal confiável antes de continuar.`,
      buttons: changed ? ['Cancelar', 'Aceitar nova chave'] : ['Cancelar', 'Confiar e conectar'],
      defaultId: 0, cancelId: 0, noLink: true,
    });
    return r.response === 1;
  },
};

function adhocHost(a) {
  const protocol = a.protocol || 'ssh';
  return {
    id: null, name: a.address || a.serial?.port || 'Conexão rápida', protocol, address: a.address, port: Number(a.port) || (protocol === 'telnet' ? 23 : 22),
    tool: a.tool || null, shell: a.shell || null, serial: a.serial || null, jumpChain: [], startupCommands: [], forwards: [], telnetEnter: 'crlf',
    // sem senha informada, a conexão rápida pergunta a senha (não é salva em lugar nenhum)
    identity: a.username ? { username: a.username, password: a.password || '', privateKey: '', passphrase: '', useAgent: false } : null,
  };
}

function buildSession(resolved, cols, rows, id, auto) {
  if (resolved.protocol === 'rdp' || resolved.protocol === 'ftp') throw new Error('Este host não abre em terminal: dê duplo clique nele na lista');
  const common = {
    host: resolved, cols, rows,
    onData: (d) => { const l = logs.get(id); if (l) l.write(d); send('session:data', id, d); },
    onClose: (reason) => { closeLog(id, reason); sessions.delete(id); send('session:close', id, reason); },
    onStatus: (msg) => { const l = logs.get(id); if (l) l.write('[' + msg + ']\r\n'); send('session:status', id, msg); },
  };
  if (sessionLog && resolved.protocol !== 'tool' && resolved.protocol !== 'local') {
    const l = sessionLog.open({ name: resolved.name, address: resolved.address || (resolved.serial && resolved.serial.port), protocol: resolved.protocol });
    if (l) { logs.set(id, l); send('session:status', id, 'Gravando log em ' + l.file); }
  }
  // reconexão automática não abre janela pedindo senha a cada tentativa: para e deixa o usuário reconectar
  const prompt = auto ? async () => { throw new Error('Este host pede usuário, senha ou código para entrar'); } : askRenderer;
  if (resolved.protocol === 'tool') return new ToolSession(common);
  if (resolved.protocol === 'local') return new LocalShellSession({ ...common, shell: resolveShell(resolved.shell) || undefined });
  if (resolved.protocol === 'mactelnet') return new (require('./mactelnet').MacTelnetSession)({ ...common, prompt: askRenderer });
  if (resolved.protocol === 'telnet') {
    const openTunnel = () => sshTunnel({ jumpChain: resolved.jumpChain, address: resolved.address, port: resolved.port || 23, onStatus: common.onStatus, hostKeys, prompt });
    return new TelnetSession({ ...common, openTunnel });
  }
  if (resolved.protocol === 'serial') return new SerialSession(common);
  return new SshSession({ ...common, hostKeys, prompt });
}

// fecha tudo antes de sair: sessões, logs (com a linha de encerramento) e cofre
function closeAll() {
  for (const s of [...sessions.values()]) { try { s.close(); } catch { /* ignora */ } }
  sessions.clear();
  for (const id of [...logs.keys()]) closeLog(id, 'aplicativo fechado');
  if (store) { store.vault.lock(); store = null; }
}

function closeLog(id, reason) { const l = logs.get(id); if (l) { logs.delete(id); l.close(reason); } }

const getSession = (id) => { const s = sessions.get(id); if (!s) throw new Error('Sessão não encontrada'); return s; };
const getSsh = (id) => { const s = getSession(id); if (!(s instanceof SshSession)) throw new Error('Disponível só para sessões SSH'); return s; };

function registerIpc() {
  ipcMain.handle('app:version', () => app.getVersion());
  // área de transferência pelo processo principal: funciona mesmo quando a janela perdeu o foco (o navigator.clipboard falha nesses casos)
  ipcMain.handle('clip:write', (_e, text) => { if (typeof text === 'string') clipboard.writeText(text.slice(0, 5 * 1024 * 1024)); });
  ipcMain.handle('clip:read', () => clipboard.readText());
  // transparência da janela (como o Terminator). Windows/macOS: opacidade da janela. Linux: fundo translúcido (janela transparente; precisa reiniciar na 1ª vez)
  ipcMain.handle('app:opacity', (_e, v, bgOnly) => {
    const n = Math.min(1, Math.max(0.3, Number(v) || 1));
    const pct = Math.round(n * 100);
    const save = (extra) => { try { fs.mkdirSync(path.dirname(winPrefFile()), { recursive: true }); fs.writeFileSync(winPrefFile(), JSON.stringify({ opacity: pct, ...extra })); } catch { /* ignora */ } };
    if (process.platform === 'linux') {
      save({});
      return { supported: true, mode: 'css', transparentWindow: winTransparent, needsRestart: pct < 100 && !winTransparent };
    }
    if (process.platform === 'win32' && bgOnly === true) { // "só o fundo": janela transparente + fundo translúcido na página (experimental)
      save({ bgOnly: true });
      if (winTransparent && win && !win.isDestroyed()) { try { win.setTitleBarOverlay({ color: pct < 100 ? '#00000000' : '#14161b', symbolColor: '#d7dae0', height: 32 }); } catch { /* ignora */ } }
      return { supported: true, mode: 'css', transparentWindow: winTransparent, needsRestart: pct < 100 && !winTransparent };
    }
    if (process.platform === 'win32') save({ bgOnly: false });
    if (win && !win.isDestroyed()) { try { win.setOpacity(n); } catch { return { supported: false }; } }
    return { supported: true, mode: 'native' };
  });
  ipcMain.handle('app:opacityState', () => ({
    platform: process.platform, release: os.release(), win11: win11(), createdTransparent: winTransparent,
    saved: Number(readWinPref().opacity) || null, maximizable: !!(win && !win.isDestroyed() && win.isMaximizable()), resizable: !!(win && !win.isDestroyed() && win.isResizable()),
  }));
  ipcMain.handle('app:relaunch', () => { closeAll(); app.relaunch(); app.exit(0); });
  ipcMain.handle('neighbors:scan', () => require('./mndp').discover());
  // barra de título colorida (Windows): a cor acompanha o tema
  ipcMain.handle('app:chrome', () => ({ custom: process.platform === 'win32' }));
  ipcMain.handle('app:titleBar', (_e, ui) => {
    if (process.platform !== 'win32' || winTransparent || !win || win.isDestroyed()) return; // com a janela transparente a barra acompanha a transparência
    const c = ui === 'matrix' ? { color: '#000000', symbolColor: '#1fdc50' } : { color: '#14161b', symbolColor: '#d7dae0' };
    try { win.setTitleBarOverlay({ ...c, height: 32 }); } catch { /* sem suporte */ }
  });
  ipcMain.handle('local:shells', () => availableShells().map(({ id, label }) => ({ id, label })));
  ipcMain.handle('app:changelog', () => require('../changelog.json'));
  ipcMain.handle('update:check', async () => {
    const r = await checkUpdate({ current: app.getVersion(), repo: 'noronhasn/noronhaterm' });
    return { ...r, auto: r.available && canAutoUpdate({ packaged: app.isPackaged }) };
  });
  // atualização automática (instalador do Windows e AppImage): baixa em segundo plano; instala ao reiniciar ou ao fechar
  let updaterReady = false;
  const getUpdater = () => {
    const { autoUpdater } = require('electron-updater');
    if (!updaterReady) {
      updaterReady = true;
      autoUpdater.autoDownload = false;
      autoUpdater.autoInstallOnAppQuit = true;
      autoUpdater.on('download-progress', (p) => send('update:progress', Math.round(p.percent || 0)));
      autoUpdater.on('update-downloaded', (i) => send('update:ready', i && i.version));
      autoUpdater.on('error', (e) => send('update:error', String((e && e.message) || e)));
    }
    return autoUpdater;
  };
  ipcMain.handle('update:download', async () => {
    if (!canAutoUpdate({ packaged: app.isPackaged })) throw new Error('Atualização automática não disponível nesta instalação');
    const u = getUpdater();
    await u.checkForUpdates();
    await u.downloadUpdate();
  });
  ipcMain.handle('update:install', () => {
    if (store) { store.vault.lock(); store = null; }
    getUpdater().quitAndInstall(false, true);
  });
  ipcMain.handle('app:openExternal', (_e, url) => { // só abre páginas do próprio projeto e o site noronhatech
    const ok = typeof url === 'string' && (url.startsWith('https://github.com/noronhasn/noronhaterm') || /^https:\/\/www\.noronhatech\.net\.br(\/|$)/.test(url));
    if (!ok) throw new Error('Endereço não permitido');
    return shell.openExternal(url);
  });
  ipcMain.handle('users:list', () => {
    fs.mkdirSync(vaultDir(), { recursive: true });
    return fs.readdirSync(vaultDir()).filter((f) => f.endsWith('.vault')).map((f) => f.slice(0, -6)).sort();
  });

  ipcMain.handle('vault:create', (_e, user, password) => {
    const v = Vault.create(vaultFile(user), password, {});
    store = new Store(v);
    return snapshot();
  });

  ipcMain.handle('vault:unlock', (_e, user, password) => {
    const f = vaultFile(user);
    if (!Vault.exists(f)) throw new Error('Usuário não encontrado');
    store = new Store(Vault.open(f, password));
    return snapshot();
  });

  const remember = () => new Remember({
    file: path.join(app.getPath('userData'), 'remember.json'),
    enc: (t) => safeStorage.encryptString(t), dec: (b) => safeStorage.decryptString(b),
  });
  const canRemember = () => {
    try {
      if (!safeStorage.isEncryptionAvailable()) return false;
      return !(safeStorage.getSelectedStorageBackend && safeStorage.getSelectedStorageBackend() === 'basic_text'); // Linux sem chaveiro = sem proteção real
    } catch { return false; }
  };
  ipcMain.handle('remember:can', () => canRemember());
  ipcMain.handle('remember:has', (_e, user) => remember().has(user));
  ipcMain.handle('remember:set', (_e, user, password, on) => {
    if (!on) { remember().forget(user); return false; }
    if (!canRemember()) throw new Error('Este computador não tem como guardar a senha com segurança (falta o chaveiro do sistema).');
    remember().set(user, password);
    return true;
  });
  ipcMain.handle('remember:auto', () => { // abre direto o último usuário lembrado, só ao iniciar o app
    const r = remember();
    const l = r.last();
    if (!l) return null;
    try {
      store = new Store(Vault.open(vaultFile(l.user), l.password));
      return { user: l.user, snapshot: snapshot() };
    } catch { r.forget(l.user); return null; }
  });
  ipcMain.handle('vault:lock', () => { if (store) { store.vault.lock(); store = null; } });
  ipcMain.handle('vault:changePassword', (_e, pw) => {
    requireStore().vault.changePassword(pw);
    const user = path.basename(store.vault.file, '.vault');
    const r = remember();
    if (r.has(user)) { try { r.set(user, pw); } catch { r.forget(user); } } // mantém a senha lembrada em dia
  });
  ipcMain.handle('store:snapshot', () => snapshot());

  ipcMain.handle('store:call', (_e, method, args) => {
    if (!CALLABLE.has(method)) throw new Error('Operação não permitida');
    const r = requireStore()[method](...(Array.isArray(args) ? args : []));
    return { result: r && r.id ? { id: r.id } : null, snapshot: snapshot() };
  });

  ipcMain.handle('keys:publicKey', (_e, id) => requireStore()._need(requireStore()._key(id), 'Chave').publicKey);

  ipcMain.handle('rdp:open', (_e, hostId) => rdp.launch(requireStore().resolveHost(hostId)));
  ipcMain.handle('session:open', async (_e, { id, hostId, adhoc, cols, rows, auto }) => {
    const st = requireStore();
    // o id vem da interface (a aba já existe e recebe os eventos desde o primeiro byte)
    if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id) || sessions.has(id)) throw new Error('Identificador de sessão inválido');
    const resolved = hostId ? st.resolveHost(hostId) : adhocHost(adhoc || {});
    const s = buildSession(resolved, cols, rows, id, auto === true);
    sessions.set(id, s);
    try {
      await s.start();
      if (s.cancelled) throw new Error('Conexão cancelada'); // a aba foi fechada enquanto conectava
    } catch (e) {
      const l = logs.get(id);
      sessions.delete(id); closeLog(id, 'falha ao conectar');
      if (auto === true && l) fs.unlink(l.file, () => {}); // tentativa automática que falhou não deixa um arquivo de log para trás
      try { s.close(); } catch { /* ignora */ }
      throw new Error(e.message || String(e));
    }
    // o cofre pode ter sido bloqueado (ou trocado) enquanto conectava: a sessão está aberta do mesmo jeito
    const same = hostId && store === st;
    if (same) { try { st.touch(hostId); } catch (e) { console.error('touch', e); } }
    return { id, name: resolved.name, protocol: resolved.protocol, snapshot: same ? snapshot() : null };
  });

  ipcMain.on('session:input', (_e, id, data) => { const s = sessions.get(id); if (s && typeof data === 'string') s.write(data); });
  ipcMain.on('session:resize', (_e, id, cols, rows) => { const s = sessions.get(id); if (s && cols > 0 && rows > 0) s.resize(cols, rows); });
  ipcMain.on('session:close', (_e, id) => { const s = sessions.get(id); if (s) { s.cancelled = true; s.close(); } sessions.delete(id); closeLog(id, 'fechada pelo usuário'); });
  ipcMain.on('prompt:answer', (_e, id, value) => { const r = pendingPrompts.get(id); if (r) { pendingPrompts.delete(id); r(value); } });

  ipcMain.handle('serial:list', () => listPorts());

  ipcMain.handle('sftp:list', (_e, id, dir) => getSsh(id).sftpList(dir));
  ipcMain.handle('sftp:download', async (_e, id, remote) => {
    const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('downloads'), path.posix.basename(remote)) });
    if (r.canceled) return null;
    await getSsh(id).sftpDownload(remote, r.filePath);
    return r.filePath;
  });
  ipcMain.handle('sftp:upload', async (_e, id, remoteDir) => {
    const r = await dialog.showOpenDialog(win, { properties: ['openFile', 'multiSelections'] });
    if (r.canceled) return [];
    const out = [];
    for (const f of r.filePaths) out.push(await getSsh(id).sftpUpload(f, remoteDir));
    return out;
  });

  // cliente FTP (janela de pastas): uma conexão por janela aberta
  const ftpClients = new Map();
  const getFtp = (id) => { const c = ftpClients.get(id); if (!c) throw new Error('Conexão FTP fechada'); return c; };
  ipcMain.handle('ftpc:open', async (_e, hostId, creds) => {
    const h = requireStore().resolveHost(hostId);
    const user = (creds && creds.user) || (h.identity && h.identity.username) || '';
    const pass = creds && creds.user ? creds.password || '' : (h.identity && h.identity.password) || '';
    if (!user) return { needCreds: true };
    const c = await new FtpClient().connect({ host: h.address, port: h.port || 21, user, password: pass });
    const id = crypto.randomUUID();
    ftpClients.set(id, c);
    return { id };
  });
  ipcMain.handle('ftpc:list', (_e, id, dir) => getFtp(id).list(dir));
  ipcMain.handle('ftpc:download', async (_e, id, remote) => {
    const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('downloads'), path.posix.basename(String(remote)) || 'arquivo') });
    if (r.canceled) return null;
    await getFtp(id).download(remote, r.filePath);
    return r.filePath;
  });
  ipcMain.handle('ftpc:upload', async (_e, id, dir) => {
    const r = await dialog.showOpenDialog(win, { properties: ['openFile', 'multiSelections'] });
    if (r.canceled) return [];
    const out = [];
    for (const f of r.filePaths) out.push(await getFtp(id).upload(f, dir));
    return out;
  });
  ipcMain.handle('ftpc:close', (_e, id) => { const c = ftpClients.get(id); if (c) { c.close(); ftpClients.delete(id); } });

  ipcMain.handle('scp:download', async (_e, id, remote) => {
    const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('downloads'), path.posix.basename(String(remote).replace(/[:]/g, '/')) || 'arquivo') });
    if (r.canceled) return null;
    await getSsh(id).scpDownload(remote, r.filePath);
    return r.filePath;
  });
  ipcMain.handle('scp:upload', async (_e, id, remote) => {
    const r = await dialog.showOpenDialog(win, { properties: ['openFile'] });
    if (r.canceled) return null;
    return getSsh(id).scpUpload(r.filePaths[0], remote);
  });

  // ssh-copy-id: conecta ao host (com a identidade dele) e instala a chave pública escolhida
  ipcMain.handle('keys:copyId', async (_e, hostId, keyId) => {
    const st = requireStore();
    const key = st._need(st._key(keyId), 'Chave');
    const s = await connectOnly({ host: st.resolveHost(hostId), hostKeys, prompt: askRenderer });
    try { await s.installPublicKey(key.publicKey); } finally { s.close(); }
  });

  ipcMain.handle('data:export', async (_e, includeSecrets) => {
    const r = await dialog.showSaveDialog(win, { defaultPath: 'netdeck-export.json', filters: [{ name: 'JSON', extensions: ['json'] }] });
    if (r.canceled) return null;
    fs.writeFileSync(r.filePath, JSON.stringify(requireStore().exportData({ includeSecrets: !!includeSecrets }), null, 2), { mode: 0o600 });
    return r.filePath;
  });
  ipcMain.handle('data:import', async () => {
    const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'JSON', extensions: ['json'] }] });
    if (r.canceled) return null;
    let obj;
    try { obj = JSON.parse(fs.readFileSync(r.filePaths[0], 'utf8').replace(/^\uFEFF/, '')); } catch { throw new Error('O arquivo não é um JSON válido'); }
    const n = requireStore().importData(obj);
    return { added: n, snapshot: snapshot() };
  });
  // ---- backup automático (copia os cofres já criptografados para uma pasta, ex.: a do Google Drive)
  ipcMain.handle('backup:get', () => backup.get());
  ipcMain.handle('backup:set', (_e, patch) => {
    const p = patch && typeof patch === 'object' ? patch : {};
    return backup.set({ enabled: p.enabled, folder: p.folder, intervalMinutes: p.intervalMinutes, keep: p.keep });
  });
  ipcMain.handle('backup:pickFolder', async () => {
    const r = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'], title: 'Pasta de destino do backup' });
    return r.canceled ? null : r.filePaths[0];
  });
  ipcMain.handle('backup:pickFile', async () => {
    const r = await dialog.showOpenDialog(win, { properties: ['openFile'], title: 'Escolha o arquivo de backup (.vault)', filters: [{ name: 'Cofre NetDeck', extensions: ['vault'] }, { name: 'Todos', extensions: ['*'] }] });
    return r.canceled ? null : r.filePaths[0];
  });
  // restaura um backup no lugar do cofre do usuário atual; exige a senha mestra DAQUELE backup
  ipcMain.handle('backup:restore', (_e, file, password) => {
    const cur = requireStore().vault.file;
    const saved = restoreVault({ src: file, dest: cur, password });
    store.vault.lock();
    store = new Store(Vault.open(cur, password));
    return { snapshot: snapshot(), saved: saved ? path.basename(saved) : null };
  });
  ipcMain.handle('logs:get', () => sessionLog.get());
  ipcMain.handle('logs:set', (_e, p) => { const q = p && typeof p === 'object' ? p : {}; return sessionLog.set({ enabled: q.enabled, folder: q.folder, timestamps: q.timestamps }); });
  ipcMain.handle('logs:pickFolder', async () => {
    const r = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'], title: 'Pasta dos logs de sessão' });
    return r.canceled ? null : r.filePaths[0];
  });
  ipcMain.handle('logs:openFolder', async () => {
    const dir = sessionLog.folder(); fs.mkdirSync(dir, { recursive: true });
    const err = await shell.openPath(dir); if (err) throw new Error(err);
  });
  ipcMain.handle('backup:now', () => { const r = backup.runNow(); return { files: r.files.length, state: backup.get() }; });

  // ---- servidores TFTP / FTP
  ipcMain.handle('servers:status', () => servers.status());
  ipcMain.handle('servers:apply', async (_e, patch) => {
    const p = patch && typeof patch === 'object' ? patch : {};
    return servers.apply({ root: p.root, tftp: p.tftp, ftp: p.ftp });
  });
  ipcMain.handle('servers:pickRoot', async () => {
    const r = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'], title: 'Pasta raiz dos servidores TFTP/FTP' });
    return r.canceled ? null : r.filePaths[0];
  });
  ipcMain.handle('servers:addresses', () => Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address));

  ipcMain.handle('data:importSshConfig', async () => {
    const def = path.join(os.homedir(), '.ssh');
    const r = await dialog.showOpenDialog(win, { defaultPath: path.join(def, 'config'), properties: ['openFile', 'showHiddenFiles'] });
    if (r.canceled) return null;
    const text = fs.readFileSync(r.filePaths[0], 'utf8');
    const readKey = (p) => {
      try { return fs.readFileSync(p.replace(/^~(?=$|[\\/])/, os.homedir()), 'utf8'); } catch { return null; }
    };
    const res = requireStore().importSshConfig(text, readKey);
    return { hosts: res.hosts, snapshot: snapshot() };
  });
}

// Versões antigas (TermVault) guardavam o cofre em %APPDATA%/termvault: continua usando essa pasta
// para o usuário não perder hosts, chaves e senhas ao trocar de nome.
const legacyData = path.join(app.getPath('appData'), 'termvault');
if (fs.existsSync(legacyData)) app.setPath('userData', legacyData);

// uma só instância: clicar de novo no ícone traz a janela existente para frente
const firstInstance = app.requestSingleInstanceLock();
if (!firstInstance) app.quit();
app.on('second-instance', () => {
  if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } else if (app.isReady()) createWindow();
});

app.whenReady().then(() => {
  if (!firstInstance) return; // a segunda cópia só avisa a primeira e sai: sem janela, servidores nem backup duplicados
  backup = new BackupScheduler({ configFile: path.join(app.getPath('userData'), 'backup.json'), vaultDir: vaultDir() });
  backup.start();
  sessionLog = new SessionLogger({ configFile: path.join(app.getPath('userData'), 'sessionlog.json'), defaultFolder: path.join(app.getPath('documents'), 'NetDeck', 'logs') });
  servers = new ServerManager({ configFile: path.join(app.getPath('userData'), 'servers.json') });
  servers.restart().catch((e) => console.error('servidores', e)); // religa o que estava ligado da última vez
  registerIpc();
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('before-quit', () => { if (servers) servers.stopAll().catch(() => {}); });

app.on('window-all-closed', () => {
  closeAll();
  if (process.platform !== 'darwin') app.quit();
});

process.on('unhandledRejection', (e) => console.error('unhandledRejection', e));
