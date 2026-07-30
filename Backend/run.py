"""
run.py

Standalone launcher for the Digital Earthing Monitoring System backend.
This is the entry point PyInstaller packages into the .exe - it does
NOT use `uvicorn main:app --reload`, because reload mode spawns a
subprocess that re-imports your module by string path, which breaks
once the code is bundled inside a frozen executable. Instead it passes
the FastAPI `app` object to uvicorn directly, in-process.

Build the exe with:
    pyinstaller run.spec

Or run it directly during development:
    python run.py
"""

import multiprocessing
import socket
import sys

import uvicorn

from main import app

HOST = "0.0.0.0"
PORT = 8000


def _local_ip_hint() -> str:
    """Best-effort LAN IP to show in the startup banner, so whoever
    runs the .exe knows what address to put in the ESP32's Config.h
    and the frontend's .env - falls back to 'localhost' if it can't
    be determined (e.g. no active network interface)."""
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "localhost"


def main() -> None:
    ip_hint = _local_ip_hint()

    print("=" * 60)
    print(" Digital Earthing Monitoring System - Backend")
    print("=" * 60)
    print(f" Listening on:      http://{HOST}:{PORT}")
    print(f" LAN address:       http://{ip_hint}:{PORT}")
    print(f" API docs:          http://{ip_hint}:{PORT}/docs")
    print(f" Health check:      http://{ip_hint}:{PORT}/api/v1/health")
    print("-" * 60)
    print(" Point the ESP32's SERVER_HOST (Config.h) and the")
    print(" frontend's  (.env) at the LAN address")
    print(" above. Press CTRL+C to stop the server.")
    print("=" * 60)

    # workers=1 and reload=False are required in a frozen exe: extra
    # worker processes rely on re-importing "main:app" by string, which
    # has no source file to find once bundled by PyInstaller.
    uvicorn.run(
        app,
        host=HOST,
        port=PORT,
        workers=1,
        reload=False,
        log_level="info",
    )


if __name__ == "__main__":
    # Required on Windows before any other multiprocessing-related code
    # runs, so the frozen exe doesn't spawn infinite copies of itself.
    multiprocessing.freeze_support()

    try:
        main()
    except KeyboardInterrupt:
        print("\nShutting down...")
        sys.exit(0)
