from __future__ import annotations

import socket
import threading
import time
import webbrowser

from waitress import serve

from app import app


HOST = "127.0.0.1"
START_PORT = 8080


def find_free_port() -> int:
    for port in range(START_PORT, START_PORT + 100):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            try:
                sock.bind((HOST, port))
            except OSError:
                continue
            return port
    raise OSError(f"No free port found from {START_PORT} to {START_PORT + 99}.")


def wait_for_server(port: int) -> None:
    for _ in range(60):
        try:
            with socket.create_connection((HOST, port), timeout=0.2):
                webbrowser.open(f"http://{HOST}:{port}")
                return
        except OSError:
            time.sleep(0.2)


if __name__ == "__main__":
    port = find_free_port()
    threading.Thread(target=wait_for_server, args=(port,), daemon=True).start()
    serve(app, host=HOST, port=port)
