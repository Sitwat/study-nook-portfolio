#!/usr/bin/env python3
"""Build the self-contained Android test APK using the installed SDK tools."""
from pathlib import Path
import os,subprocess,secrets,zipfile,json,hashlib
import re,shutil,sys
ROOT=Path(__file__).resolve().parents[1]
ANDROID=ROOT/'android'
sdk_setting=os.environ.get('ANDROID_SDK_ROOT') or os.environ.get('ANDROID_HOME')
SDK=Path(sdk_setting) if sdk_setting else Path.home()/'Library/Android/sdk'
jdk_setting=os.environ.get('STUDY_NOOK_JDK') or os.environ.get('JAVA_HOME')
if jdk_setting:
 JDK=Path(jdk_setting)
elif Path('/Applications/Android Studio.app/Contents/jbr/Contents/Home').exists():
 JDK=Path('/Applications/Android Studio.app/Contents/jbr/Contents/Home')
elif shutil.which('javac'):
 JDK=Path(shutil.which('javac')).resolve().parent.parent
else:
 sys.exit('Set JAVA_HOME to a JDK installation.')
def version(path):return tuple(int(n) for n in re.findall(r'\d+',path.name))
try:
 TOOLS=sorted((SDK/'build-tools').iterdir(),key=version)[-1]
 PLATFORM=sorted((SDK/'platforms').glob('android-*'),key=version)[-1]/'android.jar'
except (FileNotFoundError,IndexError):
 sys.exit('Install Android SDK build-tools and an Android 35+ platform; set ANDROID_SDK_ROOT.')
BUILD=ROOT/'build/android';BUILD.mkdir(parents=True,exist_ok=True)
assets=BUILD/'assets';assets.mkdir(exist_ok=True)
html=(ROOT/'web/index.html').read_text()
css=(ROOT/'web/css/styles.css').read_text().replace('../fonts/','fonts/')
html=html.replace('<link rel="stylesheet" href="css/styles.css">','<style>'+css+'</style>')
syllabus=(ROOT/'web/js/syllabus.js').read_text()
app=(ROOT/'web/js/app.js').read_text().split('const installHelp=',1)[0]
html=re.sub(r'<script defer src="js/syllabus.js"></script>\s*<script defer src="js/app.js"></script>',lambda m:'<script>'+syllabus+'\n'+app+"\ndocument.querySelector('#device-status').textContent='Offline edition · Saved on this phone';</script>",html)
html=re.sub(r'<button class="install-button"[^>]+>.*?</button>','',html)
html=re.sub(r'<dialog id="install-help".*?</dialog>','',html,flags=re.S)
html=re.sub(r'<link[^>]+(?:manifest|icon)[^>]+>','',html)
(assets/'index.html').write_text(html)
shutil.copytree(ROOT/'web/fonts',assets/'fonts',dirs_exist_ok=True)
(ROOT/'dist').mkdir(exist_ok=True)
ENV={**os.environ,'JAVA_HOME':str(JDK),'PATH':str(JDK/'bin')+os.pathsep+os.environ.get('PATH','')}
def run(*args):subprocess.run([str(a) for a in args],cwd=ROOT,env=ENV,check=True)
run(TOOLS/'aapt2','compile','--dir',ANDROID/'res','-o',BUILD/'resources.zip')
run(TOOLS/'aapt2','link','-o',BUILD/'base.apk','-I',PLATFORM,'--manifest',ANDROID/'AndroidManifest.xml','-A',assets,BUILD/'resources.zip')
classes=BUILD/'classes';classes.mkdir(exist_ok=True)
run(JDK/'bin/javac','--release','8','-cp',PLATFORM,'-d',classes,*sorted((ANDROID/'src').rglob('*.java')))
dex=BUILD/'dex';dex.mkdir(exist_ok=True)
run(TOOLS/'d8','--lib',PLATFORM,'--min-api','26','--output',dex,*sorted(classes.rglob('*.class')))
with zipfile.ZipFile(BUILD/'base.apk','a',zipfile.ZIP_DEFLATED) as apk:apk.write(dex/'classes.dex','classes.dex')
run(TOOLS/'zipalign','-f','4',BUILD/'base.apk',BUILD/'aligned.apk')
signing=ROOT/'.signing';signing.mkdir(mode=0o700,exist_ok=True)
password=signing/'password';key=signing/'study-nook-test.p12'
if not password.exists():password.write_text(secrets.token_urlsafe(32));password.chmod(0o600)
ENV['STUDY_NOOK_SIGNING_PASS']=password.read_text()
if not key.exists():
 run(JDK/'bin/keytool','-genkeypair','-keystore',key,'-storetype','PKCS12','-storepass:env','STUDY_NOOK_SIGNING_PASS','-keypass:env','STUDY_NOOK_SIGNING_PASS','-alias','study-nook-test','-keyalg','RSA','-keysize','2048','-validity','10000','-dname','CN=Study Nook Test, O=Papersmashers')
 key.chmod(0o600)
output=ROOT/'dist/Study-Nook-test.apk'
run(TOOLS/'apksigner','sign','--ks',key,'--ks-key-alias','study-nook-test','--ks-pass','env:STUDY_NOOK_SIGNING_PASS','--key-pass','env:STUDY_NOOK_SIGNING_PASS','--out',output,BUILD/'aligned.apk')
run(TOOLS/'apksigner','verify','--verbose',output)
run(TOOLS/'zipalign','-c','4',output)
print(json.dumps({'apk':str(output),'bytes':output.stat().st_size,'sha256':hashlib.sha256(output.read_bytes()).hexdigest()},indent=2))
