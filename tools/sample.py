"""Build the local texture cache from VFXtexturePack. Requires Pillow."""
from pathlib import Path
from PIL import Image
import base64, json, sys

root = Path(__file__).resolve().parents[1]
pack = Path(sys.argv[1]) if len(sys.argv)>1 else root.parents[1] / "vfx/VFXtexturePack"
samples = {}
for name, channels in [('17_N', 'RG'), ('34', 'R'), ('36', 'R')]:
    with Image.open(pack / f'Tx_Noise_{name}.png') as source:
        im = source.convert("RGB").resize((256, 256), Image.Resampling.BOX)
        for c in channels:
            data = im.getchannel(c).tobytes()
            samples[name+c] = base64.b64encode(data).decode()
(root/'src/local-textures.js').write_text('window.localTextures = '+json.dumps(samples)+';\n')
