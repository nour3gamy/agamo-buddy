// boot.js - Loader for one-click updates with safe fallback
const { app } = require('electron');
const path = require('path');
const fs = require('fs');

function compareVersions(a, b) {
  const pa = String(a || '0.0.0').split('.').map(Number);
  const pb = String(b || '0.0.0').split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

const builtinDir = __dirname;
let targetMain = path.join(builtinDir, 'main.js');

try {
  const userCodeDir = path.join(app.getPath('userData'), 'code');
  const builtinPkg = JSON.parse(fs.readFileSync(path.join(builtinDir, 'package.json'), 'utf8'));
  const userPkgPath = path.join(userCodeDir, 'package.json');
  const userMainPath = path.join(userCodeDir, 'main.js');

  if (fs.existsSync(userPkgPath) && fs.existsSync(userMainPath)) {
    const userPkg = JSON.parse(fs.readFileSync(userPkgPath, 'utf8'));
    if (compareVersions(userPkg.version, builtinPkg.version) > 0) {
      targetMain = userMainPath;
    }
  }
} catch (err) {
  targetMain = path.join(builtinDir, 'main.js');
}

try {
  require(targetMain);
} catch (err) {
  console.error('Failed to boot updated code, falling back to built-in:', err);
  require(path.join(builtinDir, 'main.js'));
}
