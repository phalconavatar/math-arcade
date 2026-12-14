"""Local preview server that never lets the browser cache, so edits always show. Run: python tests/serve.py"""
import functools, http.server, pathlib

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

root = str(pathlib.Path(__file__).resolve().parent.parent)
http.server.ThreadingHTTPServer(('127.0.0.1', 8124), functools.partial(NoCache, directory=root)).serve_forever()
