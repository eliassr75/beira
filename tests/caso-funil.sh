S="$EXT._settings"
js "$S.set_string('shelf-layout','macos')" >/dev/null; sleep 1
janela org.cros.Funil 1; sleep 2
js 'global.wFunil=global.display.focus_window; global.aFunil=global.wFunil.get_compositor_private(); 1' >/dev/null
amostra(){
    js "global.curvou=false; global.wFunil.$1(); imports.gi.GLib.timeout_add(0,120,()=>{global.curvou=global.aFunil.get_effect('beira-funil')?.forca>0; return false}); 1" >/dev/null
    sleep .8
    afirma "$1 com curva" "global.curvou" "$2"
    afirma "$1 limpa efeito" "!!global.aFunil.get_effect('beira-funil')" false
}
# Congela a transição somente na sessão de teste para capturar a janela em movimento.
js "global.wFunil.minimize(); 1" >/dev/null; sleep .7; foto fundo
js "global.wFunil.unminimize(); imports.gi.GLib.timeout_add(0,210,()=>{global.mov=['x','y','scale-x','scale-y','opacity'].map(n=>global.aFunil.get_transition(n)).filter(Boolean); for (const m of global.mov) m.pause(); return false}); 1" >/dev/null
sleep .5; foto funil
js "global.aFunil.get_effect('beira-funil').enabled=false; 1" >/dev/null; sleep .3; foto sem
js 'for (const m of global.mov) m.start(); 1' >/dev/null; sleep .7
# O quadro curvo precisa mostrar parte da janela, sem sumir nem ficar retangular.
if gjs -c '
    const ler = nome => imports.gi.GdkPixbuf.Pixbuf.new_from_file(ARGV[0]+"/"+nome+".png").get_pixels();
    const fundo = ler("fundo"), curva = ler("funil"), reta = ler("sem");
    let iguais = 0, diferentes = 0;
    for (let i = 0; i < fundo.length; i += 4) {
        if (Math.abs(reta[i] - fundo[i]) < 60)
            continue;
        if (Math.abs(curva[i] - reta[i]) < 20)
            iguais++;
        if (Math.abs(curva[i] - fundo[i]) < 20)
            diferentes++;
    }
    const parte = iguais / (iguais + diferentes);
    imports.system.exit(parte > 0.15 && parte < 0.88 && iguais > 500 ? 0 : 1);
' "$SAIDA"; then echo 'ok    janela visivel e afunilada'; else echo 'FALHA renderizacao do funil'; FALHAS=$((FALHAS+1)); fi
amostra minimize true
amostra unminimize true
js "$S.set_boolean('dock-funnel',false)" >/dev/null
amostra minimize false
amostra unminimize false
js "$S.reset('dock-funnel')" >/dev/null
js "$S.set_boolean('dock-power-save',true)" >/dev/null
amostra minimize false
amostra unminimize false
js "$S.reset('dock-power-save')" >/dev/null
$G org.gnome.desktop.interface enable-animations false; sleep .4
amostra minimize false
amostra unminimize false
if grep -nE "$UUID|already disposed|JS ERROR|CRITICAL" "$SAIDA/shell.log" | head -8 | grep .; then FALHAS=$((FALHAS+1)); fi
