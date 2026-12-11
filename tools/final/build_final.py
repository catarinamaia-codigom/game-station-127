"""Monta a página inicial (site final: ranking, vídeo, galeria e mural).
Uso: python3 tools/final/build_final.py"""
import json, os, re, subprocess, unicodedata
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(D)); M = os.path.join(ROOT, 'midia')
rk = json.load(open(os.path.join(D, 'ranking.json'), encoding='utf-8'))
CURTO = {'Beatriz Marques de Oliveira Moura': 'Bia', 'Guilherme Vasconcelos da Silveira': 'Guilherme', 'Sophia Bagetti Lima de Oliveira Souza': 'Sophia'}
def sem_acento(s): return ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c) != 'Mn')
ranking = []
for n, pts, av, fr, g in rk:
    ranking.append({'n': n, 'curto': CURTO.get(n, n.split()[0]), 'pts': pts, 'av': av.split(':')[-1] if av else '', 'fr': fr, 'g': g,
                    'rk': 1 + sum(1 for x in rk if x[1] > pts), 'busca': sem_acento(n)})
GR = [('g1', 'Grupo 1 · Histologia', 'tecido', 150, 7), ('g9', 'Grupo 9 · Genética', 'dna', 90, 7), ('g7', 'Grupo 7 · Anatomia', 'coracao', 87, 6),
      ('forasteiros', 'Forasteiros', 'alien', 76, 5), ('professores', 'Professores', 'capelo', 76, 4), ('g5', 'Grupo 5 · Citologia', 'celula', 72, 7),
      ('g2', 'Grupo 2 · Bioquímica', 'molecula', 64, 5), ('g6', 'Grupo 6 · Biofísica', 'atomo', 59, 8), ('g8', 'Grupo 8 · Fisiologia', 'pulmoes', 51, 4),
      ('g3', 'Grupo 3 · Anatomia', 'femur', 50, 6), ('g4', 'Grupo 4 · Bioquímica', 'mitocondria', 30, 3)]
grupos = [{'id': a, 'nome': b, 'icone': c, 'total': d, 'jog': e} for a, b, c, d, e in GR]
stats = [['jogadores', len(ranking)], ['pontos', sum(r['pts'] for r in ranking)], ['partidas', 33], ['estações', 9]]

# mídia: (arquivo, tipo, categoria, legenda, sub)
MID = [
 ('turma1', 'foto', 'turma', 'A Turma 127 zerou o game!', 'Foto oficial'),
 ('oficial', 'video', 'turma', 'Vídeo oficial do Game Station 127', 'Abertura, estações, pódio e plot twist'),
 ('premiacao1', 'video', 'podio', 'Premiação dos campeões', 'Pódio'),
 ('ranking_telao', 'video', 'podio', 'A revelação do ranking no telão', 'Pódio'),
 ('s01', 'foto', 'galera', 'Selfie com o painel do Game Station', 'Galera'),
 ('histo_laudo', 'video', 'estacoes', 'HistoRACE: corrida até o laudo', 'Estação 1 · Histologia'),
 ('j1_f1', 'foto', 'estacoes', 'HistoRACE: paramentação valendo ponto', 'Estação 1 · Histologia'),
 ('s02', 'foto', 'galera', 'A galera reunida no salão', 'Galera'),
 ('histo_timelapse', 'video', 'estacoes', 'HistoRACE em time-lapse (x8)', 'Estação 1 · Histologia'),
 ('j1_f2rot', 'foto', 'estacoes', 'Laudo pronto!', 'Estação 1 · Histologia'),
 ('s04', 'foto', 'estacoes', 'Equipe paramentada e vitoriosa', 'Estação 1 · Histologia'),
 ('j1_f3', 'foto', 'estacoes', 'O coração de massinha', 'Estação 1 · Histologia'),
 ('s09', 'foto', 'estacoes', 'De olho no microscópio', 'Estações'),
 ('s10', 'foto', 'estacoes', 'Até os professores entraram no jogo', 'Estações'),
 ('galeria', 'video', 'estacoes', 'Galeria Anatômica: hora da resposta', 'Estação 3 · Anatomia I'),
 ('j3_f1', 'foto', 'estacoes', 'Equipe da Galeria Anatômica', 'Estação 3 · Anatomia I'),
 ('j3_f2', 'foto', 'estacoes', 'Galeria Anatômica em ação', 'Estação 3 · Anatomia I'),
 ('s08', 'foto', 'galera', 'Joinha para a Galeria Anatômica', 'Galera'),
 ('j5_f1', 'foto', 'estacoes', 'O tabuleiro gigante do CitoQuest', 'Estação 5 · Citologia'),
 ('j7_f1', 'foto', 'estacoes', 'War da Anatomia', 'Estação 7 · Anatomia II'),
 ('coracao_cartas', 'video', 'estacoes', 'Fisiologia: rodada de cartas', 'Estação 8 · Fisiologia'),
 ('coracao_mesa', 'video', 'estacoes', 'Teste pra Coração', 'Estação 8 · Fisiologia'),
 ('j9_f1', 'foto', 'estacoes', 'Aqueles Genes: aperta o botão!', 'Estação 9 · Genética'),
 ('j9_f2', 'foto', 'estacoes', 'Aqueles Genes: cartas de habilidade', 'Estação 9 · Genética'),
 ('s03', 'foto', 'galera', 'Sorrisos de quem zerou', 'Galera'),
 ('histo_danca', 'video', 'galera', 'A dança da vitória', 'Momentos épicos'),
 ('manequim', 'video', 'galera', 'Abraço no paciente do Centro Cirúrgico', 'Momentos épicos'),
 ('f3_f1', 'foto', 'galera', 'Os professores apelões', 'Momentos épicos'),
 ('f3_f2', 'foto', 'galera', 'Patologia de passarela', 'Momentos épicos'),
 ('s05', 'foto', 'galera', 'Clima de arcade', 'Galera'),
 ('s06', 'foto', 'galera', 'Customização de última hora', 'Galera'),
 ('s07', 'foto', 'galera', 'Pose oficial com o 127', 'Galera'),
 ('premiacao2', 'video', 'podio', 'Mais premiação!', 'Pódio'),
 ('turma2', 'foto', 'turma', 'Turma 127: foto 2', 'Foto oficial'),
 ('tour_salao', 'video', 'turma', 'Tour pelo salão do Game Station', 'O salão inteiro, acelerado'),
]
def dur(f):
    s = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', os.path.join(M, f + '.mp4')], capture_output=True, text=True).stdout)
    return '%d:%02d' % (s // 60, s % 60)
midia = []
for f, t, c, cap, sub in MID:
    p = os.path.join(M, f + ('.jpg' if t == 'video' else '_t.jpg')); w, h = Image.open(p).size
    m = {'f': f, 'tipo': t, 'cat': c, 'cap': cap, 'sub': sub, 'w': w, 'h': h}
    if t == 'video': m['dur'] = dur(f)
    midia.append(m)

def trim(g):
    g = [r.rstrip('.') or '.' for r in g]
    while len(g) > 1 and set(g[0]) <= {'.'}: g = g[1:]
    while len(g) > 1 and set(g[-1]) <= {'.'}: g = g[:-1]
    return g
icons = {k: trim(v) for k, v in json.load(open(os.path.join(ROOT, 'tools/icons.json'))).items()}
avs = json.load(open(os.path.join(ROOT, 'tools/avatars.json')))
data = {'ranking': ranking, 'grupos': grupos, 'stats': stats, 'midia': midia, 'icons': icons, 'avatars': avs}
api = re.search(r"GS_API_URL \|\| ['\"](https:[^'\"]*)['\"]", open(os.path.join(ROOT, 'app.html'), encoding='utf-8').read()).group(1)
html = open(os.path.join(D, 'tpl.html'), encoding='utf-8').read()
html = html.replace('__DATA__', json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')).replace('__API__', api)
EB = next((c for c in [os.path.join(ROOT, 'node_modules/.bin/esbuild'), '/home/claude/og/node_modules/.bin/esbuild'] if os.path.exists(c)), None)
if EB:
    def tr(m):
        js = m.group(1)
        if js.strip().startswith('window.GS_API_URL'): return m.group(0)
        r = subprocess.run([EB, '--loader=js', '--target=safari11', '--log-level=error'], input=js.encode(), capture_output=True)
        if r.returncode: raise SystemExit(r.stderr.decode())
        return '<script>' + r.stdout.decode() + '</script>'
    html = re.sub(r'<script>([\s\S]*?)</script>', tr, html)
open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8').write(html)
print('ok', len(ranking), 'jogadores', len(midia), 'mídias', stats)
