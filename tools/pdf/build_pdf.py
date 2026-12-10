import json, re, html, asyncio, sys
sys.path.insert(0,'/home/claude/pdf'); import guia
F='/home/claude/og/node_modules/@fontsource'
D=json.load(open('/home/claude/pdf/regras.json'))
ICONS=json.load(open('/home/claude/tools/icons.json'))
LINK='https://codigom.online/GAME-STATION-127/'
PAL={'g':'#8CF53C','G':'#3f7a17','p':'#FF1F7A','P':'#a8104d','w':'#ffffff','k':'#000000'}

def ic(n,s):
    g=[r.rstrip('.') for r in ICONS[n]]
    while g and not g[0].strip('.'): g=g[1:]
    while g and not g[-1].strip('.'): g=g[:-1]
    H=len(g); W=max(len(r) for r in g); out=''
    for y,row in enumerate(g):
        x=0
        while x<len(row):
            c=row[x]
            if c not in PAL: x+=1; continue
            e=x
            while e<len(row) and row[e]==c: e+=1
            out+=f'<rect x="{x}" y="{y}" width="{e-x}" height="1" fill="{PAL[c]}"/>'; x=e
    return f'<svg class="ic" viewBox="0 0 {W} {H}" width="{s}" height="{round(s*H/W)}" shape-rendering="crispEdges">{out}</svg>'

def inline(t):
    t=html.escape(t)
    return re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', t)

TAB='''<table class="tb"><thead><tr><th>Nível escolhido</th><th>Se a desafiada ACERTAR</th><th>Se a desafiada ERRAR</th></tr></thead><tbody>
<tr><td><b>Fácil</b></td><td>Desafiada avança 2 · Desafiante recua 2</td><td>Desafiada recua 2 · Desafiante avança 2</td></tr>
<tr><td><b>Médio</b></td><td>Desafiada avança 3 · Desafiante recua 3</td><td>Desafiada recua 3 · Desafiante avança 3</td></tr>
<tr><td><b>Difícil</b></td><td>Desafiada avança 4 · Desafiante recua 4</td><td>Desafiada recua 4 · Desafiante avança 4</td></tr></tbody></table>'''

def regras(txt):
    if not txt.strip():
        return '<div class="vazio"><b>Regras apresentadas pelo grupo na própria estação.</b><br>Assim que o grupo cadastrar as regras na plataforma, elas também aparecem na aba REGRAS do app.</div>'
    out=[]; lista=None
    for ln in txt.split('\n'):
        s=ln.strip()
        if s=='[[TABELA_DESAFIO]]':
            if lista: out.append('</ul>'); lista=None
            out.append(TAB); continue
        if re.match(r'^[-*]\s+', s):
            if not lista: out.append('<ul>'); lista=True
            out.append('<li>'+inline(re.sub(r'^[-*]\s+','',s))+'</li>'); continue
        if lista: out.append('</ul>'); lista=None
        if not s: continue
        if s.startswith('## '): out.append('<h3>'+inline(s[3:])+'</h3>'); continue
        out.append('<p>'+inline(s)+'</p>')
    if lista: out.append('</ul>')
    return '\n'.join(out)

css=f'''
@font-face{{font-family:P2;src:url({F}/press-start-2p/files/press-start-2p-latin-400-normal.woff2)}}
@font-face{{font-family:SK;font-weight:700;src:url({F}/silkscreen/files/silkscreen-latin-700-normal.woff2)}}
@font-face{{font-family:MO;font-weight:500;src:url({F}/montserrat/files/montserrat-latin-500-normal.woff2)}}
@font-face{{font-family:MO;font-weight:600;src:url({F}/montserrat/files/montserrat-latin-600-normal.woff2)}}
@font-face{{font-family:MO;font-weight:800;src:url({F}/montserrat/files/montserrat-latin-800-normal.woff2)}}
@page{{size:A4;margin:12mm 0 14mm}}@page capa{{margin:0}}
*{{box-sizing:border-box}}
body{{margin:0;font:500 10.4pt/1.45 MO,sans-serif;color:#111;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
.pg{{width:210mm;min-height:271mm;padding:0 16mm 14mm;position:relative;page-break-after:always;break-after:page}}
.ic{{image-rendering:pixelated;vertical-align:middle}}
a{{color:inherit;text-decoration:none}}
/* capa */
.capa{{page:capa;background:#000;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:9mm;height:297mm;border:0}}
.capa::before{{content:'';position:absolute;inset:9mm;border:1.2mm solid #8CF53C}}
.cn{{position:absolute;width:16mm;height:16mm;border:0 solid #FF1F7A}}
.cn.a{{left:5mm;top:5mm;border-left-width:3mm;border-top-width:3mm}}.cn.b{{right:5mm;top:5mm;border-right-width:3mm;border-top-width:3mm}}
.cn.c{{left:5mm;bottom:5mm;border-left-width:3mm;border-bottom-width:3mm}}.cn.d{{right:5mm;bottom:5mm;border-right-width:3mm;border-bottom-width:3mm}}
.logo{{display:flex;align-items:center;gap:8mm}}
.lt{{display:grid;justify-items:center;gap:3mm}}
.bar{{display:block;width:100%;height:3.2mm}}.g{{background:#8CF53C}}.p{{background:#FF1F7A}}
.t{{font-family:P2;line-height:1;white-space:nowrap}}.t1{{font-size:44pt}}.t2{{font-size:33pt}}.t3{{font-size:27pt}}
.kick{{font:700 15pt SK;color:#8CF53C;letter-spacing:.05em}}
.titulo{{font:400 21pt/1.35 P2;color:#fff;text-shadow:1.2mm 1.2mm 0 #FF1F7A}}
.selos{{display:grid;gap:3.5mm;width:150mm}}
.selo{{border:.7mm solid #8CF53C;padding:3.5mm 5mm;font:800 12.5pt/1.35 MO;text-align:left;display:flex;gap:4mm;align-items:center}}
.selo.p{{border-color:#FF1F7A;background:transparent}}
.selo b{{color:#8CF53C}}.selo.p b{{color:#FF1F7A}}
.botao{{display:inline-block;background:#8CF53C;color:#000;font:400 13pt/1.3 P2;padding:6mm 9mm;box-shadow:2mm 2mm 0 #FF1F7A}}
.url{{font:600 10.5pt MO;color:#aaa}}
.data{{font:700 12pt SK;color:#fff}}
.icrow{{display:flex;gap:6mm}}
/* menu */
.hd{{display:flex;align-items:center;justify-content:space-between;border-bottom:1mm solid #000;padding-bottom:3mm;margin-bottom:5mm}}
.hd .mini{{font:400 9pt P2}}.hd .mini span{{color:#FF1F7A}}
.hd a{{font:700 9pt SK;color:#fff;background:#000;padding:2.5mm 3.5mm}}
h1{{font:400 20pt/1.2 P2;margin:0 0 2mm}}
.sub0{{color:#555;margin:0 0 5mm}}
.menu{{display:block}}.duo{{display:grid;grid-template-columns:1fr 1fr;gap:3mm}}.duo .mi{{grid-template-columns:12mm 1fr}}.duo .go{{display:none}}.menu .mi{{margin-bottom:1.8mm}}.tile{{background:#000;width:12mm;height:12mm;display:flex;align-items:center;justify-content:center}}
.mi{{display:grid;grid-template-columns:12mm 1fr auto;gap:5mm;align-items:center;border:.6mm solid #000;padding:1.5mm 4mm;background:#fff;box-shadow:1.4mm 1.4mm 0 #8CF53C}}
.mi .num{{font:700 9.5pt SK;color:#FF1F7A}}
.mi .nm{{font:800 13pt/1.2 MO}}
.mi .ds{{font:600 9pt/1.3 MO;color:#555}}
.mi .go{{font:700 10pt SK;background:#000;color:#8CF53C;padding:2.2mm 3mm}}
.mi.geral{{box-shadow:1.4mm 1.4mm 0 #FF1F7A;background:#000;color:#fff}}.mi.geral .ds{{color:#bbb}}.mi.geral .go{{background:#FF1F7A;color:#fff}}
/* seções */
.band{{background:#000;color:#fff;margin:0 -16mm 7mm;padding:8mm 16mm 7mm;display:flex;gap:7mm;align-items:center;border-bottom:2mm solid #8CF53C}}
.band .est{{font:700 11pt SK;color:#FF1F7A}}
.band h2{{font:400 19pt/1.25 P2;margin:2mm 0 1.5mm}}
.band .disc{{font:700 12pt SK;color:#8CF53C}}
.band .sb{{font:600 10pt MO;color:#ccc;margin-top:1mm}}
.chips{{display:flex;flex-wrap:wrap;gap:2.5mm;margin-bottom:5mm}}
.chip{{font:700 9pt SK;border:.5mm solid #000;padding:1.5mm 2.5mm}}
.chip.p{{border-color:#FF1F7A;color:#FF1F7A;background:none}}.chip.g{{background:#8CF53C;border-color:#8CF53C;color:#000}}
.pts{{border-left:2mm solid #FF1F7A;background:#fff0f6;padding:3.5mm 5mm;margin:0 0 6mm;font-weight:600}}
.pts b{{font:700 10pt SK;color:#FF1F7A;display:block;margin-bottom:1mm}}
h3{{font:700 13pt SK;margin:6mm 0 2mm;padding-bottom:1mm;border-bottom:.6mm solid #8CF53C;break-after:avoid}}
p{{margin:0 0 3mm}} ul{{margin:0 0 3mm;padding-left:6mm}} li{{margin:0 0 1.5mm}}
.tb{{width:100%;border-collapse:collapse;margin:2mm 0 4mm;font-size:9.8pt;break-inside:avoid}}
.tb th{{background:#000;color:#8CF53C;font:700 9pt SK;text-align:left;padding:2mm 3mm}}.tb td{{border-bottom:.3mm solid #ccc;padding:2mm 3mm}}
.vazio{{border:.6mm dashed #999;padding:6mm;text-align:center;color:#444}}
.rod{{position:absolute;left:16mm;right:16mm;bottom:0;display:flex;justify-content:space-between;font:700 8.5pt SK;color:#666;border-top:.3mm solid #ddd;padding-top:2.5mm}}
.rod a{{color:#000;text-decoration:underline}}
.caixa{{border:.6mm solid #000;padding:4mm 5mm;margin-bottom:4mm;break-inside:avoid}}
.caixa h3{{margin-top:0}}
'''

def rod(extra=''):
    return f'<div class="rod"><a href="#menu">◄ VOLTAR AO MENU</a><span>GAME STATION 127 · LIVRO DE REGRAS</span><a href="{LINK}">ABRIR A PLATAFORMA ►</a></div>'

def logo(s):
    return f'<div class="logo"><div class="lt"><i class="bar g"></i><span class="t t1">GAME</span><i class="bar p"></i><span class="t t2">STATION</span><span class="t t3">127</span><i class="bar g"></i></div>{ic("joystick",s)}</div>'

capa=f'''<section class="pg capa"><i class="cn a"></i><i class="cn b"></i><i class="cn c"></i><i class="cn d"></i>
{logo(150)}
<div class="kick">SEMINÁRIO INTEGRADOR · MEDICINA UPE</div>
<div class="titulo">LIVRO DE REGRAS<br>OFICIAL</div>
<div class="selos">
 <div class="selo">{ic('estrela',34)}<span><b>TODAS AS REGRAS</b> dos 9 jogos e do arcade num só lugar, com um <b>guia passo a passo ilustrado</b> com as telas do celular.</span></div>
 <a class="selo p" href="#menu">{ic('trofeu',34)}<span><b>MENU CLICÁVEL</b>: toque no nome de qualquer jogo no menu (página 2) para ir direto às regras dele. Em cada página há um botão para voltar ao menu.</span></a>
</div>
<a class="botao" href="{LINK}">▶ ACESSAR A PLATAFORMA DE JOGOS</a>
<div class="url">{LINK.replace('https://','')}</div>
<div class="data">SEXTA, 11/12 · 09:00 → 12:00</div>
<div class="icrow">{''.join(ic(x['ic'],30) for x in D)}</div>
</section>'''

itens=f'<div class="duo"><a class="mi geral" href="#guia"><span class="tile">{ic("estrela",30)}</span><span><div class="nm">Guia passo a passo com imagens</div><div class="ds">Como entrar, se inscrever, receber avisos, desafiar e ver o ranking</div></span><span class="go">VER ►</span></a><a class="mi geral" href="#geral"><span class="tile">{ic("joystick",30)}</span><span><div class="nm">Regras gerais do arcade</div><div class="ds">Resumo: inscrições, tickets, ranking, desafios e conduta</div></span><span class="go">VER ►</span></a></div>'
for x in D:
    itens+=f'<a class="mi" href="#e{x["n"]}"><span class="tile">{ic(x["ic"],30)}</span><span><div class="num">ESTAÇÃO {x["n"]} · {html.escape(x["d"].upper())}</div><div class="nm">{html.escape(x["j"])}</div><div class="ds">{html.escape(x.get("sub") or x["g"])}</div></span><span class="go">VER ►</span></a>'
menu=f'''<section class="pg" id="menu"><div class="hd"><span class="mini">GAME STATION <span>127</span></span><a href="{LINK}">ABRIR A PLATAFORMA ►</a></div>
<h1>MENU</h1><p class="sub0">Toque em um item para ir direto às regras. As regras de cada estação também estão na aba <b>REGRAS</b> da plataforma.</p>
<div class="menu">{itens}</div>{rod()}</section>'''

geral=f'''<section class="pg" id="geral"><div class="band">{ic('joystick',70)}<div><div class="est">REGRAS GERAIS</div><h2>Como funciona o Game Station 127</h2><div class="disc">SEXTA, 11/12 · 09:00 → 12:00</div></div></div>
<div class="caixa"><h3>1. Entre na plataforma</h3><p>Abra <a href="{LINK}"><b>{LINK.replace('https://','')}</b></a> no celular, digite seu nome e confirme. No primeiro acesso, escolha sua figurinha (ou envie uma foto) e escreva sua <b>frase de luta</b> — ela aparece no pódio do telão se você chegar ao TOP 3.</p></div>
<div class="caixa"><h3>2. Inscreva-se nas partidas</h3><ul>
<li>Cada estação tem partidas numeradas. Escolha a partida pelo número: a plataforma mostra o horário previsto e as vagas livres.</li>
<li>Você pode estar inscrito(a) em até <b>3 partidas ao mesmo tempo</b>. Para sair de uma, toque no <b>×</b> ao lado do seu nome.</li>
<li>Deixe a plataforma aberta: quando sua partida estiver chegando, aparece o aviso <b>“PREPARE-SE!”</b> e, na hora, <b>“É SUA VEZ!”</b>, com som de fliperama.</li>
<li>O horário previsto se ajusta sozinho pela média real de duração das partidas de cada estação.</li></ul></div>
<div class="caixa"><h3>3. Tickets e pontuação</h3><ul>
<li>Cada jogo vale tickets (pontos), lançados pelo representante da estação ao final da partida.</li>
<li>Padrão: <b>vitória 10</b> · <b>empate 5</b> · <b>derrota/participação 2</b> (na Galeria Anatômica, derrota vale 3). Em jogos cooperativos de uma equipe só: ganhou, empatou ou perdeu.</li>
<li>Em jogos de equipe, os pontos da equipe vão para <b>cada integrante</b>.</li>
<li><b>Só a primeira partida de cada pessoa em cada jogo vale pontos.</b> Dá para jogar de novo, mas sem tickets.</li>
<li>Seus pontos também somam para o seu grupo. Vence quem tiver mais tickets ao final.</li></ul></div>
<div class="caixa"><h3>4. Ranking, threads e desafios</h3><ul>
<li>O telão mostra TOP 3, TOP 10, pontos por grupo e as próximas rodadas com vagas abertas.</li>
<li>Na aba <b>THREADS</b> você pode provocar (com bom humor!), marcar colegas, sugerir confrontos, convidar pelo WhatsApp e desafiar alguém — o desafio aparece no telão.</li>
<li>A coordenação pode apagar qualquer mensagem. Respeito sempre.</li></ul></div>
<div class="caixa"><h3>5. Representantes e coordenação</h3><ul>
<li>Só representantes (com token de 4 números) e a coordenação iniciam, finalizam e computam partidas, e podem tirar outras pessoas das filas.</li>
<li>Em caso de dúvida sobre um resultado, vale a decisão do mediador/representante da estação e, em última instância, da coordenação.</li></ul></div>
{rod()}</section>'''

secs=''
for x in D:
    modo='EQUIPE' if x['m']=='equipe' else 'INDIVIDUAL'
    secs+=f'''<section class="pg" id="e{x["n"]}"><div class="band">{ic(x["ic"],70)}<div><div class="est">ESTAÇÃO {x["n"]} · {html.escape(x["g"].upper())}</div><h2>{html.escape(x["j"])}</h2><div class="disc">{html.escape(x["d"].upper())}</div>{f'<div class="sb">{html.escape(x["sub"])}</div>' if x.get("sub") else ''}</div></div>
<div class="chips"><span class="chip g">{modo}</span><span class="chip">{x["c"]} JOGADORES POR PARTIDA</span><span class="chip p">~{x["t"]} MIN POR RODADA</span></div>
<div class="pts"><b>TICKETS NO ARCADE</b>{html.escape(x["pts"])} — só a primeira vez em cada jogo vale pontos.</div>
{regras(x["r"])}
{rod()}</section>'''

css+=guia.CSS
doc=f'<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Game Station 127 — Livro de Regras</title><style>{css}</style></head><body>{capa}{menu}{guia.html(rod())}{geral}{secs}</body></html>'
open('/home/claude/pdf/regras.html','w').write(doc)

from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page()
        await pg.goto('file:///home/claude/pdf/regras.html'); await pg.wait_for_timeout(800)
        await pg.pdf(path='/home/claude/pdf/Game Station 127 - Livro de Regras.pdf', format='A4', print_background=True, prefer_css_page_size=True)
        await b.close()
asyncio.run(main())
print('ok')
