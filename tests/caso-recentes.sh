S="$EXT._settings"; D="$EXT._barras.principal.barra"; R="$D._recentes"
lista="$R.get_children().filter(b=>b.can_focus).map(b=>b.accessible_name).join()"
espera(){ for _ in $(seq 80); do [ "$(val "$2")" = "$3" ] && break; sleep .15; done; afirma "$1" "$2" "$3"; }
A="n=>imports.gi.Shell.AppSystem.get_default().lookup_app('org.cros.'+n+'.desktop')"
espera 'apps de teste conhecidos' "['Um','Dois','Tres','Quatro'].every(n=>($A)(n))" true
js "$S.set_string('shelf-layout','macos')" >/dev/null; sleep .8
afirma 'recentes opcionais' "$S.get_boolean('dock-recent-apps')" false
js "$S.set_boolean('dock-recent-apps',true)" >/dev/null
for n in Um Dois Tres Quatro; do
    janela "org.cros.$n" 1
    espera "abriu $n" "($A)('$n').get_windows().length" 1
    js "($A)('$n').request_quit(); 1" >/dev/null
    espera "fechou $n" "($A)('$n').get_windows().length" 0
done
sleep .8
afirma 'so tres recentes, em ordem' "$lista" 'App Quatro,App Tres,App Dois'
foto recentes
$G org.gnome.shell favorite-apps "['org.cros.Dois.desktop']"; sleep .6
afirma 'nao repete favoritos' "$lista" 'App Quatro,App Tres'
js "$R.get_first_child()?.emit('clicked',1); 1" >/dev/null
espera 'clique reabre' "($A)('Quatro').get_windows().length" 1
afirma 'nao repete aberto' "$lista" 'App Tres'
js "$S.set_boolean('dock-recent-apps',false)" >/dev/null
afirma 'desligar limpa' "$R.get_n_children()" 0
js "$S.set_boolean('dock-recent-apps',true)" >/dev/null
afirma 'religar nao recupera historico' "$R.get_n_children()" 0
if grep -nE "$UUID|already disposed|JS ERROR|CRITICAL" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
