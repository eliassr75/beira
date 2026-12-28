S="$EXT._settings"; A=org.gnome.Nautilus.desktop
selo(){ echo "(()=>{const i=$EXT._barras.principal.apps._box.get_children().map(c=>c.child).find(c=>c?.app?.get_id()==='$1'); return i._selo?.visible?i._selo.text:'nada'})()"; }
mkfifo "$SAIDA/um" "$SAIDA/dois"
gjs -m "$RAIZ/tests/contador.js" <"$SAIDA/um" >/dev/null 2>"$SAIDA/contador.txt" & gjs -m "$RAIZ/tests/contador.js" <"$SAIDA/dois" >/dev/null 2>&1 &
exec 7>"$SAIDA/um" 8>"$SAIDA/dois"; sleep 1.5
afirma 'sem aviso, sem selo' "$(selo $A)" nada
echo "$A 3 1" >&7; sleep .5; foto contador
afirma 'mostra a quantidade' "$(selo $A)" 3
afirma 'so no app certo' "$(selo org.gnome.Settings.desktop)" nada
afirma 'selo dentro da barra e sobre o icone' "(()=>{const i=$EXT._barras.principal.apps._box.get_children().map(c=>c.child).find(c=>c?.app?.get_id()==='$A'); const [x,y]=i._selo.get_transformed_position(), [ix]=i.get_transformed_position(); return [y>=1032,x>=ix,x+i._selo.width<=ix+i.width+1].join()})()" true,true,true
echo "$A 250 1" >&7; sleep .4; foto contador-muitos; afirma 'acima de 99' "$(selo $A)" 99+
echo "$A 5 0" >&7; sleep .4; afirma 'app pediu para esconder' "$(selo $A)" nada
echo "$A 4 1" >&7; echo "$A 2 1" >&8; sleep .5; afirma 'soma dois processos do mesmo app' "$(selo $A)" 6
echo "nao-existe-mesmo.desktop 9 1" >&7; sleep .3
gsettings set org.gnome.shell favorite-apps "['org.gnome.Settings.desktop','org.gnome.Nautilus.desktop']"; sleep 1.2
afirma 'icone recriado mantem o selo' "$(selo $A)" 6
exec 8>&-; sleep .7; afirma 'processo que fecha leva o seu numero' "$(selo $A)" 4
js "let m=Main.sessionMode, v=m.isLocked; m.isLocked=true; $EXT.disable(); m.isLocked=v; $EXT.enable(); 1" >/dev/null; sleep 1.5
afirma 'bloqueio de tela: continua, ou some no pacote do site' "$(selo $A)" $([ "$LOJA" = 1 ] && echo nada || echo 4)
js "let m=Main.sessionMode, v=m.isLocked; m.isLocked=true; $EXT.disable(); m.isLocked=v; 1" >/dev/null; exec 7>&-; sleep .6; js "$EXT.enable(); 1" >/dev/null; sleep 1.5
afirma 'app fechado durante o bloqueio some' "$(selo $A)" nada
gjs -m "$RAIZ/tests/contador.js" <"$SAIDA/um" >/dev/null 2>&1 & exec 7>"$SAIDA/um"; sleep 1; echo "$A 8 1" >&7; sleep .5
js "$S.set_boolean('unread-badges',false)" >/dev/null; sleep .3; afirma 'opcao desligada' "$(selo $A)" nada
js "$S.set_boolean('unread-badges',true)" >/dev/null; sleep .3; afirma 'e ligada de novo' "$(selo $A)" 8
afirma 'os apps veem quem mostra o contador' "imports.gi.Gio.DBus.session.call_sync('org.freedesktop.DBus','/org/freedesktop/DBus','org.freedesktop.DBus','NameHasOwner',new imports.gi.GLib.Variant('(s)',['com.canonical.Unity']),null,0,-1,null).deepUnpack()[0]" true
exec 7>&-
js "$EXT.disable(); $EXT.enable(); 1" >/dev/null; sleep .8
if grep -nE "$UUID|this.bin is undefined|JS ERROR" "$SAIDA/shell.log" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi
