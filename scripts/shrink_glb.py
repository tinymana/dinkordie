# Repack a .glb with its embedded images resized and saved as JPEG.
import io, json, struct, sys
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
src, dst, size = sys.argv[1], sys.argv[2], int(sys.argv[3])
data = open(src, 'rb').read()
jlen = struct.unpack_from('<I', data, 12)[0]
j = json.loads(data[20:20 + jlen])
boff = 20 + jlen
blen = struct.unpack_from('<I', data, boff)[0]
bin_ = data[boff + 8: boff + 8 + blen]
views = j['bufferViews']
img_views = {im['bufferView']: im for im in j.get('images', [])}
out = bytearray()
for i, v in enumerate(views):
    chunk = bin_[v.get('byteOffset', 0): v.get('byteOffset', 0) + v['byteLength']]
    if i in img_views:
        im = Image.open(io.BytesIO(chunk)).convert('RGB')
        print('image', i, im.size, len(chunk))
        im = im.resize((size, size), Image.LANCZOS)
        b = io.BytesIO(); im.save(b, 'JPEG', quality=85); chunk = b.getvalue()
        img_views[i]['mimeType'] = 'image/jpeg'
    while len(out) % 4: out.append(0)
    v['byteOffset'] = len(out); v['byteLength'] = len(chunk)
    out += chunk
while len(out) % 4: out.append(0)
j['buffers'][0]['byteLength'] = len(out)
js = json.dumps(j, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
total = 12 + 8 + len(js) + 8 + len(out)
with open(dst, 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, total)); f.write(struct.pack('<I4s', len(js), b'JSON')); f.write(js)
    f.write(struct.pack('<I4s', len(out), b'BIN\0')); f.write(out)
print('wrote', dst, total)
