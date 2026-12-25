# Run after changing anything in src/: rebuilds game.js, index.html, sw.js (so installed copies update) and the zip.
# Needs Node once: npm install
import hashlib, json, os, shutil, subprocess, zipfile
R = os.path.dirname(os.path.abspath(__file__)); P = lambda f: os.path.join(R, f)
subprocess.run('npx esbuild src/main.js --bundle --minify --format=iife --target=es2022 --charset=utf8 --legal-comments=inline --outfile=game.js --log-level=warning', shell=True, check=True, cwd=R)
shutil.copy(P('src/index.html'), P('index.html'))
files = ['index.html', 'fonts.css', 'game.js', 'app.js', 'manifest.webmanifest'] + sorted('icons/' + f for f in os.listdir(P('icons')))
v = hashlib.sha1(b''.join(open(P(f), 'rb').read() for f in files)).hexdigest()[:10]
open(P('sw.js'), 'w').write(open(P('sw.template.js')).read().replace('__VERSION__', v).replace('__FILES__', json.dumps(['./'] + files)))
os.makedirs(P('download'), exist_ok=True)
with zipfile.ZipFile(P('download/iron-meridian.zip'), 'w', zipfile.ZIP_DEFLATED) as z:
    for f in files + ['LICENSE.txt', 'THIRD_PARTY.txt', 'HOW TO PLAY.txt']: z.write(P(f), 'Iron Meridian/' + f)
print('version', v, 'files', len(files), 'zip', os.path.getsize(P('download/iron-meridian.zip')))
