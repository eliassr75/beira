import {acaoDoClique, corDaBarra, tamanhoDoIcone, textoSobre, emLinhas} from '../extension/logica.js';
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
if (falhas) imports.system.exit(1);
