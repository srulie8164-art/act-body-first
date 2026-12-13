# ACT body first

A private, passphrase-locked reference that works offline. The content in `data.json` is encrypted (AES-GCM, key from PBKDF2-SHA256, 600,000 rounds) and can only be read with the passphrase.

To update: decrypt with `tools/crypt.py`, edit the plain file, encrypt it again with the same passphrase, bump `VERSION` in `sw.js`, and push. Never commit the plain file.
