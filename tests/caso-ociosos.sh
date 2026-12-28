O="$EXT._ociosos"; S="$EXT._settings"; AV="Main.messageTray.getSources().flatMap(s=>s.notifications)"; T="$AV.map(n=>n.title).join('|')"
U="$XDG_CONFIG_HOME/systemd/user"; mkdir -p "$U"; echo '[Service]' >"$U/gerador.service"
gjs -m "$RAIZ/tests/systemd-falso.js" gerador.service "$U" & FALSO=$!; sleep 1
gdbus call --session --dest org.freedesktop.systemd1 --object-path /org/freedesktop/systemd1 --method org.freedesktop.systemd1.Manager.StartUnit gerador.service replace >/dev/null; sleep 1.2
R=$(mktemp -d); mkdir "$R/gerador.service"; echo 'anon 1073741824' >"$R/gerador.service/memory.stat"; echo 18253611008 >"$R/gerador.service/memory.swap.current"
CPU=10; REL=0
prepara(){ js "$O._raiz='$R'; $O._agora=()=>global.rel; global.feito=''; $O._pararServico=n=>{global.feito+='parou '+n}; $O._iniciarServico=n=>{global.feito+='ligou '+n}; 1" >/dev/null; }
# passa(minutos, segundos de CPU por minuto)
passa(){ for _ in $(seq "$1"); do CPU=$((CPU+$2)); REL=$((REL+60)); echo "usage_usec ${CPU}000000" >"$R/gerador.service/cpu.stat"; js "global.rel=$REL; $O._verificar(); 1" >/dev/null; done; sleep .4; }
afirma 'sem programas escolhidos, nem mede' "$O._id" 0
js "$S.set_strv('service-toggles',['gerador.service']); $S.set_int('idle-minutes',10); 1" >/dev/null; prepara
afirma 'com um escolhido, mede de minuto em minuto' "$O._id>0" true
passa 10 1; afirma 'antes do tempo, nada' "$T" ''
passa 1 1; sleep .6; foto ociosos; afirma 'parado pelo tempo escolhido: avisa' "$T" 'Gerador de teste está parado há 10 min'
afirma 'diz quanto ocupa' "$AV[0].body.includes('18,0 GB')" true
passa 12 0; afirma 'nao repete o aviso' "$AV.length" 1
passa 1 60; afirma 'voltou a trabalhar: o aviso some' "$AV.length" 0
passa 10 0; afirma 'parou de novo: avisa de novo' "$AV.length" 1
js "$AV[0].actions.find(a=>a.label==='Desligar').activate(); 1" >/dev/null; sleep .3; afirma 'Desligar desliga' "global.feito" 'parou gerador.service'
# com a tela bloqueada, o tempo parado continua valendo
passa 1 60; passa 8 0; js "let m=Main.sessionMode,v=m.isLocked; m.isLocked=true; $EXT.disable(); m.isLocked=v; $EXT.enable(); 1" >/dev/null; sleep 1; prepara
REL=$((REL+3000)); passa 1 0; passa 1 0; # No pacote do site, nada fica na memória durante o bloqueio, e a contagem recomeça.
afirma 'bloquear a tela nao zera a contagem, menos no pacote do site' "$T" "$([ "$LOJA" = 1 ] || echo 'Gerador de teste está parado há 60 min')"
js "$S.set_enum('idle-services',1); global.feito=''; 1" >/dev/null; passa 1 60; passa 10 0
afirma 'opcao de desligar sozinho' "[global.feito,$T].join()" 'parou gerador.service,Gerador de teste foi desligado'
js "$AV[0].actions[0].activate(); 1" >/dev/null; sleep .3; afirma 'e da para ligar de novo' "global.feito.endsWith('ligou gerador.service')" true
echo 'anon 1000' >"$R/gerador.service/memory.stat"; echo 0 >"$R/gerador.service/memory.swap.current"; js "global.feito=''; 1" >/dev/null
passa 1 60; passa 12 0; afirma 'programa leve e deixado em paz' "[global.feito,$AV.length].join()" ',0'
rm "$R/gerador.service/cpu.stat"; js "$O._verificar(); 1" >/dev/null; sleep .2
js "$S.set_enum('idle-services',2)" >/dev/null; afirma 'opcao desligada nao mede' "$O._id" 0
kill $FALSO; rm -r "$R"
if grep -nE "$UUID|this.bin is undefined|JS ERROR" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
