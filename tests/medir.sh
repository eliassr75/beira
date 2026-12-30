# Quadros, processador e memória. Uso: MODO=chromeos|macos|economia tests/rodar.sh tests/medir.sh
# Com SEM_EXTENSAO=1, mede o GNOME puro. O processador é o tempo gasto pelo Shell, em % de um núcleo.
S="$EXT._settings"; TIQUE=$(getconf CLK_TCK)
janela org.cros.Um 1; janela org.cros.Dois 1; sleep 2.5
if [ "${SEM_EXTENSAO:-0}" = 0 ]; then
    [ "$MODO" != chromeos ] && js "$S.set_string('shelf-layout','macos'); 1" >/dev/null
    [ "$MODO" = semvidro ] && js "$S.set_boolean('dock-blur',false); 1" >/dev/null
    [ "$MODO" = economia ] && js "$S.set_boolean('dock-power-save',true); 1" >/dev/null
fi
sleep 2
cpu(){ awk '{print $14+$15}' "/proc/$PID/stat"; }
# Tempo dos motores 3D da placa, em ns. Cada cliente aparece em vários descritores: conta uma vez.
gpu(){ cat /proc/$PID/fdinfo/* 2>/dev/null | awk '/^drm-client-id:/{c=$2} /^drm-engine-(render|gfx):/{v[c]=$2} END{for(i in v)s+=v[i]; printf "%.0f", s}'; }
trecho(){ # nome segundos acao(js, repetida)
    local a b t0 t1
    js 'global.q=[]; global.qid=global.stage.connect("after-paint",()=>global.q.push(imports.gi.GLib.get_monotonic_time()/1000)); 1' >/dev/null
    local g; g=$(gpu); a=$(cpu); t0=$(date +%s%N); while [ $(( ($(date +%s%N)-t0)/1000000 )) -lt "$2000" ]; do [ -n "$3" ] && js "$3" >/dev/null; sleep .45; done
    t1=$(date +%s%N); b=$(cpu); g=$(( $(gpu) - g ))
    printf '%-10s %-9s cpu %5.1f%%  gpu %5.1f%%  %s\n' "${MODO:-gnome}" "$1" "$(echo "scale=3; ($b-$a)*100/$TIQUE/(($t1-$t0)/1000000000)" | bc)" "$(echo "scale=3; $g*100/($t1-$t0)" | bc)" \
        "$(val 'global.stage.disconnect(global.qid); const d=global.q.slice(1).map((v,i)=>v-global.q[i]).filter(v=>v<100).sort((a,b)=>a-b); const p=f=>d.length?d[Math.floor((d.length-1)*f)].toFixed(1):"-"; `quadros ${global.q.length} mediana ${p(.5)} ms p95 ${p(.95)} ms`')"
}
trecho parado 8 ''
trecho visao 8 'Main.overview.toggle(); 1'
if [ "${SEM_EXTENSAO:-0}" = 0 ] && [ "$MODO" != chromeos ]; then
    D="$EXT._barras.principal.barra"
    trecho zoom 6 "const [x]=$D.painel.get_transformed_position(); $D._onda(x+Math.random()*$D.painel.width); 1"
fi
# O coletor do JavaScript devolve a memória aos poucos: medir logo depois soma o que já não se usa.
for _ in 1 2 3 4; do js 'imports.system.gc(); 1' >/dev/null; sleep 1; done
printf '%-10s memoria %s MB\n' "${MODO:-gnome}" "$(awk '/^Pss:/{print int($2/1024)}' "/proc/$PID/smaps_rollup")"
