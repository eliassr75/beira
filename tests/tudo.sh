#!/usr/bin/env bash
# Roda todos os testes, com as partes independentes em paralelo.
cd "$(dirname "$0")"; export LANGUAGE=pt_BR SAIDA_BASE=${SAIDA_BASE:-$(mktemp -d)}; mkdir -p "$SAIDA_BASE"
gjs -m logica.test.js >"$SAIDA_BASE/logica.txt" 2>&1; R=$?
gjs -m conta.test.js >"$SAIDA_BASE/conta.txt" 2>&1 || R=1
gjs -m textos.test.js >"$SAIDA_BASE/textos.txt" 2>&1 || R=1
gjs -m cores.test.js >"$SAIDA_BASE/tons.txt" 2>&1 || R=1
# Cada GNOME de teste usa uns 12 avisos de arquivo (inotify). Sem sobra, ele não vê arquivos novos,
# e os apps abertos na máquina também ficam sem.
USADOS=$(find /proc/[0-9]*/fd -lname 'anon_inode:inotify' 2>/dev/null | wc -l)
CABEM=$(( ($(cat /proc/sys/fs/inotify/max_user_instances) - USADOS) / 12 ))
[ "$CABEM" -lt 1 ] && CABEM=1; [ "$CABEM" -gt 8 ] && CABEM=8
P=()
# Cada caso é um GNOME inteiro: com muitos de uma vez, as janelas demoram e os testes falham à toa.
vaga(){ while [ "$(jobs -rp | wc -l)" -ge "${JUNTOS:-$CABEM}" ]; do sleep .2; done; }
for c in barra apps ciclos janelas opcoes avisos minimizar icones launcher super previas tote clipboard menus busca emojis foco contador monitores memoria servicos cores retomar mesas celular ociosos acordado luz cantos resumo pastas volumes texto atalhos dicas alternar indicador captura atualizar bateria nota boasvindas visaogeral ingles encaixes encaixes-teclado encaixes-sozinha encaixes-monitores; do vaga; SAIDA="$SAIDA_BASE/$c" ./rodar.sh caso-$c.sh >"$SAIDA_BASE/$c.txt" 2>/dev/null & P+=($!); done
vaga; ./instalacao.sh >"$SAIDA_BASE/instalacao.txt" 2>&1 & P+=($!)
vaga; ./atualizacao.sh >"$SAIDA_BASE/atualizacao.txt" 2>&1 & P+=($!)
vaga; ./portal.sh >"$SAIDA_BASE/portal.txt" 2>&1 & P+=($!)
for p in "${P[@]}"; do wait "$p" || R=1; done
for c in logica conta textos tons barra apps ciclos janelas opcoes avisos minimizar icones launcher super previas tote clipboard menus busca emojis foco contador monitores memoria servicos cores retomar mesas celular ociosos acordado luz cantos resumo pastas volumes texto atalhos dicas alternar indicador captura atualizar bateria nota boasvindas visaogeral ingles encaixes encaixes-teclado encaixes-sozinha encaixes-monitores instalacao atualizacao portal; do echo "== $c"; grep -E '^(ok|FALHA|falhas|Er)' "$SAIDA_BASE/$c.txt"; done
echo "saida: $SAIDA_BASE"; exit $R
