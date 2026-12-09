"""Monta os arquivos finais a partir de src/.

Uso:  python3 build.py [URL_DO_APPS_SCRIPT]

Gera:
  index.html               -> página do GitHub Pages (usa a URL /exec do Apps Script; sem URL = modo demonstração)
  apps-script/index.html   -> cole no Apps Script como arquivo HTML "index"
  apps-script/Codigo.gs    -> cole no Apps Script como "Código.gs"
"""
import json, sys, os, re
D = os.path.dirname(os.path.abspath(__file__))
rd = lambda p: open(os.path.join(D, p), encoding='utf-8').read()
core, demo, app = rd('src/core.js'), rd('src/repo-demo.js'), rd('src/app.html')
def trim(g):
    g = [r.rstrip('.') or '.' for r in g]
    while len(g) > 1 and set(g[0]) <= {'.'}: g = g[1:]
    while len(g) > 1 and set(g[-1]) <= {'.'}: g = g[:-1]
    return g
icons = {k: trim(v) for k, v in json.loads(rd('tools/icons.json')).items()}
avs = json.loads(rd('tools/avatars.json'))
html = (app.replace('/*@@CORE@@*/', core).replace('/*@@DEMO@@*/', demo)
        .replace('/*@@ICONS@@*/', json.dumps(icons, separators=(',', ':')))
        .replace('/*@@AVATARS@@*/', json.dumps(avs, separators=(',', ':'))))
url = sys.argv[1] if len(sys.argv) > 1 else ''
if not url:
    m = re.search(r"GS_API_URL \|\| '([^']*)'", open(os.path.join(D, 'index.html'), encoding='utf-8').read()) if os.path.exists(os.path.join(D, 'index.html')) else None
    url = m.group(1) if m and m.group(1).startswith('https://') else ''
os.makedirs(os.path.join(D, 'apps-script'), exist_ok=True)
open(os.path.join(D, 'index.html'), 'w', encoding='utf-8').write(html.replace('/*@@API_URL@@*/', url))
open(os.path.join(D, 'apps-script/index.html'), 'w', encoding='utf-8').write(html.replace('/*@@API_URL@@*/', ''))
open(os.path.join(D, 'apps-script/Codigo.gs'), 'w', encoding='utf-8').write(core + '\n\n' + rd('src/server.gs'))
print('ok', 'API:', url or '(vazio: modo demonstração no GitHub Pages)')
