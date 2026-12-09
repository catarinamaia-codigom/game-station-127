# Game Station 127

Placar ao vivo do arcade do Seminário Integrador (Medicina UPE, turma 127). Ele cuida de:

- login pelo nome;
- inscrição em partidas numeradas, com vagas;
- avisos de “é sua vez”;
- representantes com token iniciando, finalizando e computando partidas;
- ranking projetado em modo telão, com top 3, top 10, pontos por grupo e próximas rodadas;
- perfil do jogador, com figurinha ou foto e frase de luta.

## Como as peças se encaixam

```
Celulares / telão ──▶ página (GitHub Pages ou o próprio Apps Script)
                         │  POST {acao, dados, sessao}
                         ▼
                  Apps Script (apps-script/Codigo.gs)
                         │
                         ▼
          Planilha "Game Station 127 · Placar" (Google Drive)
```

A planilha guarda tudo, e o Apps Script é o único que escreve nela. Sem a URL do Apps Script, a página do GitHub Pages funciona em **modo demonstração**: os dados ficam só no aparelho, e a senha da coordenação é `arcade127`.

## Colocar no ar

1. **Planilha**: abra a planilha *Game Station 127 · Placar* no Drive. Ela já tem as abas, os 9 grupos, as 9 estações e os 76 alunos.
2. **Apps Script**: na planilha, vá em *Extensões → Apps Script*.
   - Cole `apps-script/Codigo.gs` no arquivo `Código.gs`.
   - Crie um arquivo HTML chamado `index` e cole `apps-script/index.html`.
3. Rode a função **`instalar`** uma vez e autorize. A senha inicial da coordenação é `arcade127`; troque em *Configurações → Evento*.
4. **Implantar**: *Implantar → Nova implantação → App da Web*, com *Executar como: Eu* e *Quem pode acessar: Qualquer pessoa*. Copie a URL que termina em `/exec`.
   - Essa URL sozinha já abre o app completo.
5. **GitHub Pages** (link mais bonito e fácil de virar QR Code):
   1. Rode `python3 build.py https://script.google.com/macros/s/.../exec`, ou edite a linha `window.GS_API_URL` no topo do `index.html`.
   2. Faça commit.
   3. Em *Settings → Pages*, escolha *Deploy from a branch → main → / (root)*.

   O site fica em `https://catarinamaia-codigom.github.io/game-station-127/`.

> Ao mudar o código do Apps Script, use *Implantar → Gerenciar implantações → Editar → Nova versão*. Assim a URL `/exec` continua a mesma.

## Estrutura

| Caminho | O que é |
|---|---|
| `src/core.js` | Regras do jogo: pontuação, ranking, filas/rodadas, tempos reais, tokens e perfil. Roda no servidor e no navegador. |
| `src/app.html` | Interface (HTML, CSS e JS) na identidade visual verde, rosa e preto |
| `src/server.gs` | Apps Script: API, planilha, cache e `instalar()` |
| `src/repo-demo.js` | Dados e armazenamento do modo demonstração |
| `tools/*.json` | Ícones e figurinhas em pixel art (originais) |
| `build.py` | Gera `index.html` e `apps-script/*` a partir de `src/` |

Edite sempre `src/` e depois rode `python3 build.py`.

## Regras principais

- **Perfis**: jogador (entra pelo nome), representante (token de uso único) e coordenação (senha).
- **Pontuação** por estação: vitória/derrota, colocação ou pontos internos (que viram colocação, vitória ou tickets diretos). Em jogos de equipe, os pontos da equipe vão para cada integrante e também somam no grupo da pessoa.
- **Horário previsto** de cada partida: até haver partidas suficientes, usa o tempo estimado da estação. Depois de 2 partidas (configurável), passa a usar a média real de *duração da partida + espera até a próxima*.
- **Telão**: na tela de ranking, em tela larga, tudo fica fixo e só a coluna “Próximas rodadas” rola, sozinha. O botão *Modo telão* esconde menus e entra em tela cheia.
- **Anti-trapaça**: só uma sessão ativa (token ou coordenação) grava pontos. Cada lançamento fica registrado na aba Pontos e pode ser anulado pela coordenação.
