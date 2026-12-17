# Preserve and verify the Beta 4 launcher art in a fresh Capacitor project.
from base64 import b64decode
from pathlib import Path
icon=b64decode(Path("src/components/pace/launcher.ts").read_text().split("base64,",1)[1].split('"',1)[0])
root=Path("android/app/src/main/res")
folder = root/"mipmap-xxxhdpi"
folder.mkdir(exist_ok=True)
(folder/"ic_launcher.png").write_bytes(icon)
assert (root/"mipmap-anydpi-v26/ic_launcher.xml").exists()
