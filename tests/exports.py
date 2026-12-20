"""Verify a check.cjs output directory using Pillow and the stdlib."""
from io import BytesIO
from pathlib import Path
from sys import argv
from zipfile import ZipFile
from PIL import Image

folder = Path(argv[1])
if (folder / 'shield-pack.zip').exists():
    with ZipFile(folder / 'shield-pack.zip') as pack:
        assert len(pack.namelist()) == 4 and pack.testzip() is None
        for action in ('spawn', 'idle', 'hit', 'break'):
            name = 'shield-' + action
            saved = folder / (name + ('-loop' if action == 'idle' else '')) / 'sheet.png'
            assert pack.read(name + '-5x4.png') == saved.read_bytes()
    print('Validated four packed shield sheets against individual exports')
sheet = Image.open(folder / 'sheet.png')
assert sheet.size == (5 * 512, 4 * 512) and sheet.mode == 'RGBA'
with ZipFile(folder / 'zip.zip') as seq:
    assert seq.testzip() is None
    assert len(seq.namelist()) == 20
    for i in range(20):
        tile = Image.open(BytesIO(seq.read(f'fx_{i:03d}.png')))
        x, y = (i % 5) * 512, (i // 5) * 512
        assert tile.size == (512, 512) and tile.mode == 'RGBA'
        assert tile.tobytes() == sheet.crop((x, y, x+512, y+512)).tobytes(), i
        bounds = tile.getchannel('A').getbbox()
        holds = folder.name in ('shield-spawn', 'shield-hit')
        if ((i == 19 and not holds and not folder.name.endswith('-loop'))
                or (i == 0 and folder.name == 'shield-spawn')):
            assert bounds is None
        else:
            assert bounds and min(bounds[:2]) > 0 and max(bounds[2:]) < 512
        if i == 5:
            assert tile.tobytes() == Image.open(folder / 'frame.png').tobytes()
print('Validated 20 transparent PNGs, sheet and single-frame export')
