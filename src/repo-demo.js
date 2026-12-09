// ---------------------------------------------------------------------
//  Repositório de DEMONSTRAÇÃO — guarda tudo no próprio aparelho.
//  Só é usado quando a página não está rodando dentro do Apps Script.
// ---------------------------------------------------------------------
var DemoRepo = (function () {
  var CHAVE = 'gs127_demo_v3';
  var db = null;
  function campo(col) { return /Json$/.test(col) ? col.replace(/Json$/, '') : col; }
  function vazio() { var t = {}; Object.keys(GSCore.TABELAS).forEach(function (k) { t[k] = []; }); return { t: t, config: {}, secrets: {} }; }
  function carregar() {
    if (db) return db;
    try { var raw = typeof localStorage !== 'undefined' && localStorage.getItem(CHAVE); if (raw) db = JSON.parse(raw); } catch (e) { db = null; }
    if (!db) { db = vazio(); semear(); }
    return db;
  }
  function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(db)); } catch (e) { } }
  function copia(o) { return JSON.parse(JSON.stringify(o)); }
  function rand(n) {
    try { var a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; } catch (e) { return Math.floor(Math.random() * n); }
  }
  function uid() { var A = 'abcdefghijkmnpqrstuvwxyz23456789', s = ''; for (var i = 0; i < 8; i++) s += A.charAt(rand(A.length)); return s; }
  var agoraFalso = null;
  var R = {
    all: function (t) { return copia(carregar().t[t]); },
    insert: function (t, o) { var row = {}; GSCore.TABELAS[t].forEach(function (c) { var k = campo(c); row[k] = o[k] === undefined ? '' : o[k]; }); carregar().t[t].push(copia(row)); },
    insertMany: function (t, arr) { arr.forEach(function (o) { R.insert(t, o); }); },
    update: function (t, id, patch) { var r = carregar().t[t].filter(function (x) { return x.id === id; })[0]; if (r) Object.keys(patch).forEach(function (k) { r[k] = copia(patch[k] === undefined ? '' : patch[k]); }); },
    remove: function (t, id) { var d = carregar(); d.t[t] = d.t[t].filter(function (x) { return x.id !== id; }); },
    clear: function (t) { carregar().t[t] = []; },
    salvarFoto: function (id, dados) { var d = carregar(); d.t.Fotos = d.t.Fotos.filter(function (x) { return x.id !== id; }); if (dados) d.t.Fotos.push({ id: id, dados: dados, ts: Date.now() }); },
    lerFotos: function (ids) { var o = {}; carregar().t.Fotos.forEach(function (f) { if (ids.indexOf(f.id) >= 0) o[f.id] = f.dados; }); return o; },
    getConfig: function () { return copia(carregar().config); },
    setConfig: function (c) { carregar().config = copia(c); },
    getSecret: function (k) { return carregar().secrets[k]; },
    setSecret: function (k, v) { carregar().secrets[k] = v; },
    uid: uid, rand: rand,
    now: function () { return agoraFalso || Date.now(); },
    _setAgora: function (t) { agoraFalso = t; },
    salvar: salvar,
    resetar: function () { db = vazio(); semear(); salvar(); }
  };

  function semear() {
    var s = GSCore.sementes();
    s.grupos.forEach(function (g) { R.insert('Grupos', g); });
    var jogos = {
      e1: ['Corrida das Organelas', 'equipe', 'vitoria', { vitoria: 10, derrota: 3, empate: 5 }, 'Duas equipes de até 4 pessoas. O apresentador mostra a função; a equipe que apertar a campainha primeiro e acertar a organela marca. Vence quem chegar a 5 acertos.', 8, 8],
      e2: ['Lâmina Misteriosa', 'individual', 'colocacao', { tabela: [10, 6, 4], demais: 2 }, 'Até 4 jogadores. Cada um recebe 5 imagens de tecidos e tem 60 s para identificar. Desempate pelo tempo.', 6, 4],
      e3: ['Quiz Ósseo', 'individual', 'vitoria', { vitoria: 8, derrota: 2, empate: 4 }, 'Duelo 1 x 1. Melhor de 5 perguntas sobre ossos e acidentes ósseos.', 5, 2],
      e4: ['Batimento Certo', 'equipe', 'internos', { conversao: 'colocacao', tabela: [12, 6], demais: 2, maiorVence: true }, 'Equipes de 3. Cada estrutura do coração montada corretamente vale 1 ponto interno. Mais pontos vence.', 10, 6],
      e5: ['Liga a Ligação', 'individual', 'internos', { conversao: 'direto', multiplicador: 1, teto: 15 }, 'Individual. Cada molécula montada certa vale 3 pontos internos, que viram tickets no fim (máximo 15).', 6, 3],
      e6: ['Ciclo de Krebs Run', 'individual', 'vitoria', { vitoria: 10, derrota: 2, empate: 5 }, 'Duelo 1 x 1 de ordenar as etapas do ciclo. Quem terminar certo primeiro vence.', 5, 2],
      e7: ['Raio-X Arcade', 'individual', 'colocacao', { tabela: [10, 5], demais: 2 }, 'Até 3 jogadores. Perguntas relâmpago de biofísica.', 6, 3],
      e8: ['Fôlego de Campeão', 'equipe', 'vitoria', { vitoria: 12, derrota: 3, empate: 6 }, 'Duas equipes de 3. Desafio cronometrado de fisiologia respiratória.', 10, 6],
      e9: ['Código Genético', 'individual', 'internos', { conversao: 'vitoria', vitoria: 10, derrota: 2, empate: 5, maiorVence: true }, 'Até 4 jogadores. Cada códon traduzido certo vale 1 ponto interno; quem fizer mais vence.', 7, 4]
    };
    s.estacoes.forEach(function (e) {
      var j = jogos[e.id];
      if (j) { e.nomeJogo = j[0]; e.modo = j[1]; e.sistema = j[2]; e.params = GSCore.paramsDe({ params: j[3] }); e.regras = j[4]; e.tempoMedio = j[5]; e.capacidade = j[6]; }
      R.insert('Estacoes', e);
    });
    var agora = Date.now();
    GSCore.TURMA.forEach(function (n, i) { R.insert('Pessoas', { id: 'p' + (i + 1), nome: n, grupoId: 'g' + ((i % 9) + 1), tipo: 'aluno', criadoEm: agora }); });
    R.insert('Pessoas', { id: 'p90', nome: 'Profa. Helena Duarte', grupoId: 'professores', tipo: 'professor', criadoEm: agora, avatar: 'f:mago', frase: 'Quem estuda, joga melhor.', chave: 'demo-chave-prof' });
    R.insert('Pessoas', { id: 'p91', nome: 'Marcos Visitante', grupoId: 'forasteiros', tipo: 'forasteiro', criadoEm: agora, avatar: 'f:et' });
    var figs = ['f:dino', 'f:polvo', 'f:robo', 'f:cerebro', 'f:sapo', 'f:ninja', 'f:virus', 'f:coruja', 'f:gato', 'f:caveira', 'f:dado', 'f:astronauta'];
    var frases = ['Nem a mitocôndria tem tanta energia!', 'Vim pelo ticket, fico pelo pódio.', 'Respira, foca e acerta.', 'Hoje o ranking é meu.'];
    // partidas já jogadas (definem o nº da próxima rodada em cada estação)
    var jogadas = { e1: 5, e2: 4, e3: 7, e4: 2, e5: 3, e6: 6, e7: 3, e8: 2, e9: 4 };
    var ritmo = { e1: [9, 3], e2: [6, 2], e3: [4, 1.5], e4: [11, 4], e5: [6, 2], e6: [5, 2], e7: [7, 2], e8: [12, 3], e9: [7, 3] };
    Object.keys(jogadas).forEach(function (eid) {
      var t = agora - 6 * 60000, dur = ritmo[eid][0] * 60000, gap = ritmo[eid][1] * 60000, lista = [];
      for (var k = jogadas[eid]; k >= 1; k--) { var fim = t, ini = fim - dur * (0.85 + ((k * 7) % 5) / 15); lista.push({ k: k, ini: ini, fim: fim }); t = ini - gap; }
      lista.forEach(function (x) { R.insert('Partidas', { id: 'ms_' + eid + '_' + x.k, estacaoId: eid, status: 'computada', dados: { modo: 'individual', jogadores: [], rodada: x.k }, criadaEm: x.ini, iniciadaEm: x.ini, finalizadaEm: x.fim, sessao: 'demo' }); });
    });
    var pts = [[1, 10, 70], [2, 6, 66], [3, 10, 60], [4, 8, 55], [5, 12, 50], [6, 2, 47], [7, 10, 44], [8, 4, 40], [9, 15, 37], [10, 6, 33], [11, 10, 30], [12, 3, 28], [13, 8, 25], [1, 6, 22], [3, 10, 20], [14, 10, 18], [15, 4, 16], [2, 10, 12], [9, 12, 10], [16, 8, 9], [17, 6, 8], [5, 10, 7], [18, 2, 6], [19, 10, 5], [20, 5, 4], [9, 10, 3], [13, 12, 2], [21, 4, 2], [30, 6, 50], [41, 8, 45], [52, 10, 35], [63, 4, 20], [90, 8, 40], [91, 10, 3]];
    pts.forEach(function (x, i) {
      var p = carregar().t.Pessoas.filter(function (q) { return q.id === 'p' + x[0]; })[0];
      R.insert('Pontos', { id: 'xs' + i, ts: agora - x[2] * 60000, pessoaId: p.id, grupoId: p.grupoId, pontos: x[1], estacaoId: 'e' + ((i % 9) + 1), partidaId: 'ms' + i, motivo: 'Partida de demonstração', sessao: 'demo', anulado: 0 });
    });
    [1, 3, 5, 9, 13, 30, 41].forEach(function (n, i) { R.update('Pessoas', 'p' + n, { avatar: figs[i], frase: frases[i % frases.length], chave: 'demo-' + n }); });
    [8, 11, 17, 19, 52].forEach(function (n, i) { R.update('Pessoas', 'p' + n, { avatar: figs[7 + i] }); });
    R.insert('Partidas', { id: 'mlive', estacaoId: 'e4', status: 'em_andamento', dados: { modo: 'equipe', equipes: [{ nome: 'Equipe A', membros: ['p43', 'p44', 'p45'] }, { nome: 'Equipe B', membros: ['p46', 'p47', 'p48'] }], placar: { 0: 3, 1: 2 }, rodada: 3 }, criadaEm: agora - 4 * 60000, iniciadaEm: agora - 4 * 60000, finalizadaEm: '', sessao: 'demo' });
    var filas = [[22, 'e1', 6], [23, 'e1', 6], [24, 'e1', 6], [25, 'e1', 7], [26, 'e3', 8], [27, 'e3', 8], [28, 'e3', 9], [4, 'e5', 4], [7, 'e2', 5], [31, 'e2', 5], [32, 'e2', 6], [33, 'e6', 7], [34, 'e6', 7], [35, 'e9', 5], [36, 'e9', 5], [37, 'e9', 6], [38, 'e8', 3], [39, 'e8', 3], [40, 'e8', 3], [42, 'e7', 4]];
    filas.forEach(function (x, i) {
      R.insert('Fila', { id: 'fs' + i, estacaoId: x[1], pessoaId: 'p' + x[0], status: 'aguardando', entrouEm: agora - (30 - i) * 60000, por: 'jogador', rodada: x[2] });
    });
    function local(d) { var z = new Date(d); z.setSeconds(0, 0); var p = function (n) { return String(n).padStart(2, '0'); }; return z.getFullYear() + '-' + p(z.getMonth() + 1) + '-' + p(z.getDate()) + 'T' + p(z.getHours()) + ':' + p(z.getMinutes()); }
    var ini = agora - 75 * 60000, fim = agora + 3 * 3600000;
    R.setConfig({ inicio: local(ini), fim: local(fim), inicioMs: ini, fimMs: fim });
    R.setSecret('SENHA_COORDENACAO', 'arcade127');
  }
  return R;
})();
