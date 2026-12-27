#!/usr/bin/env bash
# Roda todos os testes, com as partes independentes em paralelo.
cd "$(dirname "$0")"; export SAIDA_BASE=${SAIDA_BASE:-$(mktemp -d)}; mkdir -p "$SAIDA_BASE"
gjs -m logica.test.js >"$SAIDA_BASE/logica.txt" 2>&1; R=$?
gjs -m conta.test.js >"$SAIDA_BASE/conta.txt" 2>&1 || R=1
P=()
for c in barra apps ciclos janelas opcoes avisos minimizar icones launcher super previas tote clipboard menus busca; do SAIDA="$SAIDA_BASE/$c" ./rodar.sh caso-$c.sh >"$SAIDA_BASE/$c.txt" 2>/dev/null & P+=($!); done
./instalacao.sh >"$SAIDA_BASE/instalacao.txt" 2>&1 & P+=($!)
./portal.sh >"$SAIDA_BASE/portal.txt" 2>&1 & P+=($!)
for p in "${P[@]}"; do wait "$p" || R=1; done
for c in logica conta barra apps ciclos janelas opcoes avisos minimizar icones launcher super previas tote clipboard menus busca instalacao portal; do echo "== $c"; grep -E '^(ok|FALHA|falhas|Er)' "$SAIDA_BASE/$c.txt"; done
echo "saida: $SAIDA_BASE"; exit $R
