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

// Ponto único de entrada chamado pela página (google.script.run.api)
function api(acao, dadosJson, sessao) {
  var cache = CacheService.getScriptCache();
  if (acao === 'estado') {
    var c = cache.get('estado');
    if (c) return c;
  }
  // proteção contra tentativa e erro nos tokens de 4 dígitos: 15 erros em 10 min bloqueiam a ativação por 10 min
  if (acao === 'ativarToken' && Number(cache.get('falhasToken') || 0) >= 15) {
    return JSON.stringify({ ok: false, erro: 'Muitas tentativas erradas. Aguarde 10 minutos ou peça ajuda à coordenação.' });
  }
  var escrita = !GSCore.ehLeitura(acao);
  var lock = null;
  try {
    if (escrita) { lock = LockService.getScriptLock(); lock.waitLock(25000); }
    var repo = RepoPlanilha_();
    var dados = dadosJson ? JSON.parse(dadosJson) : {};
    var r = GSCore.executar(repo, acao, dados, sessao);
    var out = JSON.stringify({ ok: true, dados: r });
    if (acao === 'estado' && out.length < 95000) cache.put('estado', out, 8);
    if (escrita) {
      cache.remove('estado');
      if (GSCore.afetaRanking(acao)) escreverAbaRanking_(repo);
    }
    return out;
  } catch (err) {
    if (acao === 'ativarToken') cache.put('falhasToken', String(Number(cache.get('falhasToken') || 0) + 1), 600);
    return JSON.stringify({ ok: false, erro: String(err && err.message || err) });
  } finally {
    if (lock) lock.releaseLock();
  }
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
    now: function () { return Date.now(); }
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
