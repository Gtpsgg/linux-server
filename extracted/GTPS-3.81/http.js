// HTTP server untuk GTPS (berdasarkan GuckTubeYT/HTTPServer, diperketat).
// - Port, IP, dan isi server_data.php diambil dari config.json
// - Saat dijalankan otomatis membuat www/growtopia/server_data.php
// - Hanya menyajikan file di folder www/ (aman dari ../ traversal), tanpa listing folder
// Jalankan: node http.js   (port < 1024 di Linux butuh root / sudo)
const fs = require("fs");
const path = require("path");
const http = require("http");

const ROOT = __dirname;
const WWW = path.join(ROOT, "www");
const CONFIG_PATH = path.join(ROOT, "config.json");
const SERVER_DATA_PATH = path.join(WWW, "growtopia", "server_data.php");
const mimeTypes = require("./mimeTypes.json");
const notFoundHTML = path.join(WWW, "404.html");

function fail(msg) {
    console.error("[HTTP] ERROR: " + msg);
    process.exit(1);
}

function loadConfig() {
    let raw = {};
    try {
        raw = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
    } catch (e) {
        if (e.code !== "ENOENT") throw new Error("config.json tidak valid: " + e.message);
        console.log("[HTTP] config.json tidak ada, memakai default.");
    }
    const clean = (v, def) => String(v === undefined || v === null ? def : v).replace(/[\r\n|]/g, " ").trim();
    const cfg = {
        ip: clean(raw.ip, "127.0.0.1"),
        httpPort: Number(raw.http_port === undefined ? 80 : raw.http_port),
        port: Number(raw.port === undefined ? 17091 : raw.port),
        type: Number(raw.type === undefined ? 1 : raw.type),
        meta: clean(raw.meta, "localhost"),
        maint: clean(raw.maint, ""),
    };
    if (!/^[A-Za-z0-9.:\-]+$/.test(cfg.ip)) throw new Error("'ip' di config.json tidak valid: " + cfg.ip);
    for (const k of ["httpPort", "port"]) {
        if (!Number.isInteger(cfg[k]) || cfg[k] < 1 || cfg[k] > 65535) throw new Error("'" + (k === "httpPort" ? "http_port" : "port") + "' harus 1-65535");
    }
    if (!Number.isInteger(cfg.type)) throw new Error("'type' harus angka");
    return cfg;
}

// Format server_data.php klien lama (tanpa loginurl)
function buildServerData(cfg) {
    const lines = [
        "server|" + cfg.ip,
        "port|" + cfg.port,
        "type|" + cfg.type,
        // isi 'maint' di config.json untuk memblokir semua koneksi dengan pesan itu
        (cfg.maint ? "maint|" + cfg.maint : "#maint|Server under maintenance. Please try again later."),
        "beta_server|" + cfg.ip,
        "beta_port|" + cfg.port,
        "beta_type|" + cfg.type,
        "meta|" + cfg.meta,
        "RTENDMARKERBS1001",
    ];
    return lines.join("\n");
}

function writeServerData(cfg) {
    fs.mkdirSync(path.dirname(SERVER_DATA_PATH), { recursive: true });
    fs.writeFileSync(SERVER_DATA_PATH, buildServerData(cfg));
}

function mimeOf(file) {
    const ext = path.extname(file).slice(1).toLowerCase();
    return mimeTypes[ext] || "application/octet-stream";
}

let cfg;
try { cfg = loadConfig(); } catch (e) { fail(e.message); }
writeServerData(cfg);
console.log("[HTTP] server_data.php dibuat: " + SERVER_DATA_PATH);
console.log("---------------------------------------");
console.log(buildServerData(cfg));
console.log("---------------------------------------");

const server = http.createServer(function (req, res) {
    req.resume(); // client mengirim POST body, kita abaikan
    let urlPath;
    try {
        urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
    } catch (e) {
        res.writeHead(400);
        return res.end();
    }
    console.log("[HTTP] " + req.method + " " + urlPath + " <- " + req.socket.remoteAddress);

    // server_data.php selalu dibuat dari config.json terbaru (ubah ip/port game tanpa restart http)
    if (urlPath.replace(/\/+/g, "/").toLowerCase() === "/growtopia/server_data.php") {
        let body;
        try {
            body = buildServerData(loadConfigSafe());
        } catch (e) {
            body = buildServerData(cfg);
        }
        res.writeHead(200, { "Content-Type": "text/html", "Content-Length": Buffer.byteLength(body) });
        return res.end(body);
    }

    let file = path.resolve(WWW, "." + path.posix.normalize("/" + urlPath));
    if (file !== WWW && !file.startsWith(WWW + path.sep)) { // cegah ../
        res.writeHead(403);
        return res.end();
    }
    try {
        if (fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
        const data = fs.readFileSync(file);
        res.writeHead(200, { "Content-Type": mimeOf(file), "Content-Length": data.length });
        return res.end(data);
    } catch (e) {
        if (fs.existsSync(notFoundHTML)) {
            const data = fs.readFileSync(notFoundHTML);
            res.writeHead(404, { "Content-Type": "text/html", "Content-Length": data.length });
            return res.end(data);
        }
        res.writeHead(404);
        return res.end();
    }
});

function loadConfigSafe() {
    try { return loadConfig(); } catch (e) { return cfg; }
}

server.on("error", function (e) {
    if (e.code === "EACCES") fail("port " + cfg.httpPort + " butuh root. Jalankan dengan sudo, atau ganti http_port (mis. 8080), atau: sudo setcap 'cap_net_bind_service=+ep' $(readlink -f $(which node))");
    if (e.code === "EADDRINUSE") fail("port " + cfg.httpPort + " sudah dipakai proses lain (cek: sudo ss -tlpn | grep :" + cfg.httpPort + ")");
    fail(e.message);
});

server.listen(cfg.httpPort, "0.0.0.0", function () {
    console.log("[HTTP] Server jalan di port " + cfg.httpPort + " (TCP). Game server diarahkan ke " + cfg.ip + ":" + cfg.port + " (UDP).");
});
