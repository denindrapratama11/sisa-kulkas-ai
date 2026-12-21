"""Normalize an authenticated profile upload; omit location and other metadata."""
import sys
from PIL import Image, ImageOps

try:
    with Image.open(sys.argv[1], formats=['JPEG','PNG','WEBP']) as source:
        if source.width * source.height > 16_000_000:
            sys.exit(2)
        source.thumbnail((1024,1024))
        photo = ImageOps.exif_transpose(source).convert('RGBA')
        square = ImageOps.fit(photo,(512,512),method=Image.Resampling.LANCZOS)
        canvas = Image.new('RGB',square.size,'#E8EFDF')
        canvas.paste(square,mask=square.getchannel('A'))
        canvas.save(sys.argv[2],'JPEG',quality=88,optimize=True)
except (ValueError,OSError,Image.DecompressionBombError):
    sys.exit(2)
