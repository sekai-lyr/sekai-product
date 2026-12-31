#!/usr/bin/env python3
"""
Sekai Local Secrets Vault (AES-256-GCM + PBKDF2-HMAC-SHA256)
用于将本地 .env / API Key 配置文件加密为 .env.enc 后再安全同步到 Git，
原明文 .env 由 .gitignore 严格忽略，绝不进入仓库。

用法：
  # 加密 .env -> .env.enc（交互输入主口令，或通过 SEKAI_VAULT_PASSPHRASE 环境变量传入）
  python tools/secrets-vault.py encrypt memory-11/SekaiGame/.env

  # 解密 .env.enc -> .env
  python tools/secrets-vault.py decrypt memory-11/SekaiGame/.env.enc
"""

import os
import sys
import json
import base64
import getpass
import hashlib
import secrets
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

ITERATIONS = 300_000


def derive_key(passphrase: str, salt: bytes) -> bytes:
    return hashlib.pbkdf2_hmac("sha256", passphrase.encode("utf-8"), salt, ITERATIONS, dklen=32)


def get_passphrase(confirm: bool = False) -> str:
    env_pw = os.environ.get("SEKAI_VAULT_PASSPHRASE")
    if env_pw:
        return env_pw
    pw = getpass.getpass("请输入加密主口令 (Vault Passphrase): ")
    if not pw:
        raise ValueError("主口令不能为空")
    if confirm:
        pw2 = getpass.getpass("请再次确认主口令: ")
        if pw != pw2:
            raise ValueError("两次输入的主口令不一致")
    return pw


def encrypt_file(src_path: str, dst_path: str | None = None) -> str:
    if not os.path.isfile(src_path):
        raise FileNotFoundError(f"找不到源文件: {src_path}")
    dst_path = dst_path or (src_path + ".enc")
    pw = get_passphrase(confirm=True)
    salt = secrets.token_bytes(16)
    nonce = secrets.token_bytes(12)
    key = derive_key(pw, salt)
    plaintext = open(src_path, "rb").read()
    ciphertext = AESGCM(key).encrypt(nonce, plaintext, b"sekai-secrets-vault-v1")
    payload = {
        "version": 1,
        "kdf": "pbkdf2-hmac-sha256",
        "iterations": ITERATIONS,
        "cipher": "aes-256-gcm",
        "salt": base64.b64encode(salt).decode("ascii"),
        "nonce": base64.b64encode(nonce).decode("ascii"),
        "ciphertext": base64.b64encode(ciphertext).decode("ascii"),
    }
    with open(dst_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2)
    print(f"[OK] 已加密: {src_path} -> {dst_path}")
    return dst_path


def decrypt_file(src_path: str, dst_path: str | None = None) -> str:
    if not os.path.isfile(src_path):
        raise FileNotFoundError(f"找不到加密文件: {src_path}")
    if dst_path is None:
        dst_path = src_path[:-4] if src_path.endswith(".enc") else (src_path + ".dec")
    payload = json.load(open(src_path, "r", encoding="utf-8"))
    pw = get_passphrase(confirm=False)
    salt = base64.b64decode(payload["salt"])
    nonce = base64.b64decode(payload["nonce"])
    ciphertext = base64.b64decode(payload["ciphertext"])
    key = derive_key(pw, salt)
    plaintext = AESGCM(key).decrypt(nonce, ciphertext, b"sekai-secrets-vault-v1")
    with open(dst_path, "wb") as f:
        f.write(plaintext)
    print(f"[OK] 已解密: {src_path} -> {dst_path}")
    return dst_path


def main():
    if len(sys.argv) < 3 or sys.argv[1] not in ("encrypt", "decrypt"):
        print(__doc__)
        sys.exit(1)
    cmd, src = sys.argv[1], sys.argv[2]
    dst = sys.argv[3] if len(sys.argv) > 3 else None
    if cmd == "encrypt":
        encrypt_file(src, dst)
    else:
        decrypt_file(src, dst)


if __name__ == "__main__":
    main()
