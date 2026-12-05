"""Convert the original company artwork into platform icon formats."""
from pathlib import Path
from PIL import Image
from app_metadata import APP_VERSION

root = Path(__file__).resolve().parent
(root / 'assets').mkdir(exist_ok=True)
with Image.open(root / 'logo.png') as source:
    icon = source.convert('RGBA').resize((1024, 1024), Image.Resampling.LANCZOS)
    icon.save(root / 'assets' / 'app.icns')
    icon.save(root / 'assets' / 'app.ico', sizes=[(16,16), (32,32), (48,48), (64,64), (128,128), (256,256)])
    icon.resize((512,512), Image.Resampling.LANCZOS).save(root / 'static' / 'app-icon.png')
(root / 'assets' / 'version.iss').write_text(f'#define MyAppVersion "{APP_VERSION}"\n')
parts = tuple(map(int, APP_VERSION.split('.'))) + (0,)
(root / 'assets' / 'windows-version.txt').write_text(f'''VSVersionInfo(
  ffi=FixedFileInfo(filevers={parts}, prodvers={parts}, mask=0x3f, flags=0,
    OS=0x40004, fileType=0x1, subtype=0, date=(0,0)),
  kids=[StringFileInfo([StringTable('040904B0', [
    StringStruct('CompanyName', 'Herin Electronics'),
    StringStruct('FileDescription', 'Modbus Utility'),
    StringStruct('FileVersion', '{APP_VERSION}'),
    StringStruct('ProductName', 'Modbus Utility'),
    StringStruct('ProductVersion', '{APP_VERSION}'),
    StringStruct('OriginalFilename', 'ModbusUtility.exe')
  ])]), VarFileInfo([VarStruct('Translation', [1033, 1200])])]
)
''')

# Bundle the installed runtime packages' own notices, including dependencies.
from importlib.metadata import distribution
from packaging.requirements import Requirement
import sys
seen = set()
notices = ['Third-party software notices — Modbus Utility ' + APP_VERSION,
           'The following components retain their respective licenses and copyright notices.']
queue = [line.strip() for line in (root / 'requirements.txt').read_text().splitlines() if line.strip()]
while queue:
    requirement = Requirement(queue.pop())
    if requirement.marker and not requirement.marker.evaluate({'extra': ''}):
        continue
    key = requirement.name.lower().replace('_', '-')
    if key in seen:
        continue
    seen.add(key)
    dist = distribution(requirement.name)
    notices.append('\n' + '=' * 72 + '\n' + dist.metadata['Name'] + ' ' + dist.version)
    licenses = [f for f in (dist.files or []) if any(part.lower().startswith(('license', 'copying', 'notice')) for part in f.parts) and '.dist-info' in str(f)]
    if licenses:
        for file in licenses:
            path = dist.locate_file(file)
            if path.is_file():
                notices.append(path.read_text(encoding='utf-8', errors='replace'))
    else:
        notices.append(dist.metadata.get('License-Expression') or dist.metadata.get('License') or 'See the project distribution for licensing terms.')
        notices.append(dist.metadata.get('Home-page') or '')
    queue.extend(dist.requires or [])
python_license = Path(sys.base_prefix) / 'lib' / f'python{sys.version_info.major}.{sys.version_info.minor}' / 'LICENSE.txt'
if python_license.exists():
    notices.extend(['\nPython runtime', python_license.read_text()])
(root / 'static' / 'third-party.txt').write_text('\n\n'.join(notices), encoding='utf-8')
