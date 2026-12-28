# O que importa aqui: aconteça o que acontecer no visual, a senha continua abrindo a tela.
. "$RAIZ/tests/bloqueio-comum.sh"
js "$S.set_boolean('lock-screen-style',true); global.Tela=$T.constructor.prototype; global.certo={...Object.fromEntries(['vestir','_mudarFundo','soltarBarra'].map(n=>[n,global.Tela[n]]))}; 1" >/dev/null
quebra(){ js "global.Tela.$1=function(){ $2; throw new Error('quebra de teste'); }; 1" >/dev/null; }
conserta(){ js "Object.assign(global.Tela,global.certo); 1" >/dev/null; }
quebra _mudarFundo "this._tela._updateBackgroundEffects=()=>{throw new Error('quebra de teste')}"
bloquear; afirma 'fundo falhou: fica a tela original' "[$D.has_style_class_name('beira-bloqueio'),$D._backgroundGroup.get_first_child().get_effect('blur').enabled].join()" false,true; senha; abre 'fundo falhou: a senha abre'; espera 'e a barra volta' "$INTEIRA" true,false,true,true; conserta
quebra vestir ''; bloquear; afirma 'visual falhou inteiro: bloqueada' "$ESTADO" true,unlock-dialog; afirma 'e a barra desligada' "$NADA" false,0,0; senha; abre 'visual falhou inteiro: a senha abre'; espera 'e a barra volta depois' "$INTEIRA" true,false,true,true; conserta
# uma parte da barra que falha ao desligar tambem nao pode prender ninguem
js "$EXT._bateria.disable=()=>{throw new Error('quebra de teste')}; 1" >/dev/null; bloquear; afirma 'barra falhou ao desligar: bloqueada' "$ESTADO" true,unlock-dialog; senha; abre 'barra falhou ao desligar: a senha abre'
# o GNOME de outra versao pode nao ter estas pecas
js "Main.extensionManager.disableExtension('$UUID'); 1" >/dev/null; sleep 1; js "Main.extensionManager.enableExtension('$UUID'); 1" >/dev/null; sleep 2
quebra _mudarFundo "delete this._tela._backgroundGroup"; bloquear; senha; abre 'pecas do GNOME diferentes: a senha abre'; conserta
