"""One file list for both the portable build and the in-app download."""
from io import BytesIO
import argparse
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from hashlib import sha256

ROOT = Path(__file__).resolve().parent
VERSION = "2.2.0"
NAME = "brief2bi"
FILES = (ROOT / "release-files.txt").read_text(encoding="utf-8").splitlines()

def bundle():
    buf = BytesIO()
    with ZipFile(buf, "w") as z:
        for name in FILES:
            path = (ROOT / name).resolve()
            if not path.is_relative_to(ROOT) or path != ROOT / name:
                raise ValueError(name)
            z.writestr(ZipInfo(name), path.read_bytes(), compress_type=ZIP_DEFLATED)
    return buf.getvalue()

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--site", type=Path, help="Also create a NEW static-site directory")
    args = parser.parse_args()
    data = bundle()
    out = ROOT / "dist" / f"{NAME}-{VERSION}.zip"
    out.parent.mkdir(exist_ok=True)
    out.write_bytes(data)
    if args.site:
        args.site.mkdir(parents=True, exist_ok=False)
        with ZipFile(BytesIO(data)) as z:
            for name in FILES:
                if name in (".nojekyll", "index.html", "css/style.css") or (
                    name.startswith("work/quagent/") and "/tests/" not in name
                ):
                    z.extract(name, args.site)
        (args.site / f"{NAME}.zip").write_bytes(data)
    print(out.name, sha256(data).hexdigest())
