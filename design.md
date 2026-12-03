# Design Document — AS SYIFA SCHOOL SYSTEM

Sistem Informasi Akademik (SIAKAD) untuk **SMKS As Syifa Kisaran**.
Dokumen ini menjelaskan arsitektur, struktur direktori, desain RBAC, modul yang
sudah diimplementasikan, sistem desain frontend, dan konvensi pengembangan.

> Status implementasi: **Fase 1 (Fondasi), Fase 2 (Akademik), Fase 3 (Komunikasi)
> selesai dan terverifikasi.** Fase 4 sebagian selesai (PMB + Ruang Belajar LMS);
> Fase 5–7 masih roadmap (lihat bagian 11).

---

## 1. Ringkasan

| Aspek            | Keterangan                                                                                                  |
| ---------------- | ----------------------------------------------------------------------------------------------------------- |
| Nama produk      | AS SYIFA SCHOOL SYSTEM                                                                                      |
| Pengguna         | Kepala Sekolah, Operator, Guru, Wali Kelas, BK, Bendahara, Tata Usaha, Waka, Murid, Orang Tua, Admin Sistem |
| Tipe             | Web application (SPA-like via Inertia, tanpa API terpisah)                                                  |
| Bahasa antarmuka | Bahasa Indonesia (`APP_LOCALE=id`)                                                                          |
| Branding         | Hijau `oklch(0.52 0.145 156)`, sidebar navy                                                                 |

## 2. Stack Teknologi

| Lapisan             | Teknologi                                                                                                   |
| ------------------- | ----------------------------------------------------------------------------------------------------------- |
| Backend             | PHP 8.3, Laravel 13                                                                                         |
| Auth                | Laravel Fortify (login saja; registrasi publik dimatikan) + 2FA + Passkeys                                  |
| Routing frontend    | Inertia.js (`@inertiajs/react`)                                                                             |
| Frontend            | React 19, TypeScript, Vite, Wayfinder                                                                       |
| Styling             | Tailwind CSS 4 + varian komponen bergaya shadcn/ui (`resources/js/components/ui/*`)                         |
| Database            | MySQL 8.4 (Laragon)                                                                                         |
| Queue/Cache/Session | Driver bawaan Laravel (`cache`, `jobs`, `sessions` tabel)                                                   |
| Notifikasi          | Kanal `database` Laravel (`notifications` tabel)                                                            |
| Otorisasi           | RBAC kustom (tabel `roles`, `permissions`, `permission_role`, `role_user`) + middleware `role`/`permission` |
| Lint/Format         | `vp` (Vite Plus) — deno-style formatter + linter, `denyWarnings` aktif                                      |
| Type check          | `tsc --noEmit`                                                                                              |

> Catatan tooling: `phpstan`, `phpunit`, dan `faker` **tidak dapat diinstal** di
> environment ini. Karena itu `composer install --no-dev` dipakai, dan seeder
> tidak boleh memakai factory/faker. Verifikasi backend dilakukan via `artisan`
>
> - smoke test HTTP PowerShell.

## 3. Arsitektur

Tidak ada REST API terpisah. Setiap halaman adalah komponen React yang
di-render oleh Inertia dengan props dari controller Laravel (server-driven SPA).

```mermaid
flowchart LR
    B["Browser<br/>(React 19 + Inertia)"]
    V["Vite build<br/>public/build"]
    R["routes/web.php<br/>(route + middleware permission:*)"]
    C["Controllers"]
    M["Eloquent Models"]
    DB[("MySQL 8.4<br/>siakad_as_syifa")]
    N["Notifications<br/>(kanal database)"]
    LOG["ActivityLogger<br/>app/Services<br/>activity_logs"]

    B <-->|"Inertia request<br/>X-Inertia"| R
    V -.->|"assets"| B
    R --> C
    C --> M
    M --> DB
    C --> LOG
    C --> N
    N --> DB
```

### Siklus request (contoh: menyimpan presensi)

```mermaid
sequenceDiagram
    participant U as User (Guru)
    participant I as Inertia/React
    participant M as Middleware
    participant C as Controller
    participant D as MySQL

    U->>I: Isi form presensi, klik Simpan
    I->>M: POST /attendances (X-Inertia)
    M->>M: auth + verified + permission:attendances.create
    M->>C: AttendanceController@store
    C->>C: validate + authorize
    C->>D: upsert attendances
    C->>D: insert activity_logs
    C-->>I: redirect + flash success
    I-->>U: Toast sukses, tabel refresh
```

## 4. Struktur Direktori (bagian penting)

```
app/
  Http/
    Controllers/          21 controller modul + Controller dasar (22 file)
    Middleware/
      HandleInertiaRequests.php   shared props (auth, school, unreadNotifications, flash)
      EnsureUserHasRole.php / EnsureUserHasPermission.php  (alias role, permission)
  Models/                 22 model Eloquent
  Notifications/
    AnnouncementPublished.php
  Services/
    ActivityLogger.php    helper statis pencatatan audit
  Support/
    Navigation.php        definisi grup & item sidebar
  Actions/                (Fortify actions)
database/
  migrations/             26 migrasi
  seeders/
    RolePermissionSeeder.php  76 permission + matriks 11 role
    DemoAccountSeeder.php     11 akun demo
    SchoolDataSeeder.php      data contoh (jurusan, mapel, guru, kelas, siswa, ortu)
resources/js/
  pages/                  halaman Inertia (per modul)
  components/
    ui/                   primitif shadcn-style
    master/               master-page.tsx, filter-select.tsx (CRUD generik)
    app-sidebar.tsx, app-header.tsx, ...
  types/                  master.ts, global.d.ts, dsb.
routes/
  web.php                 route fase 1–3
  settings.php            halaman settings (profile/security/appearance)
```

## 5. RBAC (Otorisasi)

### 5.1 Model data

```
users ──< role_user >── roles ──< permission_role >── permissions
```

- `permissions.name` berformat `{module}.{action}`; `action ∈ {view, create, update, delete}`.
- 19 modul × 4 aksi = **76 permission**.
- 11 role. `admin_sistem` dan `operator` memegang **semua** permission;
  `admin_sistem` juga melakukan bypass pada `User::hasPermissionTo()`.

### 5.2 Middleware

Alias didaftarkan di `bootstrap/app.php`:

| Alias        | Kelas                     | Kegunaan                                      |
| ------------ | ------------------------- | --------------------------------------------- |
| `role`       | `EnsureUserHasRole`       | Batasi berdasarkan nama role                  |
| `permission` | `EnsureUserHasPermission` | Batasi berdasarkan permission `module.action` |

Contoh pemakaian: `->middleware('permission:grades.create')`.

### 5.3 Modul & permission

| Modul            | Label           | Contoh permission      |
| ---------------- | --------------- | ---------------------- |
| `students`       | Siswa           | `students.view`        |
| `teachers`       | Guru            | `teachers.view`        |
| `staff`          | Tendik          | `staff.view`           |
| `classes`        | Kelas           | `classes.view`         |
| `majors`         | Jurusan         | `majors.view`          |
| `subjects`       | Mata Pelajaran  | `subjects.view`        |
| `academic_years` | Tahun Ajaran    | `academic_years.view`  |
| `schedules`      | Jadwal          | `schedules.view`       |
| `attendances`    | Presensi        | `attendances.create`   |
| `materials`      | Materi          | `materials.view`       |
| `assignments`    | Tugas           | `assignments.view`     |
| `grades`         | Nilai           | `grades.create`        |
| `journals`       | Jurnal Mengajar | `journals.view`        |
| `submissions`    | Pengumpulan     | `submissions.create`   |
| `announcements`  | Pengumuman      | `announcements.create` |
| `messages`       | Pesan           | `messages.create`      |
| `users`          | Pengguna        | `users.view`           |
| `settings`       | Pengaturan      | `settings.update`      |
| `logs`           | Audit Log       | `logs.view`            |
| `pmb`            | PMB             | `pmb.view`             |

### 5.4 Ringkasan matriks role

| Role             | Cakupan utama                                                                            |
| ---------------- | ---------------------------------------------------------------------------------------- |
| `admin_sistem`   | Semua permission + bypass                                                                |
| `operator`       | Semua permission                                                                         |
| `kepala_sekolah` | View semua master+akademik, kelola pengumuman, view users/settings/logs, view PMB, pesan |
| `waka`           | View semua master+akademik, buat pengumuman, view settings, view PMB, pesan              |
| `tata_usaha`     | View semua master, view jadwal + pengumuman, kelola PMB (view/update), pesan             |
| `guru`           | Presensi/materi/tugas/nilai/jurnal CRUD + nilai submissions                              |
| `wali_kelas`     | Presensi create/update, view akademik kelas binaan                                       |
| `bk`             | View siswa/kelas/presensi + pengumuman + pesan                                           |
| `bendahara`      | View siswa/kelas + pengumuman + pesan                                                    |
| `murid`          | View jadwal/materi/tugas/nilai/presensi, CRUD submissions sendiri                        |
| `orang_tua`      | View jadwal/nilai/presensi + pengumuman + pesan                                          |

### 5.5 API otorisasi di model

- `User::hasRole(string $name): bool`
- `User::hasPermissionTo(string $name): bool` — `admin_sistem` bypass
- `User::permissions()` — query sub-pivot (`role_user` → `permission_role`);
  **tidak** memakai `BelongsToMany::via('roles')` karena tidak tersedia.

## 6. Modul yang Diimplementasikan

### Fase 1 — Fondasi

- Autentikasi (Fortify): login, lupa/ubah sandi, verifikasi email, 2FA, passkeys.
- Dashboard per-role.
- Data master: siswa, guru, tendik, kelas, jurusan, mapel, tahun ajaran, pengguna.
- Audit log (`activity_logs`), pengaturan sekolah (`school_settings`).
- Tema sidebar/header kustom + branding.

### Fase 2 — Akademik

Jadwal, presensi, materi, tugas, pengumpulan (submission), nilai, jurnal mengajar.

### Fase 3 — Komunikasi

Pengumuman (audiens all/role/class + fan-out notifikasi), notifikasi in-app
(bell di header), pesan internal (inbox/terkirim, balas, tandai baca, hapus).

#### Peta route (ringkas)

| Route name                                                                         | Method + Path                                        | Permission                                   |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------- | -------------------------------------------- |
| `dashboard`                                                                        | GET `/dashboard`                                     | auth, verified                               |
| `students.*`                                                                       | GET/POST/PUT/DELETE `/students[/{student}]`          | `students.{view,create,update,delete}`       |
| `teachers.*`, `staff.*`, `classes.*`, `majors.*`, `subjects.*`, `academic-years.*` | CRUD master                                          | `{module}.{action}`                          |
| `users.*`                                                                          | CRUD `/users`                                        | `users.*`                                    |
| `school.edit` / `school.update`                                                    | `/settings/school`                                   | `settings.view` / `settings.update`          |
| `schedules.*`                                                                      | CRUD `/schedules`                                    | `schedules.*`                                |
| `attendances.index/store/destroy`                                                  | `/attendances`                                       | `attendances.view/create/delete`             |
| `materials.*`, `assignments.*`                                                     | CRUD                                                 | `{module}.*`                                 |
| `assignments.submissions`                                                          | GET `/assignments/{assignment}/submissions`          | `submissions.view`                           |
| `submissions.store` / `submissions.update`                                         | POST `/submissions`, PUT `/submissions/{submission}` | `submissions.create` / `submissions.update`  |
| `grades.index/store`                                                               | GET/POST `/grades`                                   | `grades.view` / `grades.create`              |
| `journals.*`                                                                       | CRUD `/journals`                                     | `journals.*`                                 |
| `logs.index`                                                                       | GET `/logs`                                          | `logs.view`                                  |
| `announcements.*`                                                                  | CRUD `/announcements`                                | `announcements.*`                            |
| `messages.index/store/destroy`                                                     | `/messages`                                          | `messages.view/create/delete`                |
| `messages.read`                                                                    | POST `/messages/{message}/read`                      | recipient-only (tanpa permission)            |
| `notifications.index/readAll/read/open`                                            | `/notifications...`                                  | auth                                         |
| `pmb.landing/store/status/check/success`                                           | `/pmb`, `/pmb/status`, `/pmb/terima`                 | publik (throttle:10,1 pada store & check)    |
| `pmb.brochure`                                                                     | GET `/pmb/brosur`                                    | publik (halaman brosur siap-cetak)           |
| `pmb.verify`                                                                       | GET `/pmb/verifikasi/{application}`                  | publik, URL bertanda tangan (`signed`)       |
| `pmb.admin.*`                                                                      | GET/PATCH/DELETE `/pmb-admin[/{application}]`        | `pmb.view` / `pmb.update` / `pmb.delete`     |
| `pmb.admin.document`                                                               | GET `/pmb-admin/{application}/dokumen/{type}`        | `pmb.view` (unduh berkas privat)             |
| `learn.index`                                                                      | GET `/belajar`                                       | `materials.view` (dashboard role-aware)      |
| `learn.tasks`                                                                      | GET `/belajar/tugas`                                 | `materials.view` (filter role di controller) |
| `learn.materials`                                                                  | GET `/belajar/materi`                                | `materials.view` (filter role di controller) |

#### Alur fan-out pengumuman

```mermaid
flowchart TD
    A["Kepala/Waka buat pengumuman"] --> B{"audience_type"}
    B -->|all| C["Semua user (kecuali pembuat)"]
    B -->|role| D["User dengan role_id tsb"]
    B -->|class| E["Siswa kelas + orang tua (pivot student_guardian)"]
    C --> F["Notification::send(...)<br/>AnnouncementPublished<br/>kanal database"]
    D --> F
    E --> F
    F --> G["notifications tabel<br/>bell unreadNotifications bertambah"]
```

### Fase 4 — Penerimaan Murid Baru (PMB)

Halaman publik (tanpa auth): landing + formulir pendaftaran digital, unggah
berkas (pas foto, KK, akta, rapor), halaman sukses dengan nomor pendaftaran,
serta cek status memakai nomor + nomor HP.

- Nomor pendaftaran dibuat otomatis (`PMB-YYYY-####`) oleh
  `PmbApplication::generateRegistrationNumber()`.
- Berkas disimpan di **disk privat** `local` (folder `pmb/`, `storage/app/private`)
  dan **tidak** dapat diakses publik; panitia melihatnya lewat route ber-izin
  `pmb.admin.document` (`permission: pmb.view`) yang menyajikan file inline.
- Panel admin `/pmb-admin`: daftar + filter status, detail, review
  (terima/tolak; catatan wajib saat menolak), hapus, dan tercatat di
  `activity_logs` (modul `pmb`).
- **Anti-spam**: `POST /pmb` dibatasi `throttle:10,1` dan memakai honeypot
  (input tersembunyi `website`); kiriman bot diabaikan tanpa disimpan.
- **Brosur**: halaman siap-cetak `/pmb/brosur` (A4, data sekolah + jurusan +
  alur + berkas + kontak) dengan tombol Cetak/Simpan PDF; tautan "Unduh Brosur"
  ditambahkan di beranda (`welcome.tsx`) dan halaman PMB. Membuka
  `/pmb/brosur?print=1` otomatis memicu dialog cetak.
- **Bukti pendaftaran (kode QR)**: setiap pendaftaran memiliki URL verifikasi
  bertanda tangan (`PmbApplication::proofUrl()` → `URL::signedRoute`) tanpa
  kolom DB tambahan. Halaman `/pmb/verifikasi/{application}` (middleware
  `signed`) menampilkan kartu bukti siap-cetak; kode QR digambar di sisi klien
  (pustaka npm `qrcode`), dapat diunduh sebagai PNG (`.no-print` toolbar +
  `@media print`). Bukti ditampilkan/diunduh di halaman sukses, hasil Cek
  Status, dan detail admin — daftar admin juga punya kolom **Bukti (QR)**; panitia
  memindai QR untuk memverifikasi.
- Halaman publik di luar layout aplikasi (`app.tsx` me-render `null` untuk
  `pmb/*`), memakai `components/pmb/public-shell.tsx` (header/footer + flash).

### Fase 4 — Ruang Belajar (LMS)

Portal pembelajaran daring role-aware (murid/guru/staf) dengan tiga halaman inti,
digate permission `materials.view` (murid punya; lihat matriks role).

- **Dashboard** (`/belajar`, `learn.index`, `pages/learn/index.tsx`):
    - _Murid_: kartu ringkasan (jumlah mapel, tugas belum dikumpul, rata-rata
      nilai, rekap presensi bulan ini), jadwal hari ini, tugas terbaru + status
      pengumpulan (`my_submission`), materi terbaru, serta tautan cepat ke
      `/schedules`, `/attendances`, `/grades`, `/belajar/tugas`, `/materials`,
      `/assignments` (tidak menduplikasi halaman tersebut).
    - _Guru_: jadwal mengajar hari ini, jumlah kelas dibina, jumlah tugas,
      tugas belum dinilai (`submissions` tanpa `score`), dan pengumpulan terbaru
      dari `Student` + `Subject` terkait.
    - _Staf_ (tanpa profil siswa/guru): kartu statistik (peserta didik, guru,
      kelas, mapel) dengan tautan sesuai izin (`can.students`, `can.schedules`,
      `can.materials`).
- **Tugas** (`/belajar/tugas`, `learn.tasks`, `pages/learn/tugas.tsx`):
    - _Murid_: daftar tugas kelas + dialog pengumpulan inline
      (`SubmitDialog`, `PUT /submissions/{id}` atau `POST /submissions`) meniru
      pola halaman `master/assignments`; paginasi 15/halaman.
    - _Guru_: daftar tugas yang dibuat + jumlah pengumpulan
      (`submissions_count`) + tautan ke `/assignments/{id}/submissions`.
- **Materi** (`/belajar/materi`, `learn.materials`, `pages/learn/materi.tsx`):
  grid kartu materi + lampiran. Murid melihat materi kelasnya **atau** materi
  umum (`class_id` null); guru melihat materi yang ia unggah; staf melihat semua.
  Paginasi 12/halaman.
- **Navigation**: grup sidebar **"Ruang Belajar"** (`learn`, `learn-tasks`,
  `learn-materials`); ikon `GraduationCap`, `ClipboardList`, `LibraryBig` di
  `app-sidebar.tsx`.
- **Controller** `LearningController` memilih mode berdasarkan profil user
  (`Student::where('user_id')` lalu `Teacher::where('user_id')`); memakai
  eager loading + `setAttribute` relatif (mis. `my_submission`) dan
  mengoper model Eloquent langsung ke Inertia (konvensi PMB; phpstan bersih).
- **Jadwal/kelas** (`day`) diambil dari label hari Indonesia via helper
  `todayInfo()` (`DAY_KEYS`/`DAY_NAMES` + nama bulan).

### Impor Data Dapodik (Unduh Data)

Impor data master dari berkas `.xlsx` hasil menu **Unduh Data** Dapodik, agar
data guru/tendik/murid/rombel mengikuti Dapodik resmi (menggantikan data contoh).

- **Pembaca berkas** `App\Support\XlsxReader` — membaca `.xlsx` (arsip ZIP
  berisi XML) secara manual via central directory + `gzinflate`, sehingga
  **tidak butuh ekstensi `zip`**. Menghasilkan grid baris (peta kolom 1-based).
- **Normalisasi nilai** `App\Support\SpreadsheetValues` — teks, angka, tanggal
  (ISO / `d/m/Y` / serial Excel), gender (`L`/`P`), status kepegawaian
  (`pns`/`pppk`/`honorer`).
- **`App\Services\DapodikMasterImporter`** — impor PTK, Peserta Didik, Rombel,
  Anggota Rombel dengan **pemetaan header toleran** (case-insensitive, tanpa
  spasi/tanda baca) dan **deteksi baris header otomatis** (melewati baris judul
  & metadata). Bila satu field punya beberapa kolom (mis. `Telepon` + `HP`),
  dipakai nilai pertama yang tidak kosong.
    - PTK → `Teacher` (jenis memuat "Guru") atau `Staff`; cocok via NUPTK → NIP
      → nama. Kolom `nuptk` kini masuk `Teacher::$fillable`.
    - Peserta Didik → `Student` (NIS dari `NIPD`, NISN leading-zero aman); baris
      sub-header (data orang tua) otomatis dilewati. Kolom `Rombel Saat Ini`
      dipakai untuk mengaitkan murid ke `StudyGroup` (pivot `study_group_student`).
    - Rombel → `StudyGroup` (tipe via `StudyGroupType::fromDapodik`), wali kelas
      dicocokkan ke `Teacher` berdasarkan nama.
    - Anggota Rombel → pivot `study_group_student`.
- **`App\Services\DapodikClassImporter`** — buat `Major` + `SchoolClass` dari
  kolom `Rombel Saat Ini` berkas Peserta Didik, lalu tautkan `students.class_id`.
  Nama rombel → token program (buang tingkat `X/XI/XII/10/11/12` di awal &
  huruf rombel di akhir, mis. `XI TATA KECANTIKAN A` → `TATA KECANTIKAN`).
  Jurusan dicocokkan ke `Major` yang ada (nama program tepat → nama token tepat
  → tumpang tindih kata ≥3 huruf); jika tak ada yang cocok, `Major` baru dibuat
  (`code` dari inisial unik). Kapasitas kelas bawaan 40; wali kelas diambil dari
  `StudyGroup.teacher_id` bila ada. `academicYear_id` memakai tahun ajaran aktif.
- **`App\Services\DapodikImporter`** — impor **Rekap Pembelajaran** (rombel,
  mapel, guru, `TeachingAssignment`); memakai `XlsxReader` + `SpreadsheetValues`.
- **`App\Services\DapodikPurger`** — hapus data guru/murid (opsi ikut hapus akun
  user tertaut). Relasi bergantung sudah `cascade`/`nullOnDelete` pada skema.
- **Perintah artisan**:
    - `dapodik:headers <file>` — tampilkan header + contoh baris untuk verifikasi
      pemetaan kolom.
    - `dapodik:import --dir=<folder>` (atau `--ptk=`, `--siswa=`, `--rombel=`,
      `--anggota=`, `--pembelajaran=`; `--ptk` boleh dua berkas guru & tendik) —
      impor terautomasi mengenali nama berkas (guru/tendik, peserta didik/pd,
      rombel, anggota, pembelajaran/rekap). Urutan dataset: `ptk`, `rombel`,
      `pembelajaran`, `siswa`, `anggota`, lalu pembuatan kelas. Opsi `--purge`
      (bersihkan dulu), `--dry-run` (uji tanpa simpan), `--guru-only`,
      `--skip-kelas` (lewati pembuatan kelas/jurusan).
    - `dapodik:accounts [--role=guru|tata_usaha|murid] [--dry-run]` — buatkan
      akun login untuk guru/tendik/murid yang belum punya (lihat §6.1).
    - `dapodik:purge [--teachers] [--students] [--with-users] [--dry-run]` —
      bersihkan data sebelum impor ulang.
- **Berkas sumber** diletakkan di `storage/app/dapodik/` (contoh nyata: 4 berkas
  `daftar-guru-*.xlsx`, `daftar-tendik-*.xlsx`, `daftar_pd-*.xlsx`,
  `daftar-pembelajaran-*.xlsx`). Data nyata yang diimpor: 38 guru, 4 tendik,
  388 murid, 19 rombel, 192 pembelajaran, 388 anggota rombel.

### 6.1 Akun & Kartu Login (Guru/Tendik/Murid)

Setelah data Dapodik masuk, akun login dibuat & ditautkan ke profil.

- **`App\Services\LoginAccountProvisioner`** — untuk tiap guru/tendik/murid yang
  `user_id`-nya masih kosong, buat `User` lalu isi `user_id` profil. Format
  surel `<NIS/NIP/NUPTK>@sekolah.id` (NIS dipertahankan apa adanya, mis.
  `24.0813@sekolah.id`); fallback: guru `nip → nuptk → nama`, tendik
  `nip → nama`, murid `nis → nisn → nama` (di-slug), terakhir `<peran>-<id>`.
  Sandi bawaan sama (`password`, konstanta `DEFAULT_PASSWORD`) dan surel
  langsung dianggap terverifikasi. Bila surel sudah ada, akun **dipakai ulang**
  (peran ditambahkan bila belum, sandi tidak direset) sehingga aman dijalankan
  berulang. Peran: guru → `guru`, tendik → `tata_usaha`, murid → `murid`.
- **Perintah** `dapodik:accounts [--role=] [--dry-run]` — jalankan provisi
  (dibungkus transaksi; `--dry-run` rollback).
- **Halaman Kartu Login** (`App\Http\Controllers\LoginCardController`, menu
  _Sistem → Kartu Login_, permission `users.view`):
    - `/kartu-login` — tabel akun (Nama/Identitas/Kelas/Email/Sandi/Peran)
      dengan pencarian + filter peran & paginasi; tombol Unduh CSV & Cetak.
    - `/kartu-login/cetak` — halaman cetak tanpa navigasi (auto `window.print()`,
      layout 3 kolom A4) memuat identitas sekolah dari `SchoolSetting`.
    - `/kartu-login/csv` — unduh CSV (UTF-8 BOM) berisi seluruh akun.

### 6.2 Editor Tampilan Website

`/settings/website` (`SchoolSettingController@website`/`updateWebsite`) mengelola
konten landing page (`landing` = ID, `landing_en` = EN) plus logo/favicon/hero.

- **Model** `SchoolSetting` menyediakan accessor `logo_url`, `favicon_url`,
  `hero_url`, dan `landing_media_urls` (slot → `/storage/...`) yang di-`$appends`
  sehingga selalu ikut terserialisasi saat controller mengirim `setting`
  (dulu hanya `HandleInertiaRequests` yang menghitungnya, halaman settings
  menerima nilai `undefined`). Dipakai juga oleh `website-media.tsx`.
- **Halaman** `resources/js/pages/settings/website.tsx` — form schema-driven:
  `SECTIONS[]` (media, warna, hero, programs, levels, academic, profile, events,
  stats, system, alumni, industry, news, contact) dirender sebagai accordion
  `Collapsible`, dengan toolbar sticky (toggle ID/EN, badge dirty/tersimpan,
  buka/tutup semua, reset), nav lompat-anchor, dan **pratinjau langsung** via
  `Sheet` (`resources/js/components/website/landing-preview.tsx`).
- **Ikon 3D**: `resources/js/components/ui/icon-3d.tsx` (`ICON_3D`, `Icon3D`,
  `isIcon3DName`) menyediakan ikon glosy 2.5D (ubin gradien + kilau + rim +
  drop-shadow, glyph putih) dalam viewBox 24×24. Nilai ikon yang disimpan form
  adalah **nama** (mis. `network`, `grade`), bukan path SVG. `welcome.tsx`
  meresolusi nama lewat `LandingIcon` (fallback ke path stroke lama) sehingga
  ikon pilihan admin tampil benar di landing page.
- **Layout** `layouts/settings/layout.tsx` melebar otomatis (tanpa `max-w-xl`)
  saat URL di bawah `/settings/website`; menu sidebar ditambah _Tampilan
  Website_ dan _Media Website_.

### 6.3 Modul Berita (News)

Modul konten berita mandiri: admin menulis banyak berita dengan editor modern,
situs publik menampilkannya di `/berita` (daftar + detail), dan landing page
ikut membacanya.

- **Data** — migrasi `create_news_table`: `title`, `slug` unik, `category`,
  `excerpt`, `body` (HTML dari editor), `cover_path`, `author_id` (FK `users`,
  `nullOnDelete`), `is_published`, `published_at`, index
  `[is_published, published_at]`. Model `App\Models\News` menyediakan
  accessor `cover_url` (`$appends`), `scopePublished()` (sudah terbit dan
  tanggalnya tiba), `readingTime()`, dan `toCard()` (bentuk kartu yang dipakai
  admin, daftar publik, dan beranda).
- **Route admin** di `routes/web.php` (grup `auth` + `verified`;
  `settings.view` untuk index, `settings.update` untuk mutasi):
  `GET|POST /settings/berita` dan `PUT|DELETE /settings/berita/{news}` ke
  `NewsController`. Binding model memakai **slug** (`getRouteKeyName()`).
  Slug dihasilkan unik dari judul bila slug kosong; saat **update, slug lama
  dipertahankan** agar URL tidak berubah hanya karena judul diubah. Sampul
  disimpan ke disk `public` folder `news/` dan bisa dihapus lewat
  `remove_cover`.
- **Route publik**:
    - `GET /berita` → `PublicNewsController@index` (`berita/index`,
      `paginate(9)`, hanya berita terbit);
    - `GET /berita/{news}` → `PublicNewsController@show` (`berita/show`,
      404 untuk draf atau jadwal yang belum tiba);
    - `GET /` → `LandingController@index` (menggantikan `Route::inertia`) yang
      mengirim `latestNews` (maks. 6 berita terbit) ke `welcome.tsx`. Bila
      `latestNews` kosong, landing tetap memakai item statis dari konfigurasi
      editor.
- **Editor kaya** `resources/js/components/rich-text-editor.tsx` —
  `contenteditable` + toolbar (paragraf/H2/H3/kutipan, tebal-miring-garis
  bawah-coret, daftar, tautan lewat dialog, bersihkan format, undo/redo)
  **tanpa dependensi eksternal**. Hasil simpan berupa HTML; tempelan dari
  luar disaring dengan `DOMParser` ke tag aman (`P BR STRONG EM U S H2 H3 UL
OL LI BLOCKQUOTE A`) — `script`/`img onerror` dan sejenisnya dibuang, `href`
  hanya `https:`, `mailto:`, path relatif, atau anchor. Styling isi memakai
  class global `.article-body` (di `resources/css/app.css`) supaya editor dan
  halaman publik tampil konsisten.
- **Halaman admin** `resources/js/pages/settings/berita.tsx` — dua mode:
  daftar (cari + filter kategori, kartu sampul, badge Terbit/Draf, lihat /
  ubah / hapus) dan penulis (judul borderless besar, slug + preview URL,
  kategori via `<datalist>`, ringkasan, editor, rail kanan sticky berisi
  sampul, toggle terbit, tanggal terbit, info penulis & waktu baca, tombol
  simpan/batal/hapus). Muncul di sidebar sebagai _Berita_ (key `news`,
  ikon `Newspaper`) sekaligus di `SettingsLayout`; layout melebar untuk
  `/settings/berita`.
- **Halaman publik** `berita/index.tsx` dan `berita/show.tsx` dibungkus
  `resources/js/components/news-shell.tsx` (header + footer khas situs
  sekolah). `app.tsx` mengembalikan layout `null` untuk `berita/*`.
- **Uji** `tests/Feature/NewsTest.php` (17 tes): gate permission, CRUD,
  uniknya slug, upload & hapus sampul (`Storage::fake`), daftar publik hanya
  menampilkan yang terbit, 404 untuk draf/jadwal, dan `latestNews` di beranda.

## 7. Sistem Desain Frontend

- **Halaman CRUD generik**: `resources/js/components/master/master-page.tsx`
  dikonfigurasi dengan daftar kolom + `FieldConfig[]`; `filter-select.tsx`
  untuk dropdown filter.
- **Layout**: setiap page menetapkan statis `Page.layout = { breadcrumbs: [...] }`.
- **Navigasi**: `app/Support/Navigation.php` → group `Utama`, `Data Master`,
  `Akademik`, `Komunikasi`, `Sistem`. Ikon dipetakan di `app-sidebar.tsx`.
- **Shared props** (`HandleInertiaRequests`): `auth`, `school`,
  `unreadNotifications` (number), `flash`.
    > PENTING: nama prop shared tidak boleh bentrok dengan prop page. Karena itu
    > `notifications` halaman dinamai shared `unreadNotifications`.
- **Halaman client-rendered** (tanpa SSR): teks tidak muncul di HTML awal;
  verifikasi konten via props JSON pada atribut `data-page`.

## 8. Audit & Logging

`App\Services\ActivityLogger` menulis ke `activity_logs` (user, action, module,
subject morph, description, ip, user agent) melalui satu metode statis:

```php
ActivityLogger::log(string $action, string $description, ?Model $subject = null, ?string $module = null);
```

Dipanggil pada aksi store/update/destroy di hampir semua controller modul
(siswa, guru, tendik, kelas, jurusan, mapel, tahun ajaran, pengguna, jadwal,
presensi, materi, tugas, nilai, jurnal, pengumuman, pesan, pengaturan sekolah).
Log ditampilkan di halaman `logs` (`ActivityLogController`) dan cuplikan
terbaru di dashboard.

## 9. Konvensi & Catatan Penting

- **Nama kolom FK** memakai `class_id` (tabel kelas = `classes`). Karena itu
  `SchoolClass::students()` **wajib** menyebut FK eksplisit (`hasMany(Student::class, 'class_id')`);
  konvensi bawaan Laravel akan menebak `school_class_id` dan gagal.
- **Status presensi valid**: `hadir | izin | sakit | alpha` (bukan "alpa").
- **Laravel 13 tidak menyediakan cast `date_format`.** Untuk kolom `time`
  (mis. jadwal) pakai accessor `Attribute::get(fn ($value) => substr($value, 0, 5))`
  (lihat `app/Models/Schedule.php`).
- **`BelongsToMany::via()` tidak ada** di Laravel 13 — gunakan query sub-pivot.
- **Jangan** pakai `->first()?->id` pada Collection of array-map; pakai
  `->first()['id'] ?? 0`. Akses `$coll[$key]` pada key hilang akan ErrorException;
  gunakan `->get($key)` atau `??`.
- **Registrasi publik dimatikan** (`config/fortify.php`); halaman register dihapus.
- **Notifikasi facade**: gunakan `Illuminate\Support\Facades\Notification::send()`,
  bukan `Illuminate\Notifications\Notification::send()`.
- **Tombol paginasi tabel**: label pada `paginator.links` berisi **kunci
  terjemahan** (`pagination.previous`/`pagination.next`) karena repo tidak punya
  folder `lang/`, sehingga pengecekan `label.includes('Next')` **gagal** dan
  tombol "Berikutnya" jadi mati. Gunakan helper `previousPageUrl()` /
  `nextPageUrl()` dari `@/lib/pagination` (mengenali kata Inggris/Indonesia dan
  simbol `«`/`»`, lalu mengembalikan path + query relatif).

## 10. Setup & Perintah Pengembangan

Environment lokal (Laragon):

| Tool       | Path / Versi                                           |
| ---------- | ------------------------------------------------------ |
| PHP        | `C:\laragon\bin\php\php-8.3.30-Win32-vs16-x64\php.exe` |
| Composer   | `C:\laragon\bin\composer\composer.bat`                 |
| MySQL      | Laragon, port 3306, user `root` tanpa sandi            |
| Node / npm | Node 24 / npm 11                                       |

Perintah umum:

```powershell
# Migrasi + seeding ulang
php artisan migrate
php artisan db:seed --class=RolePermissionSeeder
php artisan migrate:fresh --seed

# Server dev
php artisan serve --port=8000

# Frontend
npm run dev
npm run build
npm run types:check     # tsc --noEmit
npx vp check --fix      # perbaiki format & lint
npm run check           # verifikasi format & lint (denyWarnings)

# Impor data Dapodik (lihat §6)
php artisan dapodik:headers "storage/app/dapodik/berkas.xlsx"
php artisan dapodik:import --dir=storage/app/dapodik --dry-run
php artisan dapodik:import --dir=storage/app/dapodik --purge
php artisan dapodik:purge --teachers --students
php artisan dapodik:accounts --dry-run      # buat akun guru/tendik/murid
php artisan dapodik:accounts

# Perintah lain
./vendor/bin/pint                       # format PHP
./vendor/bin/phpstan analyse --no-progress
./vendor/bin/phpunit
```

### Akun demo (sandi: `password`)

| Email                | Role                 |
| -------------------- | -------------------- |
| admin@sekolah.id     | Admin Sistem         |
| operator@sekolah.id  | Operator             |
| kepala@sekolah.id    | Kepala Sekolah       |
| waka@sekolah.id      | Wakil Kepala Sekolah |
| guru@sekolah.id      | Guru                 |
| walikelas@sekolah.id | Wali Kelas           |
| bk@sekolah.id        | Guru BK              |
| bendahara@sekolah.id | Bendahara            |
| tu@sekolah.id        | Tata Usaha           |
| siswa@sekolah.id     | Murid                |
| ortu@sekolah.id      | Orang Tua            |

## 11. Roadmap

| Fase | Cakupan                                                          | Status                                                  |
| ---- | ---------------------------------------------------------------- | ------------------------------------------------------- |
| 1    | Fondasi: auth, RBAC, data master, dashboard, audit log, settings | Selesai                                                 |
| 2    | Akademik: jadwal, presensi, materi, tugas, nilai, jurnal         | Selesai                                                 |
| 3    | Komunikasi: pengumuman, notifikasi, pesan                        | Selesai                                                 |
| 4    | Administrasi: dokumen sekolah, layanan siswa digital, PMB        | Sebagian (PMB + Ruang Belajar LMS selesai)              |
| 5    | Keuangan (MVP): tagihan/SPP, pembayaran, verifikasi, laporan     | Belum                                                   |
| 6    | Management: executive dashboard, monitoring kesiswaan, laporan   | Sebagian (laporan manajemen, presensi, nilai, dan PMB)  |
| 7    | Pengembangan lanjutan (integrasi, mobile, dsb.)                  | Sebagian (perapian responsif; integrasi lanjutan belum) |

### Pembaruan PMB, laporan, dan pengingat (20 Oktober 2026)

- Informasi PMB dapat dikelola pada `/settings/pmb`: tanggal buka/tutup,
  kuota, biaya, daftar persyaratan, dan kontak panitia. Kuota dihitung untuk
  tahun ajaran aktif dan formulir menolak pendaftaran setelah tanggal tutup
  atau saat kuota terpenuhi.
- Laporan manajemen tersedia pada `/reports/management` bagi admin sistem,
  operator, kepala sekolah, dan waka. Periode dapat difilter; ekspor CSV
  memuat rekap presensi, nilai per kelas, siswa per jurusan, dan status PMB.
- Pengumuman dan pengingat tugas H-1 dikirim lewat notifikasi aplikasi dan
  email bila `MAIL_MAILER` dikonfigurasi. Pengingat tugas dijadwalkan setiap
  hari pukul 18.00; server harus menjalankan Laravel Scheduler.
- Tampilan beranda dan formulir PMB dirapikan untuk layar kecil. Foto beranda
  tetap perlu diisi dengan foto kegiatan sekolah yang tajam melalui
  `/settings/website-media`; sistem tidak mengganti foto sekolah dengan
  gambar stok generik.
