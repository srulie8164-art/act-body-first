"""Lock or unlock data.json for ACT body first.

  python3 tools/crypt.py decrypt data.json plain.json    # needs the passphrase
  python3 tools/crypt.py encrypt plain.json data.json    # same passphrase

The passphrase comes from the ACT_PASS environment variable, or is asked for.
Never commit plain.json: it is the readable content (see .gitignore).
"""
import base64, getpass, json, os, sys
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

ITER = 600_000
b64e = lambda b: base64.b64encode(b).decode()
b64d = base64.b64decode


def key(pw, salt, it):
    return PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=it).derive(pw.encode())


def main():
    mode, src, dst = sys.argv[1:4]
    pw = os.environ.get("ACT_PASS") or getpass.getpass("Passphrase: ")
    if mode == "decrypt":
        b = json.load(open(src))
        plain = AESGCM(key(pw, b64d(b["salt"]), b["iter"])).decrypt(b64d(b["iv"]), b64d(b["ct"]), None)
        open(dst, "wb").write(plain)
    elif mode == "encrypt":
        plain = json.dumps(json.load(open(src, encoding="utf-8")), ensure_ascii=False, separators=(",", ":")).encode()
        salt, iv = os.urandom(16), os.urandom(12)
        ct = AESGCM(key(pw, salt, ITER)).encrypt(iv, plain, None)
        json.dump({"v": 1, "kdf": "PBKDF2-SHA256", "iter": ITER, "salt": b64e(salt), "iv": b64e(iv), "ct": b64e(ct)}, open(dst, "w"))
    else:
        sys.exit("mode must be encrypt or decrypt")
    print(mode, "ok ->", dst)


main()
