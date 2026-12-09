import urllib.request,xml.etree.ElementTree as E,pathlib,hashlib,zipfile,concurrent.futures,os
base=pathlib.Path('/workspace/.chip-grid-test-toolchain')
with urllib.request.urlopen('https://dl.google.com/android/repository/repository2-1.xml',timeout=30) as r:root=E.fromstring(r.read())
for e in root.iter():e.tag=e.tag.split('}')[-1]
items=[]
for target in ['build-tools;35.0.0','platforms;android-35']:
 p=next(p for p in root.findall('remotePackage') if p.attrib.get('path')==target)
 a=next(a for a in p.findall('archives/archive') if a.findtext('host-os') in [None,'linux']);c=a.find('complete');items.append((target,c.findtext('url'),c.findtext('checksum')))
def install(item):
 target,name,digest=item;p=base/name
 if not p.is_file() or hashlib.sha1(p.read_bytes()).hexdigest()!=digest:urllib.request.urlretrieve('https://dl.google.com/android/repository/'+name,p)
 assert hashlib.sha1(p.read_bytes()).hexdigest()==digest,'Official SDK checksum mismatch'
 dest=base/target.split(';')[0];dest.mkdir(exist_ok=True)
 with zipfile.ZipFile(p) as z:
  for f in z.infolist():
   if '..' in pathlib.Path(f.filename).parts or pathlib.Path(f.filename).is_absolute():raise RuntimeError('Invalid archive')
   z.extract(f,dest)
   mode=f.external_attr>>16
   if mode and not f.is_dir():os.chmod(dest/f.filename,mode&0o777)
 print('Verified and extracted:',target)
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex:list(ex.map(install,items))
