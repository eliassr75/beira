import * as Main from 'resource:///org/gnome/shell/ui/main.js';

// O bloqueio de tela desativa a extensão. O que ela não teria como saber
// depois espera aqui, só na memória, até o desbloqueio.
const guardados = new Map();

// Passa false quando a tela não está bloqueada: aí, nada é guardado.
export function guardar(nome, valor) {
    if (!Main.sessionMode.isLocked)
        return false;
    guardados.set(nome, valor);
    return true;
}

export function retomar(nome) {
    const valor = guardados.get(nome);
    guardados.delete(nome);
    return valor;
}
