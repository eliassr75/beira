import {formatos, retanguloDaCelula, celulaLivre, minutosRestantes, textoDoContador, buscarEmojis, comRecente, lerFixados, comNovoItem, resumoDoTexto, acaoDoClique, corDaBarra, tamanhoDoIcone, textoSobre, emLinhas, haQuanto, miniatura, previasQueCabem} from '../extension/logica.js';
let falhas = 0;
function igual(nome, obtido, esperado) {
    const ok = obtido === esperado;
    if (!ok) falhas++;
    print(`${ok ? 'ok   ' : 'FALHA'} ${nome}${ok ? '' : `: obtido ${obtido}, esperado ${esperado}`}`);
}
igual('sem janelas abre', acaoDoClique(0, false), 'abrir');
igual('uma janela sem foco foca', acaoDoClique(1, false), 'focar');
igual('uma janela com foco minimiza', acaoDoClique(1, true), 'minimizar');
igual('varias sem foco foca', acaoDoClique(3, false), 'focar');
igual('varias com foco alterna', acaoDoClique(3, true), 'alternar');
igual('cabe: usa o preferido', tamanhoDoIcone(32, 10, 1000, 12), 32);
igual('exatamente no limite', tamanhoDoIcone(32, 10, 440, 12), 32);
igual('nao cabe: encolhe', tamanhoDoIcone(32, 40, 1200, 12), 18);
igual('nunca abaixo de 16', tamanhoDoIcone(32, 200, 1200, 12), 16);
igual('lista vazia', tamanhoDoIcone(32, 0, 1200, 12), 32);
igual('cor escolhida', corDaBarra('#ff8000', [1, 2, 3], 50), 'rgba(255, 128, 0, 0.5)');
igual('sem cor usa a do tema', corDaBarra('', [1, 2, 3], 100), 'rgba(1, 2, 3, 1)');
igual('cor invalida usa a do tema', corDaBarra('red; x', [1, 2, 3], 80), 'rgba(1, 2, 3, 0.8)');
igual('texto sobre branco', textoSobre('#ffffff'), 'escuro');
igual('texto sobre azul escuro', textoSobre('#102040'), 'claro');
igual('texto sem cor escolhida', textoSobre(''), null);
igual('grade em linhas', JSON.stringify(emLinhas([1, 2, 3, 4, 5], 2)), '[[1,2],[3,4],[5]]');
igual('grade vazia', emLinhas([], 6).length, 0);
const igualJson = (n, o, e) => igual(n, JSON.stringify(o), JSON.stringify(e));
igualJson('poucas previas: tamanho ideal', previasQueCabem(2, 1888, 16), {quantidade: 2, largura: 220});
igualJson('muitas previas: encolhem', previasQueCabem(10, 1888, 16), {quantidade: 10, largura: 172});
igualJson('previas demais: mostra as que cabem', previasQueCabem(40, 1888, 16), {quantidade: 13, largura: 129});
const mini = miniatura({x: 100, y: 100, width: 800, height: 400}, {x: 80, y: 90, width: 840, height: 440}, 200, 125);
igualJson('miniatura centralizada', [mini.x, mini.y, mini.largura, mini.altura], [0, 13, 200, 100]);
igualJson('sombra fora do recorte', [mini.cloneX, mini.cloneY, mini.cloneLargura], [-5, -2.5, 210]);
igual('janela pequena nao amplia', miniatura({x: 0, y: 0, width: 50, height: 40}, {x: 0, y: 0, width: 50, height: 40}, 200, 125).largura, 50);
igual('tempo: agora', [haQuanto(-5), haQuanto(59)].join(), 'agora,agora');
igual('tempo: minutos e horas', [haQuanto(60), haQuanto(3599), haQuanto(3600)].join(), 'há 1 min,há 59 min,há 1 h');
igual('tempo: dias', [haQuanto(86400), haQuanto(200000)].join(), 'há 1 dia,há 2 dias');
const it = (tipo, chave) => ({tipo, chave});
const nomes = l => l.map(i => i.chave).join('');
igual('historico: repetido sobe', nomes(comNovoItem([it('texto', 'a'), it('texto', 'b')], it('texto', 'b'), 5, 2)), 'ba');
igual('historico: limite geral', nomes(comNovoItem([it('texto', 'a'), it('texto', 'b')], it('texto', 'c'), 2, 2)), 'ca');
igual('historico: limite de imagens', nomes(comNovoItem([it('imagem', 'a'), it('texto', 'b'), it('imagem', 'c')], it('imagem', 'd'), 9, 2)), 'dab');
igual('historico: resumo em uma linha', resumoDoTexto('  um\n\n  dois\ttres '), 'um dois tres');
const EMOJIS = [
    ['😂', 'rosto chorando de rir', 'rosto chorando de rir com lagrimas kkk'],
    ['❤️', 'coração vermelho', 'coracao vermelho amor'],
    ['💙', 'coração azul', 'coracao azul'],
    ['🃏', 'curinga', 'curinga carta coracao'],
];
const achar = (t, n = 9) => buscarEmojis(EMOJIS, t, n).map(e => e[0]).join('');
igual('emoji sem acento e maiusculo', achar('CORACAO'), '❤️💙🃏');
igual('emoji com acento', achar('coração az'), '💙');
igual('emoji pelo comeco da palavra', achar('kk'), '😂');
igual('emoji nao casa no meio da palavra', achar('acao'), '');
igual('emoji respeita o maximo', achar('coracao', 1), '❤️');
igual('emoji com busca vazia', achar('  '), '');
igual('emoji recente sobe sem repetir', comRecente(['a', 'b', 'c'], 'b', 3).join(), 'b,a,c');
igual('emoji recente respeita o maximo', comRecente(['a', 'b', 'c'], 'd', 3).join(), 'd,a,b');
igual('fixados: ignora o que nao reconhece', JSON.stringify(lerFixados('[{"tipo":"texto","texto":"oi"},{"tipo":"arquivo","texto":"a","chave":"file:///a"},{"tipo":"x"},null,{"tipo":"texto","texto":5}]')),
    '[{"tipo":"texto","texto":"oi","chave":"oi"},{"tipo":"arquivo","texto":"a","chave":"file:///a"}]');
let recusou = false;
try { lerFixados('{estragado'); } catch { recusou = true; }
igual('fixados: arquivo estragado e recusado', recusou, true);
igual('foco: minutos arredondam para cima', [1500, 1499, 1441, 1440, 5].map(minutosRestantes).join(), '25,25,25,24,1');
igual('contador: texto', [0, -1, 1, 99, 100, NaN].map(textoDoContador).join(), ',,1,99,99+,');
const area = {x: 0, y: 0, width: 1367, height: 733};
const emTexto = r => [r.x, r.y, r.width, r.height].join();
for (const [nome, emPe] of [['deitado', false], ['em pe', true]]) {
    igual(`monitor ${nome}: cada formato cobre a tela sem sobra`, formatos(emPe).map(f => f
        .map(c => retanguloDaCelula(c.parte, area)).reduce((t, r) => t + r.width * r.height, 0))
        .every(t => t === area.width * area.height), true);
    igual(`monitor ${nome}: toda parte tem nome`, formatos(emPe).flat().every(c => c.nome), true);
}
igual('metades encostam uma na outra', formatos(false)[0].map(c => emTexto(retanguloDaCelula(c.parte, area))).join(';'), '0,0,684,733;684,0,683,733');
igual('em pe, divide na altura', formatos(true)[0].map(c => emTexto(retanguloDaCelula(c.parte, area))).join(';'), '0,0,1367,367;0,367,1367,366');
igual('respeita a posicao do monitor', emTexto(retanguloDaCelula([0.5, 0, 0.5, 1], {x: 1920, y: 100, width: 1000, height: 800})), '2420,100,500,800');
const lado = {x: 500, y: 0, width: 500, height: 800};
igual('sem janelas, a parte esta livre', celulaLivre(lado, []), true);
igual('janela ja encaixada ali ocupa', celulaLivre(lado, [{x: 502, y: 0, width: 498, height: 790}]), false);
igual('janela solta por cima nao ocupa', celulaLivre(lado, [{x: 400, y: 100, width: 400, height: 500}, lado]), true);
igual('janela longe nao interfere', celulaLivre(lado, [{x: 0, y: 0, width: 510, height: 800}, lado]), false);

if (falhas) imports.system.exit(1);
