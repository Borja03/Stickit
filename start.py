#!/usr/bin/env python3
"""Arranca un servidor local y abre el Studio (los módulos ES no funcionan con doble clic en index.html)."""
import http.server, socketserver, webbrowser, os, sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def log_message(self, *a): pass
socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(('127.0.0.1', PORT), H) as s:
    url = f'http://localhost:{PORT}/'
    print('StickKit Studio en', url, '(Ctrl+C para salir)')
    webbrowser.open(url)
    try: s.serve_forever()
    except KeyboardInterrupt: pass
