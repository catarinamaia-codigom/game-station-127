// =====================================================================
//  GAME STATION 127 — NÚCLEO DE REGRAS
//  Este mesmo código roda no servidor (Apps Script) e no navegador
//  (modo demonstração + prévias). Não edite só de um lado.
// =====================================================================
var GSCore = (function () {
  'use strict';

  var TABELAS = {
    Pessoas:  ['id', 'nome', 'grupoId', 'tipo', 'criadoEm', 'avatar', 'frase', 'chave'],
    Grupos:   ['id', 'nome', 'icone', 'ordem'],
    Estacoes: ['id', 'numero', 'disciplina', 'grupoId', 'nomeJogo', 'icone', 'modo', 'sistema', 'paramsJson', 'regras', 'tempoMedio', 'capacidade', 'ativo'],
    Fila:     ['id', 'estacaoId', 'pessoaId', 'status', 'entrouEm', 'por', 'rodada'],
    Partidas: ['id', 'estacaoId', 'status', 'dadosJson', 'criadaEm', 'iniciadaEm', 'finalizadaEm', 'sessao'],
    Pontos:   ['id', 'ts', 'pessoaId', 'grupoId', 'pontos', 'estacaoId', 'partidaId', 'motivo', 'sessao', 'anulado'],
    Tokens:   ['id', 'token', 'rotulo', 'papel', 'estacaoId', 'status', 'criadoEm', 'ativadoEm', 'sessao', 'dispositivo'],
    Fotos:    ['id', 'dados', 'ts']
  };
  var NUMERICAS = { criadoEm: 1, ordem: 1, numero: 1, tempoMedio: 1, capacidade: 1, ativo: 1, entrouEm: 1, criadaEm: 1, iniciadaEm: 1, finalizadaEm: 1, ts: 1, pontos: 1, anulado: 1, ativadoEm: 1, rodada: 1 };

  var CONFIG_PADRAO = {
    nomeEvento: 'Game Station 127',
    subtitulo: 'Seminário Integrador',
    inicio: '', fim: '', inicioMs: 0, fimMs: 0,
    atualizacaoSeg: 30,
    rankingSeg: 30,
    somIntervaloMin: 10,
    janelaMovimentoMin: 15,
    maxFilasPorJogador: 2,
    avisoMinutos: 5,
    autoCadastro: true,
    filaAntesDoInicio: false,
    rixaDiferenca: 2,
    rodadasAbertas: 12,
    soPrimeiraVez: true,
    tempoAutomatico: true,
    mediaAposPartidas: 2
  };

  var PARAMS_PADRAO = {
    vitoria: 10, derrota: 2, empate: 5,
    tabela: [10, 6, 4], demais: 2,
    maiorVence: true, conversao: 'colocacao', fechada: false, equipesPadrao: 2,
    multiplicador: 1, teto: 20
  };

  var SISTEMAS = {
    vitoria:   'Vitória / derrota',
    colocacao: 'Colocação (pódio)',
    internos:  'Pontos internos na partida'
  };

  // ---------------------------------------------------------------- util
  function norm(s) {
    return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase().replace(/\s+/g, ' ').trim();
  }
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : (d || 0); }
  function erro(msg) { throw new Error(msg); }
  function porId(lista) { var m = {}; lista.forEach(function (x) { m[x.id] = x; }); return m; }
  function cfgDe(repo) {
    var c = repo.getConfig() || {}, out = {};
    Object.keys(CONFIG_PADRAO).forEach(function (k) { out[k] = (c[k] === undefined || c[k] === '') ? CONFIG_PADRAO[k] : c[k]; });
    return out;
  }
  function paramsDe(est) {
    var p = {}, src = est && est.params ? est.params : {};
    Object.keys(PARAMS_PADRAO).forEach(function (k) { p[k] = src[k] === undefined || src[k] === '' ? PARAMS_PADRAO[k] : src[k]; });
    if (!Array.isArray(p.tabela)) p.tabela = String(p.tabela).split(/[,; ]+/).map(Number).filter(isFinite);
    ['vitoria', 'derrota', 'empate', 'demais', 'multiplicador', 'teto'].forEach(function (k) { p[k] = num(p[k]); });
    p.maiorVence = p.maiorVence !== false && p.maiorVence !== 'false';
    p.fechada = p.fechada === true || p.fechada === 'true';
    p.equipesPadrao = Math.max(1, Math.min(12, Math.round(num(p.equipesPadrao, 2)) || 2));
    return p;
  }
  function estacaoPub(e) {
    return {
      id: e.id, numero: num(e.numero), disciplina: e.disciplina, grupoId: e.grupoId, nomeJogo: e.nomeJogo,
      icone: e.icone, modo: e.modo || 'individual', sistema: e.sistema || 'vitoria', params: paramsDe({ params: e.params }),
      regras: e.regras || '', tempoMedio: num(e.tempoMedio, 10) || 10, capacidade: num(e.capacidade, 2) || 2,
      ativo: num(e.ativo, 1) ? 1 : 0
    };
  }

  // ------------------------------------------------------- pontuação
  function unidades(dados) {
    if (dados.modo === 'equipe') {
      return (dados.equipes || []).map(function (e, i) { return { idx: i, nome: e.nome || ('Equipe ' + (i + 1)), membros: e.membros || [] }; });
    }
    return (dados.jogadores || []).map(function (pid, i) { return { idx: i, nome: null, membros: [pid] }; });
  }

  // grupos de empate a partir de uma ordem [[idx..],[idx..]]
  function porPlacar(U, placar, maiorVence) {
    var arr = U.map(function (u) { return { idx: u.idx, s: num(placar && placar[u.idx]) }; });
    arr.sort(function (a, b) { return maiorVence ? b.s - a.s : a.s - b.s; });
    var grupos = [];
    arr.forEach(function (x) {
      var g = grupos[grupos.length - 1];
      if (g && g.s === x.s) g.idx.push(x.idx); else grupos.push({ s: x.s, idx: [x.idx] });
    });
    return grupos.map(function (g) { return g.idx; });
  }

  // devolve [{pessoaId, pontos, rotulo, unidade, unidadeIdx, colocacao}]
  function distribuir(est, dados, resultado) {
    var P = paramsDe(est);
    var U = unidades(dados);
    var res = {}; // idx -> {pontos, rotulo, colocacao}
    resultado = resultado || {};
    var sis = est.sistema || 'vitoria';

    function porColocacao(grupos) {
      var pos = 1;
      grupos.forEach(function (g) {
        var pts = P.tabela[pos - 1] !== undefined ? num(P.tabela[pos - 1]) : P.demais;
        g.forEach(function (i) { res[i] = { pontos: pts, colocacao: pos, rotulo: pos + 'º lugar' }; });
        pos += g.length;
      });
    }
    function porVitoria(vencedores, empate) {
      U.forEach(function (u) {
        if (empate) res[u.idx] = { pontos: P.empate, rotulo: 'Empate', colocacao: 1 };
        else if (vencedores.indexOf(u.idx) >= 0) res[u.idx] = { pontos: P.vitoria, rotulo: 'Vitória', colocacao: 1 };
        else res[u.idx] = { pontos: P.derrota, rotulo: 'Participação', colocacao: 2 };
      });
    }

    if (sis === 'vitoria') {
      porVitoria((resultado.vencedores || []).map(Number), !!resultado.empate);
      if (resultado.perdeu) U.forEach(function (u) { res[u.idx].rotulo = 'Derrota'; });
    } else if (sis === 'colocacao') {
      var ordem = (resultado.ordem || []).map(Number);
      var grupos = ordem.map(function (i) { return [i]; });
      U.forEach(function (u) { if (ordem.indexOf(u.idx) < 0) grupos.push([u.idx]); });
      var pos = 1;
      grupos.forEach(function (g, gi) {
        var dentro = gi < ordem.length;
        g.forEach(function (i) {
          var pts = dentro && P.tabela[pos - 1] !== undefined ? num(P.tabela[pos - 1]) : P.demais;
          res[i] = { pontos: pts, colocacao: dentro ? pos : null, rotulo: dentro ? pos + 'º lugar' : 'Participação' };
        });
        pos += g.length;
      });
    } else { // internos
      var gp = porPlacar(U, resultado.placar, P.maiorVence);
      if (P.conversao === 'direto') {
        U.forEach(function (u) {
          var v = Math.round(num(resultado.placar && resultado.placar[u.idx]) * P.multiplicador);
          if (P.teto > 0) v = Math.min(v, P.teto);
          v = Math.max(0, v);
          res[u.idx] = { pontos: v, rotulo: num(resultado.placar && resultado.placar[u.idx]) + ' pts no jogo' };
        });
        var p1 = 1; gp.forEach(function (g) { g.forEach(function (i) { res[i].colocacao = p1; }); p1 += g.length; });
      } else if (P.conversao === 'vitoria') {
        porVitoria(gp[0] || [], gp.length === 1 && U.length > 1);
      } else {
        porColocacao(gp);
      }
    }

    var out = [];
    U.forEach(function (u) {
      var r = res[u.idx] || { pontos: 0, rotulo: '-' };
      u.membros.forEach(function (pid) {
        out.push({ pessoaId: pid, pontos: r.pontos, rotulo: r.rotulo, unidade: u.nome, unidadeIdx: u.idx, colocacao: r.colocacao || null });
      });
    });
    return out;
  }

  // quem já recebeu pontos (não anulados) em cada estação
  function jaJogaram(pontos, exceto) {
    var m = {};
    pontos.forEach(function (p) {
      if (num(p.anulado) || !p.estacaoId || !p.partidaId || p.partidaId === exceto) return;
      (m[p.estacaoId] = m[p.estacaoId] || {})[p.pessoaId] = 1;
    });
    Object.keys(m).forEach(function (k) { m[k] = Object.keys(m[k]); });
    return m;
  }
  // só a primeira vez em cada jogo vale pontos
  function soPrimeiraVez(dist, ja) {
    return dist.map(function (x) {
      if (ja.indexOf(x.pessoaId) < 0) return x;
      var y = {}; Object.keys(x).forEach(function (k) { y[k] = x[k]; });
      y.pontos = 0; y.repetiu = true; y.rotulo = x.rotulo + ' · já pontuou neste jogo';
      return y;
    });
  }

  function descreverPontuacao(est) {
    var P = paramsDe(est);
    var L = [];
    var quem = est.modo === 'equipe' ? 'cada integrante da equipe' : 'o jogador';
    if (est.sistema === 'vitoria') {
      L.push('Vitória: ' + P.vitoria + ' pts para ' + quem + '.');
      L.push('Derrota / participação: ' + P.derrota + ' pts.');
      L.push('Empate: ' + P.empate + ' pts para todos.');
      L.push('Jogo de uma equipe só ou cooperativo: ganhou, empatou ou perdeu valem os pontos acima.');
    } else if (est.sistema === 'colocacao') {
      P.tabela.forEach(function (v, i) { L.push((i + 1) + 'º lugar: ' + v + ' pts.'); });
      L.push('Demais colocações: ' + P.demais + ' pts.');
    } else {
      L.push('Durante a partida são marcados pontos internos (' + (P.maiorVence ? 'quem fizer mais vence' : 'quem fizer menos vence') + ').');
      if (P.conversao === 'direto') L.push('Ao final, os pontos internos viram tickets' + (P.multiplicador !== 1 ? ' (× ' + P.multiplicador + ')' : '') + (P.teto > 0 ? ', até ' + P.teto + ' pts por partida.' : '.'));
      else if (P.conversao === 'vitoria') L.push('Quem vencer leva ' + P.vitoria + ' pts; os demais, ' + P.derrota + ' pts; empate geral, ' + P.empate + ' pts.');
      else { P.tabela.forEach(function (v, i) { L.push((i + 1) + 'º lugar: ' + v + ' pts.'); }); L.push('Demais colocações: ' + P.demais + ' pts.'); }
    }
    if (est.modo === 'equipe') L.push('Jogo em equipe: os pontos da equipe vão para cada integrante.');
    return L;
  }

  // ---------------------------------------------------------- ranking
  function calcRanking(pessoas, pontos, agora, janelaMin) {
    var corte = agora - janelaMin * 60000;
    var tot = {}, antes = {}, rec = {}, jogos = {}, ult = {}, tinhaAntes = {};
    pontos.forEach(function (p) {
      if (num(p.anulado)) return;
      var id = p.pessoaId, v = num(p.pontos), t = num(p.ts);
      tot[id] = (tot[id] || 0) + v;
      if (t < corte) { antes[id] = (antes[id] || 0) + v; tinhaAntes[id] = 1; } else rec[id] = (rec[id] || 0) + v;
      if (p.partidaId) { jogos[id] = jogos[id] || {}; jogos[id][p.partidaId] = 1; }
      ult[id] = Math.max(ult[id] || 0, t);
    });
    var pm = porId(pessoas);
    function ordenar(mapa, ids) {
      ids.sort(function (a, b) { return (mapa[b] - mapa[a]) || ((ult[a] || 0) - (ult[b] || 0)) || norm((pm[a] || {}).nome).localeCompare(norm((pm[b] || {}).nome)); });
      var rk = {}, prevV = null, prevR = 0;
      ids.forEach(function (id, i) { var v = mapa[id]; var r = v === prevV ? prevR : i + 1; rk[id] = r; prevV = v; prevR = r; });
      return rk;
    }
    var idsNow = Object.keys(tot).filter(function (id) { return pm[id]; });
    var idsAntes = Object.keys(tinhaAntes).filter(function (id) { return pm[id]; });
    var rkNow = ordenar(tot, idsNow.slice());
    var rkAntes = ordenar(antes, idsAntes.slice());
    var lista = idsNow.map(function (id) {
      var p = pm[id];
      return {
        pessoaId: id, nome: p.nome, grupoId: p.grupoId, tipo: p.tipo,
        total: tot[id], rank: rkNow[id], rankAntes: rkAntes[id] || null,
        delta: rkAntes[id] ? rkAntes[id] - rkNow[id] : null,
        recentes: rec[id] || 0, partidas: Object.keys(jogos[id] || {}).length, ultimo: ult[id] || 0
      };
    });
    lista.sort(function (a, b) { return a.rank - b.rank || norm(a.nome).localeCompare(norm(b.nome)); });
    return lista;
  }

  // ----------------------------------------------------------- filas
  function filaAtiva(fila, estacaoId) {
    return fila.filter(function (f) { return f.estacaoId === estacaoId && f.status === 'aguardando'; })
      .sort(function (a, b) { return (num(a.rodada) - num(b.rodada)) || (num(a.entrouEm) - num(b.entrouEm)); });
  }
  // tempo real por estação: duração média das partidas + espera média entre uma e outra
  function temposReais(partidas, estacaoId, minimo) {
    var ps = partidas.filter(function (p) { return p.estacaoId === estacaoId && p.status !== 'cancelada' && p.status !== 'anulada' && num(p.iniciadaEm); })
      .sort(function (a, b) { return num(a.iniciadaEm) - num(b.iniciadaEm); });
    var feitas = ps.filter(function (p) { return num(p.finalizadaEm) > num(p.iniciadaEm); }).slice(-8);
    if (feitas.length < Math.max(1, num(minimo, 2))) return null;
    var dur = feitas.reduce(function (a, p) { return a + (num(p.finalizadaEm) - num(p.iniciadaEm)); }, 0) / feitas.length / 60000;
    var gaps = [];
    for (var i = 1; i < ps.length; i++) {
      var g = (num(ps[i].iniciadaEm) - num(ps[i - 1].finalizadaEm)) / 60000;
      if (num(ps[i - 1].finalizadaEm) && g >= 0 && g <= 30) gaps.push(g);
    }
    gaps = gaps.slice(-8);
    var esp = gaps.length ? gaps.reduce(function (a, b) { return a + b; }, 0) / gaps.length : 0;
    var r1 = function (x) { return Math.round(x * 10) / 10; };
    return { dur: r1(Math.max(.5, dur)), espera: r1(esp), ciclo: r1(Math.max(1, dur + esp)), n: feitas.length };
  }
  // próxima rodada (nº da partida) de uma estação = 1 + maior rodada já iniciada (canceladas não contam)
  function proxRodada(partidas, estacaoId) {
    var m = 0;
    partidas.forEach(function (p) { if (p.estacaoId === estacaoId && p.status !== 'cancelada' && p.dados) m = Math.max(m, num(p.dados.rodada)); });
    return m + 1;
  }

  // ------------------------------------------------------- sessões
  function sessaoDe(repo, sessao) {
    if (!sessao) return null;
    var t = repo.all('Tokens').filter(function (x) { return x.sessao === sessao && x.status === 'ativado'; })[0];
    return t || null;
  }
  var NIVEL = { publico: 0, representante: 1, coordenacao: 2 };
  function exigir(repo, sessao, nivel) {
    var t = sessaoDe(repo, sessao);
    if (!t) erro('Sessão inválida ou revogada. Ative novamente com um token.');
    if (NIVEL[t.papel] < NIVEL[nivel]) erro('Esta ação é só para a coordenação.');
    return t;
  }
  function exigirEstacao(t, estacaoId) {
    if (t.papel === 'representante' && t.estacaoId && t.estacaoId !== estacaoId) erro('Este token só libera a estação vinculada a ele.');
  }
  function codigo(repo) {
    var s = '';
    for (var i = 0; i < 4; i++) s += String(repo.rand(10));
    return s;
  }

  function tempoEvento(cfg, agora) {
    var ini = num(cfg.inicioMs), fim = num(cfg.fimMs);
    return { antes: ini && agora < ini, depois: fim && agora > fim };
  }

  function grupoPorTipo(repo, tipo, grupoId) {
    if (tipo === 'forasteiro') return 'forasteiros';
    if (tipo === 'professor') return 'professores';
    if (grupoId && repo.all('Grupos').some(function (g) { return g.id === grupoId; })) return grupoId;
    erro('Escolha o grupo do aluno.');
  }

  function criarPessoa(repo, nome, tipo, grupoId) {
    nome = String(nome || '').replace(/\s+/g, ' ').trim();
    if (nome.length < 3) erro('Digite o nome completo.');
    if (['aluno', 'forasteiro', 'professor'].indexOf(tipo) < 0) erro('Tipo inválido.');
    var n = norm(nome);
    var existe = repo.all('Pessoas').filter(function (p) { return norm(p.nome) === n; })[0];
    if (existe) erro('Já existe alguém cadastrado com esse nome: ' + existe.nome + '.');
    var p = { id: 'p' + repo.uid(), nome: nome, grupoId: grupoPorTipo(repo, tipo, grupoId), tipo: tipo, criadoEm: repo.now() };
    repo.insert('Pessoas', p);
    return p;
  }

  // ------------------------------------------------------- estado
  function estado(repo) {
    var agora = repo.now();
    var cfg = cfgDe(repo);
    var pessoas = repo.all('Pessoas');
    var grupos = repo.all('Grupos').sort(function (a, b) { return num(a.ordem) - num(b.ordem); });
    var estacoes = repo.all('Estacoes').map(estacaoPub).sort(function (a, b) { return a.numero - b.numero; });
    var fila = repo.all('Fila').filter(function (f) { return f.status === 'aguardando' || f.status === 'jogando'; });
    var partidas = repo.all('Partidas');
    estacoes.forEach(function (e) { e.proxRodada = proxRodada(partidas, e.id); e.tempoReal = temposReais(partidas, e.id, cfg.mediaAposPartidas); });
    var pontos = repo.all('Pontos');
    var ranking = calcRanking(pessoas, pontos, agora, num(cfg.janelaMovimentoMin, 15));

    var grupoTot = {};
    grupos.forEach(function (g) { grupoTot[g.id] = { grupoId: g.id, total: 0, recentes: 0, jogadores: 0 }; });
    var corte = agora - num(cfg.janelaMovimentoMin, 15) * 60000;
    pontos.forEach(function (p) {
      if (num(p.anulado)) return;
      var g = grupoTot[p.grupoId]; if (!g) return;
      g.total += num(p.pontos); if (num(p.ts) >= corte) g.recentes += num(p.pontos);
    });
    ranking.forEach(function (r) { if (grupoTot[r.grupoId]) grupoTot[r.grupoId].jogadores++; });

    var ativas = {}, contagem = {};
    partidas.forEach(function (p) {
      if (p.status === 'computada') contagem[p.estacaoId] = (contagem[p.estacaoId] || 0) + 1;
      if (p.status === 'em_andamento' || p.status === 'finalizada') ativas[p.estacaoId] = { id: p.id, status: p.status, iniciadaEm: num(p.iniciadaEm), dados: p.dados };
    });

    var pm = porId(pessoas);
    var recentes = pontos.filter(function (p) { return !num(p.anulado) && num(p.pontos) > 0; })
      .sort(function (a, b) { return num(b.ts) - num(a.ts); }).slice(0, 20)
      .map(function (p) { return { ts: num(p.ts), pessoaId: p.pessoaId, nome: (pm[p.pessoaId] || {}).nome || '?', pontos: num(p.pontos), estacaoId: p.estacaoId, motivo: p.motivo }; });

    return {
      agora: agora,
      config: cfg,
      grupos: grupos.map(function (g) { return { id: g.id, nome: g.nome, icone: g.icone, ordem: num(g.ordem) }; }),
      estacoes: estacoes,
      pessoas: pessoas.map(function (p) { return { id: p.id, nome: p.nome, grupoId: p.grupoId, tipo: p.tipo, avatar: p.avatar || '', frase: p.frase || '', perfil: (p.avatar || p.frase) ? 1 : 0, aparelhos: chavesDe(p).length }; }),
      fila: fila.map(function (f) { return { id: f.id, estacaoId: f.estacaoId, pessoaId: f.pessoaId, status: f.status, entrouEm: num(f.entrouEm), rodada: num(f.rodada) || 1 }; }),
      partidasAtivas: ativas,
      partidasFeitas: contagem,
      ranking: ranking,
      jaJogaram: jaJogaram(pontos),
      reacoes: repo.getConfig().reacoes || {},
      desafios: (repo.getConfig().desafios || []).filter(function (x) { return agora - num(x.ts) < 12 * 3600000; }).slice(-60),
      grupoTotais: Object.keys(grupoTot).map(function (k) { return grupoTot[k]; }).sort(function (a, b) { return b.total - a.total; }),
      recentes: recentes
    };
  }

  // ------------------------------------------------------- ações
  var A = {};

  A.estado = function (repo) { return estado(repo); };

  A.meusPontos = function (repo, d) {
    return repo.all('Pontos').filter(function (p) { return p.pessoaId === d.pessoaId && !num(p.anulado); })
      .sort(function (a, b) { return num(b.ts) - num(a.ts); }).slice(0, 60)
      .map(function (p) { return { ts: num(p.ts), pontos: num(p.pontos), motivo: p.motivo }; });
  };

  // vários aparelhos por pessoa: a coluna "chave" guarda as chaves separadas por vírgula
  var MAX_APARELHOS = 8;
  function chavesDe(p) { return String((p && p.chave) || '').split(',').filter(function (k) { return k.length >= 12; }); }
  function ligarAparelho(repo, p, ch) {
    ch = String(ch || '');
    if (!p || !/^[a-z0-9]{12,40}$/i.test(ch)) return;
    var l = chavesDe(p); if (l.indexOf(ch) >= 0) return;
    l.push(ch); l = l.slice(-MAX_APARELHOS); p.chave = l.join(',');
    repo.update('Pessoas', p.id, { chave: p.chave });
  }
  A.entrarAparelho = function (repo, d) {
    var p = repo.all('Pessoas').filter(function (x) { return x.id === d.pessoaId; })[0];
    if (!p) erro('Jogador não encontrado.');
    ligarAparelho(repo, p, d.chave);
    return chavesDe(p).length;
  };
  A.salvarPerfil = function (repo, d) {
    var p = repo.all('Pessoas').filter(function (x) { return x.id === d.pessoaId; })[0];
    if (!p) erro('Jogador não encontrado.');
    var chave = String(d.chave || '');
    if (chave.length < 12) erro('Aparelho não identificado. Recarregue a página.');
    ligarAparelho(repo, p, chave);
    var patch = {};
    if (d.grupoId !== undefined && d.grupoId !== p.grupoId) {
      if (p.tipo !== 'aluno') erro('Só alunos escolhem grupo.');
      if (!/^g\d+$/.test(String(d.grupoId)) || !repo.all('Grupos').some(function (g) { return g.id === d.grupoId; })) erro('Grupo inválido.');
      patch.grupoId = d.grupoId;
    }
    if (d.frase !== undefined) patch.frase = String(d.frase || '').replace(/\s+/g, ' ').trim().slice(0, 70);
    if (d.foto) {
      var foto = String(d.foto);
      if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(foto) || foto.length > 24000) erro('Foto inválida ou grande demais.');
      repo.salvarFoto(p.id, foto);
      patch.avatar = 'foto:' + repo.now();
    } else if (d.avatar !== undefined) {
      if (!/^f:[a-z0-9]{2,20}$/.test(String(d.avatar))) erro('Figurinha inválida.');
      patch.avatar = d.avatar;
    }
    if (patch.frase !== undefined && patch.frase !== (p.frase || '')) { var cr = repo.getConfig(); if (cr.reacoes && cr.reacoes['f:' + p.id]) { delete cr.reacoes['f:' + p.id]; repo.setConfig(cr); } }
    repo.update('Pessoas', p.id, patch);
    return { avatar: patch.avatar || p.avatar, frase: patch.frase !== undefined ? patch.frase : p.frase, grupoId: patch.grupoId || p.grupoId };
  };

  A.fotos = function (repo, d) {
    return repo.lerFotos((d.ids || []).slice(0, 200));
  };

  A.minhaSessao = function (repo, d, sessao) {
    var t = sessaoDe(repo, sessao);
    return t ? { papel: t.papel, estacaoId: t.estacaoId || '', rotulo: t.rotulo } : null;
  };

  A.entrarFila = function (repo, d) {
    var cfg = cfgDe(repo), agora = repo.now(), te = tempoEvento(cfg, agora);
    if (te.depois) erro('O arcade já terminou.');
    if (te.antes && !cfg.filaAntesDoInicio) erro('As filas abrem quando o arcade começar.');
    var pessoa = repo.all('Pessoas').filter(function (p) { return p.id === d.pessoaId; })[0];
    if (!pessoa) erro('Jogador não encontrado.');
    var est = repo.all('Estacoes').filter(function (e) { return e.id === d.estacaoId; })[0];
    if (!est || !num(est.ativo, 1)) erro('Estação indisponível.');
    if (paramsDe(est).fechada && !d.porRepresentante) erro('As inscrições desta estação estão encerradas.');
    var minhas = repo.all('Fila').filter(function (f) { return f.pessoaId === pessoa.id && (f.status === 'aguardando' || f.status === 'jogando'); });
    if (minhas.some(function (f) { return f.estacaoId === est.id; })) erro('Você já está nessa fila.');
    var lim = num(cfg.maxFilasPorJogador, 2);
    if (lim > 0 && minhas.length >= lim && !d.porRepresentante) erro('Você já está em ' + minhas.length + ' fila(s). Limite: ' + lim + '.');
    var prox = proxRodada(repo.all('Partidas'), est.id), cap = Math.max(1, num(est.capacidade, 2));
    var ocup = {};
    repo.all('Fila').forEach(function (x) { if (x.estacaoId === est.id && x.status === 'aguardando') ocup[num(x.rodada)] = (ocup[num(x.rodada)] || 0) + 1; });
    var rod = num(d.rodada);
    if (!rod) { rod = prox; while ((ocup[rod] || 0) >= cap) rod++; }
    if (rod < prox) erro('A partida ' + rod + ' já começou. Escolha a partida ' + prox + ' ou uma seguinte.');
    if (!d.porRepresentante) {
      if (rod > prox + num(cfg.rodadasAbertas, 12) - 1) erro('Só dá para se inscrever até a partida ' + (prox + num(cfg.rodadasAbertas, 12) - 1) + '.');
      if ((ocup[rod] || 0) >= cap) erro('A partida ' + rod + ' está lotada. Escolha outra.');
    }
    var f = { id: 'f' + repo.uid(), estacaoId: est.id, pessoaId: pessoa.id, status: 'aguardando', entrouEm: agora, por: d.por || 'jogador', rodada: rod };
    repo.insert('Fila', f);
    return f;
  };

  A.sairFila = function (repo, d) {
    var f = repo.all('Fila').filter(function (x) { return x.id === d.filaId; })[0];
    if (!f) erro('Inscrição não encontrada.');
    if (f.pessoaId !== d.pessoaId) erro('Você só pode sair da sua própria fila.');
    var dono = repo.all('Pessoas').filter(function (x) { return x.id === f.pessoaId; })[0];
    if (dono) ligarAparelho(repo, dono, d.chave);
    if (f.status !== 'aguardando') erro('Sua partida já começou.');
    repo.update('Fila', f.id, { status: 'saiu' });
    return true;
  };

  A.autoCadastro = function (repo, d) {
    var cfg = cfgDe(repo);
    if (!cfg.autoCadastro) erro('O cadastro está fechado. Procure a coordenação.');
    if (d.tipo !== 'forasteiro' && d.tipo !== 'professor') erro('Escolha Forasteiro ou Professor.');
    return criarPessoa(repo, d.nome, d.tipo);
  };

  A.ativarToken = function (repo, d) {
    var cod = String(d.token || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!cod) erro('Digite o token.');
    var t = repo.all('Tokens').filter(function (x) { return x.papel !== 'coordenacao' && String(x.token).replace(/[^A-Z0-9]/g, '') === cod; })[0];
    if (!t) erro('Token não encontrado.');
    if (t.status === 'revogado') erro('Este token foi revogado pela coordenação.');
    if (t.status === 'ativado') erro('Este token já foi usado. Cada token abre uma única sessão.');
    var sessao = 's' + repo.uid() + repo.uid();
    repo.update('Tokens', t.id, { status: 'ativado', ativadoEm: repo.now(), sessao: sessao, dispositivo: String(d.dispositivo || '').slice(0, 60) });
    return { sessao: sessao, papel: t.papel, estacaoId: t.estacaoId || '', rotulo: t.rotulo };
  };

  A.loginCoordenacao = function (repo, d) {
    var senha = repo.getSecret('SENHA_COORDENACAO') || 'arcade127';
    if (String(d.senha || '') !== String(senha)) erro('Senha incorreta.');
    var sessao = 'c' + repo.uid() + repo.uid();
    repo.insert('Tokens', { id: 't' + repo.uid(), token: '(senha)', rotulo: 'Coordenação · ' + String(d.dispositivo || 'aparelho').slice(0, 40), papel: 'coordenacao', estacaoId: '', status: 'ativado', criadoEm: repo.now(), ativadoEm: repo.now(), sessao: sessao, dispositivo: String(d.dispositivo || '').slice(0, 60) });
    return { sessao: sessao, papel: 'coordenacao', estacaoId: '', rotulo: 'Coordenação' };
  };

  // ---- representante
  A.filaAdicionar = function (repo, d, s) {
    var t = exigir(repo, s, 'representante'); exigirEstacao(t, d.estacaoId);
    return A.entrarFila(repo, { pessoaId: d.pessoaId, estacaoId: d.estacaoId, rodada: d.rodada, porRepresentante: true, por: t.rotulo });
  };
  // desafio: um jogador desafia outro para um jogo (aparece no ranking e no celular do desafiado)
  A.desafiar = function (repo, d) {
    var ps = repo.all('Pessoas'), de = ps.filter(function (x) { return x.id === d.de; })[0], para = ps.filter(function (x) { return x.id === d.para; })[0];
    if (!de || !para) erro('Jogador não encontrado.');
    if (de.id === para.id) erro('Escolha outra pessoa para desafiar.');
    var chave = String(d.chave || '');
    var est = repo.all('Estacoes').filter(function (e) { return e.id === d.estacaoId; })[0];
    if (!est) erro('Escolha o jogo do desafio.');
    var c = repo.getConfig(), lista = c.desafios || [], agora = repo.now();
    var meus = lista.filter(function (x) { return x.de === de.id && agora - num(x.ts) < 10 * 60000; });
    if (meus.length >= 3) erro('Calma! No máximo 3 desafios a cada 10 minutos.');
    var dsf = { id: 'd' + repo.uid(), tipo: 'desafio', de: de.id, para: para.id, estacaoId: est.id, ts: agora, msg: String(d.msg || '').replace(/\s+/g, ' ').trim().slice(0, 60) };
    lista.push(dsf); c.desafios = lista.filter(function (x) { return agora - num(x.ts) < 24 * 3600000; }).slice(-200);
    ligarAparelho(repo, de, chave);
    repo.setConfig(c);
    return dsf;
  };

  // mural: provocações e convites (os desafios também entram aqui)
  A.postar = function (repo, d) {
    var ps = repo.all('Pessoas'), de = ps.filter(function (x) { return x.id === d.de; })[0];
    if (!de) erro('Jogador não encontrado.');
    var chave = String(d.chave || '');
    var tipo = d.tipo === 'convite' ? 'convite' : d.tipo === 'confronto' ? 'confronto' : 'provocacao';
    var validos = {}; ps.forEach(function (x) { validos[x.id] = 1; });
    var marcados = (d.marcados || []).filter(function (id, i, a) { return validos[id] && a.indexOf(id) === i; }).slice(0, 6);
    if (tipo === 'confronto') {
      if (marcados.length !== 2) erro('Escolha as duas pessoas do confronto.');
      if (!repo.all('Estacoes').some(function (e) { return e.id === d.estacaoId; })) erro('Escolha o jogo do confronto.');
    }
    var msg = String(d.msg || '').replace(/\s+/g, ' ').trim().slice(0, 120);
    if (tipo === 'provocacao' && msg.length < 2 && !marcados.length) erro('Escreva sua provocação.');
    var c = repo.getConfig(), lista = c.desafios || [], agora = repo.now();
    if (lista.filter(function (x) { return x.de === de.id && agora - num(x.ts) < 10 * 60000; }).length >= 6) erro('Calma! Muitas mensagens em pouco tempo.');
    var post = { id: 'm' + repo.uid(), tipo: tipo, de: de.id, para: ps.some(function (x) { return x.id === d.para; }) ? d.para : '', estacaoId: d.estacaoId || '', rodada: num(d.rodada) || '', ts: agora, msg: msg, marcados: marcados };
    lista.push(post); c.desafios = lista.filter(function (x) { return agora - num(x.ts) < 24 * 3600000; }).slice(-200);
    ligarAparelho(repo, de, chave);
    repo.setConfig(c);
    return post;
  };
  var EMOJIS = ['🔥', '😂', '👏', '😱'];
  A.reagir = function (repo, d) {
    var ps = repo.all('Pessoas'), eu = ps.filter(function (x) { return x.id === d.pessoaId; })[0];
    if (!eu) erro('Entre com seu nome para reagir.');
    var chave = String(d.chave || '');
    if (EMOJIS.indexOf(d.emoji) < 0) erro('Reação inválida.');
    var alvo = String(d.alvo || '');
    if (!/^[fm]:[A-Za-z0-9]+$/.test(alvo)) erro('Alvo inválido.');
    var c = repo.getConfig(), r = c.reacoes || {}, a = r[alvo] || {}, l = a[d.emoji] || [];
    var i = l.indexOf(eu.id);
    if (i >= 0) l.splice(i, 1); else l.push(eu.id);
    if (l.length) a[d.emoji] = l; else delete a[d.emoji];
    if (Object.keys(a).length) r[alvo] = a; else delete r[alvo];
    c.reacoes = r;
    ligarAparelho(repo, eu, chave);
    repo.setConfig(c);
    return a;
  };
  A.apagarPosts = function (repo, d, s) {
    exigir(repo, s, 'coordenacao');
    var c = repo.getConfig(), ids = d.tudo ? (c.desafios || []).map(function (x) { return x.id; }) : (d.ids || []);
    c.desafios = (c.desafios || []).filter(function (x) { return ids.indexOf(x.id) < 0; });
    if (c.reacoes) ids.forEach(function (id) { delete c.reacoes['m:' + id]; });
    repo.setConfig(c);
    return ids.length;
  };
  A.apagarFrase = function (repo, d, s) {
    exigir(repo, s, 'coordenacao');
    repo.update('Pessoas', d.id, { frase: '' });
    var c = repo.getConfig(); if (c.reacoes && c.reacoes['f:' + d.id]) { delete c.reacoes['f:' + d.id]; repo.setConfig(c); }
    return true;
  };
  A.apagarPost = function (repo, d, s) {
    var c = repo.getConfig(), lista = c.desafios || [], post = lista.filter(function (x) { return x.id === d.id; })[0];
    if (!post) return true;
    var t = sessaoDe(repo, s), coord = t && t.papel === 'coordenacao';
    if (!coord) {
      var autor = repo.all('Pessoas').filter(function (x) { return x.id === post.de; })[0];
      if (!autor || d.pessoaId !== autor.id) erro('Só quem escreveu (ou a coordenação) pode apagar.');
      ligarAparelho(repo, autor, d.chave);
    }
    c.desafios = lista.filter(function (x) { return x.id !== d.id; });
    if (c.reacoes) delete c.reacoes['m:' + d.id];
    repo.setConfig(c);
    return true;
  };

  A.alternarInscricoes = function (repo, d, s) {
    var t = exigir(repo, s, 'representante'); exigirEstacao(t, d.estacaoId);
    var est = repo.all('Estacoes').filter(function (e) { return e.id === d.estacaoId; })[0];
    if (!est) erro('Estação não encontrada.');
    var P = paramsDe(est); P.fechada = !!d.fechar;
    repo.update('Estacoes', est.id, { params: P });
    return P.fechada;
  };
  A.filaRemover = function (repo, d, s) {
    var t = exigir(repo, s, 'representante');
    var f = repo.all('Fila').filter(function (x) { return x.id === d.filaId; })[0];
    if (!f) erro('Inscrição não encontrada.');
    exigirEstacao(t, f.estacaoId);
    repo.update('Fila', f.id, { status: 'removido' });
    return true;
  };
  A.cadastrarPessoa = function (repo, d, s) {
    exigir(repo, s, 'representante');
    return criarPessoa(repo, d.nome, d.tipo, d.grupoId);
  };

  function partidaAtiva(repo, estacaoId) {
    return repo.all('Partidas').filter(function (p) { return p.estacaoId === estacaoId && (p.status === 'em_andamento' || p.status === 'finalizada'); })[0];
  }
  function validarDados(repo, d) {
    var pm = porId(repo.all('Pessoas'));
    var dados = { modo: d.modo === 'equipe' ? 'equipe' : 'individual' };
    var vistos = {};
    function ok(pid) { if (!pm[pid]) erro('Jogador inválido na partida.'); if (vistos[pid]) erro(pm[pid].nome + ' aparece duas vezes.'); vistos[pid] = 1; return pid; }
    if (dados.modo === 'equipe') {
      dados.equipes = (d.equipes || []).map(function (e, i) { return { nome: String(e.nome || ('Equipe ' + (i + 1))).slice(0, 30), membros: (e.membros || []).map(ok) }; })
        .filter(function (e) { return e.membros.length; });
      if (dados.equipes.length < 1) erro('Adicione pelo menos uma equipe com jogadores.');
    } else {
      dados.jogadores = (d.jogadores || []).map(ok);
      if (dados.jogadores.length < 1) erro('Adicione pelo menos um jogador.');
    }
    return dados;
  }
  function todos(dados) { return unidades(dados).reduce(function (a, u) { return a.concat(u.membros); }, []); }

  A.partidaIniciar = function (repo, d, s) {
    var t = exigir(repo, s, 'representante'); exigirEstacao(t, d.estacaoId);
    var cfg = cfgDe(repo), agora = repo.now(), te = tempoEvento(cfg, agora);
    if (te.depois) erro('O arcade já terminou — não é possível iniciar novas partidas.');
    var est = repo.all('Estacoes').filter(function (e) { return e.id === d.estacaoId; })[0];
    if (!est) erro('Estação não encontrada.');
    if (partidaAtiva(repo, est.id)) erro('Já existe uma partida aberta nesta estação. Atualize a tela.');
    var dados = validarDados(repo, d);
    dados.placar = {};
    dados.rodada = proxRodada(repo.all('Partidas'), est.id);
    var p = { id: 'm' + repo.uid(), estacaoId: est.id, status: 'em_andamento', dados: dados, criadaEm: agora, iniciadaEm: agora, finalizadaEm: '', sessao: s };
    repo.insert('Partidas', p);
    var ids = todos(dados);
    repo.all('Fila').forEach(function (f) {
      if (f.estacaoId === est.id && f.status === 'aguardando' && ids.indexOf(f.pessoaId) >= 0) repo.update('Fila', f.id, { status: 'jogando' });
    });
    return p;
  };

  function partidaDaSessao(repo, d, s) {
    var t = exigir(repo, s, 'representante');
    var p = repo.all('Partidas').filter(function (x) { return x.id === d.partidaId; })[0];
    if (!p) erro('Partida não encontrada.');
    exigirEstacao(t, p.estacaoId);
    return p;
  }

  A.partidaPlacar = function (repo, d, s) {
    var p = partidaDaSessao(repo, d, s);
    if (p.status !== 'em_andamento') erro('A partida não está em andamento.');
    var dados = p.dados; dados.placar = d.placar || {};
    repo.update('Partidas', p.id, { dados: dados });
    return true;
  };

  A.partidaFinalizar = function (repo, d, s) {
    var p = partidaDaSessao(repo, d, s);
    if (p.status !== 'em_andamento') erro('A partida não está em andamento.');
    var est = repo.all('Estacoes').filter(function (e) { return e.id === p.estacaoId; })[0];
    var dados = p.dados; var res = d.resultado || {};
    if (res.placar) dados.placar = res.placar; else res.placar = dados.placar;
    var e2 = estacaoPub(est);
    if (e2.sistema === 'vitoria' && !res.empate && !res.perdeu && !(res.vencedores || []).length) erro('Escolha o resultado: quem venceu, empate ou derrota.');
    if (e2.sistema === 'colocacao' && !(res.ordem || []).length) erro('Defina pelo menos o 1º lugar.');
    dados.resultado = res;
    dados.distribuicao = cfgDe(repo).soPrimeiraVez ? soPrimeiraVez(distribuir(e2, dados, res), jaJogaram(repo.all('Pontos'))[p.estacaoId] || [], p.id) : distribuir(e2, dados, res);
    repo.update('Partidas', p.id, { status: 'finalizada', finalizadaEm: repo.now(), dados: dados });
    return { id: p.id, distribuicao: dados.distribuicao };
  };

  A.partidaReabrir = function (repo, d, s) {
    var p = partidaDaSessao(repo, d, s);
    if (p.status !== 'finalizada') erro('Só dá para corrigir antes de computar.');
    var dados = p.dados; delete dados.distribuicao; delete dados.resultado;
    repo.update('Partidas', p.id, { status: 'em_andamento', finalizadaEm: '', dados: dados });
    return true;
  };

  A.partidaComputar = function (repo, d, s) {
    var p = partidaDaSessao(repo, d, s);
    if (p.status === 'computada') return { jaComputada: true, distribuicao: p.dados.distribuicao };
    if (p.status !== 'finalizada') erro('Finalize o jogo antes de computar.');
    var est = estacaoPub(repo.all('Estacoes').filter(function (e) { return e.id === p.estacaoId; })[0]);
    var pm = porId(repo.all('Pessoas'));
    var agora = repo.now();
    var linhas = p.dados.distribuicao.map(function (x) {
      return { id: 'x' + repo.uid(), ts: agora, pessoaId: x.pessoaId, grupoId: (pm[x.pessoaId] || {}).grupoId || '', pontos: num(x.pontos), estacaoId: p.estacaoId, partidaId: p.id, motivo: 'Estação ' + est.numero + ' · ' + est.disciplina + ' · ' + x.rotulo, sessao: s, anulado: 0 };
    });
    repo.insertMany('Pontos', linhas);
    repo.update('Partidas', p.id, { status: 'computada' });
    var ids = todos(p.dados);
    repo.all('Fila').forEach(function (f) {
      if (f.estacaoId === p.estacaoId && f.status === 'jogando' && ids.indexOf(f.pessoaId) >= 0) repo.update('Fila', f.id, { status: 'concluido' });
    });
    return { distribuicao: p.dados.distribuicao };
  };

  A.partidaCancelar = function (repo, d, s) {
    var p = partidaDaSessao(repo, d, s);
    if (p.status === 'computada') erro('Partida já computada. Peça à coordenação para anular.');
    repo.update('Partidas', p.id, { status: 'cancelada' });
    repo.all('Fila').forEach(function (f) {
      if (f.estacaoId === p.estacaoId && f.status === 'jogando') repo.update('Fila', f.id, { status: 'aguardando' });
    });
    return true;
  };

  // ---- coordenação
  A.adminDados = function (repo, d, s) {
    exigir(repo, s, 'coordenacao');
    var pm = porId(repo.all('Pessoas'));
    return {
      tokens: repo.all('Tokens').filter(function (t) { return t.papel !== 'coordenacao' || t.status === 'ativado'; })
        .map(function (t) { return { id: t.id, token: t.token, rotulo: t.rotulo, papel: t.papel, estacaoId: t.estacaoId, status: t.status, criadoEm: t.criadoEm, ativadoEm: t.ativadoEm, dispositivo: t.dispositivo, euMesmo: t.sessao === s }; }),
      pontos: repo.all('Pontos').sort(function (a, b) { return b.ts - a.ts; }).slice(0, 300)
        .map(function (p) { return { id: p.id, ts: p.ts, nome: (pm[p.pessoaId] || {}).nome || '?', pontos: p.pontos, motivo: p.motivo, partidaId: p.partidaId, anulado: num(p.anulado) }; }),
      estacoesCompletas: repo.all('Estacoes').map(estacaoPub)
    };
  };

  A.salvarConfig = function (repo, d, s) {
    exigir(repo, s, 'coordenacao');
    var atual = cfgDe(repo), novo = {};
    Object.keys(CONFIG_PADRAO).forEach(function (k) {
      var v = d[k] === undefined ? atual[k] : d[k];
      if (typeof CONFIG_PADRAO[k] === 'number') v = num(v, CONFIG_PADRAO[k]);
      if (typeof CONFIG_PADRAO[k] === 'boolean') v = v === true || v === 'true';
      novo[k] = v;
    });
    novo.atualizacaoSeg = Math.max(15, Math.min(120, novo.atualizacaoSeg));
    novo.rankingSeg = Math.max(30, Math.min(60, novo.rankingSeg));
    novo.somIntervaloMin = Math.max(10, novo.somIntervaloMin);
    var bruto = repo.getConfig(); Object.keys(bruto).forEach(function (k) { if (!(k in CONFIG_PADRAO)) novo[k] = bruto[k]; });
    repo.setConfig(novo);
    return novo;
  };

  A.trocarSenha = function (repo, d, s) {
    exigir(repo, s, 'coordenacao');
    if (String(d.senha || '').length < 6) erro('Use pelo menos 6 caracteres.');
    repo.setSecret('SENHA_COORDENACAO', String(d.senha));
    return true;
  };

  A.salvarGrupo = function (repo, d, s) {
    exigir(repo, s, 'coordenacao');
    var nome = String(d.nome || '').trim(); if (!nome) erro('Dê um nome ao grupo.');
    var lista = repo.all('Grupos');
    if (d.id && lista.some(function (g) { return g.id === d.id; })) { repo.update('Grupos', d.id, { nome: nome, icone: d.icone || 'joystick', ordem: num(d.ordem) }); return true; }
    repo.insert('Grupos', { id: 'g' + repo.uid(), nome: nome, icone: d.icone || 'joystick', ordem: num(d.ordem, lista.length + 1) });
    return true;
  };
  A.removerGrupo = function (repo, d, s) {
    exigir(repo, s, 'coordenacao');
    if (d.id === 'forasteiros' || d.id === 'professores') erro('Forasteiros e Professores são grupos fixos.');
    if (repo.all('Pessoas').some(function (p) { return p.grupoId === d.id; })) erro('Há pessoas nesse grupo. Mova-as antes de remover.');
    repo.remove('Grupos', d.id); return true;
  };

  A.salvarEstacao = function (repo, d, s) {
    exigir(repo, s, 'coordenacao');
    var e = {
      numero: num(d.numero), disciplina: String(d.disciplina || '').trim(), grupoId: d.grupoId || '', nomeJogo: String(d.nomeJogo || '').trim(),
      icone: d.icone || 'joystick', modo: d.modo === 'equipe' ? 'equipe' : 'individual',
      sistema: SISTEMAS[d.sistema] ? d.sistema : 'vitoria', params: paramsDe({ params: d.params || {} }),
      regras: String(d.regras || ''), tempoMedio: Math.max(1, num(d.tempoMedio, 10)), capacidade: Math.max(1, num(d.capacidade, 2)), ativo: d.ativo ? 1 : 0
    };
    if (!e.disciplina) erro('Informe a disciplina.');
    if (d.id && repo.all('Estacoes').some(function (x) { return x.id === d.id; })) repo.update('Estacoes', d.id, e);
    else { e.id = 'e' + repo.uid(); repo.insert('Estacoes', e); }
    return true;
  };
  A.removerEstacao = function (repo, d, s) {
    exigir(repo, s, 'coordenacao');
    if (repo.all('Pontos').some(function (p) { return p.estacaoId === d.id; })) erro('Essa estação já tem pontos computados. Desative em vez de remover.');
    repo.remove('Estacoes', d.id); return true;
  };

  A.importarPessoas = function (repo, d, s) {
    exigir(repo, s, 'coordenacao');
    var grupos = repo.all('Grupos');
    function acharGrupo(txt) {
      var n = norm(txt); if (!n) return null;
      var g = grupos.filter(function (x) { return norm(x.nome) === n || x.id === txt; })[0];
      if (g) return g.id;
      var dig = n.replace(/\D/g, '');
      if (dig) { g = grupos.filter(function (x) { return String(num(x.ordem)) === dig; })[0]; if (g) return g.id; }
      g = grupos.filter(function (x) { return norm(x.nome).indexOf(n) >= 0; })[0];
      return g ? g.id : null;
    }
    var existentes = {}; repo.all('Pessoas').forEach(function (p) { existentes[norm(p.nome)] = p; });
    var novos = [], dup = 0, semGrupo = [], atualizados = 0;
    String(d.texto || '').split(/\r?\n/).forEach(function (linha) {
      var partes = linha.split(/\t|;/).map(function (x) { return x.trim(); });
      var nome = (partes[0] || '').replace(/^\d+[\s.)-]+/, '').replace(/[^A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF' .-]/g, '').replace(/\s+/g, ' ').trim();
      if (nome.length < 3) return;
      var ja = existentes[norm(nome)];
      if (ja) {
        var g2 = acharGrupo(partes[1]);
        if (ja.id && g2 && g2 !== ja.grupoId) { repo.update('Pessoas', ja.id, { grupoId: g2 }); atualizados++; } else dup++;
        return;
      }
      var tipo = 'aluno', gid = acharGrupo(partes[1]) || d.grupoPadrao || '';
      var t2 = norm(partes[2] || partes[1]);
      if (t2 === 'professor' || t2 === 'professora') { tipo = 'professor'; gid = 'professores'; }
      if (t2 === 'forasteiro' || t2 === 'forasteira') { tipo = 'forasteiro'; gid = 'forasteiros'; }
      if (!gid) { semGrupo.push(nome); gid = ''; }
      existentes[norm(nome)] = { id: '' };
      novos.push({ id: 'p' + repo.uid(), nome: nome, grupoId: gid, tipo: tipo, criadoEm: repo.now(), avatar: '', frase: '', chave: '' });
    });
    if (novos.length) repo.insertMany('Pessoas', novos);
    return { importados: novos.length, atualizados: atualizados, duplicados: dup, semGrupo: semGrupo };
  };

  A.salvarPessoa = function (repo, d, s) {
    exigir(repo, s, 'coordenacao');
    var p = repo.all('Pessoas').filter(function (x) { return x.id === d.id; })[0];
    if (!p) erro('Pessoa não encontrada.');
    var tipo = ['aluno', 'forasteiro', 'professor'].indexOf(d.tipo) >= 0 ? d.tipo : p.tipo;
    var nome = String(d.nome || p.nome).replace(/\s+/g, ' ').trim();
    repo.update('Pessoas', p.id, { nome: nome, tipo: tipo, grupoId: grupoPorTipo(repo, tipo, d.grupoId) });
    return true;
  };
  A.limparPerfil = function (repo, d, s) {
    exigir(repo, s, 'coordenacao');
    repo.update('Pessoas', d.id, { avatar: '', frase: '', chave: '' });
    repo.salvarFoto(d.id, '');
    return true;
  };
  A.removerPessoa = function (repo, d, s) {
    exigir(repo, s, 'coordenacao');
    if (repo.all('Pontos').some(function (p) { return p.pessoaId === d.id && !num(p.anulado); })) erro('Essa pessoa já tem pontos. Anule os pontos antes de remover.');
    repo.remove('Pessoas', d.id); return true;
  };

  A.gerarTokens = function (repo, d, s) {
    exigir(repo, s, 'coordenacao');
    var qtd = Math.max(1, Math.min(30, num(d.quantidade, 1)));
    var novos = [];
    var usados = {}; repo.all('Tokens').forEach(function (t) { usados[t.token] = 1; });
    for (var i = 0; i < qtd; i++) {
      var livres = 10000 - Object.keys(usados).length;
      if (livres < 50) erro('Acabaram os códigos de 4 dígitos disponíveis. Revogue tokens antigos.');
      var c; do { c = codigo(repo); } while (usados[c]); usados[c] = 1;
      novos.push({ id: 't' + repo.uid(), token: c, rotulo: String(d.rotulo || 'Representante').slice(0, 50) + (qtd > 1 ? ' #' + (i + 1) : ''), papel: 'representante', estacaoId: d.estacaoId || '', status: 'novo', criadoEm: repo.now(), ativadoEm: '', sessao: '', dispositivo: '' });
    }
    repo.insertMany('Tokens', novos);
    return novos.map(function (t) { return t.token; });
  };
  A.revogarToken = function (repo, d, s) {
    exigir(repo, s, 'coordenacao');
    repo.update('Tokens', d.id, { status: 'revogado' }); return true;
  };

  A.anularPonto = function (repo, d, s) {
    exigir(repo, s, 'coordenacao');
    repo.update('Pontos', d.id, { anulado: d.desfazer ? 0 : 1 }); return true;
  };
  A.anularPartida = function (repo, d, s) {
    exigir(repo, s, 'coordenacao');
    repo.all('Pontos').forEach(function (p) { if (p.partidaId === d.partidaId) repo.update('Pontos', p.id, { anulado: 1 }); });
    repo.update('Partidas', d.partidaId, { status: 'anulada' });
    return true;
  };
  A.ajustarPontos = function (repo, d, s) {
    var t = exigir(repo, s, 'coordenacao');
    var p = repo.all('Pessoas').filter(function (x) { return x.id === d.pessoaId; })[0];
    if (!p) erro('Pessoa não encontrada.');
    var v = Math.round(num(d.pontos)); if (!v) erro('Informe a quantidade de pontos.');
    repo.insert('Pontos', { id: 'x' + repo.uid(), ts: repo.now(), pessoaId: p.id, grupoId: p.grupoId, pontos: v, estacaoId: '', partidaId: '', motivo: 'Ajuste da coordenação: ' + String(d.motivo || '').slice(0, 80), sessao: s, anulado: 0 });
    return true;
  };
  A.zerarEvento = function (repo, d, s) {
    exigir(repo, s, 'coordenacao');
    if (d.confirmacao !== 'ZERAR') erro('Digite ZERAR para confirmar.');
    repo.clear('Fila'); repo.clear('Partidas'); repo.clear('Pontos');
    var cz = repo.getConfig(); delete cz.desafios; repo.setConfig(cz);
    return true;
  };

  var EMOJIS_ = EMOJIS;
  var LEITURA = { estado: 1, minhaSessao: 1, adminDados: 1, meusPontos: 1, fotos: 1 };
  var RANKING = { partidaComputar: 1, anularPonto: 1, anularPartida: 1, ajustarPontos: 1, zerarEvento: 1, salvarPessoa: 1, importarPessoas: 1, removerPessoa: 1, salvarGrupo: 1 };

  function executar(repo, acao, dados, sessao) {
    if (!A[acao]) erro('Ação desconhecida: ' + acao);
    return A[acao](repo, dados || {}, sessao || '');
  }

  // ------------------------------------------------------- dados iniciais
  function sementes() {
    var g = [
      ['g1', 'Grupo 1 · Histologia', 'tecido'], ['g2', 'Grupo 2 · Bioquímica', 'molecula'], ['g3', 'Grupo 3 · Anatomia', 'femur'],
      ['g4', 'Grupo 4 · Bioquímica', 'mitocondria'], ['g5', 'Grupo 5 · Citologia', 'celula'], ['g6', 'Grupo 6 · Biofísica', 'atomo'],
      ['g7', 'Grupo 7 · Anatomia', 'coracao'], ['g8', 'Grupo 8 · Fisiologia', 'pulmoes'], ['g9', 'Grupo 9 · Genética', 'dna'],
      ['forasteiros', 'Forasteiros', 'alien'], ['professores', 'Professores', 'capelo']
    ].map(function (x, i) { return { id: x[0], nome: x[1], icone: x[2], ordem: i + 1 }; });
    var e = [
      [1, 'Citologia', 'g1', 'celula'], [2, 'Histologia', 'g2', 'tecido'], [3, 'Anatomia I', 'g3', 'femur'],
      [4, 'Anatomia II', 'g4', 'coracao'], [5, 'Bioquímica I', 'g5', 'molecula'], [6, 'Bioquímica II', 'g6', 'mitocondria'],
      [7, 'Biofísica', 'g7', 'atomo'], [8, 'Fisiologia', 'g8', 'pulmoes'], [9, 'Genética', 'g9', 'dna']
    ].map(function (x) {
      return { id: 'e' + x[0], numero: x[0], disciplina: x[1], grupoId: x[2], nomeJogo: 'Jogo de ' + x[1], icone: x[3], modo: 'individual', sistema: 'vitoria', params: paramsDe({}), regras: '', tempoMedio: 8, capacidade: 2, ativo: 1 };
    });
    return { grupos: g, estacoes: e };
  }

  var TURMA = 'Adham Adiel Cristovao Silva|Alexandre Eugenio Vela|Aline Maria Pereira Martins|Ana Catarina Tavora Maia Santos|Ana Catharina Correia Cavalcante|Arthur Oliveira Rocha|Beatriz Cristina Toledo de Brito|Beatriz Marques de Oliveira Moura|Beatriz Mendes Almeida do Nascimento|Brenda Emanuelly Silva Santos|Byanca Silva de Oliveira|Caio Jose da Silva|Carlos Francisco Santos Junior|Carolaine Larissa Lira da Silva|Clarice Lemos Afonso|Davi Gastaldello Coutinho Mendes|Debora de Oliveira Neves|Eduarda Rodrigues Santos|Erick Mendonca dos Santos|Fernanda Martins Maciel|Filipe de Queiroz Alcantara|Francisco Pinheiro Feitoza Neto|Gabriel William Nascimento de Souza Ferreira|Gabriella Barretto Albanez Bastos|Glauco Lucena dos Anjos|Guilherme Vasconcelos da Silveira|Gustavo Guimaraes Lima Filho|Henrique Camilo da Hora|Hugo Gabriel dos Santos Dantas|Jhonatan Silveira Martins|Joao Vicente Simoes Saraiva Camara|Jose Emidio Marciel Ferreira Marques|Juan Felipe Camelo Ferreira|Julia Francisca Chaves Rodrigues|Julia Pereira Ferreira da Silva|Kleber Jose de Paiva Filho|Larissa Accioly Rego Noronha Nobre|Larissa Bruna de Sales Pereira|Larissa Duarte Santiago|Larissa Helaine Alves de Arruda|Leticia Calado Oliveira|Leticia Maria Bezerra Andrade|Leticia Santos de Castro|Leticia Suarez de Queiroz|Luana Aparecida de Lavor Matos|Luanna Ferreira Cavalcante|Luca Zoby Tancredi|Lucas Cavalcanti Rocha|Maira Maia Evangelista|Malu Muniz Nunes Marques|Marcos Vinicius Carvalho de Almeida|Maria Fernanda Viana Zoby do Prado|Maria Leticia Moura de Araujo|Maria Luisa Vieira Beltrao|Maria Luiza Altiva do Nascimento|Mariana Montenegro Torres Amorim Costa|Mariana Oliveira Santos do Nascimento|Marina Pontes Cicco do Nascimento|Matheus Teodozio Matos de Araujo|Miriam Roberta Mendonca Martins|Moises Silva Andrade|Monallisa Oliveira de Albuquerque|Pedro Henrique Alves de Sousa|Pietra Lucena Gomes Albuquerque|Rafael Barros Arraes de Alencar Noroes|Rafael Sampaio Lemos|Rebeka Araujo Rodrigues|Renan de Melo Andrade|Sofia Leal Pereira|Sophia Bagetti Lima de Oliveira Souza|Thiago Caires Cambui Silva|Tiago Arteiro Negraes|Victor Manoel de Melo Silva|Vinicius Barbosa Morais de Amorim|Vitor Diniz Carvalho|Yves Passos Reboucas'.split('|');

  return {
    EMOJIS: EMOJIS, TURMA: TURMA, proxRodada: proxRodada, soPrimeiraVez: soPrimeiraVez, temposReais: temposReais,
    TABELAS: TABELAS, NUMERICAS: NUMERICAS, CONFIG_PADRAO: CONFIG_PADRAO, PARAMS_PADRAO: PARAMS_PADRAO, SISTEMAS: SISTEMAS,
    norm: norm, distribuir: distribuir, descreverPontuacao: descreverPontuacao, calcRanking: calcRanking,
    filaAtiva: filaAtiva, paramsDe: paramsDe, unidades: unidades, porPlacar: porPlacar,
    executar: executar, ehLeitura: function (a) { return !!LEITURA[a]; }, afetaRanking: function (a) { return !!RANKING[a]; },
    sementes: sementes
  };
})();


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
