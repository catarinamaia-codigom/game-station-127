// =====================================================================
//  GAME STATION 127 — SERVIDOR (Google Apps Script + Planilha)
//  1) Cole este arquivo como "Código.gs" no Apps Script da planilha.
//  2) Crie um arquivo HTML chamado "index" e cole o index.html.
//  3) Rode a função instalar() uma vez.
//  4) Implantar > Nova implantação > App da Web
//     Executar como: Eu · Quem pode acessar: Qualquer pessoa.
//  5) (Opcional) Para usar a página do GitHub Pages, cole a URL /exec
//     em window.GS_API_URL no topo do index.html do repositório.
// =====================================================================

function doGet(e) {
  // Modo API (página hospedada fora do Google, ex.: GitHub Pages): ?acao=estado
  if (e && e.parameter && e.parameter.acao) return json_(api(e.parameter.acao, e.parameter.dados || '{}', e.parameter.sessao || ''));
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('Game Station 127')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// Modo API via POST (corpo text/plain com {acao, dados, sessao})
function doPost(e) {
  var b = {};
  try { b = JSON.parse(e.postData.contents); } catch (x) { return json_(JSON.stringify({ ok: false, erro: 'Pedido inválido.' })); }
  return json_(api(b.acao, JSON.stringify(b.dados || {}), b.sessao || ''));
}
function json_(txt) { return ContentService.createTextOutput(txt).setMimeType(ContentService.MimeType.JSON); }

// Ponto único de entrada chamado pela página (google.script.run.api ou POST)
//  - leituras ("estado") saem do cache, reconstruído no máximo a cada ~10 s por UMA execução;
//  - escritas seguram a trava só pelo tempo da gravação; o estado novo e a aba Ranking
//    são montados depois de soltar a trava, para não enfileirar outros aparelhos.
function api(acao, dadosJson, sessao) {
  var cache = CacheService.getScriptCache();
  try {
    if (acao === 'estado') {
      var est = lerEstado_(cache);
      try { est = est.replace(/\}\}\s*$/, ',"presenca":' + JSON.stringify(presenca_(cache, dadosJson)) + '}}'); } catch (e) { }
      return est;
    }
    if (acao === 'fotos') return lerFotosCache_(cache, dadosJson);
    if (acao === 'recados') return lerRecados_(cache);
    if (acao === 'recado') return postarRecado_(cache, dadosJson);
    if (acao === 'interacoes') return lerInteracoes_(cache, dadosJson);
    if (acao === 'curtir') return curtir_(cache, dadosJson);
    if (acao === 'comentar') return comentar_(cache, dadosJson);
    if (acao === 'ativarToken' && Number(cache.get('falhasToken') || 0) >= 15) {
      return JSON.stringify({ ok: false, erro: 'Muitas tentativas erradas. Aguarde 10 minutos ou peça ajuda à coordenação.' });
    }
    var dados = dadosJson ? JSON.parse(dadosJson) : {};
    if (GSCore.ehLeitura(acao)) return JSON.stringify({ ok: true, dados: GSCore.executar(RepoPlanilha_(), acao, dados, sessao) });

    var lock = LockService.getScriptLock();
    if (!lock.tryLock(30000)) return JSON.stringify({ ok: false, ocupado: true, erro: 'Muita gente usando ao mesmo tempo. Tentando de novo…' });
    var out, ver;
    try {
      var repo = RepoPlanilha_();
      out = JSON.stringify({ ok: true, dados: GSCore.executar(repo, acao, dados, sessao) });
      SpreadsheetApp.flush();
      ver = String(Date.now()) + Math.random();
      cache.put('estadoVer', ver, 21600);
      cache.remove('estadoFresh');
      if (GSCore.afetaRanking(acao)) cache.put('rkPendente', '1', 21600);
    } finally {
      lock.releaseLock();
    }
    try { construirEstado_(cache, ver); } catch (e) { }
    return out;
  } catch (err) {
    if (acao === 'ativarToken') cache.put('falhasToken', String(Number(cache.get('falhasToken') || 0) + 1), 600);
    return JSON.stringify({ ok: false, erro: String(err && err.message || err) });
  }
}

// ---- quem está online: cada aparelho avisa a cada atualização (~30 s) e fica "vivo" por 90 s.
//      Tudo no cache (nada é gravado na planilha). Um índice guarda as chaves vivas.
function presenca_(cache, dadosJson) {
  var d = {}; try { d = JSON.parse(dadosJson || '{}'); } catch (e) { }
  var k = String(d.chave || ''), pid = String(d.pessoaId || '').slice(0, 30) || '-';
  if (!/^[a-z0-9]{12,40}$/i.test(k)) k = '';
  var idx = []; try { idx = JSON.parse(cache.get('onIdx') || '[]'); } catch (e) { idx = []; }
  if (k) cache.put('on_' + k, pid, 90);
  var vals = idx.length ? cache.getAll(idx.map(function (x) { return 'on_' + x; })) : {};
  if (k) vals['on_' + k] = pid;
  var vivos = idx.filter(function (x) { return vals['on_' + x] != null; });
  if (k && vivos.indexOf(k) < 0) vivos.push(k);
  if (vivos.length !== idx.length || (k && idx.indexOf(k) < 0)) cache.put('onIdx', JSON.stringify(vivos.slice(-500)), 21600);
  var meus = 0, pessoas = {};
  vivos.forEach(function (x) { var v = vals['on_' + x]; if (v && v !== '-') pessoas[v] = 1; if (pid !== '-' && v === pid) meus++; });
  return { online: vivos.length, jogadores: Object.keys(pessoas).length, meus: meus };
}

// ---- cache em pedaços (o CacheService aceita até ~100 KB por chave)
var PEDACO_ = 45000;
function cacheGetGrande_(cache, k) {
  var n = Number(cache.get(k + '_n') || 0); if (!n) return null;
  var ks = []; for (var i = 0; i < n; i++) ks.push(k + '_' + i);
  var m = cache.getAll(ks), s = '';
  for (var j = 0; j < n; j++) { if (m[ks[j]] == null) return null; s += m[ks[j]]; }
  return s;
}
function cachePutGrande_(cache, k, str, ttl) {
  var o = {}, n = Math.max(1, Math.ceil(str.length / PEDACO_));
  for (var i = 0; i < n; i++) o[k + '_' + i] = str.substr(i * PEDACO_, PEDACO_);
  o[k + '_n'] = String(n);
  cache.putAll(o, ttl);
}
function lerEstado_(cache) {
  var dado = cacheGetGrande_(cache, 'estado');
  if (dado && (cache.get('estadoFresh') || cache.get('estadoMontando'))) return dado;
  cache.put('estadoMontando', '1', 20);
  return construirEstado_(cache, null);
}
// monta o estado e guarda no cache; se outra escrita aconteceu no meio, não sobrescreve a mais nova
function construirEstado_(cache, ver) {
  var repo = RepoPlanilha_();
  var out = JSON.stringify({ ok: true, dados: GSCore.executar(repo, 'estado', {}, '') });
  if (!ver || cache.get('estadoVer') === ver) {
    cachePutGrande_(cache, 'estado', out, 21600);
    cache.put('estadoFresh', '1', 10);
  }
  cache.remove('estadoMontando');
  if (cache.get('rkPendente') && !cache.get('rkRecente')) {
    cache.put('rkRecente', '1', 30); cache.remove('rkPendente');
    try { escreverAbaRanking_(repo); } catch (e) { }
  }
  return out;
}
function lerFotosCache_(cache, dadosJson) {
  var ids = ((dadosJson ? JSON.parse(dadosJson) : {}).ids || []).slice(0, 200), out = {}, falta = [];
  var m = ids.length ? cache.getAll(ids.map(function (id) { return 'foto_' + id; })) : {};
  ids.forEach(function (id) { if (m['foto_' + id]) out[id] = m['foto_' + id]; else falta.push(id); });
  if (falta.length) {
    var lidas = RepoPlanilha_().lerFotos(falta), put = {};
    Object.keys(lidas).forEach(function (id) { out[id] = lidas[id]; put['foto_' + id] = lidas[id]; });
    if (Object.keys(put).length) cache.putAll(put, 21600);
  }
  return JSON.stringify({ ok: true, dados: out });
}

// --------------------------------------------------------------- instalação
function instalar() {
  var ss = SpreadsheetApp.getActive();
  Object.keys(GSCore.TABELAS).forEach(function (nome) {
    var sh = ss.getSheetByName(nome) || ss.insertSheet(nome);
    var cab = GSCore.TABELAS[nome];
    sh.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold').setBackground('#000000').setFontColor('#8CF53C');
    sh.setFrozenRows(1);
    cab.forEach(function (c, i) {
      if (!GSCore.NUMERICAS[c]) sh.getRange(2, i + 1, sh.getMaxRows() - 1, 1).setNumberFormat('@');
    });
  });
  var cfg = ss.getSheetByName('Config') || ss.insertSheet('Config');
  if (cfg.getLastRow() < 1) cfg.getRange(1, 1, 1, 2).setValues([['chave', 'valor']]).setFontWeight('bold');
  cfg.getRange('B:B').setNumberFormat('@');
  if (!ss.getSheetByName('Ranking')) ss.insertSheet('Ranking', 0);

  var repo = RepoPlanilha_();
  if (!repo.all('Grupos').length) {
    var s = GSCore.sementes();
    repo.insertMany('Grupos', s.grupos);
    repo.insertMany('Estacoes', s.estacoes);
  }
  if (!repo.all('Pessoas').length) {
    repo.insertMany('Pessoas', GSCore.TURMA.map(function (n, i) { return { id: 'p' + (i + 1), nome: n, grupoId: '', tipo: 'aluno', criadoEm: Date.now(), avatar: '', frase: '', chave: '' }; }));
  }
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SENHA_COORDENACAO')) props.setProperty('SENHA_COORDENACAO', 'arcade127');
  var c0 = repo.getConfig();
  if (!Object.keys(c0).length) repo.setConfig({ nomeEvento: 'Game Station 127' });
  escreverAbaRanking_(repo);
  var d = ss.getSheetByName('Sheet1') || ss.getSheetByName('Página1');
  if (d && ss.getSheets().length > 1 && d.getLastRow() === 0) ss.deleteSheet(d);
  Logger.log('Pronto! Senha inicial da coordenação: ' + props.getProperty('SENHA_COORDENACAO') + ' — troque em Configurações > Evento.');
}

// ---------------------------------------------------------- repositório
function RepoPlanilha_() {
  var ss = SpreadsheetApp.getActive();
  var mem = {};
  function campo(col) { return /Json$/.test(col) ? col.replace(/Json$/, '') : col; }
  function sh(t) { var s = ss.getSheetByName(t); if (!s) throw new Error('Aba "' + t + '" não existe. Rode instalar().'); return s; }
  function ler(t) {
    if (mem[t]) return mem[t];
    var s = sh(t), cab = GSCore.TABELAS[t], n = s.getLastRow() - 1, rows = [];
    if (n > 0) {
      var vals = s.getRange(2, 1, n, cab.length).getValues();
      for (var i = 0; i < vals.length; i++) {
        if (vals[i][0] === '' || vals[i][0] === null) continue;
        var o = { _linha: i + 2 };
        for (var j = 0; j < cab.length; j++) {
          var v = vals[i][j], c = cab[j];
          if (v instanceof Date) v = v.getTime();
          if (/Json$/.test(c)) { try { v = v ? JSON.parse(v) : {}; } catch (e) { v = {}; } }
          else if (GSCore.NUMERICAS[c]) v = v === '' ? '' : Number(v);
          else v = String(v);
          o[campo(c)] = v;
        }
        rows.push(o);
      }
    }
    mem[t] = rows;
    return rows;
  }
  function linha(t, o) {
    return GSCore.TABELAS[t].map(function (c) {
      var v = o[campo(c)];
      if (/Json$/.test(c)) return JSON.stringify(v || {});
      return v === undefined || v === null ? '' : v;
    });
  }
  function copia(o) { var x = JSON.parse(JSON.stringify(o)); delete x._linha; return x; }
  var R = {
    all: function (t) { return ler(t).map(copia); },
    insert: function (t, o) { R.insertMany(t, [o]); },
    insertMany: function (t, arr) {
      if (!arr.length) return;
      var s = sh(t), cab = GSCore.TABELAS[t];
      var ini = Math.max(s.getLastRow(), 1) + 1;
      if (ini + arr.length - 1 > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), arr.length + 50);
      s.getRange(ini, 1, arr.length, cab.length).setValues(arr.map(function (o) { return linha(t, o); }));
      delete mem[t];
    },
    update: function (t, id, patch) {
      var rows = ler(t), r = null;
      for (var i = 0; i < rows.length; i++) if (rows[i].id === id) { r = rows[i]; break; }
      if (!r) return;
      Object.keys(patch).forEach(function (k) { r[k] = patch[k]; });
      sh(t).getRange(r._linha, 1, 1, GSCore.TABELAS[t].length).setValues([linha(t, r)]);
    },
    remove: function (t, id) {
      var rows = ler(t);
      for (var i = 0; i < rows.length; i++) if (rows[i].id === id) { sh(t).deleteRow(rows[i]._linha); break; }
      delete mem[t];
    },
    clear: function (t) {
      var s = sh(t);
      if (s.getLastRow() > 1) s.getRange(2, 1, s.getLastRow() - 1, s.getLastColumn()).clearContent();
      delete mem[t];
    },
    getConfig: function () {
      var s = ss.getSheetByName('Config'); if (!s || s.getLastRow() < 2) return {};
      var o = {};
      s.getRange(2, 1, s.getLastRow() - 1, 2).getValues().forEach(function (r) {
        if (!r[0]) return;
        try { o[r[0]] = JSON.parse(r[1]); } catch (e) { o[r[0]] = r[1]; }
      });
      return o;
    },
    setConfig: function (obj) {
      var s = ss.getSheetByName('Config');
      if (s.getLastRow() > 1) s.getRange(2, 1, s.getLastRow() - 1, 2).clearContent();
      var rows = Object.keys(obj).map(function (k) { return [k, JSON.stringify(obj[k])]; });
      if (rows.length) s.getRange(2, 1, rows.length, 2).setValues(rows);
    },
    getSecret: function (k) { return PropertiesService.getScriptProperties().getProperty(k); },
    setSecret: function (k, v) { PropertiesService.getScriptProperties().setProperty(k, v); },
    uid: function () { return Utilities.getUuid().replace(/-/g, '').slice(0, 10); },
    rand: function (n) {
      var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Math.random());
      return ((b[0] & 255) * 256 + (b[1] & 255)) % n;
    },
    now: function () { return Date.now(); },
    // fotos: lê só a coluna de ids e grava/lê apenas as linhas necessárias
    salvarFoto: function (id, dados) {
      var s = sh('Fotos'), n = s.getLastRow() - 1, linha = 0;
      if (n > 0) { var ids = s.getRange(2, 1, n, 1).getValues(); for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === id) { linha = i + 2; break; } }
      if (!dados) { if (linha) s.deleteRow(linha); }
      else if (linha) s.getRange(linha, 2, 1, 2).setValues([[dados, Date.now()]]);
      else s.getRange(Math.max(s.getLastRow(), 1) + 1, 1, 1, 3).setValues([[id, dados, Date.now()]]);
      CacheService.getScriptCache().remove('foto_' + id);
    },
    lerFotos: function (lista) {
      var s = sh('Fotos'), n = s.getLastRow() - 1, out = {};
      if (n <= 0 || !lista.length) return out;
      var ids = s.getRange(2, 1, n, 1).getValues();
      for (var i = 0; i < ids.length; i++) {
        var id = String(ids[i][0]);
        if (lista.indexOf(id) >= 0) out[id] = String(s.getRange(i + 2, 2).getValue());
      }
      return out;
    }
  };
  return R;
}

// Aba "Ranking" legível para quem abre a planilha (somatório)
function escreverAbaRanking_(repo) {
  var ss = SpreadsheetApp.getActive();
  var s = ss.getSheetByName('Ranking') || ss.insertSheet('Ranking', 0);
  var pessoas = repo.all('Pessoas'), grupos = repo.all('Grupos'), pontos = repo.all('Pontos');
  var gm = {}; grupos.forEach(function (g) { gm[g.id] = g.nome; });
  var rk = GSCore.calcRanking(pessoas, pontos, Date.now(), 15);
  var gt = {}; pontos.forEach(function (p) { if (!Number(p.anulado)) gt[p.grupoId] = (gt[p.grupoId] || 0) + Number(p.pontos || 0); });
  s.clear();
  var a = [['Posição', 'Nome', 'Grupo', 'Pontos', 'Partidas']].concat(rk.map(function (r) { return [r.rank, r.nome, gm[r.grupoId] || '', r.total, r.partidas]; }));
  s.getRange(1, 1, a.length, 5).setValues(a);
  var b = [['Grupo', 'Pontos']].concat(grupos.map(function (g) { return [g.nome, gt[g.id] || 0]; }).sort(function (x, y) { return y[1] - x[1]; }));
  s.getRange(1, 7, b.length, 2).setValues(b);
  s.getRange(1, 1, 1, 8).setFontWeight('bold');
  s.getRange(1, 10).setValue('Atualizado em ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM HH:mm:ss'));
}


// =====================================================================
//  MURAL DE RECADOS (site final)
//  Fica na aba "Recados" da planilha (criada sozinha no primeiro recado).
//  Para esconder um recado, escreva qualquer coisa na coluna "oculto".
// =====================================================================
function abaRecados_() {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName('Recados');
  if (!sh) { sh = ss.insertSheet('Recados'); sh.appendRow(['id', 'ts', 'nome', 'texto', 'icone', 'oculto']); sh.setFrozenRows(1); }
  return sh;
}
function limpaTexto_(x, n) {
  var s = String(x == null ? '' : x).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}
function lerRecados_(cache) {
  var c = cache.get('recados'); if (c) return c;
  var sh = abaRecados_(), n = sh.getLastRow();
  var rows = n > 1 ? sh.getRange(2, 1, n - 1, 6).getValues() : [];
  var lista = rows.filter(function (r) { return r[0] && !String(r[5]).trim(); })
    .map(function (r) { return { id: String(r[0]), ts: Number(r[1]) || 0, nome: String(r[2]).replace(/^'/, ''), texto: String(r[3]).replace(/^'/, ''), icone: String(r[4]) }; })
    .sort(function (a, b) { return b.ts - a.ts; }).slice(0, 400);
  var out = JSON.stringify({ ok: true, dados: lista });
  try { cache.put('recados', out, 30); } catch (e) { }
  return out;
}
function postarRecado_(cache, dadosJson) {
  var d = {}; try { d = JSON.parse(dadosJson || '{}'); } catch (e) { }
  if (d.site) return JSON.stringify({ ok: true, dados: null });
  var nome = limpaTexto_(d.nome, 40), texto = limpaTexto_(d.texto, 280);
  var icone = /^[a-z]{2,16}$/.test(String(d.icone || '')) ? String(d.icone) : 'estrela';
  if (!nome) return JSON.stringify({ ok: false, erro: 'Escreva seu nome.' });
  if (texto.length < 2) return JSON.stringify({ ok: false, erro: 'Escreva sua mensagem.' });
  var cli = String(d.cli || '').replace(/[^a-z0-9]/gi, '').slice(0, 32);
  if (cli && cache.get('rc_' + cli)) return JSON.stringify({ ok: false, erro: 'Calma! Espere uns segundinhos para mandar outro recado.' });
  var min = Math.floor(Date.now() / 60000), cnt = Number(cache.get('rcmin_' + min) || 0);
  if (cnt > 40) return JSON.stringify({ ok: false, erro: 'Muitos recados agora. Tente de novo em 1 minuto.' });
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return JSON.stringify({ ok: false, erro: 'Muita gente mandando ao mesmo tempo. Tente de novo.' });
  var item = { id: Utilities.getUuid().slice(0, 8), ts: Date.now(), nome: nome.replace(/^'/, ''), texto: texto.replace(/^'/, ''), icone: icone };
  try { abaRecados_().appendRow([item.id, item.ts, nome, texto, icone, '']); SpreadsheetApp.flush(); }
  finally { lock.releaseLock(); }
  if (cli) cache.put('rc_' + cli, '1', 20);
  cache.put('rcmin_' + min, String(cnt + 1), 120); cache.remove('recados');
  return JSON.stringify({ ok: true, dados: item });
}


// =====================================================================
//  CURTIDAS, REAÇÕES E COMENTÁRIOS (site final)
//  Aba "Interacoes" (criada sozinha). Para esconder um comentário,
//  escreva qualquer coisa na coluna "oculto".
// =====================================================================
var REACOES_ = { curtir: 1, haha: 1, fogo: 1, palmas: 1, amei: 1, gg: 1 };
function abaInter_() {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName('Interacoes');
  if (!sh) { sh = ss.insertSheet('Interacoes'); sh.appendRow(['id', 'ts', 'tipo', 'item', 'reacao', 'nome', 'cli', 'texto', 'oculto']); sh.setFrozenRows(1); }
  return sh;
}
function linhasInter_(cache) {
  var c = cacheGetGrande_(cache, 'inter');
  if (c) return JSON.parse(c);
  var sh = abaInter_(), n = sh.getLastRow();
  var rows = n > 1 ? sh.getRange(2, 1, n - 1, 9).getValues() : [];
  var out = rows.filter(function (r) { return r[0] && !String(r[8]).trim(); }).map(function (r) {
    return [String(r[0]), Number(r[1]) || 0, String(r[2]), String(r[3]), String(r[4]), String(r[5]).replace(/^'/, ''), String(r[6]), String(r[7]).replace(/^'/, '')];
  });
  try { cachePutGrande_(cache, 'inter', JSON.stringify(out), 20); } catch (e) { }
  return out;
}
function montarInter_(rows, cli) {
  var r = {}, c = {}, meus = [];
  rows.forEach(function (x) {
    var item = x[3];
    if (x[2] === 'r') {
      var it = r[item] = r[item] || {}, re = it[x[4]] = it[x[4]] || { n: 0, nomes: [] };
      re.n++; if (re.nomes.length < 6 && re.nomes.indexOf(x[5]) < 0) re.nomes.push(x[5]);
      if (cli && x[6] === cli) meus.push(item + '|' + x[4]);
    } else if (x[2] === 'c') {
      (c[item] = c[item] || []).push({ id: x[0], ts: x[1], nome: x[5], texto: x[7] });
    }
  });
  Object.keys(c).forEach(function (k) { c[k].sort(function (a, b) { return a.ts - b.ts; }); if (c[k].length > 200) c[k] = c[k].slice(-200); });
  return { r: r, c: c, meus: meus };
}
function cliDe_(d) { return String(d.cli || '').replace(/[^a-z0-9]/gi, '').slice(0, 32); }
function itemDe_(d) { var s = String(d.item || ''); return /^[a-z0-9:_-]{1,48}$/i.test(s) ? s : ''; }
function lerInteracoes_(cache, dadosJson) {
  var d = {}; try { d = JSON.parse(dadosJson || '{}'); } catch (e) { }
  return JSON.stringify({ ok: true, dados: montarInter_(linhasInter_(cache), cliDe_(d)) });
}
function curtir_(cache, dadosJson) {
  var d = {}; try { d = JSON.parse(dadosJson || '{}'); } catch (e) { }
  var cli = cliDe_(d), item = itemDe_(d), re = String(d.reacao || ''), nome = limpaTexto_(d.nome, 40);
  if (!cli || !item || !REACOES_[re]) return JSON.stringify({ ok: false, erro: 'Pedido inválido.' });
  if (!nome) return JSON.stringify({ ok: false, erro: 'Diga seu nome para reagir.' });
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return JSON.stringify({ ok: false, erro: 'Muita gente agora. Tente de novo.' });
  var on;
  try {
    var sh = abaInter_(), n = sh.getLastRow(), rows = n > 1 ? sh.getRange(2, 1, n - 1, 7).getValues() : [], achou = -1;
    for (var i = rows.length - 1; i >= 0; i--) {
      if (rows[i][2] === 'r' && String(rows[i][3]) === item && String(rows[i][4]) === re && String(rows[i][6]) === cli) { achou = i; break; }
    }
    if (achou >= 0) { sh.deleteRow(achou + 2); on = false; }
    else { sh.appendRow([Utilities.getUuid().slice(0, 8), Date.now(), 'r', item, re, nome, cli, '', '']); on = true; }
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  cache.remove('inter_n');
  var st = montarInter_(linhasInter_(cache), cli);
  return JSON.stringify({ ok: true, dados: { on: on, r: st.r[item] || {}, meus: st.meus } });
}
function comentar_(cache, dadosJson) {
  var d = {}; try { d = JSON.parse(dadosJson || '{}'); } catch (e) { }
  if (d.site) return JSON.stringify({ ok: true, dados: null });
  var cli = cliDe_(d), item = itemDe_(d), nome = limpaTexto_(d.nome, 40), texto = limpaTexto_(d.texto, 300);
  if (!item) return JSON.stringify({ ok: false, erro: 'Pedido inválido.' });
  if (!nome) return JSON.stringify({ ok: false, erro: 'Diga seu nome para comentar.' });
  if (texto.length < 1) return JSON.stringify({ ok: false, erro: 'Escreva seu comentário.' });
  if (cli && cache.get('cm_' + cli)) return JSON.stringify({ ok: false, erro: 'Calma! Espere uns segundinhos para comentar de novo.' });
  var min = Math.floor(Date.now() / 60000), cnt = Number(cache.get('cmmin_' + min) || 0);
  if (cnt > 60) return JSON.stringify({ ok: false, erro: 'Muitos comentários agora. Tente de novo em 1 minuto.' });
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return JSON.stringify({ ok: false, erro: 'Muita gente agora. Tente de novo.' });
  var c = { id: Utilities.getUuid().slice(0, 8), ts: Date.now(), nome: nome.replace(/^'/, ''), texto: texto.replace(/^'/, '') };
  try { abaInter_().appendRow([c.id, c.ts, 'c', item, '', nome, cli, texto, '']); SpreadsheetApp.flush(); }
  finally { lock.releaseLock(); }
  if (cli) cache.put('cm_' + cli, '1', 8);
  cache.put('cmmin_' + min, String(cnt + 1), 120); cache.remove('inter_n');
  return JSON.stringify({ ok: true, dados: c });
}
