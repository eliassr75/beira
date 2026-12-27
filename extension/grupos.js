import GLib from 'gi://GLib';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {lerGrupos, listaDeNomes, nomeDeGrupoNovo} from './logica.js';

// Conjuntos de janelas guardados, para abrir tudo de uma vez no mesmo arranjo.
export class Grupos {
    constructor(reabridor) {
        this._reabridor = reabridor;
        this._arquivo = GLib.build_filenamev([GLib.get_user_data_dir(), 'chromeos-shelf', 'grupos.json']);
        this.lista = this._ler();
    }

    _ler() {
        if (!GLib.file_test(this._arquivo, GLib.FileTest.EXISTS))
            return [];
        try {
            return lerGrupos(new TextDecoder().decode(GLib.file_get_contents(this._arquivo)[1]));
        } catch (e) {
            console.warn(`Grupos ilegíveis, guardados em grupos.json.invalido: ${e.message}`);
            GLib.rename(this._arquivo, `${this._arquivo}.invalido`);
            return [];
        }
    }

    _gravar(lista) {
        try {
            GLib.mkdir_with_parents(GLib.path_get_dirname(this._arquivo), 0o700);
            GLib.file_set_contents(this._arquivo, JSON.stringify({grupos: lista}));
            this.lista = lista;
            return true;
        } catch (e) {
            Main.notifyError('Não foi possível guardar o grupo', e.message);
            return false;
        }
    }

    // As janelas da área de trabalho atual.
    _atuais() {
        const mesa = global.workspace_manager.get_active_workspace();
        return this._reabridor.medir(this._reabridor.abertas().filter(j => j.located_on_workspace(mesa)));
    }

    // Devolve a posição do grupo novo, ou -1 se não havia o que guardar.
    criar() {
        const janelas = this._atuais();
        if (!janelas.length) {
            Main.notify('Nenhum app aberto nesta área de trabalho',
                'Abra e arrume as janelas que quer guardar e tente de novo.');
            return -1;
        }
        const nome = nomeDeGrupoNovo(this.lista.map(g => g.nome));
        return this._gravar([...this.lista, {nome, janelas}]) ? this.lista.length - 1 : -1;
    }

    atualizar(i) {
        const janelas = this._atuais();
        if (janelas.length)
            this._gravar(this.lista.map((g, outro) => outro === i ? {...g, janelas} : g));
    }

    renomear(i, nome) {
        if (nome.trim())
            this._gravar(this.lista.map((g, outro) => outro === i ? {...g, nome: nome.trim()} : g));
    }

    apagar(i) {
        this._gravar(this.lista.filter((_g, outro) => outro !== i));
    }

    async abrir({nome, janelas}) {
        const faltam = await this._reabridor.abrirGrupo(janelas);
        if (faltam.length) {
            Main.notify(`${nome} abriu incompleto`,
                `Não está mais instalado: ${listaDeNomes(faltam.map(id => id.replace(/\.desktop$/, '')))}.`);
        }
    }
}
