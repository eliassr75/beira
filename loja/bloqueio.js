// O bloqueio de tela desativa a extensão, e nada fica na memória depois disso:
// o que foi copiado e o estado das janelas começam de novo no desbloqueio.
export const guardar = () => false;
export const retomar = () => undefined;
