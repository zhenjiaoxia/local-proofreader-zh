import json
import secrets
from http.server import BaseHTTPRequestHandler, HTTPServer
from engine import Checker, ROOT

PORT = 18743
token_file = ROOT / "extension/local-key.json"
if not token_file.exists():
    token_file.write_text(json.dumps(secrets.token_hex(32)), encoding="utf8")
token = json.loads(token_file.read_text(encoding="utf8"))
checker = Checker()


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        if self.path != "/check" or not secrets.compare_digest(self.headers.get("X-Local-Key", ""), token):
            return self.send_error(403)
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 500000:
                return self.send_error(413)
            text = json.loads(self.rfile.read(size))["text"]
            if not isinstance(text, str):
                return self.send_error(400)
            issues = checker.check(text)
            issues = [i for i in issues if not {i["found"], i["fix"]} <= set("他她它")]
            import re
            for match in re.finditer("成攻", text):
                start = len(text[:match.start()].encode("utf-16-le")) // 2
                issues = [i for i in issues if not start <= i["start"] < start + 2]
                issues.append(dict(start=start, end=start+2, found="成攻", fix="成功"))
            result = json.dumps(sorted(issues, key=lambda i: i["start"])).encode()
        except (ValueError, KeyError, TypeError):
            return self.send_error(400)
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(result)))
        self.end_headers()
        self.wfile.write(result)


if __name__ == "__main__":
    print("本地中文校对已就绪，关闭窗口即可停止。", flush=True)
    HTTPServer(("127.0.0.1", PORT), Handler).serve_forever()

