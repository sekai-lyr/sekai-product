"""Build the dependency-free Android client directly with the installed Android SDK."""
from pathlib import Path
import os
import sys
import subprocess
import zipfile
import xml.etree.ElementTree as ET

root=Path(__file__).resolve().parents[1]/'android-app'
sdk=Path(r'F:\Sekai_Development_Tools\RenPy\renpy-8.5.3-sdk\rapt\Sdk')
jdk=Path(r'F:\Sekai_Development_Tools\JDK\jdk-25.0.2')
tools=sdk/'build-tools/35.0.0'
jar=sdk/'platforms/android-36/android.jar'
build=root/'build/direct';build.mkdir(parents=True,exist_ok=True)
for directory in ['gen','classes','dex','tmp']:(build/directory).mkdir(exist_ok=True)
env=os.environ.copy();env['JAVA_HOME']=str(jdk);env['TEMP']=str(build/'tmp');env['TMP']=env['TEMP']
def run(args):subprocess.run([str(x) for x in args],check=True,env=env)
ns='http://schemas.android.com/apk/res/android';ET.register_namespace('android',ns)
manifest=ET.parse(root/'app/src/main/AndroidManifest.xml')
m=manifest.getroot();m.set('package','com.sekai.song.mobile');m.set('{'+ns+'}versionCode','2');m.set('{'+ns+'}versionName','0.2.0')
ET.SubElement(m,'uses-sdk',{'{'+ns+'}minSdkVersion':'26','{'+ns+'}targetSdkVersion':'36'})
manifest.write(build/'AndroidManifest.xml',encoding='utf-8',xml_declaration=True)
unsigned=build/'unsigned.apk';aligned=build/'aligned.apk';signed=build/'SekaiSong-Android-0.2.0.apk'
run([sys.executable,root.parent/'tools/sync-mobile-resources.py'])
run([tools/'aapt.exe','package','-f','-M',build/'AndroidManifest.xml','-S',root/'app/src/main/res','-A',root/'app/src/main/assets','-I',jar,'-J',build/'gen','-F',unsigned])
sources=list((root/'app/src/main/java').rglob('*.java'))+list((build/'gen').rglob('*.java'))
run([jdk/'bin/javac.exe','--release','8','-encoding','UTF-8','-classpath',jar,'-d',build/'classes',*sources])
run([tools/'d8.bat','--release','--min-api','26','--lib',jar,'--output',build/'dex',*list((build/'classes').rglob('*.class'))])
with zipfile.ZipFile(unsigned,'a') as archive:
 for dex in (build/'dex').glob('*.dex'):archive.write(dex,dex.name)
run([tools/'zipalign.exe','-f','4',unsigned,aligned])
run([tools/'apksigner.bat','sign','--ks',Path.home()/'.android/debug.keystore','--ks-key-alias','androiddebugkey','--ks-pass','pass:android','--key-pass','pass:android','--out',signed,aligned])
run([tools/'apksigner.bat','verify','--verbose',signed])
print(signed)
