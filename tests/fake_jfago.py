"""jfa-go finto per il TestHost: GET /token/login (Basic admin:segreta) e GET /users (Bearer).
Le scadenze sono relative a ora: python tests/fake_jfago.py [stato]  (stato = file JSON con {"id": giorni} per cambiare le scadenze)."""
import base64, json, sys, time
from http.server import BaseHTTPRequestHandler, HTTPServer

USERS = {
    "11111111111111111111111111111111": ("mario", 5.5),    # → soglia 7
    "22222222222222222222222222222222": ("luigi", 0.5),    # → oggi/domani, soglia 1
    "33333333333333333333333333333333": ("anna", 30),      # troppo lontano
    "44444444444444444444444444444444": ("bob", None),     # nessuna scadenza
    "55555555555555555555555555555555": ("carla", -2),     # già scaduto
}
BASE = time.time()
STATE = sys.argv[1] if len(sys.argv) > 1 else None

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def send(self, code, obj):
        b = json.dumps(obj).encode(); self.send_response(code)
        self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        auth = self.headers.get("Authorization", "")
        if self.path == "/token/login":
            ok = auth.startswith("Basic ") and base64.b64decode(auth[6:]).decode() == "admin:segreta"
            return self.send(200, {"token": "tok123"}) if ok else self.send(401, {"error": "no"})
        if self.path == "/users":
            if auth != "Bearer tok123": return self.send(401, {})
            days = dict(USERS)
            if STATE:
                try:
                    for k, v in json.load(open(STATE)).items(): days[k] = (days[k][0], v)
                except FileNotFoundError: pass
            now = BASE; out = []
            for uid, (name, d) in days.items():
                out.append({"id": uid, "name": name, "expiry": int(now + d * 86400) if d is not None else 0, "disabled": d is not None and d < 0, "admin": False})
            return self.send(200, {"users": out, "last_page": True})
        self.send(404, {})

HTTPServer(("127.0.0.1", 5098), H).serve_forever()
