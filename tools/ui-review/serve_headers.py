"""Static server that applies the '/*' block of public/_headers, so browser tests run under the real CSP and security headers."""
import http.server, socketserver, sys, os
ROOT, PORT = sys.argv[1], int(sys.argv[2])
rules, cur = [], None
for line in open(os.path.join(ROOT, '_headers'), encoding='utf-8'):
    if not line.strip() or line.lstrip().startswith('#'): continue
    if not line[0].isspace(): cur = (line.strip(), []); rules.append(cur)
    else: k, v = line.strip().split(':', 1); cur[1].append((k.strip(), v.strip()))
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def end_headers(s):
        for pat, hs in rules:
            if pat == '/*':
                for k, v in hs: s.send_header(k, v)
        s.send_header('Cache-Control', 'no-store')
        super().end_headers()
    def log_message(s, *a): pass
socketserver.TCPServer.allow_reuse_address = True
with socketserver.ThreadingTCPServer(('127.0.0.1', PORT), H) as srv: srv.serve_forever()
