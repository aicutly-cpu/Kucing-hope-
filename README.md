# HOPE — Kucing Kecil yang Membawa Rahasia

Video YouTube Shorts 9:16 bergaya 3D blocky (ala Roblox R15 Classic Blocky Hand), dirender seluruhnya dari kode
(Three.js di dalam Remotion). Narasi bahasa Indonesia memakai file voice-over asli tanpa perubahan.

| Spesifikasi | Nilai |
|---|---|
| Composition ID | `Final` |
| Resolusi | 1080×1920 (utama), 720×1280 (fallback) |
| FPS / durasi | 30 fps, 3.230 frame (107,67 detik) |
| Codec | MP4 H.264 (yuv420p) + AAC 192 kbps |
| Shot | 39 (storyboard yang disetujui) |
| Output | folder `out/` di runner → artifact **hope-video** |

## Cara pakai (GitHub Actions)

1. Ekstrak ZIP, lalu unggah **seluruh isinya** (termasuk folder tersembunyi `.github/`) ke root sebuah repository GitHub.
   Via web: *Add file → Upload files* tidak mengunggah folder yang diawali titik di sebagian browser; jika
   `.github/workflows/render.yml` tidak ikut, buat file itu manual lewat *Add file → Create new file* dan tempel isinya,
   atau gunakan `git push`.
2. Buka tab **Actions** → pilih **Render Video** → **Run workflow**.
3. Pilih `mode`:
   - `preview` → 30 detik pertama (frame 0–899). Jalankan ini dulu.
   - `full` → seluruh 3.230 frame.
4. Pilih `resolution`: `1080x1920` (utama) atau `720x1280` (fallback jika render utama terlalu berat atau lama).
5. Selesai → buka run tersebut → bagian **Artifacts** → unduh **hope-video** (berisi `hope_<mode>_<resolusi>.mp4`).

Workflow membagi frame ke beberapa job paralel (`chunks`, default 8), merender tiap potongan tanpa audio, menyambungnya
dengan ffmpeg (`-c copy`), lalu memasang audio `public/audio/hope_mix.wav`. Jika render gagal di semua chunk dengan
layar hitam/error WebGL, jalankan ulang dengan `gl = angle` atau `gl = swiftshader`.

## Perintah lokal (opsional, butuh Node 22 + ffmpeg)

```bash
npm install
npm run gen            # bangun ulang projects/hope/final*.json dari scripts/hope/gen.ts (cek skema + naskah)
npx tsx scripts/hope/check.ts   # cek nama clip/set/look/props
npm run studio         # pratinjau di Remotion Studio
npm run storyboard     # 39 gambar, satu per shot, ke out/storyboard/
npm run render:preview # 30 detik pertama
npm run render:full    # 1080x1920 penuh
npm run render:720     # fallback 720x1280
npm run mix            # (python3 + numpy) bangun ulang audio hope_mix.wav
```

## Isi proyek

| Path | Isi |
|---|---|
| `src/Root.tsx` | Composition `Final` (1080×1920 default) + sheet karakter |
| `src/remotion/` | Host kanvas, caption satu kata, overlay REC/flash |
| `src/engine/` | Engine blocky dari skill `blocky-3d-story-video` (avatar R15 Classic Blocky Hand) |
| `src/engine/hope/` | **Tambahan proyek ini:** kucing berkaki empat (`cat.ts`), rumah kakek (`house.ts`), props cerita (`props.ts`), look + petir (`index.ts`) |
| `src/hope/layout.ts` | Denah rumah (dipakai set dan generator shot) |
| `scripts/hope/gen.ts` | Generator 39 shot → `projects/hope/final.json`, `final_720.json`, `storyboard.json`, `shotlist.json` |
| `scripts/hope/check.ts` | Validasi nama sebelum render |
| `scripts/hope/estimate_words.py` | Waktu per kata (estimasi dari jeda nyata VO) |
| `scripts/hope/mix_hope.py` | Mix audio: VO asli + pad musik + SFX |
| `projects/hope/` | `script.txt` (naskah asli), `cast.json`, `words.json`, `final*.json`, `shotlist.json`, `sound_cues.json` |
| `public/audio/` | `hope_voiceover_master.wav` (VO asli), `hope_mix.wav` (hasil mix yang dipakai render) |
| `sfx/` | Paket suara dari skill |
| `.github/workflows/render.yml` | Workflow **Render Video** |
| `docs/` | Catatan produksi, status pengujian, timing VO terukur |

Detail cast, aset pengganti, dan status pengujian: **`docs/CATATAN_PRODUKSI.md`**.

## Daftar shot (frame dihitung dari awal video)

| # | Shot | Frame | Detik | Set | Look |
|---|---|---|---|---|---|
| 1 | `S01_jalan_hujan` | 0–37 | 0.00–1.27 | waterStreet | RAIN_STREET |
| 2 | `S02_kakek_berjalan` | 38–109 | 1.27–3.67 | waterStreet | RAIN_STREET |
| 3 | `S03_menemukan_kucing` | 110–179 | 3.67–6.00 | waterStreet | RAIN_STREET |
| 4 | `S04_iba_mengangkat` | 180–237 | 6.00–7.93 | waterStreet | RAIN_STREET |
| 5 | `S05_pulang` | 238–344 | 7.93–11.50 | waterStreet | RAIN_STREET |
| 6 | `S06_sendirian_foto` | 345–460 | 11.50–15.37 | hopeHouse | HOME_WARM |
| 7 | `S07_mengeringkan` | 461–531 | 15.37–17.73 | hopeHouse | HOME_WARM |
| 8 | `S08_dua_sahabat` | 532–619 | 17.73–20.67 | hopeHouse | HOME_WARM |
| 9 | `S09_insert_kalung` | 620–686 | 20.67–22.90 | hopeHouse | HOME_WARM |
| 10 | `S10_tag_hope` | 687–755 | 22.90–25.20 | hopeHouse | HOME_WARM |
| 11 | `S11_memanggil_hope` | 756–849 | 25.20–28.33 | hopeHouse | HOME_WARM |
| 12 | `S12_menjelajah` | 850–963 | 28.33–32.13 | hopeHouse | HOME_WARM |
| 13 | `S13_bersembunyi` | 964–1033 | 32.13–34.47 | hopeHouse | HOME_WARM |
| 14 | `S14_muncul_bawah_meja` | 1034–1098 | 34.47–36.63 | hopeHouse | HOME_WARM |
| 15 | `S15_kakek_menoleh` | 1099–1171 | 36.63–39.07 | hopeHouse | HOME_WARM |
| 16 | `S16_menggaruk_pintu` | 1172–1241 | 39.07–41.40 | hopeHouse | HOME_WARM |
| 17 | `S17_insert_cakar` | 1242–1331 | 41.40–44.40 | hopeHouse | HOME_WARM |
| 18 | `S18_berjam_jam` | 1332–1440 | 44.40–48.03 | hopeHouse | HOME_DUSK |
| 19 | `S19_pintu_dibuka` | 1441–1530 | 48.03–51.03 | hopeHouse | HOME_DUSK |
| 20 | `S20_kamar_lemari` | 1531–1601 | 51.03–53.40 | hopeHouse | HOME_DUSK |
| 21 | `S21_di_bawah_lantai` | 1602–1700 | 53.40–56.70 | hopeHouse | HOME_DUSK |
| 22 | `S22_rumah_malam` | 1701–1749 | 56.70–58.33 | waterStreet | NIGHT_STREET |
| 23 | `S23_pencuri_masuk` | 1750–1819 | 58.33–60.67 | hopeHouse | HOME_NIGHT |
| 24 | `S24_langsung_menuju` | 1820–1883 | 60.67–62.80 | hopeHouse | HOME_NIGHT |
| 25 | `S25_pintu_bergores` | 1884–1959 | 62.80–65.33 | hopeHouse | HOME_NIGHT |
| 26 | `S26_mencongkel_papan` | 1960–2028 | 65.33–67.63 | hopeHouse | HOME_NIGHT |
| 27 | `S27_kotak_uang` | 2029–2101 | 67.63–70.07 | hopeHouse | HOME_NIGHT |
| 28 | `S28_menoleh_ke_hope` | 2102–2174 | 70.07–72.50 | hopeHouse | HOME_NIGHT |
| 29 | `S29_mengelus_akrab` | 2175–2301 | 72.50–76.73 | hopeHouse | HOME_NIGHT |
| 30 | `S30_melepas_kalung` | 2302–2417 | 76.73–80.60 | hopeHouse | HOME_NIGHT |
| 31 | `S31_kamera_terungkap` | 2418–2496 | 80.60–83.23 | hopeHouse | HOME_NIGHT |
| 32 | `S32_lensa_led` | 2497–2553 | 83.23–85.13 | hopeHouse | HOME_NIGHT |
| 33 | `S33_whip_berdampingan` | 2554–2606 | 85.13–86.90 | hopeHouse | HOME_NIGHT |
| 34 | `S34_hope_digendong` | 2607–2696 | 86.90–89.90 | hopeHouse | HOME_NIGHT |
| 35 | `S35_rekaman_kalung` | 2697–2811 | 89.90–93.73 | hopeHouse | HOME_WARM |
| 36 | `S36_siluet_petir` | 2812–2917 | 93.73–97.27 | hopeHouse | HOME_NIGHT |
| 37 | `S37_kakek_tidur` | 2918–3042 | 97.27–101.43 | hopeHouse | HOME_NIGHT |
| 38 | `S38_mundur_ke_pintu` | 3043–3134 | 101.43–104.50 | hopeHouse | HOME_NIGHT |
| 39 | `S39_hope_di_ambang` | 3135–3229 | 104.50–107.67 | hopeHouse | HOME_NIGHT |
