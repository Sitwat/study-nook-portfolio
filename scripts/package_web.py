"""Create a static-host upload with index.html at the ZIP root."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root = Path(__file__).resolve().parents[1]
out = root / 'dist'
out.mkdir(exist_ok=True)
with ZipFile(out / 'study-nook-web.zip', 'w', ZIP_DEFLATED) as archive:
    for path in sorted((root / 'web').rglob('*')):
        if path.is_file():
            archive.write(path, path.relative_to(root / 'web'))
print('Created dist/study-nook-web.zip')
