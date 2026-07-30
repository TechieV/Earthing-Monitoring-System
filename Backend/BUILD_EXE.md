# Packaging the Backend as a Standalone .exe

This turns the FastAPI backend into a single `EarthingMonitorBackend.exe`
that runs on a Windows machine with **no Python installation required** —
useful for a professional/client delivery where you don't want to hand
someone a `pip install` step.

## Why not just `pyinstaller main.py`?

Running `pyinstaller` directly against `main.py` looks like it should
work, but breaks in a specific way: Uvicorn's `reload=True` and
multi-worker modes re-import your app by the string `"main:app"`,
looking for `main.py` on disk. Inside a frozen .exe there is no
`main.py` file to find, so the app crashes on startup with an import
error the moment more than one worker/reload tries to spin up.

`run.py` avoids this by importing the FastAPI `app` object directly and
passing it straight to `uvicorn.run(app, ...)` with `reload=False` and
`workers=1` — everything runs in a single process, in-memory, exactly
like it does under `python run.py` today.

## Files involved

| File                        | Purpose                                             |
|-----------------------------|------------------------------------------------------|
| `run.py`                    | Entry point PyInstaller actually packages            |
| `earthing_backend.spec`     | Build spec with the Uvicorn/FastAPI hidden imports   |
| `build_exe.bat`              | One-click Windows build script                       |
| `requirements.txt`           | Now includes `pyinstaller`                           |

## Build steps (on a Windows machine)

1. Install Python 3.10+ if it isn't already on the machine you're building on (the *build* machine needs Python; the machine that *runs* the resulting .exe does not).
2. Open a terminal in the `Backend/` folder.
3. Run:
   ```bat
   build_exe.bat
   ```
   This installs dependencies (including PyInstaller) and produces:
   ```
   dist\EarthingMonitorBackend.exe
   ```
4. Copy `EarthingMonitorBackend.exe` to wherever you're deploying it. It's fully self-contained — no `main.py`, `security.py`, or `requirements.txt` need to travel with it.

If the build machine has no Python installed, install Python 3.10+ first or use another Windows machine that does have Python.

### Offline build machine

If the build machine has no internet, first create a local wheel cache on an internet-connected Windows machine:

1. In the `Backend/` folder on the internet-connected machine, create a new directory called `packages`.
2. Run:
   ```bat
   pip download -r requirements.txt -d packages
   ```
3. Copy the entire `Backend/` folder (including `packages`) to the offline build machine.
4. Run `build_exe.bat` on the offline build machine. The script will detect the `packages` directory and install dependencies from it.

If you already have the wheels locally but not a `packages` directory, create one and put the downloaded wheel files there.

### Offline target machine

The resulting `.exe` is a standalone Windows application and can run on a PC without internet access. The offline machine only needs to be able to execute the `.exe` and allow network connections on the port it listens on.

If the machine you are building on also has no internet, build on another Windows machine with internet access and transfer the generated executable, or install the required Python packages and `pyinstaller` from local wheel files before running `build_exe.bat`.

## Running it

Double-click the exe, or run it from a terminal to see the startup banner:

```
============================================================
 Digital Earthing Monitoring System - Backend
============================================================
 Listening on:      http://0.0.0.0:8000
 LAN address:       http://192.168.1.50:8000
 API docs:          http://192.168.1.50:8000/docs
 Health check:      http://192.168.1.50:8000/api/v1/health
------------------------------------------------------------
 Point the ESP32's SERVER_HOST (Config.h) and the
 frontend's VITE_API_BASE_URL (.env) at the LAN address
 above. Press CTRL+C to stop the server.
============================================================
```

Use the printed **LAN address** (not `localhost`) for `SERVER_HOST` in
the ESP32's `Config.h` and for `VITE_API_BASE_URL` in the frontend's
`.env`, since the ESP32 and the browser are separate devices on the
network.

## Things worth knowing before you ship it

- **Windows Defender / antivirus false positives**: PyInstaller
  onefile executables are commonly (and incorrectly) flagged by some
  antivirus engines because the packing technique resembles what
  malware droppers do. This is a known PyInstaller issue, not a
  problem with your code. If it's flagged, you may need to sign the
  exe with a code-signing certificate for a fully "professional,"
  warning-free delivery, or switch to `onefile=False` (a folder of
  files instead of a single exe) which triggers fewer heuristics.
- **Firewall prompt**: Windows will likely prompt to allow the exe
  through the firewall on first run (it's listening on port 8000)
  — that's expected, not a bug.
- **Auto-start as a Windows service**: if the client wants this
  running persistently in the background rather than in a console
  window, consider wrapping the exe with **NSSM** (Non-Sucking
  Service Manager) or Windows Task Scheduler (run at log-on). Ask if
  you'd like this set up — it's a different packaging step from the
  exe itself.
- **Changing the port**: `HOST`/`PORT` are constants at the top of
  `run.py`. Edit and rebuild if you need a port other than 8000.
