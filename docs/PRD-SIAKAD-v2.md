# PRD — AS SYIFA SCHOOL SYSTEM (SIAKAD)

**Sistem Informasi Akademik Terpadu SMKS As Syifa Kisaran**

| Item              | Keterangan                                                                      |
| ----------------- | ------------------------------------------------------------------------------- |
| Versi             | **PRD v2.0** (menggantikan PRD v1.0 `.docx`)                                    |
| Tanggal           | 3 Desember 2026                                                                 |
| Status            | Draf untuk ditinjau pimpinan sekolah & tim pengembang                           |
| Platform          | Web responsif (desktop, tablet, ponsel)                                         |
| Stack             | Laravel 13 · React 19 + Inertia.js · Tailwind CSS 4 · MySQL 8.4                 |
| Dokumen terkait   | `design.md` (arsitektur & modul), `erd.md` (skema DB), `docs/PRD_..._.docx` v1.0 |
| Pemilik produk    | _(isi: nama penanggung jawab dari pihak sekolah)_                               |

> **Apa yang berubah dari v1.0:** v1.0 adalah visi awal. v2.0 memetakan visi itu ke
> kondisi aplikasi **saat ini** (Fase 1–3 selesai, Fase 4 & 6 sebagian), menambah
> ID requirement + kriteria penerimaan, memasukkan modul yang sudah dibangun tapi
> belum ada di v1.0 (PMB, Dapodik, Surat, Berita, Website, Rombel, Kartu Login),
> menambah role `kepegawaian` dan `bkk`, serta menetapkan prioritas sisa pekerjaan.

---

## 1. Ringkasan Produk

AS SYIFA SCHOOL SYSTEM adalah platform web terpadu yang menghubungkan seluruh warga
SMKS As Syifa Kisaran — pimpinan, guru, tendik, murid, dan orang tua — dalam satu
sistem dengan satu sumber data.

**Prinsip: ONE SCHOOL → ONE SYSTEM → ONE DATA.** Data dimasukkan sekali oleh pihak
yang paling berwenang, lalu mengalir ke pihak lain sesuai hak aksesnya. Operator
bukan lagi pusat semua input.

## 2. Latar Belakang & Masalah

1. Data sekolah tersebar di Excel, Dapodik, formulir kertas, dan grup WhatsApp.
2. Data yang sama diinput berulang oleh orang berbeda → sering tidak sinkron.
3. Informasi ke murid dan orang tua lambat dan tidak terdokumentasi.
4. Kehadiran, nilai, kedisiplinan, dan pembayaran tidak dapat dipantau di satu tempat.
5. Operator menanggung hampir seluruh pekerjaan administrasi.
6. Kepala sekolah tidak punya ringkasan kondisi sekolah yang cepat dan akurat.
7. Penerimaan murid baru (PMB) dan surat-menyurat masih manual.

## 3. Tujuan & Batasan

### 3.1 Tujuan

| ID  | Tujuan                                                                              |
| --- | ----------------------------------------------------------------------------------- |
| G1  | Proses akademik inti (jadwal, presensi, materi, tugas, nilai, jurnal) 100% di sistem |
| G2  | Setiap role bekerja di ruang kerjanya sendiri tanpa bergantung pada operator        |
| G3  | Orang tua dapat memantau anak (presensi, nilai, tugas, tagihan) dari ponsel         |
| G4  | Pimpinan mendapat ringkasan kondisi sekolah dalam ≤ 1 menit                          |
| G5  | Data master selaras dengan Dapodik melalui impor, bukan ketik ulang                 |
| G6  | Setiap perubahan data penting dapat ditelusuri (audit log)                          |
| G7  | Data sensitif (BK, keuangan, data pribadi) hanya terbuka bagi role berwenang         |

### 3.2 Di luar cakupan (non-goals)

- **Menggantikan Dapodik.** Dapodik tetap sumber resmi; SIAKAD mengimpor darinya.
- **Sinkronisasi dua arah / API Dapodik.** Hanya impor berkas `.xlsx` "Unduh Data".
- **Aplikasi mobile native.** Cukup web responsif (PWA dipertimbangkan di Fase 7).
- **Akuntansi sekolah penuh** (buku besar, neraca). Modul keuangan hanya tagihan & pembayaran siswa.
- **Ujian berbasis komputer berskala besar** (proctoring, anti-cheat). Kuis sederhana saja.
- **Penggajian guru/tendik.**

## 4. Metrik Keberhasilan

Diukur 1 semester setelah go-live penuh.

| Metrik                                                        | Target   | Cara ukur                                  |
| ------------------------------------------------------------- | -------- | ------------------------------------------ |
| Guru yang mengisi presensi di sistem tiap hari belajar        | ≥ 90%    | `attendances` per jadwal vs jadwal terjadwal |
| Jurnal mengajar terisi dari total jam mengajar                | ≥ 80%    | `teaching_journals` vs `schedules`         |
| Murid aktif login minimal 1×/minggu                           | ≥ 70%    | `sessions` / `activity_logs`               |
| Akun orang tua aktif (login ≥ 1×/bulan)                       | ≥ 50%    | login per akun `orang_tua`                 |
| Pendaftar PMB lewat formulir online                           | ≥ 80%    | `pmb_applications` vs total pendaftar      |
| Pembayaran SPP tercatat & terverifikasi di sistem (setelah Fase 5) | ≥ 90% | `payments` terverifikasi vs tagihan        |
| Akun dengan sandi bawaan yang belum diganti                   | 0%       | flag `must_change_password` (lihat SEC-01) |
| Insiden akses data oleh role tak berwenang                    | 0        | audit log + uji otorisasi                  |

## 5. Pengguna & Role

13 role. Satu pengguna boleh memegang lebih dari satu role (mis. guru + wali kelas).

| Role             | Siapa                         | Kebutuhan utama                                                  |
| ---------------- | ----------------------------- | ---------------------------------------------------------------- |
| `kepala_sekolah` | Kepala sekolah                | Ringkasan kondisi sekolah, laporan, pengumuman                    |
| `waka`           | Wakil kepala sekolah          | Monitoring bidang (kurikulum, kesiswaan, sarpras, humas)          |
| `operator`       | Operator sekolah              | Data master, impor Dapodik, akun, konfigurasi                     |
| `admin_sistem`   | Admin teknis                  | Keamanan, konfigurasi teknis, audit (bypass permission)           |
| `tata_usaha`     | Staf TU                       | Surat masuk/keluar, PMB, administrasi dokumen                     |
| `kepegawaian`    | Staf kepegawaian              | Data guru & tendik (GTK), status aktif/non-aktif                  |
| `guru`           | Guru mapel                    | Jadwal, presensi, materi, tugas, nilai, jurnal                    |
| `wali_kelas`     | Guru yang membina kelas       | Rekap kelas binaan, catatan siswa, komunikasi orang tua           |
| `bk`             | Guru BK                       | Konseling, kedisiplinan, tindak lanjut (data rahasia)             |
| `bkk`            | Bursa Kerja Khusus            | Data siswa/alumni per jurusan untuk layanan karier & PKL          |
| `bendahara`      | Bendahara sekolah             | Tagihan, verifikasi pembayaran, laporan keuangan                  |
| `murid`          | Peserta didik                 | Jadwal, materi, tugas, nilai, presensi, layanan                   |
| `orang_tua`      | Orang tua / wali murid        | Memantau anak yang tertaut ke akunnya                             |

## 6. Ruang Lingkup & Status Modul

Legenda status: ✅ Selesai · 🟡 Sebagian · ⬜ Belum. Prioritas: **P0** wajib sebelum go-live penuh · **P1** semester berjalan · **P2** berikutnya.

_Status diperbarui 3 Desember 2026, setelah rilis R1–R5 selesai dikerjakan. Sisa: dashboard per role (P1). WhatsApp dan payment gateway sudah dibangun tetapi baru aktif setelah token/kunci diisi di `.env`._

| #  | Modul                                   | Status | Prioritas sisa | Catatan                                                   |
| -- | --------------------------------------- | ------ | -------------- | --------------------------------------------------------- |
| 1  | Autentikasi & keamanan akun             | ✅     | —              | Sandi awal acak, wajib ganti sandi, login NIS/NIP/HP, audit login |
| 2  | RBAC (role & permission)                | ✅     | —              | 13 role, permission `modul.aksi`, scope per role          |
| 3  | Dashboard per role                      | 🟡     | P1             | Ada; perlu widget per role yang lebih lengkap             |
| 4  | Data master (siswa, GTK, kelas, jurusan, mapel, tahun ajaran, wali murid) | ✅ | — | Termasuk GTK non-aktif                                    |
| 5  | Impor Dapodik + provisi akun + kartu login | ✅  | —              | 38 guru, 4 tendik, 388 murid, 19 rombel terimpor          |
| 6  | Rombongan belajar & pembelajaran        | ✅     | —              | Reguler, ekskul, praktik, mata pilihan, wali              |
| 7  | Akademik: jadwal, presensi siswa, materi, tugas, pengumpulan, nilai, jurnal | ✅ | — |                                                           |
| 8  | Ruang Belajar (LMS)                     | ✅     | —              | Beranda belajar, tugas saya, materi                       |
| 9  | Kuis / ujian daring                     | ✅     | —              | PG & isian singkat, batas waktu server, koreksi isian, kirim ke nilai |
| 10 | Rapor (rekap nilai akhir & cetak)       | ✅     | —              | Nilai angka + deskripsi, cetak, kenaikan kelas            |
| 11 | Presensi guru/tendik                    | ✅     | —              | Absen mandiri masuk/pulang, input petugas, rekap & CSV    |
| 12 | Komunikasi: pengumuman, notifikasi, pesan | ✅   | —              | In-app + email; WhatsApp (Fonnte) untuk alpa & keuangan, aktif bila `FONNTE_TOKEN` diisi |
| 13 | Berita & editor website sekolah         | ✅     | —              | Landing ID/EN, media, berita publik                       |
| 14 | PMB online                              | ✅     | —              | Formulir, berkas privat, QR bukti, kuota, brosur          |
| 15 | Surat masuk/keluar & surat digital      | ✅     | —              | Template surat, kop, cetak, lampiran                      |
| 16 | Struktur organisasi                     | ✅     | —              |                                                           |
| 17 | Portal orang tua                        | ✅     | —              | Halaman Anak Saya, tagihan, notifikasi alpa               |
| 18 | Monitoring wali kelas                   | ✅     | —              | Rekap kelas, siswa berisiko, catatan, pesan massal        |
| 19 | BK & kedisiplinan                       | ✅     | —              | Konseling rahasia, jenis pelanggaran, poin; template surat panggilan BK-04 belum |
| 20 | Keuangan (SPP/tagihan/pembayaran)       | ✅     | —              | Tagihan, bukti transfer, verifikasi, kwitansi QR, laporan, pengingat; bayar online Midtrans (VA/QRIS) aktif bila kunci diisi |
| 21 | Kalender akademik                       | ✅     | —              | Agenda, libur, tenggat tugas & tagihan                    |
| 22 | Layanan siswa (pengajuan surat/dokumen) | ✅     | —              | Pengajuan, antrean TU, surat digital tertaut, verifikasi QR |
| 23 | Pusat dokumen                           | ✅     | —              | Audiens GTK/semua/per peran, berkas privat, pratinjau PDF/gambar |
| 24 | Laporan manajemen / executive dashboard | ✅     | —              | Dashboard eksekutif LM-01..04 + laporan CSV               |
| 25 | BKK (karier, PKL, alumni)               | ✅     | —              | Mitra industri, penempatan PKL, penelusuran alumni & keterserapan |
| 26 | Sarpras / inventaris                    | ✅     | —              | Ruang, inventaris, laporan kerusakan GTK & status perbaikan |
| 27 | Audit log                               | ✅     | —              |                                                           |
| 28 | Backup terjadwal                        | ✅     | —              | Perintah & jadwal ada; `BACKUP_DISK` + cron server wajib diatur |
| 29 | PWA                                     | ✅     | —              | Bisa dipasang; halaman offline; hanya aset statis di-cache |

---

## 7. Kebutuhan Fungsional

Format: **ID** — kebutuhan. _Kriteria penerimaan_ (KP) ditulis untuk modul yang
belum atau sebagian selesai. Modul yang sudah selesai dicatat ringkas sebagai
baseline; detail teknisnya ada di `design.md`.

### 7.1 Autentikasi & Akun — ✅

Sudah ada: login, lupa sandi, verifikasi email, 2FA, passkey, registrasi publik dimatikan,
provisi akun massal dari Dapodik (`dapodik:accounts`), kartu login cetak/CSV.

| ID     | Kebutuhan                                                                                                  |
| ------ | ---------------------------------------------------------------------------------------------------------- |
| AUTH-01 | Akun yang dibuat massal atau di-reset **wajib mengganti sandi** saat login pertama.                       |
| AUTH-02 | Kartu login mencetak sandi awal **acak per akun**, bukan satu sandi bawaan yang sama untuk semua.         |
| AUTH-03 | Operator dapat me-reset sandi satu akun; tindakan tercatat di audit log.                                  |
| AUTH-04 | ✅ Login dibatasi 5 percobaan/menit per akun + IP (Fortify). Tambahan: percobaan gagal tercatat di audit log. |
| AUTH-05 | Murid dan orang tua dapat login memakai NIS/NISN atau nomor HP, bukan hanya email `@sekolah.id`.          |

_KP AUTH-01:_ pengguna dengan flag `must_change_password = true` yang membuka
halaman mana pun diarahkan ke halaman ganti sandi; setelah berhasil, flag menjadi
`false` dan pengguna masuk ke dashboard. Uji: login akun baru → tidak bisa membuka `/dashboard` sebelum ganti sandi.

_KP AUTH-02:_ dua akun yang diprovisi bersamaan memiliki sandi awal berbeda;
sandi awal hanya terlihat di kartu login sampai pemilik menggantinya.

### 7.2 RBAC — ✅ baseline

- Permission berformat `modul.aksi` (`view/create/update/delete`), dicek di route
  (middleware `permission:*`), bukan hanya disembunyikan di UI.
- Scope data per role: `TeacherScope`, `HomeroomScope`, `CounselingScope`,
  `TataUsahaScope` membatasi baris yang terlihat (mis. guru hanya kelas yang diajar).
- **RBAC-01 (P1):** halaman pengelolaan matriks role × permission agar operator dapat
  menyesuaikan hak akses tanpa migrasi. Perubahan tercatat di audit log; `admin_sistem` tidak dapat dicabut haknya.

### 7.3 Dashboard per Role — 🟡 P1

| Role           | Widget wajib                                                                                   |
| -------------- | ---------------------------------------------------------------------------------------------- |
| Kepala/Waka    | Kehadiran hari ini (%), siswa alpa ≥ 3 hari, nilai rata-rata per jurusan, PMB, tunggakan SPP    |
| Guru           | Jadwal hari ini, presensi belum diisi, tugas belum dinilai, jurnal belum diisi                   |
| Wali kelas     | Rekap kelas binaan: hadir/izin/sakit/alpa minggu ini, siswa berisiko, pesan orang tua            |
| Murid          | Jadwal hari ini, tugas mendekati tenggat, nilai terbaru, presensi bulan ini                      |
| Orang tua      | Kartu per anak: hadir hari ini, tugas belum dikumpul, nilai terbaru, tagihan berjalan            |
| Operator       | Kelengkapan data (siswa tanpa kelas, guru tanpa akun, dll.), impor terakhir                     |
| Bendahara      | Pembayaran menunggu verifikasi, total tunggakan                                                 |

_KP:_ setiap widget menampilkan data milik scope role tersebut saja; angka di widget
sama dengan angka di halaman detailnya; dashboard termuat ≤ 2 detik untuk sekolah 400 murid.

### 7.4 Data Master & Dapodik — ✅ baseline

Siswa, guru, tendik, GTK non-aktif, wali murid (relasi siswa–wali banyak-ke-banyak),
kelas, jurusan, mapel, tahun ajaran, rombel (5 tipe) dan pembelajaran (guru–mapel–rombel).
Impor dari berkas `.xlsx` Unduh Data Dapodik dengan `--dry-run` dan `--purge`.

| ID     | Kebutuhan                                                                                                   | Prioritas |
| ------ | ----------------------------------------------------------------------------------------------------------- | --------- |
| MD-01  | Impor Dapodik tersedia dari **antarmuka web** (unggah berkas + pratinjau + konfirmasi), bukan hanya artisan. | P1        |
| MD-02  | Laporan hasil impor: baris baru, diperbarui, dilewati, dan alasan dilewati.                                  | P1        |
| MD-03  | **Kenaikan kelas & kelulusan** massal di akhir tahun ajaran (pindahkan siswa ke kelas tingkat berikut, tandai lulus). | P1 |
| MD-04  | Ekspor data master ke `.xlsx`/CSV sesuai filter.                                                             | P2        |
| MD-05  | Mutasi siswa (masuk/keluar/pindah) dengan riwayat.                                                           | P2        |

_KP MD-03:_ operator memilih tahun ajaran baru → sistem menampilkan pemetaan kelas
lama → kelas baru (X→XI, XI→XII, XII→lulus) → setelah konfirmasi, semua siswa
dipindah dalam satu transaksi, data tahun lalu (nilai, presensi) tetap utuh dan terhubung ke tahun ajaran lama.

### 7.5 Akademik — ✅ baseline

Jadwal, presensi siswa per pertemuan, materi (+lampiran), tugas, pengumpulan,
penilaian tugas, nilai, jurnal mengajar, Ruang Belajar (LMS), pengingat tugas H-1 pukul 18.00.

| ID     | Kebutuhan                                                                                             | Prioritas |
| ------ | ----------------------------------------------------------------------------------------------------- | --------- |
| AK-01  | **Rapor**: bobot nilai per komponen (tugas, UH, PTS, PAS) diatur per mapel; sistem menghitung nilai akhir. | **P1** |
| AK-02  | Cetak rapor per siswa & per kelas (PDF, kop sekolah), dengan catatan wali kelas dan rekap presensi.   | **P1**    |
| AK-03  | Presensi guru/tendik harian (masuk/pulang) dengan rekap bulanan.                                      | P1        |
| AK-04  | Kuis daring: pilihan ganda & isian singkat, batas waktu, penilaian otomatis untuk PG.                 | P2        |
| AK-05  | Peringatan ke guru bila presensi atau jurnal pertemuan hari itu belum diisi sampai pukul 15.00.       | P1        |

_KP AK-01:_ guru dapat mengatur bobot (total 100%) satu kali per mapel per semester;
perubahan nilai komponen langsung mengubah nilai akhir; nilai akhir terkunci setelah
wali kelas/kurikulum menekan "Finalisasi" dan hanya dapat dibuka oleh Waka Kurikulum.

> **Pertanyaan terbuka:** apakah rapor harus mengikuti format e-Rapor Kurikulum Merdeka
> (capaian kompetensi + deskripsi) atau cukup nilai angka? Lihat §14.

### 7.6 Portal Orang Tua — ✅

| ID    | Kebutuhan                                                                                           |
| ----- | --------------------------------------------------------------------------------------------------- |
| OT-01 | Halaman **Anak Saya**: daftar anak yang tertaut; pilih anak → profil, kelas, wali kelas.             |
| OT-02 | Tab presensi (kalender bulanan), nilai per mapel, tugas (status kumpul + nilai), pengumuman kelas.  |
| OT-03 | Notifikasi bila anak **alpa** pada hari itu (dikirim setelah presensi jam pertama diisi).           |
| OT-04 | Kirim pesan ke wali kelas langsung dari halaman anak.                                               |
| OT-05 | Tab kedisiplinan & tagihan muncul setelah modul BK dan Keuangan rilis.                              |

_KP:_ orang tua **tidak dapat** melihat data siswa yang tidak tertaut ke akunnya,
termasuk lewat mengubah ID di URL (uji IDOR wajib); halaman nyaman dipakai di layar 360 px.

### 7.7 Wali Kelas — ✅

| ID    | Kebutuhan                                                                                     |
| ----- | --------------------------------------------------------------------------------------------- |
| WK-01 | Rekap kelas binaan: presensi per siswa per periode, nilai rata-rata per mapel, tugas tertunggak. |
| WK-02 | Catatan siswa (prestasi, perilaku, komunikasi dengan orang tua) yang dapat dilihat BK.         |
| WK-03 | Daftar "siswa berisiko": alpa ≥ 3 hari dalam 30 hari, atau ≥ 3 mapel di bawah KKM.            |
| WK-04 | Pesan massal ke orang tua satu kelas.                                                          |

### 7.8 BK & Kedisiplinan — ✅ (BK-04 template surat panggilan belum)

| ID    | Kebutuhan                                                                                                    |
| ----- | ------------------------------------------------------------------------------------------------------------ |
| BK-01 | Catatan konseling: siswa, tanggal, kategori (pribadi, sosial, belajar, karier), uraian, tindak lanjut, status. |
| BK-02 | Catatan kedisiplinan: jenis pelanggaran, poin, pelapor, tanggal; akumulasi poin per siswa.                    |
| BK-03 | Master jenis pelanggaran & poin dapat diatur.                                                                 |
| BK-04 | Pemanggilan orang tua: buat surat panggilan dari template Surat Digital.                                      |
| BK-05 | Catatan konseling bersifat **rahasia**: hanya `bk` dan `kepala_sekolah`; wali kelas hanya melihat ringkasan status. |

_KP BK-05:_ role selain `bk`/`kepala_sekolah` yang membuka URL catatan konseling
mendapat 403 dan percobaan tercatat di audit log. Orang tua melihat poin kedisiplinan, bukan uraian konseling.

### 7.9 Keuangan — ✅

| ID    | Kebutuhan                                                                                                   |
| ----- | ----------------------------------------------------------------------------------------------------------- |
| KU-01 | Jenis biaya (SPP, praktik, seragam, ujian, dll.) dengan nominal per tingkat/jurusan.                        |
| KU-02 | Generate tagihan massal per bulan/periode untuk satu kelas, jurusan, atau seluruh sekolah.                  |
| KU-03 | Potongan/beasiswa per siswa (persentase atau nominal).                                                       |
| KU-04 | Orang tua/murid mengunggah bukti transfer; bendahara memverifikasi (terima/tolak + alasan).                  |
| KU-05 | Pencatatan pembayaran tunai di loket oleh bendahara; pembayaran cicilan.                                     |
| KU-06 | Kuitansi PDF bernomor unik dengan QR verifikasi (pola sama dengan bukti PMB).                               |
| KU-07 | Laporan: penerimaan per periode, tunggakan per kelas/siswa; ekspor `.xlsx`.                                 |
| KU-08 | Pengingat tagihan jatuh tempo ke orang tua (in-app + email).                                                 |
| KU-09 | Payment gateway (VA/QRIS) — **opsional, P2**, setelah alur manual stabil.                                    |

_KP:_ total tagihan − total terverifikasi = tunggakan, konsisten di laporan, dashboard,
dan portal orang tua; pembayaran yang sudah diverifikasi tidak dapat dihapus, hanya dibatalkan dengan alasan (tercatat).

### 7.10 Komunikasi — ✅ baseline

Pengumuman (audiens semua/role/kelas, fan-out notifikasi), notifikasi in-app + email,
pesan internal. **KOM-01 (P2):** notifikasi WhatsApp lewat penyedia resmi (WhatsApp
Business API) untuk alpa, tagihan, dan pengumuman penting.

> **Catatan implementasi:** atas keputusan sekolah, KOM-01 memakai **Fonnte** (gateway berbasis
> WhatsApp perangkat, bukan WhatsApp Business API resmi). Konsekuensinya: nomor pengirim bisa
> dibatasi/diblokir WhatsApp bila volume tinggi, jadi pakai nomor khusus sekolah. Driver bisa
> diganti ke penyedia WABA resmi lewat `WhatsAppGateway` tanpa mengubah notifikasi.

### 7.11 Kalender Akademik — ✅

**KAL-01:** agenda sekolah (libur, ujian, rapat, kegiatan) dengan audiens seperti
pengumuman. **KAL-02:** tenggat tugas dan jatuh tempo tagihan otomatis tampil di
kalender pengguna terkait. **KAL-03:** hari libur di kalender mengecualikan hari itu dari hitungan presensi.

### 7.12 Tata Usaha, Surat & Layanan Siswa — ✅

Sudah ada: surat masuk/keluar, template surat, kop surat, surat digital dengan
pencarian siswa, cetak, status terbit, lampiran privat.

| ID    | Kebutuhan                                                                                                 |
| ----- | --------------------------------------------------------------------------------------------------------- |
| LS-01 | Murid/orang tua mengajukan layanan (surat keterangan aktif, legalisir, izin, dsb.) dari portal.           |
| LS-02 | Status: Diajukan → Diproses → Selesai/Ditolak; pemohon mendapat notifikasi tiap perubahan.                |
| LS-03 | TU memproses pengajuan memakai template Surat Digital yang sudah ada; hasil bisa diunduh pemohon.         |
| LS-04 | Surat yang diterbitkan memiliki QR verifikasi keaslian.                                                   |

### 7.13 PMB, Website & Berita — ✅ baseline

PMB: formulir publik, unggah berkas ke disk privat, nomor `PMB-YYYY-####`, cek status,
bukti QR bertanda tangan, kuota & periode, brosur cetak, panel review, anti-spam.
Website: editor landing ID/EN, media, berita dengan editor kaya.

**PMB-01 (P1):** pendaftar yang diterima dapat dikonversi menjadi data siswa + akun
murid + akun orang tua dalam satu klik, tanpa ketik ulang.

### 7.14 Laporan Manajemen & Executive Dashboard — ✅

Sudah ada: laporan periode + ekspor CSV (presensi, nilai per kelas, siswa per jurusan, PMB).

**LM-01:** grafik tren kehadiran mingguan per jurusan. **LM-02:** sistem peringatan dini
(siswa berisiko, lihat WK-03) agregat sekolah. **LM-03:** rekap kinerja guru —
kelengkapan presensi & jurnal per guru. **LM-04:** ringkasan keuangan setelah Fase 5.

### 7.15 BKK, Sarpras, Pusat Dokumen — ✅

- **BKK:** data alumni & penelusuran keterserapan kerja, mitra industri, penempatan PKL.
- **Sarpras:** data ruang & inventaris, kondisi, laporan kerusakan oleh guru, status perbaikan.
- **Pusat dokumen:** unggah, pratinjau, unduh dokumen sekolah dengan izin per role.

---

## 8. Alur Data Utama

```mermaid
flowchart LR
    DP["Dapodik (.xlsx)"] --> OP["Operator: impor"]
    OP --> MD[("Data master<br/>siswa · GTK · rombel")]
    MD --> GR["Guru: presensi, materi,<br/>tugas, nilai, jurnal"]
    GR --> MR["Murid: lihat & kumpul tugas"]
    GR --> WK["Wali kelas: rekap & catatan"]
    WK --> BK["BK: konseling & kedisiplinan"]
    GR --> OT["Orang tua: pantau anak"]
    BD["Bendahara: tagihan"] --> OT
    OT --> BD2["Bendahara: verifikasi bayar"]
    GR & WK & BK & BD2 --> KS["Kepala sekolah / Waka:<br/>dashboard & laporan"]
    PMB["PMB online"] --> TU["TU: review"] --> MD
```

## 9. Data & Entitas

**Sudah ada** (lihat `erd.md`): `users`, `roles`, `permissions`, `role_user`,
`permission_role`, `students`, `guardians`, `student_guardian`, `teachers`, `staff`,
`academic_years`, `majors`, `classes`, `subjects`, `study_groups`,
`study_group_student`, `teaching_assignments`, `schedules`, `attendances`,
`materials`, `assignments`, `submissions`, `grades`, `teaching_journals`,
`announcements`, `notifications`, `messages`, `news`, `pmb_applications`,
`school_letters`, `letter_templates`, `school_settings`, `activity_logs`.

**Perlu ditambah:**

| Modul       | Tabel baru                                                                      |
| ----------- | ------------------------------------------------------------------------------- |
| Akun        | kolom `users.must_change_password`, `users.last_login_at`                       |
| Rapor       | `grade_components`, `grade_weights`, `report_cards`                             |
| Presensi GTK | `staff_attendances`                                                            |
| Wali kelas  | `student_notes`                                                                 |
| BK          | `counseling_records`, `violation_types`, `disciplinary_records`                 |
| Keuangan    | `fee_types`, `invoices`, `invoice_items`, `payments`, `payment_proofs`, `discounts` |
| Kalender    | `calendar_events`                                                               |
| Layanan     | `service_requests` (relasi ke `school_letters`)                                 |
| Mutasi      | `student_mutations`, `class_promotions`                                         |
| P2          | `alumni`, `industry_partners`, `internships`, `rooms`, `inventories`, `damage_reports`, `documents` |

Aturan data: semua uang disimpan sebagai `BIGINT` rupiah (tanpa desimal); setiap
tabel transaksi punya `created_by`; data akademik selalu terikat `academic_year_id`.

## 10. Kebutuhan Non-Fungsional

| Aspek           | Kebutuhan                                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------------ |
| Kinerja         | Halaman umum ≤ 2 dtk (p95) di koneksi 4G; tabel besar dipaginasi; tanpa query N+1 di halaman daftar.          |
| Kapasitas       | Mendukung ≥ 1.000 murid, 100 GTK, 150 pengguna bersamaan pada jam sibuk (pagi presensi, malam tugas).        |
| Ketersediaan    | ≥ 99% pada jam sekolah (06.00–18.00 WIB); pemeliharaan di luar jam itu.                                      |
| Responsif       | Semua halaman murid & orang tua dapat dipakai penuh di layar 360 px.                                         |
| Browser         | Chrome/Edge/Firefox 2 versi terakhir, Chrome Android, Safari iOS 16+.                                        |
| Bahasa          | Antarmuka Bahasa Indonesia; website publik ID/EN.                                                            |
| Aksesibilitas   | Kontras teks memenuhi WCAG AA; semua aksi dapat dilakukan dengan keyboard.                                   |
| Pemeliharaan    | Lint & type check bersih (`vp check`, `tsc --noEmit`); fitur baru disertai feature test.                     |

### 10.1 Keamanan & Privasi

| ID     | Kebutuhan                                                                                                   | Prioritas |
| ------ | ----------------------------------------------------------------------------------------------------------- | --------- |
| SEC-01 | Tidak ada akun aktif dengan sandi bawaan (lihat AUTH-01/02). Akun demo dihapus/dinonaktifkan di production. | **P0**    |
| SEC-02 | Otorisasi di setiap route + scope data di query; uji IDOR untuk portal orang tua, murid, dan BK.            | **P0**    |
| SEC-03 | HTTPS wajib; cookie `secure` + `httponly`; `APP_DEBUG=false` di production.                                 | **P0**    |
| SEC-04 | Berkas sensitif (PMB, lampiran surat, bukti bayar, BK) di disk privat, diakses lewat route ber-izin.        | ✅ / P1   |
| SEC-05 | Unggahan dibatasi tipe & ukuran (gambar/PDF, ≤ 5 MB) dan divalidasi di server.                              | ✅        |
| SEC-06 | Backup database harian otomatis + berkas mingguan, disimpan di luar server, retensi 30 hari, uji restore tiap semester. | **P0** |
| SEC-07 | Audit log mencatat: login, perubahan nilai, verifikasi pembayaran, perubahan permission, akses data BK.     | ✅ / P1   |
| SEC-08 | Kepatuhan **UU No. 27/2022 (Pelindungan Data Pribadi)**: data anak diproses atas dasar layanan pendidikan, akses minimum, kebijakan privasi tampil di website & PMB. | P1 |

## 11. Integrasi

| Sistem               | Bentuk                                  | Status |
| -------------------- | --------------------------------------- | ------ |
| Dapodik              | Impor berkas `.xlsx` Unduh Data         | ✅      |
| Email (SMTP)         | Notifikasi pengumuman & pengingat       | ✅ (perlu `MAIL_MAILER` di production) |
| Laravel Scheduler    | Pengingat tugas 18.00, nanti tagihan & backup | ✅ (cron server wajib aktif) |
| WhatsApp Business API | Notifikasi penting                      | ⬜ P2   |
| Payment gateway (VA/QRIS) | Pembayaran SPP                     | ⬜ P2   |

## 12. Rencana Rilis

| Rilis | Isi                                                                                     | Syarat selesai                                         |
| ----- | --------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| **R1 — Go-live aman** (P0) | AUTH-01/02, SEC-01/02/03/06, Portal Orang Tua (OT-01..04), hapus akun demo | Uji IDOR lulus; backup terjadwal & restore teruji; semua akun wajib ganti sandi |
| **R2 — Semester berjalan** (P1) | Rapor (AK-01/02), Wali kelas, BK & kedisiplinan, Kalender, Kenaikan kelas (MD-03), impor Dapodik via web | Rapor semester ganjil tercetak dari sistem |
| **R3 — Keuangan** (P1)   | KU-01..08, tab tagihan di portal orang tua, laporan keuangan di dashboard pimpinan | 1 bulan SPP berjalan paralel dengan catatan manual tanpa selisih |
| **R4 — Layanan & manajemen** (P1) | Layanan siswa, presensi GTK, executive dashboard (LM-01..04), PMB→siswa | Pengajuan surat aktif diproses ≤ 1 hari kerja |
| **R5 — Pengembangan** (P2) | Kuis daring, BKK, sarpras, pusat dokumen, WhatsApp, payment gateway, PWA | Token Fonnte & kunci Midtrans diisi; webhook Midtrans terdaftar; `queue:work` berjalan |

Setiap rilis: uji di staging dengan salinan data anonim → pelatihan singkat per role → go-live di awal minggu.

## 13. Risiko & Mitigasi

| Risiko                                                   | Dampak | Mitigasi                                                                  |
| -------------------------------------------------------- | ------ | ------------------------------------------------------------------------- |
| Guru belum terbiasa mengisi presensi/jurnal digital      | Tinggi | Pelatihan per jurusan, pengingat otomatis (AK-05), laporan kelengkapan ke Waka |
| Orang tua tidak punya email / tidak aktif                | Sedang | Login pakai nomor HP (AUTH-05), kartu login dibagikan saat rapat orang tua |
| Data Dapodik tidak lengkap/berbeda format tiap tahun     | Sedang | Pemetaan header toleran (sudah), `--dry-run`, laporan impor (MD-02)        |
| Kebocoran data pribadi siswa                             | Tinggi | SEC-01..08, uji IDOR tiap rilis, audit log akses data sensitif             |
| Server tunggal tanpa backup                              | Tinggi | SEC-06 sebelum go-live                                                     |
| Ketergantungan pada satu pengembang                      | Sedang | `design.md`, `erd.md`, PRD ini, dan feature test sebagai dokumentasi hidup |

## 14. Asumsi & Pertanyaan Terbuka

**Asumsi**
- Sekolah memiliki hosting/VPS dengan PHP 8.3, MySQL 8, cron, dan HTTPS.
- Satu tahun ajaran aktif pada satu waktu; semester ganjil/genap.
- Dapodik tetap sumber data resmi siswa dan GTK.

**Pertanyaan untuk pihak sekolah**
1. Format rapor: e-Rapor Kurikulum Merdeka (capaian + deskripsi) atau nilai angka saja?
2. KKM / KKTP per mapel: satu nilai sekolah atau berbeda per mapel?
3. Komponen biaya selain SPP apa saja, dan apakah ada cicilan/beasiswa rutin?
4. Pembayaran lewat bank tertentu? Perlu payment gateway di tahun ini?
5. Aturan poin pelanggaran: sudah ada buku tata tertib dengan bobot poin?
6. Siapa yang berwenang membuka nilai yang sudah difinalisasi?
7. Apakah WhatsApp notifikasi diharapkan sejak awal (berbiaya per pesan)?
8. Siapa pemilik produk dari sisi sekolah yang menyetujui tiap rilis?

## 15. Glosarium

| Istilah  | Arti                                                              |
| -------- | ----------------------------------------------------------------- |
| SIAKAD   | Sistem Informasi Akademik                                         |
| GTK      | Guru dan Tenaga Kependidikan                                      |
| Tendik   | Tenaga kependidikan (staf non-guru)                               |
| Rombel   | Rombongan belajar                                                 |
| Dapodik  | Data Pokok Pendidikan (Kemendikdasmen)                            |
| PMB      | Penerimaan Murid Baru                                             |
| BK       | Bimbingan Konseling                                               |
| BKK      | Bursa Kerja Khusus (layanan karier SMK)                           |
| KKM/KKTP | Kriteria Ketuntasan Minimal / Kriteria Ketercapaian Tujuan Pembelajaran |
| PKL      | Praktik Kerja Lapangan                                            |
| IDOR     | Celah akses data milik orang lain dengan mengganti ID di URL      |

— Akhir PRD v2.0 —
