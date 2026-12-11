#!/usr/bin/env bash
# Jalankan HTTP server (http.js) + game server (gtps) sekaligus.
# Pemakaian:  ./start.sh        (Ctrl+C untuk berhenti, dua-duanya ikut mati)
set -u
cd "$(dirname "$(readlink -f "$0")")"

need() { command -v "$1" >/dev/null 2>&1 || { echo "ERROR: '$1' belum terpasang. Jalankan: sudo apt install -y $2"; exit 1; }; }
need g++ build-essential
need make build-essential
need node nodejs

# 1. items.dat wajib ada dan versinya harus <= 14
if [ ! -f items.dat ]; then
    echo "ERROR: items.dat tidak ada di $(pwd)"
    echo "       Taruh items.dat (versi 14 ke bawah) di folder ini, lalu jalankan lagi."
    exit 1
fi
VER=$(od -An -tu2 -N2 items.dat | tr -d ' ')
echo "items.dat versi: $VER"
if [ "$VER" -gt 14 ]; then
    echo "ERROR: items.dat versi $VER terlalu baru. Server ini hanya mendukung versi 14 ke bawah."
    exit 1
fi

# 2. build game server kalau belum ada / source lebih baru
if [ ! -x gtps ] || [ src/gtps.cpp -nt gtps ]; then
    echo "Membangun game server..."
    make || { echo "ERROR: build gagal"; exit 1; }
fi

# 3. port HTTP < 1024 butuh root
HP=$(grep -o '"http_port"[^,}]*' config.json 2>/dev/null | grep -o '[0-9]*' | head -1)
HP=${HP:-80}
if [ "$HP" -lt 1024 ] && [ "$(id -u)" -ne 0 ]; then
    echo "PERINGATAN: http_port $HP butuh root. Pakai: sudo ./start.sh  (atau ganti http_port di config.json, mis. 8080)"
fi

mkdir -p logs
node http.js > >(tee logs/http.log) 2>&1 &
HTTP_PID=$!
sleep 1
./gtps &
GAME_PID=$!

cleanup() {
    trap - EXIT INT TERM
    kill -TERM "$GAME_PID" 2>/dev/null   # game server menyimpan world saat menerima sinyal
    kill -TERM "$HTTP_PID" 2>/dev/null
    wait "$GAME_PID" 2>/dev/null
}
trap cleanup EXIT INT TERM
wait "$GAME_PID"
