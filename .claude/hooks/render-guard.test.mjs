import { describe, expect, it } from 'vitest';
import { startsBlenderDirectly } from './render-guard.mjs';

const EXE = 'E:\\Programmieren\\tools\\blender-4.5.9-windows-x64\\blender.exe';

describe('startsBlenderDirectly', () => {
  it.each([
    'blender -b -P x.py',
    'cd tools && blender.exe -b x.blend',
    `& "${EXE}" -b`,
    `Start-Process '${EXE}' -ArgumentList "-b"`,
    `Start-Process -FilePath ${EXE} -ArgumentList "-b"`,
    `$B='${EXE}'; $p=Start-Process $B -ArgumentList "-b" -PassThru`,
    `$B = "${EXE}"; & $B -b`,
    'BL=E:/Programmieren/tools/blender-4.5.9-windows-x64/blender.exe; $BL -b -P x.py',
    `cmd /c "${EXE} -b 2>&1"`,
    'sleep 1; "/e/Programmieren/tools/blender-4.5.9-windows-x64/blender.exe" -b',
  ])('blocks: %s', (command) => {
    expect(startsBlenderDirectly(command)).toBe(true);
  });

  it.each([
    'python guard.py blender -b --factory-startup -P x.py',
    '& ..\\..\\.cache\\venv\\Scripts\\python.exe guard.py blender -b -P test_moves.py -- a.py',
    '..\\..\\.cache\\venv\\Scripts\\python.exe kit.py preview 2',
    'Get-Process blender -ErrorAction SilentlyContinue',
    'Get-CimInstance Win32_Process -Filter "Name=\'blender.exe\'"',
    'tasklist | grep blender',
    'ls channels/pysio/tools/blender',
    'cd channels/pysio/tools/blender; ls',
    'git add channels/pysio/tools/blender && git status',
  ])('allows: %s', (command) => {
    expect(startsBlenderDirectly(command)).toBe(false);
  });
});
