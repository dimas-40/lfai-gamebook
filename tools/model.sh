#!/bin/sh
# Optional local Qwen 2.5 0.5B Instruct weights from the publisher. Never published with this site.
set -eu
umask 077
p="${XDG_DATA_HOME:-$HOME/.local/share}/lfai-ghost"
f=qwen2.5-0.5b-instruct-q4_k_m.gguf
mkdir -p "$p"
cd "$p"
verify(){ printf '%s  %s\n' 74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db "$1" | sha256sum -c -; }
if [ ! -f "$f" ]; then
  curl -fLsS --retry 2 'https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/9217f5db79a29953eb74d5343926648285ec7e67/'"$f" -o "$f.part"
  verify "$f.part"
  mv "$f.part" "$f"
fi
verify "$f"
