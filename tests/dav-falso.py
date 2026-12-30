# Um servidor WebDAV mínimo, só para o teste: listar, ler e gravar numa pasta. Uso: dav-falso.py <pasta> <arquivo-da-porta>
import sys, urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

RAIZ = Path(sys.argv[1]).resolve()


class Dav(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def alvo(self, caminho=None):
        p = (RAIZ / urllib.parse.unquote(urllib.parse.urlparse(caminho or self.path).path).strip('/')).resolve()
        return p if p == RAIZ or RAIZ in p.parents else RAIZ / 'nao-existe'

    def responder(self, codigo, corpo=b'', **campos):
        self.send_response(codigo)
        for nome, valor in campos.items():
            self.send_header(nome.replace('_', '-'), valor)
        self.send_header('Content-Length', str(len(corpo)))
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(corpo)

    def corpo(self):
        if self.headers.get('Transfer-Encoding') == 'chunked':
            dados = b''
            while n := int(self.rfile.readline(), 16):
                dados += self.rfile.read(n)
                self.rfile.readline()
            self.rfile.readline()
            return dados
        return self.rfile.read(int(self.headers.get('Content-Length') or 0))

    def do_OPTIONS(self):
        self.corpo()
        self.responder(200, DAV='1', Allow='OPTIONS, GET, HEAD, PUT, PROPFIND, MKCOL, MOVE, DELETE')

    def do_PROPFIND(self):
        self.corpo()
        p = self.alvo()
        if not p.exists():
            return self.responder(404)
        itens = [p] + (sorted(p.iterdir()) if p.is_dir() and self.headers.get('Depth') != '0' else [])
        xml = '<?xml version="1.0"?><D:multistatus xmlns:D="DAV:">'
        for i in itens:
            href = '/' + urllib.parse.quote(str(i.relative_to(RAIZ))).replace('.', '', 1 if i == RAIZ else 0)
            tipo = '<D:collection/>' if i.is_dir() else ''
            xml += (f'<D:response><D:href>{href}</D:href><D:propstat><D:prop><D:resourcetype>{tipo}</D:resourcetype>'
                    f'<D:getcontentlength>{i.stat().st_size}</D:getcontentlength></D:prop>'
                    '<D:status>HTTP/1.1 200 OK</D:status></D:propstat></D:response>')
        self.responder(207, (xml + '</D:multistatus>').encode(), Content_Type='application/xml')

    def do_GET(self):
        p = self.alvo()
        self.responder(200, p.read_bytes() if p.is_file() else b'') if p.exists() else self.responder(404)

    do_HEAD = do_GET

    def do_PUT(self):
        self.alvo().write_bytes(self.corpo())
        self.responder(201)

    def do_MOVE(self):
        self.corpo()
        self.alvo().rename(self.alvo(self.headers['Destination']))
        self.responder(201)

    def do_DELETE(self):
        self.corpo()
        self.alvo().unlink(missing_ok=True)
        self.responder(204)

    def log_message(self, *_):
        pass


servidor = ThreadingHTTPServer(('127.0.0.1', 0), Dav)
Path(sys.argv[2]).write_text(str(servidor.server_port))
servidor.serve_forever()
