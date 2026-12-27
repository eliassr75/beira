import * as Main from 'resource:///org/gnome/shell/ui/main.js';

// Logo depois do login, o GNOME ainda está montando os botões das configurações
// rápidas: chama a ação quando o indicador pedido estiver no menu.
export function aoMontar(nome, dono, acao) {
    const {quickSettings} = Main.panel.statusArea;
    const grade = quickSettings.menu._grid;
    const tentar = () => {
        const indicador = quickSettings[nome];
        if (!indicador?.quickSettingsItems[0]?.get_parent())
            return;
        grade.disconnectObject(dono);
        acao(indicador);
    };
    grade.connectObject('child-added', tentar, dono);
    tentar();
}

export const desistir = dono => Main.panel.statusArea.quickSettings.menu._grid.disconnectObject(dono);
