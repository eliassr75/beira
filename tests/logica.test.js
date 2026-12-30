import {semBuracos, textoNaFaixa, iniciais, tomDoNome, ordemDosModulos, lerWidgets, diasDoMes, sinaisDoIcone, ondaDaDock, lerHorario, quandoLembra, lerMesasSalvas, comMesaSalva, combina, teclasDoAtalho, atalhoPrincipal, arrumarTexto, dentroDoHorario, segundosDeCpu, passoDaOciosidade, tempoLegivel, horaLegivel, temperaturaDaLuz, intensidadeDaLuz, pesquisaNaWeb, enderecoDeSite, proximosEventos, quandoComeca, lerSessao, emFracao, deFracao, appsParaReabrir, tomarVaga, listaDeNomes, nomeDaMesa, mudarNomeDaMesa, nomeDeMesaNova, lerMemoria, lerCpu, usoDaCpu, apertoDeMemoria, passoDoAviso, unidadeDoProcesso, somarPorApp, tamanhoLegivel, formatos, retanguloDaCelula, celulaLivre, minutosRestantes, textoDoContador, buscarEmojis, comRecente, lerFixados, comNovoItem, resumoDoTexto, acaoDoClique, corDaBarra, tamanhoDoIcone, textoSobre, emLinhas, haQuanto, miniatura, previasQueCabem, gradeDeJanelas, esperaDaProcura, passoDaBateria} from '../extension/logica.js';
let falhas = 0;
function igual(nome, obtido, esperado) {
    const ok = obtido === esperado;
    if (!ok) falhas++;
    print(`${ok ? 'ok   ' : 'FALHA'} ${nome}${ok ? '' : `: obtido ${obtido}, esperado ${esperado}`}`);
}
igual('inicial do nome', [iniciais('écran'), iniciais('  7-Zip'), iniciais('***')].join(), 'É,7,•');
igual('tom estavel e valido', tomDoNome('Beira') === tomDoNome('Beira') && /^#[0-9a-f]{6}$/.test(tomDoNome('')), true);
igual('ordem dos modulos', ordemDosModulos(['c', 'x', 'c'], ['a', 'b', 'c']).join(), 'c,a,b');
igual('widgets invalidos', lerWidgets('{').length + lerWidgets('{"a":1}').length + lerWidgets('[null,{"tipo":"x"}]').length, 0);
igual('widget fora da tela', JSON.stringify(lerWidgets('[{"tipo":"clock","x":9,"y":-2,"tamanho":7}]')), '[{"tipo":"clock","x":1,"y":0,"tamanho":1}]');
igual('mes que comeca na terca', diasDoMes(2026, 11, 0)[0].join(), '0,0,1,2,3,4,5');
igual('semana na segunda', diasDoMes(2026, 11, 1)[0].join(), '0,1,2,3,4,5,6');
igual('fevereiro bissexto', diasDoMes(2028, 1, 0).flat().filter(d => d).length, 29);
igual('sinais pequenos', JSON.stringify(sinaisDoIcone(20)), '{"ponto":3,"letra":8}');
igual('sinais grandes', JSON.stringify(sinaisDoIcone(64)), '{"ponto":6,"letra":14}');
igual('onda no centro', ondaDaDock(0, 48, 100).escala, 1.5);
igual('onda simetrica', ondaDaDock(-48, 48, 100).x, -ondaDaDock(48, 48, 100).x);
igual('sem espaco nao amplia', ondaDaDock(0, 48, 0).escala, 1);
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
const MEDIDAS = {borda: 16, titulo: 28, espaco: 4};
igualJson('alt+tab: uma janela', gradeDeJanelas(1, 1728, 864, MEDIDAS), {colunas: 1, largura: 280});
igualJson('alt+tab: linhas equilibradas', gradeDeJanelas(7, 1728, 864, MEDIDAS), {colunas: 4, largura: 280});
igual('alt+tab: muitas encolhem', gradeDeJanelas(40, 1728, 864, MEDIDAS).largura < 280, true);
igual('alt+tab: tela estreita', gradeDeJanelas(3, 100, 100, MEDIDAS).colunas, 1);
igual('alt+tab: nenhuma janela', gradeDeJanelas(0, 1728, 864, MEDIDAS).colunas, 1);
const bateria = (nivel, descarregando, ligada) => passoDaBateria({nivel, descarregando, ligada, limite: 35});
igual('bateria: acima do limite', bateria(36, true, false), null);
igual('bateria: no limite liga', bateria(35, true, false), 'ligar');
igual('bateria: carregando nao liga', bateria(20, false, false), null);
igual('bateria: perto do limite nao fica indo e voltando', bateria(38, true, true), null);
igual('bateria: carregador solta', bateria(20, false, true), 'soltar');
igual('bateria: limite mudou para baixo solta', bateria(41, true, true), 'soltar');
igual('procura: primeira vez', esperaDaProcura(2e9, 0, false), 90);
igual('procura: um dia depois da ultima', esperaDaProcura(2e9, 2e9 - 3600, false), 82800);
igual('procura: relogio estava adiantado', esperaDaProcura(2e9, 2e9 + 1e8, false), 90);
igual('procura: falhou', esperaDaProcura(2e9, 0, true), 3600);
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

const GIB = 1024 ** 3;
const lida = lerMemoria('MemTotal:       15281028 kB\nMemFree: 1 kB\nMemAvailable:    9522028 kB\nSwapTotal:      33554428 kB\nSwapFree:        9105912 kB\n',
    'some avg10=1.50 avg60=0.61 avg300=0.58 total=1\nfull avg10=0.25 avg60=0.38 avg300=0.45 total=1\n');
igual('le a memoria', [lida.total, lida.livre, lida.trocaTotal, lida.trocaLivre, lida.espera].join(), [15281028 * 1024, 9522028 * 1024, 33554428 * 1024, 9105912 * 1024, 0.25].join());
const cpu1 = lerCpu('cpu  100 0 50 800 50 0 0 0 40 0\ncpu0 1 2 3 4\n'), cpu2 = lerCpu('cpu  160 0 90 880 70 0 0 0 90 0\n');
igual('le o processador, sem contar maquinas virtuais duas vezes', [cpu1.total, cpu1.parado].join(), '1000,850');
igual('uso entre duas leituras', usoDaCpu(cpu1, cpu2), 0.5);
igual('primeira leitura: ainda nao sabe', usoDaCpu(null, cpu1), null);
igual('leituras iguais: ainda nao sabe', usoDaCpu(cpu1, cpu1), null);
igual('sem /proc/stat', usoDaCpu(lerCpu(''), lerCpu('')), null);
igual('sem medida de espera, usa zero', lerMemoria('MemTotal: 100 kB\nMemAvailable: 50 kB\n', '').espera, 0);
const mem = (livre, espera = 0, trocaLivre = 10, trocaTotal = 32) => apertoDeMemoria(
    {total: 16 * GIB, livre: livre * GIB, espera, trocaLivre: trocaLivre * GIB, trocaTotal: trocaTotal * GIB});
igual('folga: sem aperto', mem(9), null);
igual('pouca memoria livre', mem(1), 'ram');
igual('memoria moderada sem espera: tudo bem', mem(2), null);
igual('memoria moderada com programas parados esperando', mem(2, 15), 'ram');
igual('espera alta com muita memoria livre nao e falta dela', mem(9, 40), null);
igual('swap no fim com pouca folga', mem(2.8, 0, 2), 'troca');
igual('swap no fim com memoria de sobra', mem(9, 0, 1), null);
igual('computador sem swap', mem(2.8, 0, 0, 0), null);
// Uma leitura a cada 5 s: [aperto, folgado] => avisa ou nao.
function simular(leituras) {
    let estado = {};
    return leituras.map(([t, aperto, folgado]) => {
        estado = passoDoAviso(estado, {aperto, folgado, agora: t});
        return {avisar: 'A', retirar: 'R'}[estado.acao] ?? '-';
    }).join('');
}
igual('um pico rapido nao avisa', simular([[0, 'ram'], [5, null], [10, 'ram'], [15, null]]), '----');
igual('duas leituras seguidas avisam, uma vez so', simular([[0, 'ram'], [5, 'ram'], [10, 'ram'], [15, 'ram']]), '-A--');
igual('quando folga, retira o aviso', simular([[0, 'ram'], [5, 'ram'], [10, null, false], [15, null, true], [20, null, true]]), '-A-R-');
igual('aperto de novo logo depois nao insiste', simular([[0, 'ram'], [5, 'ram'], [10, null, true], [20, 'ram'], [25, 'ram']]), '-AR--');
igual('depois de 10 min pode avisar de novo', simular([[0, 'ram'], [5, 'ram'], [10, null, true], [700, 'ram'], [705, 'ram']]), '-AR-A');
igual('se continua apertado, relembra apos 10 min', simular([[0, 'ram'], [5, 'ram'], [300, 'ram'], [606, 'ram']]), '-A-A');
const base = '0::/user.slice/user-1000.slice/user@1000.service/';
igual('unidade: app comum', unidadeDoProcesso(`${base}app.slice/app-gnome-google\\x2dchrome-77.scope\n`), 'app-gnome-google\\x2dchrome-77.scope');
igual('unidade: terminal conta com o que roda nele', unidadeDoProcesso(`${base}app.slice/app-org.gnome.Terminal.slice/gnome-terminal-server.service`), 'app-org.gnome.Terminal.slice');
igual('unidade: apps abertos pelo D-Bus sao separados', unidadeDoProcesso(`${base}app.slice/app-dbus\\x2d:1.2\\x2dorg.gnome.Nautilus.slice/dbus-x@0.service`), 'app-dbus\\x2d:1.2\\x2dorg.gnome.Nautilus.slice/dbus-x@0.service');
igual('unidade: fora dos apps', unidadeDoProcesso(`${base}session.slice/org.gnome.Shell@ubuntu.service`), null);
const soma = somarPorApp([
    {nome: 'app-com.google.Chrome-77.scope', ram: 5, troca: 1}, {nome: 'app-gnome-google-chrome-77.scope', ram: 2, troca: 1},
    {nome: 'imagens.service', ram: 1, troca: 90}]);
igual('partes do mesmo app se somam', [soma.get('77').ram, soma.get('77').troca, soma.get('imagens.service').troca].join(), '7,2,90');
igual('tamanhos legiveis', [0.4 * GIB, 1.54 * GIB, 18.5 * GIB].map(tamanhoLegivel).join(' '), '410 MB 1,5 GB 18,5 GB');

const tela = {x: 0, y: 0, width: 1920, height: 1032}, menor = {x: 100, y: 50, width: 1280, height: 720};
const jan = (app, mesa, mais = {}) => ({app, mesa, monitor: 0, x: 0, y: 0, largura: .5, altura: 1, ...mais});
const rJ = r => [r.x, r.y, r.width, r.height].join();
igual('sessao: ida e volta', rJ(deFracao(emFracao({x: 960, y: 0, width: 960, height: 1032}, tela), tela)), '960,0,960,1032');
igual('sessao: tela menor mantem a proporcao', rJ(deFracao(emFracao({x: 960, y: 0, width: 960, height: 1032}, tela), menor)), '740,50,640,720');
igual('sessao: janela meio fora volta para dentro', rJ(deFracao({x: .9, y: -.5, largura: .5, altura: .5}, tela)), '960,0,960,516');
igual('sessao: arquivo estragado', [lerSessao('{"jan'), lerSessao('null'), lerSessao('{"janelas":3}')].map(l => l.length).join(), '0,0,0');
igual('sessao: descarta so o que nao faz sentido', lerSessao(JSON.stringify({janelas: [jan('a', 0), jan('b', -1), jan('c', 0, {largura: 0}), jan('d', 0, {x: 'z'}), null, jan('', 0)]})).map(j => j.app).join(), 'a');
igual('sessao: um app por vez, por mesa, sem os abertos', appsParaReabrir([jan('c', 1), jan('a', 0), jan('a', 0), jan('b', 0)], ['b']).join(), 'a,c');
const vagas = [jan('a', 0), jan('b', 1), jan('a', 2)];
igual('sessao: cada janela toma um lugar', [tomarVaga(vagas, 'a')?.mesa, tomarVaga(vagas, 'a')?.mesa, tomarVaga(vagas, 'a'), vagas.length].join(), '0,2,,1');
igual('lista de nomes', [listaDeNomes(['A']), listaDeNomes(['A', 'B', 'C']), listaDeNomes(['A', 'B', 'C', 'D', 'E'])].join(' / '), 'A / A, B e C / A, B, C e mais 2');
igual('mesa sem nome', [nomeDaMesa(['Trabalho', ' '], 0), nomeDaMesa(['Trabalho', ' '], 1)].join(), 'Trabalho,Mesa 2');
igual('mudar nome completa as outras', mudarNomeDaMesa([], 3, 1, ' Estudo ').join(), 'Mesa 1,Estudo,Mesa 3');
igual('nome vazio mantem o antigo', mudarNomeDaMesa(['A'], 1, 0, '  ').join(), 'A');
igual('mesa nova nao repete nome', nomeDeMesaNova(['Mesa 2']), 'Mesa 3');

igual('cpu do servico', [segundosDeCpu('usage_usec 2500000\nuser_usec 1'), segundosDeCpu('')].join(), '2.5,');
{
    const passo = (e, cpu, agora) => passoDaOciosidade(e, {cpu, agora, limite: 300, intervalo: 60});
    let e = passo(undefined, 10, 0);
    igual('primeira medida nao age', e.agir, false);
    for (let t = 60; t < 300; t += 60) e = passo(e, e.cpu + 1, t);
    igual('ainda nao deu o tempo', e.agir, false);
    e = passo(e, e.cpu + 1, 300);
    igual('parado pelo tempo todo: age', [e.agir, e.desde].join(), 'true,0');
    igual('ja avisado nao repete', passo({...e, avisado: true}, e.cpu, 360).agir, false);
    const t = passo({...e, avisado: true}, e.cpu + 60, 360);
    igual('trabalhou: recomeca a contar', [t.trabalhou, t.avisado, t.desde, t.agir].join(), 'true,false,360,false');
    const longa = passo(e, e.cpu + 60, 7500);
    igual('depois de pausa longa espera outra medida', longa.agir, false);
    igual('e age na seguinte', passo(longa, longa.cpu, 7560).agir, true);
    igual('ou percebe que estava trabalhando', passo(longa, longa.cpu + 50, 7560).agir, false);
    igual('servico reiniciado recomeca', passo(e, 1, 360).desde, 360);
}
igual('tempo legivel', [59, 1800, 3600, 5400].map(tempoLegivel).join(), '1 min,30 min,1 h,1 h 30 min');
igual('hora legivel', [20, 6.5, 0, 23.9999].map(horaLegivel).join(), '20h,6h30,0h,0h');
igual('luz: ida e volta', [0, 0.5, 1].map(v => intensidadeDaLuz(temperaturaDaLuz(v))).join(), '0,0.5,1');
igual('horario que passa da meia-noite', [19, 20, 23, 0, 5.9, 6, 12].map(h => +dentroDoHorario(h, 20, 6)).join(''), '0111100');
igual('horario no mesmo dia', [8, 9, 11, 12].map(h => +dentroDoHorario(h, 9, 12)).join(''), '0110');
const umaJanela = {app: 'a.desktop', mesa: 0, monitor: 0, x: 0, y: 0, largura: 1, altura: 1};
igual('combina comeco de palavra, sem acento', [combina('Área de trabalho', 'area'), combina('Área de trabalho', 'trab ar'), combina('Área de trabalho', 'balho'), combina('x', ' ')].join(), 'true,true,false,false');
igual('teclas', [teclasDoAtalho('<Shift><Super>t'), teclasDoAtalho('<Primary><Alt>slash'), teclasDoAtalho('<Super>Page_Up'), teclasDoAtalho('')].map(t => t.join('+')).join(' '), 'Super+Shift+T Ctrl+Alt+/ Super+Page Up ');
igual('atalho principal', [atalhoPrincipal(['', 'XF86Display', '<Super>p']), atalhoPrincipal(['XF86Mail']), atalhoPrincipal([])].join(), '<Super>p,,');
igual('texto arrumado', JSON.stringify(arrumarTexto('\n um  \n\n\n\ndois\n\f')), '"um\\n\\ndois"');
igual('luz fora da faixa', [intensidadeDaLuz(9000), intensidadeDaLuz(1000)].join(), '0,1');
igual('pesquisa escapa o texto', pesquisaNaWeb('google', 'c++ & café?').uri, 'https://www.google.com/search?q=c%2B%2B%20%26%20caf%C3%A9%3F');
igual('pesquisa desligada', pesquisaNaWeb('none', 'a'), null);
igual('texto quebrado nao da erro', pesquisaNaWeb('bing', 'a\ud83d').nome, 'Bing');
for (const [texto, uri] of [['github.com', 'https://github.com'], ['www.gov.br/pt-br?a=1', 'https://www.gov.br/pt-br?a=1'],
    ['http://exemplo.org/x', 'http://exemplo.org/x'], ['localhost:3000/a', 'http://localhost:3000/a'], ['sub.a-b.com.br:8080', 'https://sub.a-b.com.br:8080'],
    ['foto.png', null], ['main.rs', null], ['relatorio.pdf', null], ['com', null], ['.com', null], ['oi github.com', null], ['a@b.com', null], ['javascript:alert(1)', null], ['file:///etc/passwd', null]])
    igual(`site: ${texto}`, enderecoDeSite(texto), uri);
{
    const agora = new Date(2026, 11, 27, 13, 0);
    const ev = (summary, d, h, dur = 1) => ({summary, date: new Date(2026, 11, d, h), end: new Date(2026, 11, d, h + dur)});
    const lista = [ev('longe', 40, 9), ev('c', 30, 9), ev('hoje', 27, 18), ev('a', 28, 0, 24), ev('b', 28, 14), ev('d', 31, 8)];
    const achados = proximosEventos(lista, agora, 7, 3);
    igual('proximos: de amanha em diante, em ordem', achados.map(e => e.summary).join(), 'a,b,c');
    igual('quando comeca', achados.map(e => quandoComeca(e, agora)).join(' / '), 'Amanhã, o dia todo / Amanhã, 14:00 / Quarta-feira, 30, 09:00');
}

{
    const agora = new Date(2026, 11, 28, 14, 0);
    const ler = t => { const d = lerHorario(t, agora); return d ? `${d.getDate()} ${d.getHours()}:${d.getMinutes()}` : null; };
    for (const [texto, esperado] of [['14:30', '28 14:30'], ['14:00', '29 14:0'], ['9', '29 9:0'], ['15h', '28 15:0'], ['15h05', '28 15:5'], [' 2:30 pm ', '28 14:30'],
        ['12 am', '29 0:0'], ['12pm', '29 12:0'], ['24:00', null], ['10:75', null], ['13 pm', null], ['0 am', null], ['', null], ['amanha', null], ['1:2', null]])
        igual(`horario "${texto}"`, ler(texto), esperado);
    igual('quando lembra', [new Date(2026, 11, 28, 18, 5), new Date(2026, 11, 29, 9), new Date(2026, 11, 27, 9), new Date(2027, 0, 3, 9)].map(d => quandoLembra(d, agora)).join(' / '), 'Hoje, 18:05 / Amanhã, 09:00 / Ontem, 09:00 / 3 de jan., 09:00');
    igual('mesas salvas: estragado sai', lerMesasSalvas(JSON.stringify([{nome: 'A', janelas: [umaJanela, {app: 1}]}, {nome: '', janelas: [umaJanela]}, {nome: 'B', janelas: []}, null])).map(m => m.nome + m.janelas.length).join(), 'A1');
    igual('mesas salvas: texto quebrado', [lerMesasSalvas('{'), lerMesasSalvas('{}'), lerMesasSalvas('null')].map(l => l.length).join(), '0,0,0');
    const m = nome => ({nome});
    igual('salvar de novo atualiza, e ha limite', [comMesaSalva([m('a'), m('b')], m('a'), 3), comMesaSalva([m('a'), m('b'), m('c')], m('d'), 3)].map(l => l.map(x => x.nome).join('')).join(), 'ba,bcd');
}

{
    const faixa = (...cinzas) => cinzas.flatMap(c => [c, c, c]);
    igual('texto do painel: fundo escuro, claro e misto', [faixa(20, 90), faixa(150, 240), faixa(20, 240), []].map(f => textoNaFaixa(f, 3)).join(), 'claro,escuro,,');
    igual('texto do painel: ignora a transparencia', textoNaFaixa([20, 20, 20, 255, 30, 30, 30, 255], 4), 'claro');
}

{
    const linhas = (...larguras) => semBuracos(larguras.map((l, i) => ({l, i})), b => b.l, 2).map(l => l.map(b => b.i).join('')).join();
    igual('painel sem buracos', [linhas(1, 1, 1, 2, 2, 1, 1), linhas(2, 1), linhas()].join(';'), '01,25,3,4,6;0,1;');
}

if (falhas) imports.system.exit(1);
