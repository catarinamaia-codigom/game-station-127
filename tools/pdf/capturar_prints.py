import asyncio, json, sys
from playwright.async_api import async_playwright
R=json.load(open('/home/claude/pdf/regras.json'))
OUT='/home/claude/guia/shots/'
F='/home/claude/og/node_modules/@fontsource'
FONTS=f"@font-face{{font-family:'Press Start 2P';src:url(file://{F}/press-start-2p/files/press-start-2p-latin-400-normal.woff2)}}"
for w in (400,700): FONTS+=f"@font-face{{font-family:'Silkscreen';font-weight:{w};src:url(file://{F}/silkscreen/files/silkscreen-latin-{w}-normal.woff2)}}"
for w in (500,600,700,800,900): FONTS+=f"@font-face{{font-family:'Montserrat';font-weight:{w};src:url(file://{F}/montserrat/files/montserrat-latin-{w}-normal.woff2)}}"
FONTS+="#demo{display:none!important}"
async def prep(pg):
    await pg.add_style_tag(content=FONTS); await pg.evaluate("document.fonts.ready"); await pg.wait_for_timeout(400)
    await pg.evaluate("typeof render==='function'&&render()")
async def shot(pg,n):
    await pg.wait_for_timeout(250); await pg.screenshot(path=OUT+n+'.png')
PATCH='''(R)=>{DemoRepo.all('Pessoas');DemoRepo.salvar();const d=JSON.parse(localStorage.getItem('gs127_demo_v3'));
 d.t.Estacoes.forEach(e=>{const x=R[e.numero-1];e.disciplina=x.d;e.grupoId='g'+x.n;e.icone=x.ic;e.nomeJogo=x.j;e.modo=x.m;e.capacidade=x.c;e.tempoMedio=x.t;e.regras=x.r.replace(/\\[\\[TABELA_DESAFIO\\]\\]/,'');e.sistema='vitoria';e.params=GSCore.paramsDe({params:{vitoria:10,derrota:x.n==3?3:2,empate:5}});});
 localStorage.setItem('gs127_demo_v3',JSON.stringify(d));}'''
async def fecharModais(pg):
    for _ in range(6):
        if await pg.locator('#modal:not([hidden])').count():
            await pg.locator('#modal .mbox .btn, #modal .mbox [data-a="fecharModal"]').first.click(); await pg.wait_for_timeout(250)
async def ir(pg,v):
    await pg.evaluate(f"(()=>{{const b=document.createElement('button');b.dataset.a='ir';b.dataset.v='{v}';document.querySelector('#app,main,body').appendChild(b);b.click();b.remove()}})()"); await pg.wait_for_timeout(700); await pg.evaluate("scrollTo(0,0)")
async def como(pg,pid,view='inicio'):
    await pg.evaluate(f"localStorage.setItem('gs127_jogador',JSON.stringify('{pid}'));localStorage.setItem('gs127_view',JSON.stringify('{view}'))")
    await pg.reload(); await pg.wait_for_timeout(1000); await prep(pg); await pg.wait_for_timeout(500)
async def rolar(pg,sel,off=90):
    await pg.evaluate(f"(()=>{{const el=document.querySelector({sel!r});scrollTo(0,el.getBoundingClientRect().top+scrollY-{off})}})()"); await pg.wait_for_timeout(300)
async def passo(pg,nome,coro):
    try: await coro
    except Exception as e: print('FALHOU',nome,str(e)[:300])
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
        await ctx.route('**/fonts.googleapis.com/**',lambda r:r.abort()); await ctx.route('**/fonts.gstatic.com/**',lambda r:r.abort())
        pg=await ctx.new_page(); pg.set_default_timeout(5000); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/gs127/dist/index.html'); await pg.wait_for_timeout(1000)
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(1000)
        await pg.evaluate(PATCH,R); await pg.evaluate("localStorage.setItem('gs127_musica','false')")
        # posts de outras pessoas para o mural
        await como(pg,'p2','alunos'); await fecharModais(pg)
        await pg.fill('#provoc','Quem chegar no HistoRACE depois de mim paga o café!'); await pg.click('[data-a="provocar"]'); await pg.wait_for_timeout(800); await shot(pg,'00_dbg')
        await como(pg,'p6','alunos'); await fecharModais(pg)
        async def conf1():
            await pg.click('[data-a="confronto"]'); await pg.fill('#pkb1','luca'); await pg.wait_for_timeout(200); await pg.click('[data-a="pick"][data-n="1"]')
            await pg.fill('#pkb2','juan'); await pg.wait_for_timeout(200); await pg.click('[data-a="pick"][data-n="2"]'); await pg.select_option('#cfEst','e7'); await pg.fill('#cfMsg','Duelo do século no War!')
            await pg.click('[data-a="enviarConfronto"]'); await pg.wait_for_timeout(800)
        await passo(pg,'conf1',conf1())
        await pg.evaluate("localStorage.removeItem('gs127_jogador');localStorage.setItem('gs127_view',JSON.stringify('login'))"); await pg.reload(); await pg.wait_for_timeout(1000); await prep(pg); await fecharModais(pg)
        await shot(pg,'01_login')
        nome=await pg.evaluate("DemoRepo.all('Pessoas').find(x=>x.id==='p50').nome"); print('nome',nome)
        await pg.fill('#busca',nome.split()[0][:4].lower()); await pg.wait_for_timeout(500); await shot(pg,'02_busca')
        await pg.click('#sug [data-a="escolherJog"][data-id="p50"]'); await pg.wait_for_timeout(500); await shot(pg,'03_confirma')
        await pg.click('[data-a="souEu"]'); await pg.wait_for_timeout(1000); await prep(pg); await shot(pg,'04_perfil_topo')
        await pg.click('[data-a="fig"][data-v="f:robo"]'); await pg.wait_for_timeout(300)
        await rolar(pg,'.figs',150); await shot(pg,'05_figurinhas')
        await pg.fill('#frase','Hoje o ranking é meu!'); await rolar(pg,'#frase',260); await shot(pg,'06_frase')
        await pg.click('[data-a="salvarPerfil"]'); await pg.wait_for_timeout(1500); await fecharModais(pg); await pg.wait_for_timeout(3500)
        await pg.evaluate("scrollTo(0,0)"); await shot(pg,'07_inicio')
        await rolar(pg,'.est.cx',120); await shot(pg,'08_estacao_card')
        await pg.locator('[data-a="entrarFila"][data-id="e1"]').click(); await pg.wait_for_timeout(600); await shot(pg,'09_escolher')
        await pg.click('[data-a="confFila"]'); await pg.wait_for_timeout(1200); await shot(pg,'10_apos_inscr'); await fecharModais(pg); await pg.wait_for_timeout(3500)
        await pg.evaluate("scrollTo(0,0)"); await shot(pg,'11_minhas')
        fid=await pg.evaluate("DemoRepo.all('Fila').find(f=>f.pessoaId==='p50').id")
        await pg.evaluate(f"DemoRepo.update('Fila','{fid}',{{status:'jogando'}});DemoRepo.salvar()"); await pg.reload(); await pg.wait_for_timeout(1500); await prep(pg); await shot(pg,'12_suavez')
        await fecharModais(pg); await pg.evaluate("scrollTo(0,0)"); await shot(pg,'12b_suavez_card'); await pg.evaluate(f"DemoRepo.update('Fila','{fid}',{{status:'aguardando'}});DemoRepo.salvar()"); await pg.reload(); await pg.wait_for_timeout(1200); await prep(pg); await fecharModais(pg)
        await ir(pg,'regras'); await shot(pg,'13_regras')
        async def rg():
            await pg.locator('details[data-k="rge9"] summary').click(); await pg.wait_for_timeout(400); await rolar(pg,'details[data-k="rge9"]',100); await shot(pg,'14_regras_aberta')
        await passo(pg,'regras',rg())
        await ir(pg,'alunos'); await shot(pg,'15_threads')
        async def dsf():
            await pg.click('[data-a="desafio"] >> nth=0'); await pg.wait_for_timeout(400); await pg.fill('#alvoBusca','luca'); await pg.wait_for_timeout(400)
            await pg.locator('#alvoSug button').first.click(); await pg.select_option('#dsfEst','e5'); await pg.fill('#dsfMsg','Duvido você me ganhar!'); await shot(pg,'16_desafio')
            await pg.click('[data-a="enviarDesafio"]'); await pg.wait_for_timeout(1200); await fecharModais(pg); await pg.wait_for_timeout(3500)
            await pg.evaluate("scrollTo(0,0)"); await shot(pg,'17_threads_post')
        await passo(pg,'desafio',dsf())
        async def conf2():
            await pg.click('[data-a="confronto"]'); await pg.wait_for_timeout(300); await pg.fill('#pkb1','kleb'); await pg.wait_for_timeout(200); await pg.click('[data-a="pick"][data-n="1"]')
            await pg.fill('#pkb2','gabriel'); await pg.wait_for_timeout(200); await pg.click('[data-a="pick"][data-n="2"]'); await pg.select_option('#cfEst','e9'); await pg.wait_for_timeout(300); await shot(pg,'18_confronto'); await pg.click('#modal [data-a="fecharModal"].btn')
        await passo(pg,'conf2',conf2())
        await fecharModais(pg); await pg.wait_for_timeout(4000)
        await passo(pg,'alist',rolar(pg,'#alist',140)); await shot(pg,'19_alunos')
        await ir(pg,'ranking'); await pg.wait_for_timeout(800); await shot(pg,'20_ranking')
        await pg.evaluate("scrollTo(0,700)"); await shot(pg,'21_ranking2')
        await pg.evaluate("scrollTo(0,1500)"); await shot(pg,'22_ranking3')
        async def rep():
            await ir(pg,'coord'); await pg.fill('input[name=senha]','arcade127'); await pg.fill('input[name=dispositivo]','Celular da estação 1'); await pg.click('form[data-f=coord] button'); await pg.wait_for_timeout(5000); await fecharModais(pg)
            await ir(pg,'estacao'); await pg.wait_for_timeout(800); await shot(pg,'23_estacao')
            await pg.fill('input[data-in=buscaFila]','ana'); await pg.wait_for_timeout(600); await rolar(pg,'input[data-in=buscaFila]',330); await shot(pg,'24_adicionar')
            await pg.evaluate("(()=>{const h=[...document.querySelectorAll('h2')].find(x=>x.textContent.trim()==='INSCRITOS');scrollTo(0,h.getBoundingClientRect().top+scrollY-80)})()"); await pg.wait_for_timeout(300); await shot(pg,'25_inscritos')
        await passo(pg,'rep',rep())
        print(errs); await b.close()
asyncio.run(main())
