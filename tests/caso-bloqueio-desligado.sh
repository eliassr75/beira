. "$RAIZ/tests/bloqueio-comum.sh"
for _ in 1 2; do bloquear
afirma 'opcao desligada: tela original' "[$D.has_style_class_name('beira-bloqueio'),$D._backgroundGroup.get_first_child().get_effect('blur').radius].join()" false,90
afirma 'e a barra desligada' "$NADA" false,0,0
senha; abre 'a senha abre'; espera 'a barra volta inteira' "$INTEIRA" true,false,true,true; done; foto desligado-volta
semerros
if [ "$LOJA" = 0 ]; then
js "imports.gi.St.Settings; $S.set_boolean('lock-screen-style',true); 1" >/dev/null; gsettings set org.gnome.desktop.a11y.interface high-contrast true; sleep 1; bloquear
afirma 'alto contraste: tela original' "$D.has_style_class_name('beira-bloqueio')" false; senha; abre 'e a senha abre'
fi
