IMG = '/home/claude/pdf/img/'
LINK = 'https://codigom.online/GAME-STATION-127/'

CSS = '''
.shd{display:flex;align-items:center;gap:5mm;background:#000;color:#fff;margin:0 -16mm 6mm;padding:6mm 16mm 5mm;border-bottom:2mm solid #8CF53C}
.shd .n{font:400 10pt P2;background:#FF1F7A;color:#fff;padding:2.5mm 3mm;white-space:nowrap}.shd .n small{font-size:7pt}
.shd h3{font:400 14pt/1.35 P2;margin:0;border:0;padding:0;color:#fff}
.phones{justify-content:center;margin-bottom:6mm}
.scols{display:grid;grid-template-columns:1.15fr 1fr;gap:6mm}
.stx h4{font:700 10pt SK;margin:0 0 2.5mm;color:#000}

.gtop{display:flex;align-items:center;gap:6mm;background:#000;color:#fff;margin:0 -16mm 6mm;padding:7mm 16mm 6mm;border-bottom:2mm solid #FF1F7A}
.gtop .k{font:700 11pt SK;color:#8CF53C}.gtop h2{font:400 17pt/1.3 P2;margin:1.5mm 0 0}
.lead{font-size:11.5pt;line-height:1.5;margin-bottom:2mm}
.why4{display:grid;grid-template-columns:1fr 1fr;gap:3.5mm;margin:4mm 0}
.why4 div{border:.6mm solid #000;padding:3mm 3.5mm;font-size:10pt;line-height:1.4;box-shadow:1.4mm 1.4mm 0 #8CF53C;break-inside:avoid}
.why4 b{display:block;font:700 11pt SK;margin-bottom:1.5mm}
.idx{display:grid;grid-template-columns:1fr 1fr;gap:2mm 5mm;margin-top:4mm}
.idx a{display:flex;gap:3mm;align-items:center;border-bottom:.4mm dashed #bbb;padding:1.2mm 0;font-weight:700;font-size:10pt}
.idx a i{font:400 8pt P2;color:#fff;background:#FF1F7A;padding:1.4mm 2mm;font-style:normal;min-width:9mm;text-align:center}
.stepw{display:inline-block;width:100%;margin-bottom:6mm;vertical-align:top}.step{display:grid;grid-template-columns:auto 1fr;gap:7mm;align-items:start;}
.phones{display:flex;gap:4mm}
.ph{width:56mm;background:#111;border-radius:8mm;padding:2.2mm;box-shadow:0 0 0 .5mm #555,1.5mm 2mm 0 .3mm #8CF53C;position:relative}
.ph.s{width:47mm;border-radius:7mm;padding:2mm}
.ph .scr{position:relative;border-radius:6mm;overflow:hidden;line-height:0;background:#000;padding-top:6mm}.ph .scr .sb{position:absolute;top:1.6mm;left:6mm;font:700 6pt MO;color:#fff;line-height:1}.ph .scr .sr{position:absolute;top:1.6mm;right:5mm;font:700 6pt MO;color:#fff;line-height:1;letter-spacing:.3mm}
.ph.s .scr{border-radius:5.2mm;padding-top:5.4mm}
.ph img{width:100%;display:block}
.ph .isl{position:absolute;top:1.2mm;left:50%;transform:translateX(-50%);width:28%;height:2.8mm;background:#222;border-radius:2mm;z-index:2}
.ph .btnl{position:absolute;left:-.9mm;top:22mm;width:.9mm;height:9mm;background:#444;border-radius:.4mm}
.ph .btnr{position:absolute;right:-.9mm;top:28mm;width:.9mm;height:14mm;background:#444;border-radius:.4mm}
.bd{position:absolute;transform:translate(-50%,-50%);width:5.8mm;height:5.8mm;border-radius:50%;background:#FF1F7A;color:#fff;border:.6mm solid #fff;font:400 7pt/4.6mm P2;text-align:center;z-index:3;box-shadow:0 0 0 .5mm #FF1F7A}
.cap{font:700 8.5pt SK;color:#666;text-align:center;margin-top:2mm;width:100%}
.stx .n{display:inline-block;font:400 9pt P2;background:#000;color:#8CF53C;padding:1.6mm 2.6mm;margin-bottom:2.5mm}
.stx h3{font:400 13pt/1.35 P2;border:0;margin:0 0 3mm;padding:0}
.stx ol{padding-left:0;list-style:none;margin:0 0 3mm}
.stx ol li{display:grid;grid-template-columns:7.5mm 1fr;gap:2.5mm;margin-bottom:2.4mm;font-size:11pt;line-height:1.45}
.stx ol li i{width:6.6mm;height:6.6mm;border-radius:50%;background:#FF1F7A;color:#fff;font:400 8pt/6.6mm P2;text-align:center;font-style:normal}
.porque{background:#f2ffe8;border-left:2mm solid #8CF53C;padding:3mm 4mm;font-size:10.4pt;line-height:1.45}
.porque b.t{display:block;font:700 9.5pt SK;color:#3f7a17;margin-bottom:1mm}
.dica{background:#fff0f6;border-left:2mm solid #FF1F7A;padding:3mm 4mm;font-size:10.4pt;margin-top:3mm;line-height:1.45}
.dica b.t{display:block;font:700 9.5pt SK;color:#FF1F7A;margin-bottom:1mm}
.faq{display:grid;gap:3.5mm}
.faq div{border:.6mm solid #000;padding:3.5mm 4.5mm;break-inside:avoid}
.faq b{display:block;font:800 11.5pt MO;margin-bottom:1mm}
.go{display:inline-block;background:#8CF53C;color:#000;font:400 10pt/1.3 P2;padding:4mm 6mm;box-shadow:1.6mm 1.6mm 0 #FF1F7A;margin-top:3mm}
'''

def phone(img, badges=(), small=False, cap=''):
    b = ''.join(f'<span class="bd" style="left:{x}%;top:{y}%">{n}</span>' for n, x, y in badges)
    return (f'<div><div class="ph {"s" if small else ""}"><i class="btnl"></i><i class="btnr"></i>'
            f'<div class="scr"><i class="isl"></i><span class="sb">09:41</span><span class="sr">▮▮▮ ▰</span><div style="position:relative"><img src="file://{IMG}{img}.jpg">{b}</div></div></div>'
            + (f'<div class="cap">{cap}</div>' if cap else '') + '</div>')

# (id, titulo, phones[(img,badges,cap)], itens, porque, dica)
STEPS = [
 ('p1', 'Abra o link e encontre o seu nome',
  [('01_login', [(1, 50, 56)], 'Tela de entrada'), ('02_busca', [(2, 50, 67)], 'Digitando o nome')],
  ['Abra <b>codigom.online/GAME-STATION-127</b> no navegador do celular (Safari, Chrome…). <b>Não precisa instalar nada.</b>',
   'Digite as primeiras letras do seu nome. A lista vai se filtrando sozinha. Toque no seu nome.'],
  'Não há senha para jogador. Todos os alunos da turma já estão cadastrados, cada um no seu grupo, para que os pontos caiam na conta certa.',
  'Visitante ou professor(a) que não aparece na lista? Toque em <b>“Cadastre-se como Forasteiro ou Professor”</b>, logo abaixo da caixa de busca.'),
 ('p2', 'Confirme que é você',
  [('03_confirma', [(1, 12, 64)], 'Confirmação')],
  ['Aparece o seu nome e o seu grupo. Se estiver certo, toque em <b>SIM, SOU EU</b>. Se não, toque em <b>NÃO SOU</b> e procure de novo.'],
  'A confirmação evita que alguém entre, sem querer, no nome de um colega com nome parecido. O aparelho fica “lembrando” de você: nas próximas vezes, você já entra direto.', ''),
 ('p3', 'Monte o seu perfil: figurinha e frase de luta',
  [('05_figurinhas', [(1, 8, 29), (2, 62, 76)], 'Escolha da figurinha'), ('06_frase', [(3, 93, 34), (4, 66, 47)], 'Frase de luta')],
  ['Toque na figurinha de jogador de que mais gostar. Ela vai aparecer ao lado do seu nome em todo lugar.',
   'Prefere a sua foto? Toque em <b>SUA FOTO</b> e escolha uma imagem do celular.',
   'Escreva a sua <b>frase de luta</b> (até 70 letras). Com bom humor e gentileza!',
   'Toque em <b>SALVAR PERFIL</b>. Se quiser pular, o arcade sorteia uma figurinha para você.'],
  'A figurinha ajuda todo mundo a se reconhecer no telão do ranking, de longe. A frase de luta é o “grito de guerra”: ela só aparece no pódio, para quem chegar ao TOP 3.',
  'Dá para voltar ao perfil quando quiser pelo botão <b>PERFIL</b>, na barra de baixo. Lá também dá para trocar de grupo, se ele estiver errado.'),
 ('p4', 'A sua tela de jogador',
  [('07_inicio', [(1, 22, 38), (2, 83, 22), (3, 32, 50)], 'Aba JOGAR')],
  ['Aqui ficam os seus <b>pontos</b>, a sua <b>posição</b> no ranking e quantas <b>partidas</b> você já jogou.',
   'O botão <b>PERFIL</b> leva de volta à figurinha e à frase de luta.',
   '<b>DESAFIAR ALGUÉM</b> e <b>CONVIDAR PARA JOGAR</b> chamam colegas para uma partida (veja o passo 8).'],
  'A barra de baixo é o “controle” do app: <b>JOGAR</b> (sua tela), <b>RANKING</b>, <b>THREADS</b> (recados e desafios), <b>REGRAS</b> e <b>PERFIL</b>.', ''),
 ('p5', 'Escolha uma estação',
  [('08_estacao_card', [(1, 18, 28), (2, 78, 36), (3, 50, 60)], 'Cartão de uma estação')],
  ['Cada estação mostra o jogo e as etiquetas: <b>EQUIPE</b> ou <b>INDIVIDUAL</b>, quantas pessoas jogam por partida e quanto tempo dura cada rodada.',
   'Logo abaixo aparecem as próximas <b>partidas</b> (P6, P7…), com o horário previsto, as <b>vagas</b> que restam e quem já se inscreveu.',
   'Gostou? Toque em <b>ESCOLHER PARTIDA</b>.'],
  'Cada jogo tem regras diferentes e um número diferente de participantes: um é duelo de 2, outro é corrida de 10. Por isso as partidas têm vagas contadas: assim ninguém fica esperando à toa e as estações não lotam todas ao mesmo tempo.',
  'O horário previsto é calculado com o tempo real que as partidas daquela estação estão levando. Ele se ajusta sozinho ao longo da manhã.'),
 ('p6', 'Inscreva-se na partida (com quem quiser!)',
  [('09_escolher', [(1, 50, 43), (2, 50, 57), (3, 28, 77)], 'Escolhendo a partida'), ('10_apos_inscr', [], 'Inscrição feita')],
  ['Escolha o <b>número da partida</b> na lista. Ao lado aparecem o horário previsto e as vagas.',
   'Veja quem <b>já está inscrito</b> nela. Quer jogar com os amigos? Combinem e escolham <b>a mesma partida</b>.',
   'Toque em <b>INSCREVER</b>. Pronto: a mensagem “Inscrito na partida” confirma.'],
  'Você não precisa ficar parado na fila da estação. Inscrito, você pode continuar <b>cuidando da sua própria estação</b> (ou passeando pelo arcade) e o app avisa quando a sua vez estiver chegando. Cada pessoa pode estar em até <b>3 partidas ao mesmo tempo</b>.',
  'Só a <b>primeira</b> partida de cada jogo vale pontos. Dá para jogar de novo por diversão, mas sem pontos. Isso deixa vaga para quem ainda não jogou.'),
 ('p7', 'Receba os avisos no celular',
  [('12_suavez', [(1, 50, 64)], 'Aviso na tela'), ('12b_suavez_card', [(2, 50, 57)], 'Minhas partidas')],
  ['Quando a partida estiver perto, o celular mostra <b>PREPARE-SE!</b>. Na hora de jogar, mostra <b>É SUA VEZ!</b>, com som de fliperama e vibração. Toque em <b>ESTOU INDO!</b> e vá até a estação.',
   'Em <b>MINHAS PARTIDAS</b> ficam todas as suas inscrições, com horário e quem vai jogar com você. Desistiu? Toque em <b>SAIR</b> para liberar a vaga.'],
  'O aviso substitui a fila física: quem está inscrito é chamado na hora certa e a estação começa a partida sem atraso.',
  'Deixe a página do Game Station <b>aberta</b> no celular para receber os avisos. O botão <b>♪</b>, no alto, liga e desliga a música de fliperama.'),
 ('p8', 'Leia as regras de cada jogo no celular',
  [('13_regras', [(1, 50, 52)], 'Aba REGRAS'), ('14_regras_aberta', [(2, 50, 30)], 'Regras abertas')],
  ['Na aba <b>REGRAS</b>, toque em qualquer estação para abrir as regras dela.',
   'Você vê quantos jogam, quanto tempo dura, <b>quantos pontos vale</b> e <b>como se joga</b>.'],
  'Chegar à estação já sabendo jogar deixa a partida mais rápida e mais divertida para todo mundo. As mesmas regras estão neste livro.', ''),
 ('p9', 'Threads: provoque, desafie e sugira confrontos',
  [('15_threads', [(1, 88, 22), (2, 64, 35), (3, 73, 40), (4, 42, 46)], 'Aba THREADS'), ('16_desafio', [(5, 92, 43), (6, 92, 55), (7, 48, 70)], 'Lançando um desafio')],
  ['Escreva uma <b>provocação</b> (com bom humor!) e toque em ENVIAR.',
   '<b>@ MARCAR ALGUÉM</b> avisa um colega de que ele foi citado.',
   '<b>SUGERIR CONFRONTO</b>: escolha duas pessoas e um jogo, por exemplo “Fulano × Ciclano no War da Anatomia”.',
   '<b>DESAFIAR</b>: chame alguém para jogar contra você.',
   'No desafio, escolha <b>quem</b> você desafia…', '…em <b>qual jogo</b> e, se quiser, escreva uma provocação.',
   'Toque em <b>DESAFIAR!</b>. O desafio aparece no <b>telão</b> e no celular da pessoa, com um botão para ela escolher a partida.'],
  'As threads servem para animar o evento e misturar as turmas: chamar quem ainda não jogou, juntar amigos na mesma partida e criar rivalidades saudáveis. Também dá para reagir às frases com 🔥😂👏😱.',
  'A coordenação pode apagar qualquer mensagem. Respeito sempre: provocação é brincadeira, não ofensa.'),
 ('p10', 'Acompanhe o ranking',
  [('20_ranking', [(1, 50, 33), (2, 50, 72)], 'Pódio e desafios'), ('21_ranking2', [(3, 54, 17), (4, 55, 32)], 'TOP 10'), ('22_ranking3', [(5, 23, 39)], 'Pontos por grupo')],
  ['A faixa rosa mostra os <b>desafios</b> e confrontos do momento.',
   'O <b>pódio</b> mostra o TOP 3, com a figurinha e a frase de luta de cada um.',
   '<b>DISPAROU</b>: quem ganhou muitos pontos em pouco tempo.',
   '<b>RIXA</b>: dois jogadores colados no placar, brigando pela mesma posição.',
   '<b>PONTOS POR GRUPO</b>: a soma de todo mundo do grupo. Cada partida sua ajuda o seu grupo!'],
  'O ranking é o mesmo que fica projetado na TV do evento. Ele se atualiza sozinho a cada poucos segundos e as setinhas mostram quem subiu ou desceu.', ''),
 ('p11', 'Na estação: o representante também inscreve na hora',
  [('24_adicionar', [(1, 50, 42), (2, 46, 57), (3, 73, 57)], 'Adicionar alguém'), ('25_inscritos', [(4, 62, 34), (5, 83, 34)], 'Lista de inscritos')],
  ['O representante busca a pessoa pelo nome…', '…e toca em <b>+ FILA</b> para inscrevê-la na próxima vaga…', '…ou em <b>+ PARTIDA</b> para colocá-la direto na partida que vai começar.',
   'Na lista de <b>INSCRITOS</b>, o representante confere quem chegou e monta a partida.', 'O <b>×</b> tira da lista quem não apareceu, liberando a vaga.'],
  'Ninguém fica de fora: quem está sem celular, sem bateria ou não se deu bem com a tecnologia pode ir direto à estação e pedir ao representante ou à coordenação para inscrever. Só eles podem tirar outras pessoas de uma partida; cada jogador só pode sair das próprias.',
  'O representante entra com um <b>token de 4 números</b> entregue pela coordenação. Depois do jogo, é ele quem lança o resultado e os pontos aparecem na hora no ranking.'),
]

def html(rod):
    idx = ''.join(f'<a href="#{s[0]}"><i>{i + 1}</i>{s[1]}</a>' for i, s in enumerate(STEPS)) + '<a href="#faq"><i>?</i>Dúvidas comuns</a>'
    out = f'''<section class="pg" id="guia"><div class="gtop"><div><div class="k">GUIA PASSO A PASSO · COM IMAGENS DO CELULAR</div><h2>Como usar o Game Station 127</h2></div></div>
<p class="lead">O Game Station é o “fliperama digital” do nosso Seminário Integrador. É um site que abre no celular, sem instalar nada, e organiza os jogos das 9 estações: quem joga, quando joga e quantos pontos ganhou. Este guia mostra cada tela, do jeito que aparece no celular, e explica <b>por que</b> cada recurso existe.</p>
<div class="why4">
<div><b>CADA JOGO É DIFERENTE</b>Cada estação tem as próprias regras, o próprio tempo e um número diferente de jogadores: de duelos de 2 pessoas a corridas de 10. O app mostra tudo isso antes de você se inscrever.</div>
<div><b>SEM BAGUNÇA NAS FILAS</b>Em vez de filas paradas na frente das mesas, cada partida tem vagas contadas e um horário previsto. Você se inscreve com quem quiser jogar.</div>
<div><b>VOCÊ NÃO ABANDONA SUA ESTAÇÃO</b>Quem organiza um jogo continua cuidando dele. O celular avisa quando a sua vez estiver chegando em outra estação.</div>
<div><b>NINGUÉM FICA DE FORA</b>Sem celular? Sem problema: o representante de cada estação e a coordenação inscrevem você na hora, na própria estação.</div>
</div>
<h3>Os passos (toque para ir direto)</h3><div class="idx">{idx}</div>
{rod}</section>'''
    for i, (sid, tit, phs, itens, porque, dica) in enumerate(STEPS):
        w = {1: 56, 2: 52, 3: 46}[len(phs)]
        if len(phs) == 2 and len(itens) >= 5: w = 42
        ph = ''.join(phone(im, bd, False, c).replace('class="ph "', f'class="ph" style="width:{w}mm"') for im, bd, c in phs)
        lis = ''.join(f'<li><i>{k + 1}</i><span>{t}</span></li>' for k, t in enumerate(itens))
        out += f'''<section class="pg" id="{sid}"><div class="shd"><span class="n">PASSO {i + 1}<small> DE {len(STEPS)}</small></span><h3>{tit}</h3></div>
<div class="phones">{ph}</div>
<div class="scols"><div class="stx"><h4>O QUE FAZER</h4><ol>{lis}</ol></div><div><div class="porque"><b class="t">POR QUE ISSO EXISTE?</b>{porque}</div>{f'<div class="dica"><b class="t">DICA</b>{dica}</div>' if dica else ''}</div></div>
{rod}</section>'''
    out += f'''<section class="pg" id="faq"><div class="gtop"><div><div class="k">GUIA PASSO A PASSO</div><h2>Dúvidas comuns</h2></div></div><div class="faq">
<div><b>Preciso baixar algum aplicativo?</b>Não. É só abrir o link no navegador do celular. Se quiser, adicione à tela de início para achar mais rápido.</div>
<div><b>Não sei mexer muito no celular. E agora?</b>Vá até qualquer estação e peça ao representante: ele inscreve você em segundos, pelo nome. A coordenação também ajuda.</div>
<div><b>Posso jogar com os meus amigos?</b>Sim! Combinem e escolham o mesmo número de partida na mesma estação, ou mande um convite pela aba THREADS.</div>
<div><b>Me inscrevi e não vou poder ir. O que faço?</b>Em MINHAS PARTIDAS, toque em SAIR. A vaga fica livre para outra pessoa.</div>
<div><b>Joguei o mesmo jogo duas vezes. Ganho pontos de novo?</b>Não: só a primeira partida de cada jogo vale pontos. A segunda é por diversão.</div>
<div><b>Quantos pontos vale cada jogo?</b>Em geral, vitória 10, empate 5 e derrota (participação) 2. Está escrito nas regras de cada estação, neste livro e na aba REGRAS.</div>
<div><b>Meu nome não aparece na busca.</b>Confira a grafia (sem acento também funciona). Professores e visitantes podem se cadastrar na própria tela de entrada.</div>
<div><b>Troquei de celular. Perco meus pontos?</b>Não. Os pontos ficam guardados no seu nome. É só entrar de novo pelo nome no outro aparelho.</div>
</div>{rod}</section>'''
    return out
