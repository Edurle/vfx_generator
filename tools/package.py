"""Build an offline editor from the entry point and tracked recipe examples."""
from pathlib import Path
import re
import subprocess
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parents[1]
entry = root / 'index.html'
assets = re.findall(r'(?:src|href)="([^"]+)"', entry.read_text(encoding='utf-8'))
for name in assets:
    if not re.fullmatch(r'src/(?!local[-_])[a-zA-Z0-9-]+\.(js|css)', name):
        raise ValueError(f'Unexpected editor dependency: {name}')

# Limit the bundle to published settings. Never walk src/ or local-previews/.
recipes = subprocess.check_output(
    ['git', 'ls-files', '--', 'examples/*.json'], cwd=root, text=True
).splitlines()
dest = root / 'local-previews' / 'arclight-offline.zip'
dest.parent.mkdir(exist_ok=True)
with ZipFile(dest, 'w', compression=ZIP_DEFLATED) as package:
    for name in ['index.html', 'src/lucide-LICENSE.txt', *assets, *recipes]:
        package.write(root / name, name)
print(f'{dest} ({len(recipes)} recipes)')
