# earthing_backend.spec
#
# Build with:  pyinstaller earthing_backend.spec
# Output:      dist/EarthingMonitorBackend.exe  (Windows)
#              dist/EarthingMonitorBackend       (Linux/macOS)
#
# Uvicorn and FastAPI both do a lot of dynamic/string-based importing
# (protocol selection, lifespan handling, pydantic validators) that
# PyInstaller's static analysis can miss. The hiddenimports list below
# covers the modules that commonly go missing and cause a
# "ModuleNotFoundError" the moment the packaged exe starts up.

from PyInstaller.utils.hooks import collect_submodules

hidden_imports = (
    collect_submodules("uvicorn")
    + collect_submodules("fastapi")
    + collect_submodules("pydantic")
    + collect_submodules("Crypto")
    + [
        "uvicorn.logging",
        "uvicorn.loops",
        "uvicorn.loops.auto",
        "uvicorn.protocols",
        "uvicorn.protocols.http",
        "uvicorn.protocols.http.auto",
        "uvicorn.protocols.websockets",
        "uvicorn.protocols.websockets.auto",
        "uvicorn.lifespan",
        "uvicorn.lifespan.on",
    ]
)

a = Analysis(
    ["run.py"],
    pathex=[],
    binaries=[],
    datas=[],
    hiddenimports=hidden_imports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
)

pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name="EarthingMonitorBackend",
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=True,   # keep a console window - shows the startup banner + logs
    onefile=True,
)
