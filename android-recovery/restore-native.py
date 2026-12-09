"""Restore unchanged native code/assets from the immutable published v0.15 APK."""
from pathlib import Path
import hashlib,urllib.request,zipfile
root=Path(__file__).resolve().parent
original=root/'original';original.mkdir(exist_ok=True)
apk=original/'chip-counter-trial-v0.15.apk'
expected='5196994890a865fee36f718248b2df26de3b4fb57086a60fee55ed28fee4b80b'
url='https://raw.githubusercontent.com/roots0417/chip-counter-trial/65b6045cac68c89416456c32ae92c01c0b5a590f/chip-counter-trial-v0.15.apk'
if not apk.is_file():urllib.request.urlretrieve(url,apk)
if hashlib.sha256(apk.read_bytes()).hexdigest()!=expected:raise RuntimeError('Original APK integrity check failed; refusing to reuse native code')
with zipfile.ZipFile(apk) as z:
 for n in z.namelist():
  if n.startswith('assets/www/') and not n.endswith('/'):
   p=original/n;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(z.read(n))
print('Original v0.15 APK verified; its private signing key is NOT recovered.')
