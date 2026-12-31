// Confere todos os grupos de exercícios antes de publicar.
// Uso: node scripts/validar.mjs   (sai com erro se algo estiver errado)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const INSTRUMENTOS = ['cr', 'rd', 'rb', 'hh', 'ho', 'hm', 't1', 't2', 'sn', 'ft', 'bd', 'hp'];
const DE_MAO = ['cr', 'rd', 'rb', 'hh', 'ho', 'hm', 't1', 't2', 'sn', 'ft'];

export function validar() {
  const erros = [];
  const lerJson = (rel, padrao) => {
    try { return JSON.parse(fs.readFileSync(path.join(raiz, rel), 'utf8')); }
    catch (e) { erros.push(`${rel}: ${e.code === 'ENOENT' ? 'arquivo não encontrado' : 'JSON inválido (' + e.message + ')'}`); return padrao; }
  };

  // Áreas do início (Leitura e Levadas e viradas, as principais; Alunos, separada; Outros)
  const areas = lerJson('conteudo/areas.json', []);
  const idsArea = new Set();
  if (!Array.isArray(areas) || !areas.length) erros.push('areas.json: precisa ser uma lista com pelo menos uma área');
  else areas.forEach((a, i) => {
    const A = m => erros.push(`areas.json, área ${a.id || '#' + (i + 1)}: ${m}`);
    if (!a.id || /\s/.test(a.id)) A('"id" vazio ou com espaço');
    else if (idsArea.has(a.id)) A('id repetido');
    else idsArea.add(a.id);
    if (!a.nome) A('falta "nome"');
    if (a.principal && a.separada) A('não pode ser "principal" e "separada" ao mesmo tempo');
  });
  // Área separada (Alunos: o caderno de cada aluno) fica fora do treino de hoje e da trilha
  const areasSeparadas = new Set((Array.isArray(areas) ? areas : []).filter(a => a && a.separada).map(a => a.id));

  // Categorias: cada uma pertence a uma área; "rotina" e "meus" são especiais
  const categorias = lerJson('conteudo/categorias.json', []);
  const idsCategoria = new Set(), especiais = new Set(), catsSeparadas = new Set();
  (Array.isArray(categorias) ? categorias : []).forEach((c, i) => {
    const C = m => erros.push(`categorias.json, categoria ${c.id || '#' + (i + 1)}: ${m}`);
    if (!c.id || /\s/.test(c.id)) C('"id" vazio ou com espaço');
    else if (idsCategoria.has(c.id)) C('id repetido');
    else idsCategoria.add(c.id);
    if (!c.nome) C('falta "nome"');
    if (c.especial) { especiais.add(c.id); return; }
    if (!c.area) C(`falta "area" (use uma destas, de conteudo/areas.json: ${[...idsArea].join(', ')})`);
    else if (!idsArea.has(c.area)) C(`área desconhecida "${c.area}" (as áreas ficam em conteudo/areas.json: ${[...idsArea].join(', ')})`);
    else if (areasSeparadas.has(c.area)) catsSeparadas.add(c.id);
  });
  for (const id of ['rotina', 'meus']) if (!especiais.has(id)) erros.push(`categorias.json: a categoria especial "${id}" precisa existir, com "especial": true`);

  const nivelOk = n => Number.isInteger(n) && n >= 1 && n <= 5;
  const LIM = { inicio: [30, 300], fim: [30, 300], bpmFixo: [30, 300], passo: [1, 30], reps: [1, 64], minEx: [0, 30] };
  const dir = path.join(raiz, 'conteudo/grupos');
  const idsGrupo = new Set();
  const idsExercicio = new Set();
  const exPorId = new Map(), pedidosLevada = [], idsSeparados = new Set();

  for (const arquivo of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
    const E = m => erros.push(`${arquivo}: ${m}`);
    let g;
    try { g = JSON.parse(fs.readFileSync(path.join(dir, arquivo), 'utf8')); }
    catch (e) { E(`JSON inválido (${e.message})`); continue; }

    if (!g.id) E('falta "id"');
    else if (idsGrupo.has(g.id)) E(`id de grupo repetido: ${g.id}`);
    else idsGrupo.add(g.id);
    if (g.id && arquivo !== `${g.id}.json`) E(`o arquivo deveria se chamar ${g.id}.json`);
    if (!idsCategoria.has(g.categoria)) E(`categoria desconhecida: "${g.categoria}"`);
    else if (especiais.has(g.categoria) && g.categoria !== 'culto-musicas') E(`a categoria "${g.categoria}" é especial e não recebe grupos`);
    if (!g.titulo) E('falta "titulo"');
    if (g.nivel != null && !nivelOk(g.nivel)) E('"nivel" precisa ser um número inteiro de 1 a 5');
    if (g.fonte != null && (typeof g.fonte !== 'string' || !g.fonte.trim())) E('"fonte" precisa ser um texto');
    if (g.andamento != null) {
      if (typeof g.andamento !== 'object') E('"andamento" precisa ser um objeto');
      else {
        for (const [k, v] of Object.entries(g.andamento)) {
          if (!LIM[k]) E(`"andamento" tem um campo desconhecido: "${k}"`);
          else if (!(Number.isFinite(v) && v >= LIM[k][0] && v <= LIM[k][1])) E(`"andamento.${k}" precisa estar entre ${LIM[k][0]} e ${LIM[k][1]}`);
        }
        if (g.andamento.inicio != null && g.andamento.fim != null && g.andamento.inicio > g.andamento.fim) E('"andamento": o início é maior que o fim');
      }
    }
    // Viradas com levada: "levadas" é uma lista de ids de levadas (de qualquer lista) que o app põe antes da virada
    if (g.levadas != null) {
      if (!Array.isArray(g.levadas) || !g.levadas.length || g.levadas.some(x => typeof x !== 'string')) E('"levadas" precisa ser uma lista de ids de exercício, como ["rk-5", "rk-6"]');
      else pedidosLevada.push([arquivo, g.levadas]);
    }
    if (!Array.isArray(g.exercicios) || !g.exercicios.length) { E('não tem exercícios'); continue; }

    g.exercicios.forEach((ex, i) => {
      const P = `exercício ${ex.id || '#' + (i + 1)}`;
      if (!ex.id) E(`${P}: falta "id"`);
      else if (idsExercicio.has(ex.id)) E(`${P}: id repetido (os ids precisam ser únicos em todo o app)`);
      else { idsExercicio.add(ex.id); exPorId.set(ex.id, ex); if (catsSeparadas.has(g.categoria)) idsSeparados.add(ex.id); }
      if (!ex.nome) E(`${P}: falta "nome"`);
      if (ex.nivel != null && !nivelOk(ex.nivel)) E(`${P}: "nivel" precisa ser um número inteiro de 1 a 5`);

      const [num, den] = ex.compasso || [];
      if (!(num >= 1 && num <= 12 && [2, 4, 8].includes(den))) E(`${P}: compasso inválido ${JSON.stringify(ex.compasso)}`);
      let casas;
      if (ex.subs) {
        if (!Array.isArray(ex.subs) || ex.subs.some(q => !(Number.isInteger(q) && q >= 1 && q <= 12))) E(`${P}: "subs" inválido`);
        casas = (ex.subs || []).reduce((a, b) => a + b, 0);
      } else {
        if (!(Number.isInteger(ex.sub) && ex.sub >= 1 && ex.sub <= 12)) E(`${P}: "sub" inválido`);
        casas = (ex.barras || 1) * num * ex.sub;
      }

      // Trecho da música (segundos no MP3 do VS), para o botão "Ouvir na música"; o grupo precisa de "audio" (nome do arquivo)
      if (ex.parte != null) {
        const [a, n, v] = Array.isArray(ex.parte) ? ex.parte : [];
        if (!(a >= 1 && n >= 1 && v >= 0 && v < n) || (n - v) % (ex.barras || 1)) E(`${P}: "parte" precisa ser [compasso, quantos, antes da virada], com o resto múltiplo de "barras"`);
        if (!(g.bpmMusica > 0) || !Array.isArray(g.duracoes)) E(`${P}: tem "parte", mas o grupo não tem "bpmMusica" e "duracoes"`);
      }
      if (ex.trecho != null) {
        if (!Array.isArray(ex.trecho) || ex.trecho.length !== 2 || !(ex.trecho[0] >= 0 && ex.trecho[1] > ex.trecho[0])) E(`${P}: "trecho" precisa ser [início, fim] em segundos`);
        if (typeof g.audio !== 'string') E(`${P}: tem "trecho", mas o grupo não tem "audio"`);
      }

      const trilhas = ex.trilhas || {};
      if (!Object.keys(trilhas).length) E(`${P}: não tem trilhas`);
      for (const [k, v] of Object.entries(trilhas)) {
        if (!INSTRUMENTOS.includes(k)) E(`${P}: instrumento desconhecido "${k}"`);
        if (typeof v !== 'string' || v.length !== casas) E(`${P}: trilha "${k}" tem ${v && v.length} casas, deveria ter ${casas}`);
        else if (/[^.xXgf]/.test(v)) E(`${P}: trilha "${k}" tem caractere inválido (use . x X g f)`);
      }

      // sub 12 em 4/4: cada tempo, em cada voz, precisa ser semicolcheia (com ou sem ruff), tercina ou sextina
      if (ex.sub === 12 && den === 4 && !ex.subs) {
        const PES = ['bd', 'hp'], PRATOS = ['hh', 'ho', 'hm', 'rd', 'rb', 'cr'], voz = k => (g.vozUnica ? 0 : g.maosPes ? (PES.includes(k) ? 1 : 0) : (PRATOS.includes(k) ? 0 : 1));
        for (const v of [0, 1]) for (let b = 0; b < casas / 12; b++) {
          const on = [];
          for (let q = 0; q < 12; q++) if (Object.entries(trilhas).some(([k, tr]) => voz(k) === v && tr[b * 12 + q] && tr[b * 12 + q] !== '.')) on.push(q);
          const trio = q => { const k = q - q % 3; return on.includes(k) && on.includes(k + 1) && on.includes(k + 2); };
          if (!on.every(q => q % 3 === 0 || trio(q)) && !on.every(q => q % 4 === 0) && !on.every(q => q % 2 === 0)) E(`${P}: com "sub" 12, o tempo ${b % num + 1} do compasso ${Math.floor(b / num) + 1} mistura figuras que não cabem juntas (casas ${on.join(', ')})`);
        }
      }

      // Crescendo: o volume da caixa e dos tons sobe contínuo da casa "de" até a casa "ate" (a primeira casa é 0)
      if (ex.cresc != null) {
        if (ex.subs) E(`${P}: "cresc" não funciona com "subs"`);
        if (!Array.isArray(ex.cresc) || ex.cresc.some(z => !Array.isArray(z) || z.length !== 2 || !z.every(Number.isInteger) || !(z[0] >= 0 && z[1] > z[0] && z[1] < casas))) E(`${P}: "cresc" precisa ser uma lista de [de, até], em casas de 0 a ${casas - 1}`);
        else if (ex.cresc.some((z, i) => i && z[0] <= ex.cresc[i - 1][1])) E(`${P}: os trechos de "cresc" precisam estar em ordem, sem se sobrepor`);
        else ex.cresc.forEach(([a, b]) => { if (!['sn', 't1', 't2', 'ft'].some(k => /[^.]/.test((trilhas[k] || '').slice(a, b + 1)))) E(`${P}: não há caixa nem tom no trecho de "cresc" [${a}, ${b}]`); });
      }

      // Notas com balanço: "desloca" é uma lista de [casa, quanto], com quanto entre -0.5 e 0.5 de casa
      if (ex.desloca != null) {
        if (ex.subs) E(`${P}: "desloca" não funciona com "subs"`);
        if (!Array.isArray(ex.desloca) || ex.desloca.some(z => !Array.isArray(z) || z.length !== 2 || !Number.isInteger(z[0]) || z[0] < 0 || z[0] >= casas || !(Math.abs(z[1]) <= 0.5))) E(`${P}: "desloca" precisa ser uma lista de [casa, quanto], com casa de 0 a ${casas - 1} e quanto de -0.5 a 0.5`);
        else ex.desloca.forEach(([c]) => { if (!Object.values(trilhas).some(t => t[c] && t[c] !== '.')) E(`${P}: "desloca" aponta a casa ${c}, que não tem nota`); });
      }

      // Sistema com leitura: o app gera uma linha de leitura e põe na peça indicada
      if (ex.leitura != null) {
        if (!INSTRUMENTOS.includes(ex.leitura)) E(`${P}: "leitura" precisa ser uma peça (${INSTRUMENTOS.join(', ')})`);
        else if (trilhas[ex.leitura] && /[^.]/.test(trilhas[ex.leitura])) E(`${P}: a peça da leitura ("${ex.leitura}") precisa estar livre no sistema`);
        if (ex.subs || den !== 4 || ![2, 4].includes(ex.sub)) E(`${P}: a leitura só funciona com compasso de semínima e "sub" 2 ou 4`);
        if ((ex.barras || 1) !== 1) E(`${P}: o sistema com leitura precisa ter 1 compasso (o app repete o sistema embaixo da leitura)`);
      }

      // Mistura de figuras: o app sorteia a figura de cada tempo (as notas no JSON são só um lugar guardado)
      if (ex.mistura != null) {
        if (!['respiro', 'continua'].includes(ex.mistura)) E(`${P}: "mistura" precisa ser "respiro" ou "continua"`);
        if (num !== 4 || den !== 4 || !Array.isArray(ex.subs) || ex.subs.length !== 4) E(`${P}: a mistura precisa de compasso 4/4 com "subs" de 4 tempos`);
        if (ex.leitura != null) E(`${P}: a mistura não usa "leitura"`);
      }

      if (ex.mao) {
        const maos = Array.isArray(ex.mao) ? ex.mao : [...ex.mao];
        if (maos.length !== casas) E(`${P}: "mao" tem ${maos.length} casas, deveria ter ${casas}`);
        maos.forEach((t, p) => {
          if (!t || t === '.') return;
          if (!/^[DEde]+$/.test(t)) E(`${P}: mão inválida "${t}" na casa ${p + 1}`);
          else if (!DE_MAO.some(k => trilhas[k] && trilhas[k][p] && trilhas[k][p] !== '.'))
            E(`${P}: "${t}" na casa ${p + 1}, mas não há nota de mão ali`);
        });
      }
    });
  }
  for (const [arquivo, ids] of pedidosLevada) for (const id of ids) {
    const lv = exPorId.get(id);
    if (!lv) erros.push(`${arquivo}: "levadas" cita o exercício "${id}", que não existe`);
    else if ((lv.barras || 1) !== 1 || lv.subs) erros.push(`${arquivo}: a levada "${id}" precisa ter 1 compasso, sem "subs"`);
  }
  // Repertório do culto (opcional): as músicas da igreja, com andamento, levada e virada do app
  if (fs.existsSync(path.join(raiz, 'conteudo/repertorio.json'))) {
    const rep = lerJson('conteudo/repertorio.json', null);
    const R = m => erros.push(`repertorio.json: ${m}`);
    if (!rep || !Array.isArray(rep.musicas)) R('precisa de "musicas", uma lista (pode ficar vazia)');
    else {
      const idsMus = new Set();
      rep.musicas.forEach((m, i) => {
        const P = `música ${(m && m.id) || '#' + (i + 1)}`;
        if (!m || typeof m !== 'object') { R(`${P}: precisa ser um objeto`); return; }
        if (!m.id || /\s/.test(m.id)) R(`${P}: "id" vazio ou com espaço`);
        else if (idsMus.has(m.id)) R(`${P}: id repetido`);
        else idsMus.add(m.id);
        if (!m.nome || typeof m.nome !== 'string') R(`${P}: falta "nome"`);
        if (m.bpm != null && !(Number.isInteger(m.bpm) && m.bpm >= 30 && m.bpm <= 300)) R(`${P}: "bpm" precisa ser um número inteiro de 30 a 300`);
        for (const k of ['levada', 'virada']) if (m[k] != null && !idsExercicio.has(m[k])) R(`${P}: "${k}" cita o exercício "${m[k]}", que não existe`);
        if (m.link != null && !/^https:\/\/\S+$/.test(m.link)) R(`${P}: "link" precisa começar com https://`);
        const conhecidos = ['id', 'nome', 'artista', 'bpm', 'levada', 'virada', 'notas', 'link'];
        for (const k of Object.keys(m)) if (!conhecidos.includes(k)) R(`${P}: campo desconhecido "${k}"`);
      });
    }
  }

  // Meu treino (opcional): treinos A, B, C… com blocos de minutos; cada bloco tem a lista de exercícios em ordem de progressão
  if (fs.existsSync(path.join(raiz, 'conteudo/plano.json'))) {
    const pl = lerJson('conteudo/plano.json', null);
    const PL = m => erros.push(`plano.json: ${m}`);
    if (!pl || !Array.isArray(pl.treinos) || !pl.treinos.length) PL('precisa de "treinos" com pelo menos um treino');
    else {
      const idsT = new Set(), diasT = new Map();
      pl.treinos.forEach((t, i) => {
        const P = `treino ${(t && t.id) || '#' + (i + 1)}`;
        if (!t || !t.id || /\s/.test(t.id)) { PL(`${P}: "id" vazio ou com espaço`); return; }
        if (idsT.has(t.id)) PL(`${P}: id repetido`); idsT.add(t.id);
        if (!t.nome) PL(`${P}: falta "nome"`);
        if (t.dias != null) {
          if (!Array.isArray(t.dias) || !t.dias.length || t.dias.some(d => !Number.isInteger(d) || d < 0 || d > 6)) PL(`${P}: "dias" precisa ser uma lista de 0 (domingo) a 6 (sábado)`);
          else for (const d of t.dias) { if (diasT.has(d)) PL(`${P}: o dia ${d} já é do treino ${diasT.get(d)}`); diasT.set(d, t.id); }
        }
        if (!Array.isArray(t.blocos) || !t.blocos.length) { PL(`${P}: precisa de "blocos"`); return; }
        t.blocos.forEach((b, j) => {
          const Q = `${P}, bloco ${j + 1}`;
          if (!(Number.isInteger(b.min) && b.min >= 1 && b.min <= 60)) PL(`${Q}: "min" precisa ser inteiro de 1 a 60`);
          if (b.meta != null && !(Number.isInteger(b.meta) && b.meta >= 30 && b.meta <= 300)) PL(`${Q}: "meta" precisa ser inteiro de 30 a 300`);
          if (b.passo != null && !(Number.isInteger(b.passo) && b.passo >= 1 && b.passo <= 30)) PL(`${Q}: "passo" precisa ser inteiro de 1 a 30`);
          if (!Array.isArray(b.ids) || !b.ids.length) PL(`${Q}: precisa de "ids"`);
          else for (const id of b.ids) {
            if (!idsExercicio.has(id)) PL(`${Q}: o exercício "${id}" não existe`);
          }
        });
      });
    }
  }

  // Trilha de estudo: etapas com os exercícios na ordem de estudo (cada exercício entra uma vez só)
  const avisos = [];
  let nEtapas = 0;
  if (fs.existsSync(path.join(raiz, 'conteudo/trilha.json'))) {
    const trilha = lerJson('conteudo/trilha.json', null);
    const T = m => erros.push(`trilha.json: ${m}`);
    if (!trilha || !Array.isArray(trilha.etapas) || !trilha.etapas.length) T('precisa de "etapas" com pelo menos uma etapa');
    else {
      const idsEtapa = new Set(), naTrilha = new Set();
      trilha.etapas.forEach((e, i) => {
        const P = `etapa ${e.id || '#' + (i + 1)}`;
        if (!e.id || /\s/.test(e.id)) T(`${P}: "id" vazio ou com espaço`);
        else if (idsEtapa.has(e.id)) T(`${P}: id repetido`);
        else idsEtapa.add(e.id);
        if (!e.nome) T(`${P}: falta "nome"`);
        if (!Array.isArray(e.itens) || !e.itens.length) { T(`${P}: não tem itens`); return; }
        e.itens.forEach((id, j) => {
          const Q = `${P}, item ${j + 1}`;
          if (typeof id !== 'string' || !idsExercicio.has(id)) T(`${Q}: exercício desconhecido ${JSON.stringify(id)} (use o id do exercício, como "mc-1")`);
          else if (naTrilha.has(id)) T(`${Q}: "${id}" já está na trilha; cada exercício entra uma vez só`);
          else if (idsSeparados.has(id)) T(`${Q}: "${id}" é de uma área separada (como Alunos), que fica fora da trilha`);
          else naTrilha.add(id);
        });
      });
      nEtapas = idsEtapa.size;
      const fora = [...idsExercicio].filter(id => !naTrilha.has(id) && !idsSeparados.has(id));
      if (fora.length) avisos.push(`${fora.length} exercício(s) fora da trilha; decida em que etapa de conteudo/trilha.json eles entram: ${fora.join(', ')}`);
    }
  }
  return { erros, avisos, areas: idsArea.size, etapas: nEtapas, grupos: idsGrupo.size, exercicios: idsExercicio.size };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = validar();
  if (r.erros.length) {
    console.error(`Encontrei ${r.erros.length} problema(s):\n- ` + r.erros.join('\n- '));
    process.exit(1);
  }
  for (const a of r.avisos) console.log('Aviso: ' + a);
  console.log(`Tudo certo: ${r.areas} áreas, ${r.grupos} grupos, ${r.exercicios} exercícios` + (r.etapas ? `, trilha com ${r.etapas} etapas.` : '.'));
}
