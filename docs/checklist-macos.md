# Beira · Checklist do tema macOS

A referência visual é o [macOS Tahoe 26](https://www.apple.com/newsroom/2025/06/macos-tahoe-26-makes-the-mac-more-capable-productive-and-intelligent-than-ever/). O alvo é o GNOME 50 no Ubuntu 26.04 com Wayland. ChromeOS continua sendo o padrão.

Cada marca indica um comportamento implementado e conferido. Um item em aberto pode ter uma base funcional no GNOME. A semelhança visual precisa de comparação própria. As etapas seguem a ordem de implementação proposta.

## 0. Base e reversibilidade

- [x] Alternar entre ChromeOS e macOS em **Barra → Tema da Beira**, sem sair da sessão.
- [x] Guardar o tamanho dos ícones separadamente por tema.
- [x] Reutilizar launcher, favoritos, pastas, busca, prévias e controles do GNOME.
- [x] Fechar menus e remover a dock ao trocar de tema ou bloquear a tela.
- [x] Restaurar o tema selecionado após o desbloqueio no teste de sessão simulada.
- [x] Testar a troca com histórico, foco, tarefas, perfis, celulares e mesas ativas simultaneamente.
- [x] Testar exportação e restauração das preferências de ambos os temas, inclusive cópias antigas.
- [x] Comparar o estado antes e depois de desinstalar, incluindo atalhos, extensões, GTK, ícones e cursores.

## 1. Dock

- [x] Centralizar a dock flutuante, respeitar a área útil e repetir em monitores secundários.
- [x] Reservar espaço para janelas e ocultar a dock quando uma janela a cobre, mantendo o painel superior.
- [x] Incluir grade de apps, favoritos, apps abertos, Downloads e Lixeira.
- [x] Ajustar tamanho nas preferências e permitir desligar o desfoque.
- [x] Ampliar o ícone sob o ponteiro e os vizinhos com queda suave e deslocamento lateral.
- [x] Restaurar posições na saída e respeitar a preferência por movimento reduzido.
- [x] Redimensionar pelo separador, com limites, teclado e persistência.
- [x] Exibir até nove Downloads em grade, filtrar ocultos e incompletos e conferir o destino do clique com um arquivo de teste.
- [x] Validar abertura da pasta e dos arquivos nos aplicativos padrão da sessão real.
- [x] Oferecer visualização em leque e ordenação para pilhas.
- [x] Atualizar o ícone da Lixeira quando ela passa de vazia para cheia.
- [x] Atualizar o ícone ao esvaziar a Lixeira em uma sessão de teste.
- [x] Conferir a abertura de `trash:///` no gerenciador de arquivos.
- [x] Aceitar arquivos arrastados para a Lixeira com confirmação, tratamento de erros e recuperação.
- [x] Separar favoritos, apps recentes e janelas minimizadas. Permitir ocultar recentes.
- [x] Mostrar uma janela minimizada ao lado da Lixeira e restaurá-la com foco.
- [x] Uniformizar os pontos de execução, destaque de foco e contadores em todas as escalas.
- [x] Animar a abertura com um salto e respeitar a opção de desativar animações.
- [x] Interromper o salto ao receber a mudança de estado antes do primeiro quadro e verificar o retorno ao repouso após abertura e falha.
- [x] Aplicar funil ao minimizar e restaurar janelas com destino na dock, com opção de usar a transição nativa.
- [x] Validar arrastar para reordenar, fixar, remover e abrir documentos no app correto.
- [x] Conferir a dock em 800 × 720 com poucos apps e com 32 favoritos, quatro janelas minimizadas, três recentes e uma pasta fixada. Validar alinhamento, bordas, paginação, foco e destino das animações.
- [x] Agrupar miniaturas excedentes em um menu e restaurar uma janela do grupo (13 janelas do mesmo aplicativo).
- [x] Testar três janelas do mesmo app em duas mesas e dois monitores virtuais, incluindo mover uma janela já minimizada.
- [x] Permitir posicionar a dock à esquerda ou à direita. Conferir reserva de espaço, redimensionamento, ampliação, menus, paginação, ocultação e retorno à posição inferior.
- [x] Ajustar a ampliação de 0 a 50% independentemente do tamanho dos ícones.
- [x] Fixar pastas locais além de Downloads, manter os atalhos ao trocar de tema e preservar arquivos ao remover os atalhos.
- [x] Excluir caminhos de pastas fixadas da cópia exportada e preservá-los ao restaurar preferências.
- [x] Conferir com um serviço D-Bus simulado os endereços enviados para abrir Downloads, pastas fixadas e Lixeira.
- [x] Validar seleção, cancelamento, duplicatas e remoção pelo botão das preferências com o seletor nativo GTK em sessão isolada.
- [ ] Validar o seletor via portal da sessão pessoal. A abertura e o cancelamento passaram. Falta aceitar uma pasta pelo portal e conferir o atalho criado.
- [x] Listar janelas, ocultar o app escolhido, encerrar, manter e remover o atalho pelo menu de contexto da dock.

## 2. Painel superior e menus

- [x] Manter o painel no topo do monitor principal com relógio e controles à direita.
- [x] Mostrar menu do sistema, nome em negrito e ações do app ativo.
- [x] Tornar a barra translúcida sobre o papel de parede e opaca ao maximizar.
- [x] Comparar a transparência com a referência em fundos claros e escuros. O painel ficou sem fundo e a dock passou de 82% para 40% de cor com o desfoque ligado. Veja [Comparação com a referência](#comparação-com-a-referência).
- [x] Exibir os menus Arquivo, Editar, Visualizar, Ir, Janela e Ajuda quando exportados via GMenu com ações GTK de aplicativo ou janela. Agrupar em **Menus** quando faltar espaço.
- [x] Minimizar ou fechar a janela ativa e ocultar todas as janelas do app sem encerrá-lo.
- [x] Usar ações locais como alternativa quando o aplicativo não exportar menus. Não exibir itens inoperantes.
- [x] Uniformizar ícones monocromáticos de rede, áudio, Bluetooth, bateria, busca e controles.
- [x] Ajustar largura para títulos longos, múltiplos indicadores, texto ampliado e relógio em 12 ou 24 horas.
- [x] Reproduzir espaçamentos, submenus, separadores, atalhos e navegação por teclado dos menus. Validado com GMenu, atalhos exportados, opções marcadas, setas, Enter e Esc.
- [x] Conferir a barra de menus ao alternar o monitor ativo e ao revelar o painel em tela cheia.

## 3. Vidro e movimento

- [x] Aplicar desfoque de fundo opcional na dock e variantes clara e escura.
- [x] Implementar refração nas bordas, reflexos, iluminação e sombras difusas.
- [x] Ajustar transparência e contraste ao fundo, ao papel de parede e às janelas em movimento.
- [x] Compartilhar o acabamento entre painel, dock, pilhas, menus, avisos e busca.
- [x] Sincronizar animações de expansão e recolhimento com ponteiro e gestos. Grade, mesas e visão geral acompanharam o gesto no teste com sinais simulados. O touchpad físico está no item de gestos.
- [x] Tornar painel e dock opacos e desativar o desfoque da dock em alto contraste.
- [x] Garantir modo econômico para o conjunto de efeitos.
- [ ] Medir tempo de quadro, memória, CPU, GPU e bateria com e sem efeitos, inclusive em hardware integrado. Quadros, processador, placa de vídeo e memória medidos em Intel integrada. Falta a bateria, com o notebook fora da tomada.

## 4. Busca, grade, controles e notificações

- [x] Abrir a busca flutuante pela lupa e por Super+Espaço com o atalho padrão e uma fonte de entrada.
- [x] Mostrar resultados de cálculo na busca e abrir a grade centralizada na tela escolhida.
- [x] Validar troca de idioma com múltiplas fontes de entrada e atalhos personalizados.
- [x] Expandir a busca com categorias, miniaturas válidas em cache, tamanho do arquivo, ações, histórico opcional e navegação por teclado.
- [x] Refinar grade de apps, páginas, pastas, reordenação, transições e gestos de Launchpad.
- [x] Construir Central de Controle modular para Wi-Fi, Bluetooth, som, brilho, foco, mídia e bateria.
- [x] Permitir reorganizar módulos e destacar controles no painel.
- [x] Agrupar notificações no topo direito com ações, expansão, descarte e estado de foco.
- [x] Integrar relógio, calendário, clima e widgets na central lateral.
- [x] Ocultar conteúdo sensível de avisos, buscas e prévias ao bloquear a sessão ou compartilhar a tela.

## 5. Janelas, ícones e fontes

- [x] Colocar fechar, minimizar e maximizar à esquerda com círculos vermelho, amarelo e verde e símbolos ao passar o mouse.
- [x] Ajustar cantos, sombras, barras de título, ferramentas, abas e painéis laterais translúcidos.
- [x] Harmonizar menus de contexto, seletores, caixas de diálogo, botões e barras de rolagem.
- [x] Testar GTK 3, GTK 4 e libadwaita separadamente, preservando estilos existentes.
- [x] Mapear diferenças em Qt, Electron, Firefox e Chromium, incluindo decorações desenhadas pelo aplicativo.
- [x] Criar conjunto de ícones e pastas com máscaras, variantes, tamanhos e fallback para apps sem ícone próprio. Opção **Ícones uniformes**: placa comum, tamanhos de 20 a 64 px, variantes clara e escura e inicial do nome para apps sem ícone. Pastas e Lixeira seguem o tema de ícones do sistema.
- [ ] Escolher fonte redistribuível com métricas próximas à SF Pro e ajustar pesos, alturas e espaçamentos. A Inter (SIL OFL 1.1) é a fonte do tema macOS na página **Visual**. Falta comparar pesos e espaçamentos com a referência.
- [x] Disponibilizar cursores, sons e papéis de parede com origem e licença documentadas.

## 6. Arquivos e experiência Finder

- [x] Adaptar a barra lateral do Nautilus, favoritos, dispositivos, ferramentas e ícones de pastas.
- [x] Ajustar grade e lista e avaliar visualizações em colunas e galeria.
- [x] Implementar etiquetas coloridas persistentes com busca e remoção.
- [x] Oferecer prévia com Espaço (Quick Look) na pilha Downloads para imagens, vídeos, PDFs e texto, com saída por Esc. Requer GNOME Sushi.
- [x] Garantir navegação, seleção, arrastar e soltar, volumes removíveis e caminhos de rede. `caso-arquivos-mac.sh` usa o Arquivos de verdade, com um arquivo montado no papel do volume e um servidor WebDAV local. Um pendrive físico está no roteiro manual.
- [x] Separar mudanças possíveis em CSS das que exigem extensão do Nautilus ou outro componente.

## 7. Janelas, mesas e gestos

- [x] Adaptar a visão geral ao Mission Control com miniaturas, títulos e troca de monitor.
- [x] Exibir mesas no estilo Spaces, criar, ordenar, renomear e mover janelas entre elas.
- [x] Implementar grupos laterais de janelas no estilo Stage Manager com restauração de posições.
- [x] Criar alternador horizontal por aplicativo com seleção de janela e navegação pelo teclado.
- [x] Integrar os quatro cantos ativos sem conflito com encaixes e borda da dock.
- [ ] Validar gestos de touchpad para mesas, visão geral, grade e mostrar a área de trabalho. Os rastreadores do GNOME passaram com sinais simulados. Falta o touchpad físico.
- [x] Conferir tela cheia, maximização, múltiplas janelas e apps em monitores com escalas diferentes.
- [x] Distinguir fechar janela, ocultar app e encerrar app nos atalhos e preservar combinações personalizadas.
- [x] Validar o menu do botão verde, encaixe em metades ou quartos e retorno ao tamanho anterior. O GNOME não oferece um menu ao pousar o ponteiro no botão. O encaixe fica no botão direito da barra de título, no arraste até o topo e no atalho.

## 8. Desktop, sessão e entrega

- [x] Adicionar widgets de relógio, calendário, clima e recursos, com posição e tamanho persistentes.
- [x] Adaptar as preferências da Beira, boas-vindas e ajuda de atalhos ao tema.
- [ ] Integrar o visual da tela de bloqueio sem interceptar autenticação ou expor dados. O login simulado validou o relógio, a remoção da dock e da busca e o retorno ao tema. Falta conferir a privacidade na sessão real.
- [x] Avaliar tema de login do GDM como opção separada, com restauração e recuperação por terminal.
- [x] Comparar capturas lado a lado com a referência em ambas as variantes, com e sem janelas.
- [x] Testar escalas 100%, 125%, 150% e 200%, texto ampliado, teclado, leitor de tela e movimento reduzido.
- [ ] Validar monitor físico externo, reconexão, rotação, suspensão e retorno da sessão.
- [x] Executar a suíte completa do GitHub e da loja e revisar logs, recursos e compatibilidade com Ubuntu Dock. Na revisão final, 1.812 verificações passaram na edição do GitHub e 1.647 na da loja. Uma falhou na da loja com a máquina carregada (`excedentes`) e passou ao repetir. `caso-loja.sh` liga a Beira junto com a Ubuntu Dock.
- [x] Atualizar documentação, capturas, créditos, versão, pacote e instruções de reversão antes da publicação.
- [x] Medir diferenças de geometria nas capturas de referência e comparar em vídeo a duração e a trajetória das animações.

## Comparação com a referência

Referências: [capturas do macOS 26 no 512 Pixels](https://512pixels.net/projects/aqua-screenshot-library/macos-26-tahoe/), de 864 × 540 (0,6 px por ponto numa tela de 1440 × 900), nas variantes clara e escura, com e sem janelas, e o vídeo do Spotlight na [página da Apple](https://www.apple.com/newsroom/2025/06/macos-tahoe-26-makes-the-mac-more-capable-productive-and-intelligent-than-ever/), a 30 quadros por segundo. As imagens não fazem parte deste repositório. As medidas têm margem de cerca de 2 pontos.

| Medida | macOS 26 | Beira | Situação |
| --- | --- | --- | --- |
| Fundo do painel superior | Nenhum | Nenhum, quando o alto do papel de parede permite 4,5:1 de contraste | Ajustado |
| Texto do painel | Acompanha o papel | Claro ou escuro, conforme o papel | Ajustado |
| Dock sobre o fundo | Clareia 6% (escuro) a 19% (claro) | 40% da cor do tema, ou 58% se o papel for o oposto do tema | Mais opaca, para o ponto dos apps continuar visível |
| Altura da dock ÷ ícone | 78 ÷ 47 = 1,66 | 64 ÷ 46 = 1,39 | Mais compacta |
| Distância entre ícones ÷ ícone | 62 ÷ 47 = 1,32 | 58 ÷ 46 = 1,26 | Mais compacta |
| Canto da dock ÷ altura | cerca de 0,29 | 19 ÷ 64 = 0,30 | Igual |
| Distância até a borda da tela | 6 | 5 | Igual, dentro da margem |
| Abertura da grade | Tamanho final em 0,2 s, excesso leve, assenta em 0,45 s | Mesma curva, em 0,4 s, a partir da dock | Ajustado |
| Grade de apps | 5 colunas, com rolagem e categorias | Páginas de até 8 colunas | Diferença mantida: segue o Launchpad |
| Central de Controle | Blocos soltos sobre o papel | Blocos num painel | Diferença mantida: usa o menu do GNOME |

O zoom da dock leva cerca de 0,1 s para entrar e 0,17 s para sair. A Apple não mostra esse efeito nos vídeos da página, então ele ficou sem comparação.

## Revisão de cobertura

Os critérios abaixo detalham os 102 itens originais. Não somam pontos extras. A coluna de pendências registra o que ainda precisa de teste ou de uma decisão de produto.

| Área | Evidência disponível | Pendência ou limite |
| --- | --- | --- |
| Posição da dock | `caso-lateral-mac.sh` testa as duas bordas a 1920 × 1080, a lista com 32 favoritos, as dicas e o retorno ao rodapé. `copia.test.js` cobre a migração. | Verificar a borda entre telas físicas em escala mista, rotação e reconexão. A posição é comum aos monitores. |
| Arraste | `caso-arrasto-mac.sh` abre um arquivo pelo leitor de teste, desafixa, fixa e confere a ordem. `caso-lixeira-mac.sh` cobre cancelamento, restauração e substituição do arquivo. | Conferir arraste de uma janela externa do Nautilus e abertura em apps confinados. A origem testada é a pilha Downloads. |
| Troca de posição | A dock e a busca são reconstruídas. Favoritos e pastas continuam nas preferências. | Os recentes e as buscas em memória são perdidos. Conferir troca durante arraste ou menu aberto e com atalhos personalizados. |
| Busca | `caso-busca-mac.sh` usa um provedor simulado, um PDF local e uma miniatura real no cache isolado. | Conferir índices reais, cache vencido, arquivos remotos e permissões revogadas. A fileira de filtros da referência e a trajetória da busca ainda diferem. |
| Compartilhamento | `caso-privacidade-mac.sh` simula gravação e compartilhamento simultâneos, menus do painel abertos e fechados durante a transmissão e o retorno ao estado anterior. | Testar transmissão real, notificações já abertas, reabertura de Downloads e do histórico e captura de uma única janela. |
| Bloqueio | `caso-bloqueio-mac.sh` usa login simulado. | Conferir avisos com conteúdo sensível na sessão física. As permissões de avisos continuam sob controle do GNOME. O GDM foi apenas avaliado. |
| Arquivos | Sushi 50.0 abriu TXT, PNG, PDF e OGV no teste isolado. A ausência do serviço gerou aviso. | Testar seleção no Nautilus com Espaço, formatos sem codec e mudança de arquivo com a prévia aberta. Verificar etiquetas depois de mover ou renomear arquivos, pois o banco usa o caminho. |
| Mesas e janelas | A lista permite criar, renomear e reordenar mesas e mover uma janela. O alternador por app usa o GNOME. | A lista ainda difere visualmente das miniaturas de Spaces. Avaliar restauração após logout e comportamento de janelas fixas e diálogos. |
| Aparência e acessibilidade | Os controles coloridos foram testados em GTK 3, GTK 4 e libadwaita com restauração do CSS. | Conferir Qt, Electron e navegadores em execução, navegação por leitor de tela, alto contraste após aplicar o CSS e foco visível em ambas as laterais. |
| Central e avisos | `caso-central-mac.sh` cobre ordem, esconder, fixar no painel, um tocador simulado, grupo de avisos aberto, descarte e foco. | Conferir com tocadores reais e um segundo adaptador de rede. |
| Grade em páginas | `caso-paginas-mac.sh` cobre páginas, pastas, ordem por arraste e por menu, roda, dois dedos e texto ampliado. | Conferir com o touchpad físico. |
| Grupos laterais | `caso-palco-mac.sh` cobre troca, junção, dock lateral e volta das posições. | As janelas em espera ficam minimizadas. Só o monitor principal participa. |
| Escalas | `caso-escalas-mac.sh` usa 100, 125, 150 e 200% e `caso-mista-mac.sh` usa duas telas com escalas diferentes. | Fora de 100% a dock fica sem desfoque: o efeito do GNOME 50 copia a região errada da tela. |
| Desempenho | `medir.sh`, em Intel integrada a 1920 × 1080. Parado: até 0,6% de um núcleo e 0% da placa de vídeo. Visão geral: 8,5% e 8,0%, contra 7,4% e 6,1% do GNOME puro. Zoom da dock: 2,7% e 1,3%. Todos com mediana de 16,7 ms por quadro. Memória: 160 a 179 MB, contra 133 MB do GNOME puro. | Poucas execuções, num GNOME sem tela física. Falta a bateria. |
| Entrega | O pacote da loja exclui os auxiliares locais. Há testes separados para instalação, cópia, bloqueio e restauração. | Testar atualização de uma instalação anterior com Ubuntu Dock ativo e inativo. |

## Como conferir

[Testes manuais, para fazer na sessão real](testes-manuais-macos.md).

[Integrações, limitações, instalação das etiquetas e recuperação do GDM](integracoes-macos.md). O arraste para a Lixeira foi validado a partir da pilha Downloads. O teste na sessão real chamou as interfaces do gerenciador e do aplicativo padrão. O teste do bloqueio usou o login simulado. O mapa de decorações é uma análise de escopo.

Execute na raiz do projeto. Os testes gráficos usam uma sessão isolada e o bloqueio usa um login simulado.

```bash
LANGUAGE=pt_BR gjs -m tests/logica.test.js
(cd tests && LANGUAGE=pt_BR GSETTINGS_BACKEND=memory gjs -m copia.test.js)
tests/instalacao.sh
python3 -B tests/etiquetas.py
for caso in troca-mac teclas-mac lixeira-mac ajustes-mac privacidade-mac bloqueio-mac nautilus; do
    tests/rodar.sh "tests/caso-$caso.sh"
done
tests/rodar.sh tests/caso-idiomas.sh
tests/rodar.sh tests/caso-menu-mac.sh
tests/rodar.sh tests/caso-menus-app.sh
tests/rodar.sh tests/caso-menus-compactos.sh
tests/rodar.sh tests/caso-menu-dock.sh
tests/rodar.sh tests/caso-salto.sh
tests/rodar.sh tests/caso-apps.sh
tests/rodar.sh tests/caso-ingles.sh
tests/rodar.sh tests/caso-funil.sh
tests/rodar.sh tests/caso-excedentes.sh
tests/rodar.sh tests/caso-estreita.sh
LOJA=1 ESQUEMA=prefer-light tests/rodar.sh tests/caso-estreita.sh
tests/rodar.sh tests/caso-fixadas.sh
tests/rodar.sh tests/caso-recentes.sh
tests/rodar.sh tests/caso-miniaturas.sh
tests/rodar.sh tests/caso-macos.sh
ESQUEMA=prefer-light tests/rodar.sh tests/caso-macos.sh
for caso in lateral-mac visao-mac previa-mac arrasto-mac vidro-mac janelas-gtk topo-monitores busca-mac mesas-mac cantos-mac alternar-mac; do
    tests/rodar.sh "tests/caso-$caso.sh" || exit 1
done
POSICAO=left tests/rodar.sh tests/caso-arrasto-mac.sh
POSICAO=right LOJA=1 tests/rodar.sh tests/caso-arrasto-mac.sh
POSICAO=right LOJA=1 tests/rodar.sh tests/caso-miniaturas.sh
ESQUEMA=prefer-light LOJA=1 tests/rodar.sh tests/caso-lateral-mac.sh
tests/rodar.sh tests/caso-tote.sh
tests/rodar.sh tests/caso-monitores.sh
tests/rodar.sh tests/caso-bloqueio-mac.sh
LOJA=1 tests/rodar.sh tests/caso-macos.sh
```

Os testes de barra usam dois monitores virtuais e uma tela estreita com texto ampliado. A refração e o desfoque são da dock. As demais superfícies compartilham cores, bordas e sombras. A busca usa miniaturas em cache. O portal pessoal foi aberto e cancelado. A seleção positiva foi testada em sessão isolada. Os itens de janela marcados referem-se ao [estilo GTK opcional](integracoes-macos.md#janelas-gtk-opcionais).

Na captura escura sem janela de 1920 × 1080 a 100%, o topo da busca passou de 274 para 128 px. O quadro de referência do vídeo Spotlight da Apple em 1 s tem o campo perto de 130 px. O conjunto de botões à direita e a trajetória de expansão ainda precisam de comparação. O alternador usa o componente nativo do GNOME. O teste de privacidade simula os indicadores do Shell e o bloqueio mantém as preferências de avisos do GNOME.

Para cada comparação visual, registre a resolução, a escala, o tema, o estado do app e o caminho das capturas. Uma captura isolada não comprova funcionamento, desempenho ou equivalência com o macOS.
