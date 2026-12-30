"""Simple Roboflow inference backend (zero external dependencies)."""

from __future__ import annotations

import json
import os
import re
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
STATIC = ROOT / "static"
ENV_FILE = ROOT / ".env"

MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
}


def load_env(path: Path) -> None:
    if not path.is_file():
        return
    for line in path.read_text(encoding="utf-8-sig").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def env_get(*names: str, default: str = "") -> str:
    lower = {k.lower(): v for k, v in os.environ.items()}
    for name in names:
        if lower.get(name.lower()):
            return lower[name.lower()].strip()
    return default


def split_model(raw: str, fallback_version: str = "") -> tuple[str, str]:
    raw = raw.strip().strip("/")
    parts = [p for p in raw.split("/") if p]
    if len(parts) >= 2 and parts[-1].isdigit():
        return "/".join(parts[:-1]), parts[-1]
    return raw, fallback_version.strip()


def call_roboflow(image_b64: str, model_path: str, confidence: int) -> tuple[int, dict]:
    api_key = env_get("ROBOFLOW_API_KEY")
    if not api_key:
        return 400, {"ok": False, "error": "Missing roboflow_api_key in .env"}

    encoded_path = "/".join(urllib.parse.quote(p, safe="") for p in model_path.split("/"))
    query = urllib.parse.urlencode({"api_key": api_key, "confidence": confidence})
    url = f"https://serverless.roboflow.com/{encoded_path}?{query}"

    clean_b64 = re.sub(r"^data:[^;]+;base64,", "", image_b64.strip())
    clean_b64 = re.sub(r"\s+", "", clean_b64)

    req = urllib.request.Request(
        url,
        data=clean_b64.encode("ascii"),
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=45) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return 200, {"ok": True, "modelPath": model_path, "result": data}
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="replace")
        try:
            err = json.loads(body).get("message") or body
        except json.JSONDecodeError:
            err = body or f"HTTP {exc.code}"
        if "/" not in model_path and exc.code in (400, 404, 405, 422):
            err += f" — try adding a version number (for example: {model_path}/1)."
        return exc.code, {"ok": False, "error": err}
    except Exception as exc:
        return 502, {"ok": False, "error": f"Could not reach Roboflow: {exc}"}


class Handler(BaseHTTPRequestHandler):
    def send_json(self, status: int, data: dict) -> None:
        payload = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def do_GET(self) -> None:
        path = urllib.parse.urlparse(self.path).path

        if path == "/api/config":
            model, version = split_model(
                env_get("ROBOFLOW_MODEL_ID"), env_get("ROBOFLOW_VERSION")
            )
            self.send_json(
                200,
                {
                    "hasApiKey": bool(env_get("ROBOFLOW_API_KEY")),
                    "modelId": model,
                    "version": version,
                },
            )
            return

        rel = "index.html" if path in ("", "/") else path.lstrip("/")
        file_path = (STATIC / rel).resolve()
        if STATIC.resolve() not in file_path.parents or not file_path.is_file():
            self.send_json(404, {"error": "Not found"})
            return

        content = file_path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", MIME_TYPES.get(file_path.suffix, "application/octet-stream"))
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def do_POST(self) -> None:
        if urllib.parse.urlparse(self.path).path != "/api/detect":
            self.send_json(404, {"ok": False, "error": "Not found"})
            return

        length = int(self.headers.get("Content-Length", "0"))
        body = json.loads(self.rfile.read(length) or b"{}")

        image_b64 = str(body.get("image", "")).strip()
        if not image_b64:
            self.send_json(400, {"ok": False, "error": "No image provided."})
            return

        default_model, default_version = split_model(
            env_get("ROBOFLOW_MODEL_ID"), env_get("ROBOFLOW_VERSION")
        )
        model, version = split_model(
            str(body.get("modelId") or default_model),
            str(body.get("version") or default_version),
        )
        if not model:
            self.send_json(400, {"ok": False, "error": "Missing roboflow_model_id."})
            return

        model_path = f"{model}/{version}" if version else model
        confidence = max(1, min(100, int(body.get("confidence", 1))))

        status, response = call_roboflow(image_b64, model_path, confidence)
        self.send_json(status, response)

    def log_message(self, format: str, *args) -> None:
        print(f"[{self.log_date_time_string()}] {format % args}")


if __name__ == "__main__":
    load_env(ENV_FILE)
    host = env_get("HOST", default="127.0.0.1")
    port = int(env_get("PORT", default="8000"))
    server = ThreadingHTTPServer((host, port), Handler)
    print(f"Running at http://{host}:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
