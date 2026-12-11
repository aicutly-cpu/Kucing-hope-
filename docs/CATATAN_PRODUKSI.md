# Catatan Produksi — HOPE

## 1. Status pengujian (baca ini dulu)

Proyek ini disusun di lingkungan **tanpa akses internet**. Akibatnya `npm install` tidak bisa dijalankan, sehingga
Three.js, Remotion, dan Chrome headless tidak tersedia. **Belum ada satu frame pun yang dirender.**

| Bagian | Status | Cara dicek |
|---|---|---|
| Skema 39 shot (`final.json`, `final_720.json`) | **Diuji** | `scripts/hope/gen.ts` memvalidasi dengan zod asli; total 3.230 frame |
| Naskah di caption | **Diuji** | generator membandingkan 232 kata caption dengan `script.txt` satu per satu |
| Nama clip/expression/set/look/props/vfx | **Diuji** | `scripts/hope/check.ts` |
| Evaluasi klip animasi humanoid | **Diuji** (di Node) | nilai pose dihitung untuk sit, kneel, pickUp, pry, sneak, dll. |
| Audio `hope_mix.wav` | **Diuji** | durasi 107,651 dtk = panjang VO; true peak −1,0 dBFS; VO sampel demi sampel dari t = 0 |
| Logika chunk + sambung ffmpeg di workflow | **Diuji** (simulasi lokal dengan video uji) | |
| YAML workflow | **Diuji** (parse) | |
| Kode TypeScript engine | **Sebagian** | dicek `tsc` dengan tipe pengganti (stub) untuk three/remotion/react; tipe asli belum |
| Tampilan visual: karakter, kucing, rumah, props, kamera, look | **Belum diuji** | perlu render; lihat bagian 6 |
| Workflow GitHub Actions end-to-end | **Belum diuji** | jalankan `preview` dulu |
| Kecepatan render di runner CPU | **Belum diukur** | |

Langkah typecheck di workflow sengaja `continue-on-error`. Remotion membundel dengan esbuild, jadi error tipe tidak
menghentikan render.

## 2. Naskah dan timing

- `projects/hope/script.txt` disalin apa adanya dari paket VO. Isinya sama persis dengan naskah di prompt kit (dicek dengan `diff`).
- Voice-over `public/audio/hope_voiceover_master.wav` tidak dipotong, dipercepat, atau digeser.
- **Batas kalimat diukur** dari jeda nyata (ffmpeg silencedetect, −38 dB, ≥ 0,25 dtk). Ada 24 segmen bicara: 23 kalimat, dengan kalimat "Dia sering bersembunyi di balik furnitur, tetapi…" terpotong satu jeda koma. Hasilnya ada di `docs/hope_timing_cues_terukur.*`.
- **Waktu per kata adalah estimasi** (`words.json`). Durasi tiap segmen dibagi per kata menurut jumlah suku katanya, dengan galat sekitar ±0,2 dtk per kata. Untuk waktu yang presisi, jalankan `scripts/align.py` (faster-whisper; skrip bawaan memakai `language="en"`, ganti menjadi `"id"`). Setelah itu jalankan `npm run gen`.
- Potongan shot mengikuti waktu storyboard dan dijepret ke awal kata terdekat (paling jauh 1/3 dtk). Dengan begitu cut dan pergantian caption jatuh di frame yang sama.
- Caption menampilkan satu kata sekali tampil, mengikuti gaya skill: huruf kecil dan tanpa tanda baca. Pengecualiannya "Hope" (nama) dan "HOPE" (tulisan di kalung, persis seperti di naskah). Tidak ada kata yang ditambah, dihapus, atau diganti.

## 3. Cast (konsisten di semua shot, didefinisikan sekali di `projects/hope/cast.json`)

| Karakter | Desain |
|---|---|
| Kakek | Kulit sawo matang; rambut putih tipis di samping kepala (`tufts`); kumis putih; kardigan cokelat susu dengan kemeja krem; celana abu-abu; sepatu cokelat tua; badan membungkuk 10°; tanpa topi |
| Pencuri | Balaklava hitam dengan bukaan mata; hoodie biru tua; celana dan sepatu hitam; sarung tangan hitam di kedua tangan (palm + thumb) |
| Hope | Kucing **berkaki empat** (bukan humanoid): oranye belang, perut, moncong, dan kaki putih, mata hijau; kalung tebal merah marun berpaku emas dengan tag emas "HOPE"; kamera mini (badan hitam, lensa biru, LED merah berkedip 1 Hz) di **sisi dalam** kalung, tidak terlihat saat dipakai |

Tangan humanoid memakai standar R15 Classic Blocky Hand dari skill: palm kubus terpisah, thumb kubus yang dicerminkan kiri/kanan, dan pivot pergelangan. Ukuran tubuh dasar tidak diubah.

## 4. Tambahan engine (semua berlabel `HOPE extension` di kode)

- **Kucing** `src/engine/hope/cat.ts`. Rig empat kaki: badan berpivot di pinggul belakang, kepala berpivot di leher, empat kaki, ekor tiga segmen, dan wajah canvas (mata buka/tutup/senang, kedip otomatis, mata menyala).
  - Klip: catWalk, catTrot, catSit, catCurl, catLookUp, catHeld, catLoaf, catScratch, catSniff, catCrouch, catNuzzle, catTurnLeft/Right, catLookBack/BackR.
  - Kucing bisa digendong aktor (`heldBy`), dengan transisi angkat (`at`/`blend`).
- **Rumah kakek** `src/engine/hope/house.ts`.
  - Ruangan: ruang tengah, lorong, kamar lemari, dan kamar tidur kakek.
  - Isi: tiga pintu berengsel (pintu kamar lemari bergores cakar di sisi lorong), papan lantai longgar berengsel, rongga di bawah lantai berlampu, foto almarhumah istri, jam dinding yang jarumnya bisa diputar, jendela siang/senja/malam (opsional bintik hujan), sofa, kursi berlengan, meja tempat kucing bisa lewat di bawahnya, rak buku, lampu, lemari pakaian, dan ranjang.
- **Props** `src/engine/hope/props.ts`: kalung + kamera tersembunyi, kotak uang (tutup berengsel, uang merah Rp, cahaya dari dalam), handuk, linggis, mangkuk kucing, genangan, dan kubus generik.
- **Avatar**: `mask` (balaklava), `moustache`, `gloves`, `stoop`, posisi `y` dan `pitch` (berbaring), plus klip sit, kneel/crouch, pickUp, holdChest, rubLap, lapHold, examine, petLoop, pry, openDoor, search, turnLeft/Right, lookDown, carryLow, sneak, dan lie.
- **Look** (estimasi, belum dikalibrasi): RAIN_STREET, HOME_WARM, HOME_DUSK, HOME_NIGHT, NIGHT_STREET. Resolusi shadow map 2048 supaya lebih ringan di runner CPU.
- **Efek** `lightning` (deterministik per frame), **overlay** REC (rekaman kamera kalung) dan flash putih (reveal kamera).
- **Caption** diskalakan dengan sisi tersempit frame dan kata panjang otomatis diperkecil, sehingga "menggaruk-garuk" dan "berjam-jam" tidak keluar layar di 9:16.

Aturan determinisme skill tetap dipatuhi: tidak ada `Math.random`, jam, atau state antarframe. Semuanya fungsi dari nomor frame.

## 5. Aset pengganti (alternatif yang dipakai)

| Kebutuhan | Yang dipakai | Bisa diganti dengan |
|---|---|---|
| Musik | Pad sintetis: hangat sampai malam tiba, lebih gelap sesudahnya | taruh musik sendiri lalu ubah `mix_hope.py` |
| Hujan, guntur, langkah kaki, garukan, derit pintu/papan, dengkur | **Disintesis** di `mix_hope.py` (tanpa rekaman) | rekaman CC0, misalnya via `scripts/sfx_fetch.py` |
| tick jam, uang, shutter kamera, riser, whoosh, transisi, klik | Paket suara skill (`sfx/`) | — |
| Jalan hujan & rumah malam (eksterior) | Set `waterStreet` bawaan skill (bergaya Eropa, rumah putih atap biru) dengan hujan/malam | set jalan kampung baru |
| Foto almarhumah istri | Lukisan canvas sederhana nenek blocky dengan pita hitam | — |

Daftar lengkap penempatan suara ada di `projects/hope/sound_cues.json`.

## 6. Yang harus dicek setelah render preview pertama

1. Jalankan `mode = preview`, lalu tonton dan perhatikan: Kakek, Hope di genangan, adegan diangkat, handuk di pangkuan, dan insert tag HOPE (shot 9–10).
2. **Posisi kamera close-up** (shot 9, 10, 30, 31, 32) dihitung dari geometri, bukan dari gambar. Jika objek meleset dari frame, ubah `pos`/`target` shot tersebut di `scripts/hope/gen.ts`, lalu jalankan `npm run gen`.
3. **Kecerahan look** (terutama HOME_NIGHT) belum dikalibrasi. Ubah nilainya di `src/engine/hope/index.ts`.
4. **Kontak tangan**: kucing di pelukan, tangan di kepala Hope (shot 29), dan linggis di papan (shot 26) masih berupa perkiraan sudut.
5. Jika render terlalu lama atau gagal karena waktu habis: pakai `resolution = 720x1280`, naikkan `chunks` (maks. 12), atau ganti `gl`.
6. Setelah run pertama berhasil, unduh artifact **props** yang berisi `package-lock.json`, lalu commit ke repo supaya versi dependency terkunci.

## 7. Lisensi

Remotion gratis untuk individu dan perusahaan kecil; perusahaan yang lebih besar memerlukan lisensi (lihat remotion.dev/license). Font Poppins memakai lisensi OFL (`public/fonts/OFL-Poppins.txt`).
