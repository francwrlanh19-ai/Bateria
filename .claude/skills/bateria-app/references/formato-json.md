# Formato dos JSON de conteúdo

## Sumário
1. areas.json e categorias.json
2. Grupo (arquivo em conteudo/grupos)
3. Exercício
4. Trilhas e símbolos
5. Manulação (mao)
6. Recursos especiais (exemplos)
7. Checklist antes de publicar
8. trilha.json
9. repertorio.json

## 1. areas.json e categorias.json

`conteudo/areas.json` lista as áreas do início, na ordem de um treino:
```json
{ "id": "levadas", "nome": "Levadas e viradas", "descricao": "Para tocar no culto", "cor": "--cym", "icone": "🥁" }
```
As áreas atuais são `leitura` e `levadas` (as duas com `"principal": true`: categorias numeradas como passos e uma vaga por categoria no treino de hoje), `alunos` e `outros`. Mude só se o usuário pedir.

`alunos` tem `"separada": true`: cada categoria dela é o caderno de um aluno (`gabriel`, por exemplo, com ids `gb-…`). Área separada não ganha vaga no treino de hoje e fica fora da trilha: o validador não cobra a trilha desses exercícios e recusa se algum deles entrar em `trilha.json`. Uma área não pode ser `principal` e `separada` ao mesmo tempo. O `icone` (um emoji) aparece no início, ao lado do nome da área e nos pads do treino de hoje.

`conteudo/categorias.json` lista as categorias em ordem de exibição; cada uma pertence a uma área:
```json
{ "id": "worship", "area": "levadas", "nome": "Worship", "descricao": "Viradas, levadas e 6/8", "cor": "--cym" }
```
- `area` é obrigatória (exceto em `rotina` e `meus`). O validador recusa categoria sem área ou com área desconhecida.
- `cor` usa as variáveis do app: `--sn` azul, `--hh` dourado, `--tom` verde, `--cym` roxo, `--bd` vermelho, `--ft` marrom, `--rd` turquesa, `--hp` cinza, `--brass` latão, `--muted`.
- `rotina` e `meus` têm `"especial": true`. Não remova essas duas.
- `ditado` (Ditado rítmico) também é especial, mas tem `area` (`leitura`): o início mostra como um passo da Leitura, e a tela é feita pelo app, sem grupos. Não fica no treino de hoje nem na trilha.
- `repertorio` (Repertório do culto) é especial do mesmo jeito, com `area` `levadas`: as músicas vêm de `conteudo/repertorio.json` e das que cada pessoa cria no celular.
- Para criar categoria nova, acrescente na posição desejada. O `id` não pode ter espaço.

## 2. Grupo

Arquivo `conteudo/grupos/<id>.json`, com o nome do arquivo igual ao `id`:
```json
{
  "id": "rock-beats-2",
  "categoria": "rock",
  "ordem": 10,
  "titulo": "Rock Beats 2",
  "descricao": "Texto curto que aparece acima dos exercícios.",
  "andamento": { "inicio": 70, "fim": 120, "passo": 5, "reps": 4 },
  "vozUnica": true,
  "exercicios": [ ... ]
}
```
- `ordem`: posição do grupo dentro da categoria (10, 20, 30…).
- `nivel`: dificuldade de 1 a 5, mostrada como "Nível 2 de 5". Referência: 1 figuras e levadas básicas; 2 técnica de base e levadas comuns; 3 semicolcheias no bumbo e na caixa, independência leve; 4 independência completa, quintinas e septinas; 5 avançado. Um exercício também pode ter o próprio `nivel`.
- `fonte` (opcional): crédito do material (livro, autor, curso). Use quando a origem for conhecida; não invente.
- `andamento` (opcional): faixa sugerida da progressão. Cada lista guarda a sua no aparelho do usuário.
- Opções de escrita e treino:
  - `vozUnica`: todas as hastes para cima, numa voz, como nas folhas em que chimbal, caixa e bumbo dividem a haste.
  - `maosPes`: mãos em cima (pratos, caixa, tons) e pés embaixo (bumbo, chimbal com o pé). Use em samba, ostinato e afrobeat.
  - Sem nenhuma das duas: pratos em cima e tambores embaixo.
  - `estilo: "curto"`: notas escritas curtas com pausas, como em algumas folhas de afrobeat.
  - `cabecas`: troca a cabeça de nota de um instrumento. Exemplo: `{"hh":"g/5/x3"}` desenha o X dentro de um círculo.
  - `virada: true`: liga a opção "Levada antes da virada", que toca levada nos compassos anteriores e prato no 1 depois.
  - `levadas`: lista de ids de levadas de 1 compasso (de qualquer lista), por exemplo `["rk-5", "rk-6"]`. A lista vira "levada + virada", como a leitura: a virada é o exercício e a pessoa escolhe a levada (ou Sem) nos botões em cima da partitura e na coluna da esquerda da tela cheia. O app monta 2 compassos: a levada escolhida, com prato no 1 (a não ser que a virada termine no prato), e a virada, com a levada ocupando as pausas até a primeira nota da virada. Com `levadas`, a opção antiga "Levada antes da virada" some. O validador confere se os ids existem e têm 1 compasso.
  - `panMao: true`: a mão direita soa à direita e a esquerda à esquerda. Use em técnica e figuras.
  - `modoAcento: true`: mostra a chave "Acento no grupo / no tempo". Os exercícios precisam ter `acentos`.

## 3. Exercício

```json
{"id":"rk-1","num":1,"nome":"Levada 1","compasso":[4,4],"sub":4,"trilhas":{"hh":"x.x.x.x.x.x.x.x.","sn":"....x.x.....x...","bd":"x.......x......."}}
```
- `id`: único em todo o app e **fixo para sempre**. Use um prefixo do grupo, como `rk-1`, `sg-3` ou `wv-2`.
- `num`: o que aparece no botão (número ou letra, por exemplo `"A"`). `nome`: o título.
- `compasso`: `[4,4]`, `[3,4]`, `[6,8]`…
- `sub`: casas por tempo. Use 2 para colcheias, 3 para tercinas, 4 para semicolcheias e 8 para fusas. Use 6 (em 4/4) para tercinas com uma nota no meio do tempo: o chimbal nas casas 0, 2 e 4 de cada tempo e o bumbo ou a caixa na casa 3, o "&" (exemplo: `tb-2` em `tercinas-bumbo.json`). A partitura escreve a tercina com a semicolcheia de tercina no meio, como nas folhas à mão. Em 6/8, é o número de casas por **colcheia**: 1 para colcheias, 2 para semicolcheias.
- `barras` (opcional): número de compassos (2, 3 ou 4). A partitura põe no máximo 2 compassos por linha: 3 compassos ficam 2 + 1, com a última pauta mais curta, e 4 ficam 2 + 2. Na tela de leitura, 2 compassos ficam um em cima do outro. Use quando a folha pede uma sequência, como "4x" em cima de um tempo (a figura repetida vira um compasso inteiro) ou várias linhas de manulação embaixo da mesma figura (um compasso para cada linha). Exemplo: `gabriel-pad.json`.
- Total de casas = `barras × compasso[0] × sub`. Cada trilha precisa ter exatamente esse tamanho.
- `subs`, no lugar de `sub`, serve para figura diferente em cada tempo: `"subs":[4,5,4,5]` com `"sub":1`. O total de casas é a soma. É usado para quintinas e septinas e mostra a régua em vez da grade.
- `mistura` (opcional): `"respiro"` ou `"continua"`. O app sorteia a figura de cada tempo (colcheia a fusa, até o nível que a pessoa escolhe de 1 a 7) e ignora as notas do JSON, que só guardam o lugar: use `"compasso":[4,4],"sub":1,"subs":[1,1,1,1],"mao":"DEDE","trilhas":{"sn":"XXXX"}`. Com `"respiro"`, um dos tempos 2 a 4 é semínima. Exemplo: `mx-1` e `mx-2` em `fig-mistura.json`.

## 4. Trilhas e símbolos

| código | peça | código | peça |
|---|---|---|---|
| `hh` | chimbal (mão) | `sn` | caixa |
| `ho` | chimbal aberto | `t1` | tom 1 |
| `hp` | chimbal com o pé | `t2` | tom 2 |
| `rd` | prato de condução | `ft` | surdo |
| `cr` | prato de ataque | `bd` | bumbo |
| `rb` | cúpula do ride (losango na linha da condução) | `hm` | chimbal meio aberto (ø em cima) |

Em cada casa: `.` pausa · `x` nota · `X` acento · `g` nota fantasma (parênteses) · `f` flam (nota de enfeite antes).

Marcas que o app põe sozinho na partitura:
- `o` em cima do chimbal aberto (`ho`), `ø` no meio aberto (`hm`) e `+` no chimbal fechado (`hh`) que vem logo depois de um aberto ou meio aberto. Se o pé (`hp`) fecha junto, o X do pé já mostra e o `+` não aparece.
- O nome do prato (Chimbal, Cond., Cúpula, Ataque) em cima da primeira nota de cada prato no exercício.
- Não escreva essas marcas no JSON: basta usar a trilha certa.

## 5. Manulação (mao)

- Pode ser uma string com uma letra por casa (`"DEDDEDEE..."`, com `.` onde não há letra) ou uma lista com um item por casa (`["", "D", "eD", ...]`).
- `D` é a direita e `E` a esquerda. Maiúscula indica nota principal ou acento; minúscula, nota normal ou fraca, como na folha original.
- Use `"eD"` para flam: esquerda de enfeite, direita principal.
- O validador exige uma nota de mão (pratos, caixa ou tons) em toda casa com letra. Letra sobre bumbo é erro.
- Confira a lógica: em grooves com mão direita no chimbal, todo D cai no chimbal e todo E na caixa.

## 6. Recursos especiais (exemplos reais)

- **Acentos com dois modos** (lista com `modoAcento`):
  `"acentos":{"grupo":[0,2,4,6,8,10,12,14],"tempo":[0,4,8,12]}`. As trilhas ficam só com `x`; o app põe os `X` conforme o modo escolhido.
- **6/8:**
  `{"compasso":[6,8],"sub":2,"trilhas":{"hh":"x.x.x.x.x.x.","sn":"......x.....","bd":"x..........."}}`
- **Dois compassos:**
  `{"compasso":[4,4],"sub":2,"barras":2,"trilhas":{"hh":"x.x.x.x.x.x.x.x.", ...}}`, com 16 casas.
- **Flam:**
  `"sn":"........f.....x."` com `"mao":[..., "eD", ...]` na mesma casa.
- **Figuras por tempo:**
  `{"compasso":[4,4],"sub":1,"subs":[5,1,5,1],"mao":"DEDEDEDEDEDE","trilhas":{"sn":"XxxxxXXxxxxX"}}`

## 7. Checklist antes de publicar

- O nome do arquivo é igual ao `id` do grupo, e a `categoria` existe e tem `area`.
- O grupo tem `nivel` e, se a origem for conhecida, `fonte`.
- Cada exercício novo está numa etapa de `trilha.json`.
- Cada trilha tem o tamanho certo; a soma das figuras de cada tempo bate.
- Os IDs são novos e nenhum ID antigo foi alterado.
- `node scripts/validar.mjs` passa e `conferir.py` não aponta problemas.
- A leitura foi conferida visualmente contra a imagem original.

## 8. trilha.json

A trilha de estudo põe os exercícios em etapas, na ordem em que vale estudá-los:
```json
{
  "nome": "Trilha de estudo",
  "descricao": "Texto que aparece no topo da tela da trilha.",
  "etapas": [
    { "id": "primeiros-passos", "nome": "Primeiros passos", "objetivo": "O que a pessoa aprende nesta etapa.",
      "itens": ["mc-1", "mc-2", "fg-1"] }
  ]
}
```
- `itens` são ids de exercício, e cada exercício entra uma vez só na trilha inteira.
- Exercício fora da trilha não quebra nada, mas o validador avisa e ele vai para o fim da fila do treino de hoje.
- A meta de cada exercício é o andamento final da lista dele (`andamento.fim`, ou o que a pessoa ajustou). Uma versão anterior da trilha tinha uma meta por exercício; essas metas ficaram no histórico do Git (commit 20cf114) e só devem voltar se o usuário pedir, depois de conferir os números.

## 9. repertorio.json

As músicas que a igreja toca, iguais para todos que usam o app (cada pessoa ainda pode criar as dela no celular):
```json
{"musicas":[
  {"id":"bondade-de-deus","nome":"Bondade de Deus","artista":"Isaías Saad","bpm":68,"levada":"wl-B","virada":"wv-3",
   "notas":"Intro só no chimbal; refrão na condução","link":"https://..."}
]}
```
- `id` (fixo, sem espaço) e `nome` são obrigatórios; o resto é opcional.
- `bpm`: inteiro de 30 a 300, no andamento da levada escolhida. Em 6/8 o app conta a colcheia: 60 na semínima pontuada = 180.
- `levada` e `virada`: ids de exercícios que existem. "Treinar" toca a levada 3 minutos e a virada 2, no `bpm` da música; a virada só entra se tiver o mesmo compasso da levada. Se a virada for de uma lista com `levadas` e a levada da música estiver nela, essa levada vai antes da virada.
- `notas`: a estrutura da música para o baterista (intro, verso, refrão, ponte, final), em texto curto.
- `link`: só `https://`, para página oficial ou que o usuário mandou. Nada de partitura, cifra ou letra de terceiros no repositório.
- O validador recusa id repetido, BPM fora da faixa, exercício que não existe, link sem https e campo desconhecido.


## 10. plano.json (Meu treino)

O treino de um Play só, no topo do início:
```json
{"nome":"Meu treino","treinos":[{"id":"A","nome":"Simples e duplos","blocos":[{"nome":"Ostinato","min":4,"ids":["ro1-1","ro2-1","ro3-1","ro4-1"]}]}]}
```
- Os treinos se revezam na ordem da lista. `ids` é a ordem de progressão do bloco: o app toca o primeiro que ainda não está firme (2 dias limpos na meta, pela resposta da pessoa no fim do treino).
- O bloco pode ter `meta` (BPM em que o exercício conta como firme; sem ela, o fim do andamento da lista) e `passo` (quanto sobe por treino limpo; sem ele, o passo da lista).
- `min` de 1 a 60. Os ids precisam existir (podem ser de qualquer área, inclusive Alunos, como o curso do Francerlan). O validador confere.
