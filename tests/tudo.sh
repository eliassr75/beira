#!/usr/bin/env bash
# Roda todos os testes, com as partes independentes em paralelo.
# Com LOJA=1, testa o pacote do site de extensões, sem o que ele não tem.
cd "$(dirname "$0")"; export LANGUAGE=pt_BR SAIDA_BASE=${SAIDA_BASE:-$(mktemp -d)}; mkdir -p "$SAIDA_BASE"
CASOS='barra macos central-mac widgets paginas-mac palco-mac placas-mac escalas-mac mista-mac acesso-mac gestos-mac menu-janela arquivos-mac trajetoria-mac troca-mac teclas-mac lixeira-mac ajustes-mac privacidade-mac topo-monitores vidro-mac busca-mac menus-app menus-compactos estreita salto menu-dock miniaturas recentes fixadas funil menu-mac excedentes idiomas apps ciclos janelas opcoes avisos minimizar icones launcher super previas tote clipboard menus busca emojis foco contador monitores memoria recursos tarefas lembretes perfis salvas prefs servicos programas cores nautilus janelas-gtk retomar mesas mesas-mac celular ociosos acordado luz cantos cantos-mac resumo pastas volumes texto atalhos dicas alternar alternar-mac indicador captura atualizar bateria nota boasvindas visaogeral visao-mac previa-mac arrasto-mac lateral-mac ingles loja bloqueio bloqueio-falhas bloqueio-desligado bloqueio-nautilus bloqueio-mac bloqueio-privado encaixes encaixes-teclado encaixes-sozinha encaixes-monitores'
SOLTOS='logica conta textos tons copia sons'; FORA='instalacao atualizacao portal'
if [ "${LOJA:-0}" = 1 ]; then CASOS=$(tr ' ' '\n' <<<"$CASOS" | grep -vxE 'arquivos-mac|atualizar|icones|nautilus|janelas-gtk|bloqueio|bloqueio-falhas|bloqueio-nautilus|bloqueio-mac'); FORA=''; fi
gjs -m logica.test.js >"$SAIDA_BASE/logica.txt" 2>&1; R=$?
gjs -m conta.test.js >"$SAIDA_BASE/conta.txt" 2>&1 || R=1
gjs -m textos.test.js >"$SAIDA_BASE/textos.txt" 2>&1 || R=1
gjs -m cores.test.js >"$SAIDA_BASE/tons.txt" 2>&1 || R=1
GSETTINGS_BACKEND=memory gjs -m copia.test.js >"$SAIDA_BASE/copia.txt" 2>&1 || R=1
GSETTINGS_BACKEND=memory gjs -m sons.test.js >"$SAIDA_BASE/sons.txt" 2>&1 || R=1
# Cada GNOME de teste usa uns 12 avisos de arquivo (inotify). Sem sobra, ele não vê arquivos novos,
# e os apps abertos na máquina também ficam sem.
USADOS=$(find /proc/[0-9]*/fd -lname 'anon_inode:inotify' 2>/dev/null | wc -l)
CABEM=$(( ($(cat /proc/sys/fs/inotify/max_user_instances) - USADOS - 8) / 12 ))
[ "$CABEM" -lt 1 ] && CABEM=1; [ "$CABEM" -gt 8 ] && CABEM=8
[ "${JUNTOS:-$CABEM}" -lt "$CABEM" ] && CABEM=$JUNTOS
P=()
# Cada caso é um GNOME inteiro: com muitos de uma vez, as janelas demoram e os testes falham à toa.
vaga(){ while [ "$(jobs -rp | wc -l)" -ge "$CABEM" ]; do sleep .2; done; }
for c in $CASOS; do vaga; SAIDA="$SAIDA_BASE/$c" ./rodar.sh caso-$c.sh >"$SAIDA_BASE/$c.txt" 2>/dev/null & P+=($!); done
for c in $FORA; do vaga; ./$c.sh >"$SAIDA_BASE/$c.txt" 2>&1 & P+=($!); done
for p in "${P[@]}"; do wait "$p" || R=1; done
for c in $SOLTOS $CASOS $FORA; do echo "== $c"; grep -E '^(ok|FALHA|falhas|Er)' "$SAIDA_BASE/$c.txt"; done
echo "saida: $SAIDA_BASE"; exit $R
