import hashlib
import os
from pathlib import Path
import urllib.request
import subprocess
import sys

root = Path(__file__).resolve().parent
os.chdir(root)
if sys.version_info[:2] != (3, 12):
    sys.exit("Please install Python 3.12 x64 and enable Add to PATH.")
subprocess.run([sys.executable, "-m", "pip", "install", "--target", "runtime", "--only-binary=:all:", "onnxruntime==1.32.0", "numpy==2.5.5"], check=True)
base = "https://huggingface.co/shibing624/macbert4csc-base-chinese/resolve/615e6e09ef9a69ec487bc7c641ec3a311e2c11b9/onnx/"
files = {"model.onnx":"a4d9d6807c0c8bc9d014462a728e7212315630c669a6bd670b653154391a73f3","vocab.txt":"45bbac6b341c319adc98a532532882e91a9cefc0329aa57bac9ae761c27b291c"}
Path("model").mkdir(exist_ok=True)
def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()
for name, expected in files.items():
    path = Path("model") / name
    if path.exists() and digest(path) == expected:
        continue
    temp = path.with_suffix(".part")
    print("Downloading", name, flush=True)
    urllib.request.urlretrieve(base + name, temp)
    if digest(temp) != expected:
        sys.exit("Download checksum mismatch: " + name)
    temp.replace(path)
print("Installed. Run start.cmd.")
