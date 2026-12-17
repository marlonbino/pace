"""Prepare Android v2 signing data or attach a detached RSA signature. No private key in CI."""
import base64, hashlib, struct, subprocess, sys, pathlib
P=pathlib.Path
def u(n): return struct.pack("<I", n)
def q(n): return struct.pack("<Q", n)
def lp(b): return u(len(b))+b
def sha(b): return hashlib.sha256(b).digest()

apk=P("aligned.apk").read_bytes()
end=apk.rfind(b"PK\x05\x06")
assert end>0 and end+22+int.from_bytes(apk[end+20:end+22],"little")==len(apk)
central=struct.unpack_from("<I",apk,end+16)[0]
assert apk[central:central+4]==b"PK\x01\x02" and apk[central-16:central]!=b"APK Sig Block 42"
chunks=[]
for section in (apk[:central],apk[central:end],apk[end:]):
    for offset in range(0,len(section),1<<20):
        data=section[offset:offset+(1<<20)]
        chunks.append(sha(b"\xa5"+lp(data)))
digest=sha(b"\x5a"+u(len(chunks))+b"".join(chunks))
cert=base64.b64decode(P("release/pace.der.b64").read_text())
assert sha(cert).hex()=="6d2b7819ebeb4202d4bae7d70b4402445a8c3947aea28d9b01d758b8d32ccf94"
algo=u(0x0103)
payload=lp(lp(algo+lp(digest)))+lp(lp(cert))+lp(b"")
if len(sys.argv)==1:
    print("PACE_CONTENT_DIGEST="+digest.hex())
    sys.exit()
signature=base64.b64decode(sys.argv[1],validate=True)
assert len(signature)==384
pub=subprocess.check_output(["openssl","x509","-inform","DER","-noout","-pubkey"],input=cert)
spki=subprocess.check_output(["openssl","pkey","-pubin","-outform","DER"],input=pub)
signer=lp(payload)+lp(lp(algo+lp(signature)))+lp(spki)
v2=u(0x7109871a)+lp(lp(signer))
pairs=q(len(v2))+v2
padding=(-len(pairs)-32-12)%4096
pairs+=q(padding+4)+u(0x42726577)+bytes(padding)
size=q(len(pairs)+24)
block=size+pairs+size+b"APK Sig Block 42"
assert len(block)%4096==0
P("Pace.apk").write_bytes(apk[:central]+block+apk[central:end+16]+u(central+len(block))+apk[end+20:])
