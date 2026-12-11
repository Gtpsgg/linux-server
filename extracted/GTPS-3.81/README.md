# GTPS 3.81 (Linux Ubuntu) — game server + HTTP server

Growtopia private server untuk client jadul. Isi paket:

| File | Fungsi |
|------|--------|
| `src/gtps.cpp` | Game server (ENet/UDP), dari GrowtopiaServerCB, sudah dipatch |
| `http.js` | HTTP server (Node.js), dari GuckTubeYT/HTTPServer, sudah dipatch |
| `config.json` | **Satu-satunya file yang perlu kamu edit** (IP, port HTTP, port game) |
| `start.sh` | Build otomatis + jalankan HTTP dan game server sekaligus |

## Singkatnya

```bash
sudo apt update && sudo apt install -y build-essential nodejs   # sekali saja
nano config.json                                                # isi ip, http_port, port
sudo ./start.sh
```

## 1. Install (sekali saja)

```bash
sudo apt update && sudo apt install -y build-essential nodejs
```

## 2. `items.dat`

Sudah disertakan di paket ini (versi 14, 11.870 item). Server mendukung **items.dat versi 11-14**; versi 15 ke atas ditolak dengan pesan jelas. Kalau mau ganti dengan file lain, timpa `items.dat` di folder ini, lalu cek versinya:

```bash
od -An -tu2 -N2 items.dat
```

## 3. Atur `config.json`

```json
{
  "ip": "127.0.0.1",
  "http_port": 80,
  "port": 17091,
  "cdn": "0098/CDNContent64/cache/",
  "static": "ubistatic-a.akamaihd.net",
  "type": 1,
  "meta": "localhost",
  "maint": ""
}
```

- `ip`: IP server yang diberikan ke client. LAN: IP lokal (`hostname -I`). Internet: IP publik (`curl ifconfig.me`). Satu mesin: `127.0.0.1`.
- `http_port`: port HTTP (TCP) untuk `server_data.php`. Client jadul memakai **80**.
- `port`: port game server (UDP / ENet).
- `maint`: isi teks untuk menutup server (semua koneksi diblokir), kosongkan untuk normal.
- `cdn`: harus cocok dengan versi client. Kalau client macet di loading, coba ganti path ini.

## 4. Jalankan

```bash
chmod +x start.sh
sudo ./start.sh        # sudo karena port 80 butuh root
```

Berhenti dengan `Ctrl+C` (dua server mati dan world tersimpan). Supaya tetap jalan saat terminal ditutup:

```bash
sudo apt install -y tmux
tmux new -s gtps       # jalankan ./start.sh di dalamnya, lepas: Ctrl+B lalu D
tmux attach -t gtps    # buka lagi
```

Tanpa root: ganti `http_port` ke 8080, lalu jalankan `./start.sh` biasa. Tapi client resmi tetap mencari port 80.

`server_data.php` dibuat otomatis di `www/growtopia/server_data.php` setiap http.js jalan, dan selalu dibangun dari `config.json` terbaru. Isinya hanya `server`, `port`, `type`, `beta_*`, `meta` (tanpa loginurl):

```
server|IP
port|17091
type|1
#maint|Server under maintenance. Please try again later.
beta_server|IP
beta_port|17091
beta_type|1
meta|localhost
RTENDMARKERBS1001
```

## 5. Firewall dan arahkan client

```bash
sudo ufw allow 80/tcp        # sesuaikan dengan http_port
sudo ufw allow 17091/udp     # sesuaikan dengan port
```

Di perangkat client, arahkan domain ke IP server (file hosts / Hosts Go):

```
IP_SERVER growtopia1.com
IP_SERVER growtopia2.com
IP_SERVER www.growtopia1.com
IP_SERVER www.growtopia2.com
```

## Troubleshooting

- `items.dat versi N terlalu baru`: pakai items.dat versi 14 ke bawah.
- `gagal membuat ENet server host`: port UDP dipakai proses lain (`ss -ulpn | grep PORT`), atau hosting kamu tidak mengizinkan UDP. ENet wajib UDP.
- `port 80 butuh root`: pakai `sudo`, atau ganti `http_port`.
- `urutan item tidak cocok`: items.dat rusak atau bukan versi 14 ke bawah.

## Lisensi

Game server berasal dari GrowtopiaServer (GrowtopiaNoobs) dengan lisensi **GNU AGPL v3** (lihat `LICENSE`). Kalau kamu menjalankannya sebagai layanan, source code (termasuk perubahanmu) harus dipublikasikan dan nama penulis asli dicantumkan. `http.js` berasal dari GuckTubeYT/HTTPServer.
