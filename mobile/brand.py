from pathlib import Path
root = Path('android/app/src/main/res')
vector = """<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">
<path android:fillColor="#080A0D" android:pathData="M0,0H108V108H0Z"/>
<path android:fillColor="#FFFFFF" android:pathData="M39,59a15,15 0,1 1,30 0a15,15 0,1 1,-30 0"/>
<path android:fillColor="#2166E7" android:pathData="M0,59H108V108H0Z"/>
</vector>"""
(root/'drawable/pace_mark.xml').write_text(vector)
for path in (root/'mipmap-anydpi-v26').glob('ic_launcher*.xml'):
    path.write_text("""<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@android:color/black"/><foreground android:drawable="@drawable/pace_mark"/></adaptive-icon>""")
manifest = Path('android/app/src/main/AndroidManifest.xml')
for name in ['ic_launcher_round','ic_launcher']:
    (root/'mipmap-anydpi').mkdir(exist_ok=True)
    (root/f'mipmap-anydpi/{name}.xml').write_text(vector)
