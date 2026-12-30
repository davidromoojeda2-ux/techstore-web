"""Abre cada historia de storybook-static en Chromium y falla si hay errores de consola o faltas de WCAG 2.2 AA.

Uso: python tools/storybook/revisar.py [carpeta para capturas]
"""
import functools
import http.server
import json
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parents[2]
SITIO = RAIZ / "storybook-static"
AXE = RAIZ / "node_modules/axe-core/axe.min.js"
REGLAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]
# El complemento de Storybook no debe ejecutar axe a la vez que esta revisión
SIN_REVISION_PROPIA = "&globals=a11y.manual:!true"
TAMANOS = {"escritorio": (1440, 900), "angosto": (320, 640)}


class Silencioso(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class Servidor(http.server.ThreadingHTTPServer):
    # Con la cola de 5 por defecto, Windows rechaza parte de los archivos que Chromium pide a la vez
    request_queue_size = 128


def revisar(pagina, direccion):
    """Devuelve las faltas de una historia ya dibujada."""
    errores = []
    anotar = lambda m: errores.append(f"consola: {m.text}") if m.type == "error" else None
    pagina.on("console", anotar)
    pagina.on("pageerror", lambda e: errores.append(f"página: {e}"))
    pagina.goto(direccion)
    pagina.wait_for_selector("#storybook-root > *", state="attached")
    pagina.evaluate("document.fonts.ready")
    pagina.add_script_tag(path=str(AXE))
    faltas = pagina.evaluate("reglas => axe.run('#storybook-root', { runOnly: reglas })", REGLAS)["violations"]
    errores += [f"{f['id']}: {f['help']} {[n['target'] for n in f['nodes']]}" for f in faltas]
    if pagina.evaluate("document.documentElement.scrollWidth > innerWidth"):
        errores.append("el contenido se sale a lo ancho")
    return errores


def main():
    capturas = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    historias = [h for h in json.loads((SITIO / "index.json").read_text("utf8"))["entries"].values() if h["type"] == "story"]
    if not historias:
        sys.exit("No hay historias que revisar")

    servidor = Servidor(("127.0.0.1", 0), functools.partial(Silencioso, directory=SITIO))
    threading.Thread(target=servidor.serve_forever, daemon=True).start()
    total = 0
    with sync_playwright() as p:
        navegador = p.chromium.launch()
        for historia in historias:
            for tamano, (ancho, alto) in TAMANOS.items():
                # Sin animaciones: a medio aparecer, un color todavía no tiene su contraste
                pagina = navegador.new_page(viewport={"width": ancho, "height": alto}, reduced_motion="reduce")
                errores = revisar(pagina, f"http://127.0.0.1:{servidor.server_port}/iframe.html?id={historia['id']}&viewMode=story{SIN_REVISION_PROPIA}")
                if capturas:
                    pagina.screenshot(path=capturas / f"{historia['id']}--{tamano}.png")
                pagina.close()
                print("FALLA" if errores else "ok   ", historia["title"], "/", historia["name"], tamano)
                for error in errores:
                    print("      ", error)
                total += len(errores)
        navegador.close()
    sys.exit(1 if total else 0)


if __name__ == "__main__":
    main()
