. "$RAIZ/tests/bloqueio-comum.sh"
FUNDO="(()=>{let g=$D._backgroundGroup.get_children(), s=g.filter(f=>f.style_class==='beira-bloqueio-sombra'); return [g[0].get_effect('blur').enabled,s.length,s[0]?.opacity??'',g.at(-1)===s[0]].join()})()"
js "$S.set_boolean('lock-screen-style',true); $S.set_boolean('quick-note',true); 1" >/dev/null; sleep .5
bloquear; afirma 'bloqueada' "$ESTADO" true,unlock-dialog; foto bloqueio-relogio
afirma 'a barra se desliga inteira, como sempre' "$NADA" false,0,0
afirma 'a extensao continua so com o visual' "[$EXT._ligada,$D.has_style_class_name('beira-bloqueio')].join()" false,true
afirma 'papel de parede sem desfoque' "$FUNDO" false,1,112,true
js "global.tecla(0xffeb,0xffe1,0x6e)" >/dev/null; sleep .5; afirma 'os atalhos da barra nao funcionam bloqueados' "!!Main.panel.statusArea['chromeos-nota']" false
senha; sleep .4; foto bloqueio-senha; afirma 'com a senha, o fundo escurece' "$FUNDO" false,1,153,true
afirma 'o campo de senha recebe o teclado' "$D._authPrompt._entry.contains(global.stage.key_focus)" true
digitar errada; sleep 1.5; afirma 'senha errada nao abre' "$ESTADO" true,unlock-dialog; foto bloqueio-erro; espera 'e pergunta de novo' "$D._authPrompt._entry.reactive" true; sleep 1.5
abre 'senha certa abre'; espera 'a barra volta inteira' "$INTEIRA" true,false,true,true; sleep 1; foto bloqueio-volta
afirma 'nada da tela antiga fica guardado' "[$T._tela===null,!!$D].join()" true,false
grep -qx 'resposta certa' "$LOGIN" && [ "$(grep -c '^resposta' "$LOGIN")" = 2 ] && echo 'ok    as senhas chegam ao login como foram digitadas' || { echo 'FALHA senhas'; cat "$LOGIN"; FALHAS=$((FALHAS+1)); }
# varias vezes, e com notificacao
for i in 1 2 3; do js "Main.screenShield.lock(false); 1" >/dev/null; sleep .7; senha "volta $i: campo de senha"; abre "volta $i: abre"; espera "volta $i: barra inteira" "$INTEIRA" true,false,true,true; done
bloquear; avisar(){ gdbus call --session --dest org.freedesktop.Notifications --object-path /org/freedesktop/Notifications --method org.freedesktop.Notifications.Notify "$1" 0 mail-unread-symbolic 'Mensagem de teste' 'Um texto qualquer' '[]' '{}' 5000 >/dev/null; }
avisar 'App de teste'; avisar 'Outro app'; sleep 1; foto bloqueio-aviso; afirma 'notificacoes aparecem e cabem na tela' "(()=>{let n=$D._notificationsBox; let [,y]=n.get_transformed_position(); let [,c]=$D._clock.get_transformed_position(); return [n.visible,y>c+$D._clock.height-1,y+n.height<=1081].join()})()" true,true,true
# monitor ou escala mudam com a tela bloqueada: o GNOME refaz o fundo
js "$D._updateBackgrounds(); 1" >/dev/null; sleep .3; afirma 'o fundo refeito continua sem desfoque' "$FUNDO" false,1,112,true
senha; js "$D._escape(); 1" >/dev/null; sleep 1; afirma 'voltar ao relogio clareia' "$FUNDO" false,1,112,true
senha 'e a senha aparece de novo'; abre 'e abre'; sleep .5
# desativar a extensao com a tela bloqueada devolve a original
bloquear; js "Main.extensionManager.disableExtension('$UUID'); 1" >/dev/null; sleep 1; afirma 'desativada durante o bloqueio: tela original' "[$D.has_style_class_name('beira-bloqueio'),$FUNDO].join()" false,true,0,,false
senha; abre 'e abre do mesmo jeito'
semerros
