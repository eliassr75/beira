import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

import {lerFixados} from './logica.js';

// As gravações vão uma de cada vez, e uma leitura espera a gravação pendente.
let fila = Promise.resolve();

function chamar(arquivo, metodo, ...argumentos) {
    return new Promise((resolve, reject) => {
        arquivo[`${metodo}_async`](...argumentos, (a, res) => {
            try {
                resolve(a[`${metodo}_finish`](res));
            } catch (e) {
                reject(e);
            }
        });
    });
}

// Itens que a pessoa fixou. São os únicos do histórico gravados em disco, num
// arquivo que só ela pode ler.
export class Fixados {
    constructor() {
        this.itens = [];
        this._arquivo = Gio.File.new_for_path(
            GLib.build_filenamev([GLib.get_user_data_dir(), 'chromeos-shelf', 'fixados.json']));
    }

    async carregar() {
        await fila;
        let texto;
        try {
            const [, conteudo] = await chamar(this._arquivo, 'load_contents', null);
            texto = new TextDecoder().decode(conteudo);
        } catch (e) {
            if (!e.matches?.(Gio.IOErrorEnum, Gio.IOErrorEnum.NOT_FOUND))
                console.warn(`Itens fixados indisponíveis: ${e.message}`);
            return;
        }
        try {
            const lidos = lerFixados(texto);
            // O que foi fixado durante a leitura continua valendo.
            this.itens = [...lidos.filter(i => !this.tem(i)), ...this.itens];
        } catch (e) {
            console.warn(`Itens fixados ilegíveis, guardados em fixados.json.invalido: ${e.message}`);
            const copia = Gio.File.new_for_path(`${this._arquivo.get_path()}.invalido`);
            this._arquivo.move(copia, Gio.FileCopyFlags.OVERWRITE, null, null);
        }
    }

    tem({tipo, chave}) {
        return this.itens.some(i => i.tipo === tipo && i.chave === chave);
    }

    adicionar({tipo, texto, chave}) {
        this.itens = [...this.itens, {tipo, texto, chave}];
        this._gravar();
    }

    remover(item) {
        this.itens = this.itens.filter(i => i !== item);
        this._gravar();
    }

    _gravar() {
        const bytes = new GLib.Bytes(new TextEncoder().encode(JSON.stringify(this.itens)));
        fila = fila.then(async () => {
            GLib.mkdir_with_parents(this._arquivo.get_parent().get_path(), 0o700);
            await new Promise((resolve, reject) => {
                this._arquivo.replace_contents_bytes_async(bytes, null, false,
                    Gio.FileCreateFlags.PRIVATE | Gio.FileCreateFlags.REPLACE_DESTINATION, null, (a, res) => {
                        try {
                            resolve(a.replace_contents_finish(res));
                        } catch (e) {
                            reject(e);
                        }
                    });
            });
        }).catch(e => console.warn(`Não foi possível gravar os itens fixados: ${e.message}`));
    }
}
