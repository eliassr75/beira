// Leitura do consumo de memória, sem dependência do Shell.
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

import {unidadeDoProcesso} from './logica.js';

const SYSTEMD = 'org.freedesktop.systemd1';
const UNIDADE = 'org.freedesktop.systemd1.Unit';
const GERENTE = ['/org/freedesktop/systemd1', 'org.freedesktop.systemd1.Manager'];

export function ler(caminho) {
    try {
        return new TextDecoder().decode(GLib.file_get_contents(caminho)[1]);
    } catch {
        // O processo ou a unidade acabou, ou o kernel não oferece a medida.
        return '';
    }
}

export function raizDosApps() {
    const uid = new Gio.Credentials().get_unix_user();
    return `/sys/fs/cgroup/user.slice/user-${uid}.slice/user@${uid}.service/app.slice`;
}

export const unidadeDe = pid => unidadeDoProcesso(ler(`/proc/${pid}/cgroup`));

function pastas(caminho) {
    const nomes = [];
    try {
        const lista = Gio.File.new_for_path(caminho).enumerate_children(
            'standard::name,standard::type', Gio.FileQueryInfoFlags.NONE, null);
        for (const info of lista) {
            if (info.get_file_type() === Gio.FileType.DIRECTORY)
                nomes.push(info.get_name());
        }
    } catch {
        // Sem cgroups neste sistema: o aviso sai sem a lista de apps.
    }
    return nomes;
}

// Só conta o que fechar o app devolve: o cache de arquivos fica de fora.
export function medirUnidade(raiz, nome) {
    const medidas = ler(`${raiz}/${nome}/memory.stat`);
    const campo = c => Number(medidas.match(new RegExp(`^${c} (\\d+)`, 'm'))?.[1] ?? 0);
    return {
        nome, ram: campo('anon') + campo('shmem'),
        troca: Number(ler(`${raiz}/${nome}/memory.swap.current`)) || 0,
    };
}

export function medirUnidades(raiz) {
    return pastas(raiz)
        .flatMap(nome => nome.startsWith('app-dbus')
            ? pastas(`${raiz}/${nome}`).map(filha => `${nome}/${filha}`) : [nome])
        .map(nome => medirUnidade(raiz, nome));
}

function chamar(caminho, interfaceDbus, metodo, parametros) {
    return new Promise((resolver, falhar) => {
        Gio.DBus.session.call(SYSTEMD, caminho, interfaceDbus, metodo, parametros,
            null, Gio.DBusCallFlags.NO_AUTO_START, 3000, null, (con, res) => {
                try {
                    resolver(con.call_finish(res).recursiveUnpack());
                } catch (e) {
                    falhar(e);
                }
            });
    });
}

const daUnidade = async (caminho, campo) => {
    const [valor] = await chamar(caminho, 'org.freedesktop.DBus.Properties', 'Get',
        new GLib.Variant('(ss)', [UNIDADE, campo]));
    return valor;
};

// Os dados do serviço, se foi a própria pessoa que o criou. Os outros são do
// sistema, e pará-los poderia derrubar a sessão: devolve null.
export async function descreverServico(nome) {
    try {
        const [caminho] = await chamar(...GERENTE, 'LoadUnit', new GLib.Variant('(s)', [nome]));
        const [arquivo, descricao, estado] = await Promise.all(
            ['FragmentPath', 'Description', 'ActiveState'].map(campo => daUnidade(caminho, campo)));
        const pasta = GLib.build_filenamev([GLib.get_user_config_dir(), 'systemd', 'user', '']);
        if (!arquivo.startsWith(pasta))
            return null;
        return {
            caminho, estado,
            titulo: descricao.replace(/\s*\(.*\)$/, '') || nome.replace(/\.service$/, ''),
        };
    } catch {
        return null;
    }
}

export const servicoDaPessoa = async nome => (await descreverServico(nome))?.titulo ?? null;

// Chama `aoMudar` com o novo estado; devolve a função que para de seguir.
export function seguirServico(caminho, conhecido, aoMudar) {
    const contar = estado => {
        if (estado === conhecido)
            return;
        conhecido = estado;
        aoMudar(estado);
    };
    // O systemd só avisa das mudanças a quem pede.
    chamar(...GERENTE, 'Subscribe', null).catch(() => {});
    const id = Gio.DBus.session.signal_subscribe(SYSTEMD, 'org.freedesktop.DBus.Properties',
        'PropertiesChanged', caminho, UNIDADE, Gio.DBusSignalFlags.NONE,
        (_con, _quem, _caminho, _interface, _sinal, dados) => {
            const estado = dados.get_child_value(1).lookup_value('ActiveState', null)?.unpack();
            if (estado)
                contar(estado);
        });
    // O estado pode ter mudado entre a consulta de quem chamou e o pedido acima.
    let seguindo = true;
    daUnidade(caminho, 'ActiveState').then(estado => seguindo && contar(estado)).catch(() => {});
    return () => {
        seguindo = false;
        Gio.DBus.session.signal_unsubscribe(id);
    };
}

function pedir(metodo, nome) {
    chamar(...GERENTE, metodo, new GLib.Variant('(ss)', [nome, 'replace']))
        .catch(e => console.warn(`${metodo} ${nome}: ${e.message}`));
}

export const iniciarServico = nome => pedir('StartUnit', nome);
export const pararServico = nome => pedir('StopUnit', nome);
