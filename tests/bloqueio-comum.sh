# Bloquear e digitar, para os casos caso-bloqueio*. O login é o de mentira; veja sessao.sh.
S="$EXT._settings"; D=Main.screenShield._dialog; T="$EXT._telaBloqueio"
js "global.vk=imports.gi.Clutter.get_default_backend().get_default_seat().create_virtual_device(imports.gi.Clutter.InputDeviceType.KEYBOARD_DEVICE); global.tecla=(...ks)=>{let t=global.get_current_time()*1000; ks.forEach(k=>global.vk.notify_keyval(t,k,1)); ks.reverse().forEach(k=>global.vk.notify_keyval(t+1000,k,0));}; 1" >/dev/null
espera(){ for _ in $(seq 60); do [ "$(val "$2")" = "$3" ] && break; sleep .15; done; afirma "$1" "$2" "$3"; }
# O escurecimento da tela, ao bloquear, sai de cena para as fotos.
bloquear(){ js "Main.screenShield.lock(false); 1" >/dev/null; sleep 1; js "Main.screenShield._shortLightbox.lightOff(); 1" >/dev/null; sleep .8; }
digitar(){ local i; for ((i=0;i<${#1};i++)); do js "global.tecla('${1:i:1}'.charCodeAt(0))" >/dev/null; done; js "global.tecla(0xff0d)" >/dev/null; }
senha(){ js "global.tecla(0x20)" >/dev/null; espera "${1:-a tecla mostra o campo de senha}" "!!$D?._authPrompt?._entry?.mapped" true; sleep .5; }
ESTADO="[Main.screenShield.locked,Main.sessionMode.currentMode].join()"
abre(){ digitar certa; espera "$1" "$ESTADO" false,ubuntu; }
INTEIRA="[Main.panel.has_style_class_name('chromeos-shelf'),Main.panel.has_style_class_name('beira-bloqueio'),!!Main.panel.statusArea['chromeos-tote'],Main.layoutManager.panelBox.y>900].join()"
NADA="[Main.panel.has_style_class_name('chromeos-shelf'),Object.keys(Main.panel.statusArea).filter(p=>p.startsWith('chromeos')&&Main.panel.statusArea[p]).length,Main.layoutManager.panelBox.y].join()"
semerros(){ if grep -nE "$UUID|already disposed|JS ERROR|telabloqueio" "$SAIDA/shell.log" | grep -vE "${1:-^$}" | head -8 | grep .; then echo 'FALHA erros no log'; FALHAS=$((FALHAS+1)); else echo 'ok    log sem erros da extensao'; fi; }
