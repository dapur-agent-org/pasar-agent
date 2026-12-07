# Pasar Agent

Situs web agentik pendamping Dapur Agent: daftar harga contoh bahan pokok
Indonesia dan perkiraan biaya daftar belanja — dengan asisten agen yang
berjalan di browser pengunjung. Entri pendamping untuk Open Agentic Web
Challenge di Devpost.

**Harga di sini adalah harga contoh untuk demo, per 8 Desember 2026 — bukan
harga pasar real-time.** Setiap total yang dihitung selalu diberi label
perkiraan.

## Jalankan lokal

```shell
node ../agentic-web-repo/skills/agentify-website/scripts/serve_site.mjs . --port 8081 --open-as localhost
```

Buka http://localhost:8081/. Server ini mengirim header CORS pada file-file
publik, sehingga situs lain bisa memanggil jaringan agen situs ini.

Situs utama (Dapur Agent) dijalankan di host lain agar pemanggilan lintas
situs bisa dicoba:

```shell
node ../agentic-web-repo/skills/agentify-website/scripts/serve_site.mjs ../dapur-agent --port 8080 --open-as 127.0.0.1
```

## File

- `index.html`, `styles.css`, `script.js` — halaman situs (tabel harga contoh).
- `prices.json` — 60 harga contoh bahan pokok (per 8 Desember 2026).
- `js/price-tools.js` — logika murni: konversi satuan dan perkiraan biaya
  (dipakai halaman dan bridge). Konversi takaran (siung, sdt, sdm, papan)
  adalah perkiraan dapur standar dan terdokumentasi di file itu; bahan tanpa
  harga atau tanpa konversi tidak masuk total, tidak pernah dikarang.
- `site-actions.js` — aksi situs (`get_market_state`, `get_price`).
- `site.js` — mount asisten (GREETING, dialog konfirmasi, kartu persetujuan).
- `pasar_agent.hocon` — sumber network; `pasar_agent.network.json` hasil build.
- `agent-manifest.json`, `links.json`, `agent-mcp.json`, `.well-known/` — file
  publik jaringan agen.
- `bridge/` — `action-bridge.html` + `agent-manifest.json` (ditulis build) dan
  `bridge-actions.js` yang membagikan `get_price` sebagai bacaan ke semua situs.
- `runtime/` — runtime browser dari skill `agentify-website`, disalin tanpa diubah.
- `tests/` — test Node (`node --test "tests/*.test.mjs"`).

## Jaringan agen

- Network URL: folder yang memuat `agent-manifest.json`, lalu `pasar_agent`
  (`https://ekohsndoko-star.github.io/pasar-agent/pasar_agent`).
- Agen: `pasar_assistant` (tunggal). Tidak memanggil situs partner.
- Situs lain yang memanggil network ini tidak mendapat `website_*` tools;
  asisten mereka mengarahkan pengunjung ke halaman situs ini. Mereka mendapat
  bacaan yang dibagikan bridge (`get_price`).

## Asisten dan kunci

Asisten mengirim pesan pengunjung, dan data halaman yang dibacanya, ke penyedia
LLM yang dipilih pengunjung di ⚙ AI model settings (bawa kunci sendiri/BYOK,
atau tombol Connect with Otari / OpenRouter). Nilai inti situs — daftar harga
dan perkiraan biaya — bekerja tanpa kunci apa pun. Untuk mencoba dengan kunci
sendiri: masukkan kunci di pengaturan, lalu pilih "Save and start". Setelah
selesai, pilih "Delete setup" di pengaturan lanjutan, lalu tutup tab.

## Hosting

Situs statis. Sajikan file-file ini dengan `Access-Control-Allow-Origin: *`:
`agent-manifest.json`, `pasar_agent.network.json`, `links.json`,
`agent-mcp.json`, `.well-known/nsdeploy.json`,
`.well-known/nsdeploy-agent.json`. Sajikan `runtime/sandbox-worker.js` dengan
`Content-Security-Policy: default-src 'none'; script-src blob:; connect-src
'none'; worker-src 'none'`. Jangan kirim `X-Frame-Options` / `frame-ancestors`
untuk `bridge/`. Pakai HTTPS di production.
