# ERD — AS SYIFA SCHOOL SYSTEM

Entity Relationship Diagram untuk database `siakad_as_syifa` (MySQL 8.4).
Dokumen ini mencerminkan skema **aktual** pada `database/migrations`.

---

## 1. Diagram Relasi (Mermaid)

```mermaid
erDiagram
    users ||--o{ role_user : "memiliki"
    roles ||--o{ role_user : "dipegang"
    roles ||--o{ permission_role : "diberi"
    permissions ||--o{ permission_role : "dimiliki"

    users ||--o| teachers : "profil"
    users ||--o| students : "akun"
    users ||--o| guardians : "akun"
    users ||--o| staff : "profil"

    students ||--o{ student_guardian : ""
    guardians ||--o{ student_guardian : ""

    majors ||--o{ classes : "jurusan"
    academic_years ||--o{ classes : "tahun ajaran"
    teachers ||--o{ classes : "wali kelas"
    classes ||--o{ students : "menampung"

    academic_years ||--o{ schedules : ""
    classes ||--o{ schedules : ""
    subjects ||--o{ schedules : ""
    teachers ||--o{ schedules : "pengajar"

    students ||--o{ attendances : ""
    classes ||--o{ attendances : ""
    users ||--o{ attendances : "recorded_by"

    teachers ||--o{ materials : "pengajar"
    classes ||--o{ materials : ""
    subjects ||--o{ materials : ""

    teachers ||--o{ assignments : "pengajar"
    classes ||--o{ assignments : ""
    subjects ||--o{ assignments : ""

    assignments ||--o{ submissions : ""
    students ||--o{ submissions : ""
    users ||--o{ submissions : "graded_by"

    students ||--o{ grades : ""
    classes ||--o{ grades : ""
    subjects ||--o{ grades : ""
    academic_years ||--o{ grades : ""
    users ||--o{ grades : "recorded_by"

    teachers ||--o{ teaching_journals : ""
    classes ||--o{ teaching_journals : ""
    subjects ||--o{ teaching_journals : ""

    roles ||--o{ announcements : "audiens role"
    classes ||--o{ announcements : "audiens kelas"
    users ||--o{ announcements : "created_by"

    users ||--o{ notifications : "notifiable"
    users ||--o{ messages : "sender"
    users ||--o{ messages : "recipient"

    users ||--o{ activity_logs : ""
    users ||--o{ sessions : ""
    users ||--o{ passkeys : ""

    majors ||--o{ pmb_applications : "pilihan jurusan"
    academic_years ||--o{ pmb_applications : "tahun ajaran"
    users ||--o{ pmb_applications : "reviewed_by"
```

Keterangan notasi: `||--o{` = satu-ke-banyak (one-to-many), `||--o|` =
satu-ke-(nol atau satu) (one-to-zero-or-one).

---

## 2. Referensi Tabel

Legenda: **PK** primary key, **FK** foreign key, **U** unique, **IDX** indexed.

### 2.1 Identitas & Keamanan

#### `users`

| Kolom                     | Tipe      | Kunci | Catatan            |
| ------------------------- | --------- | ----- | ------------------ |
| id                        | bigint    | PK    |                    |
| name                      | varchar   |       |                    |
| email                     | varchar   | U     |                    |
| email_verified_at         | timestamp |       | nullable           |
| password                  | varchar   |       |                    |
| two_factor_secret         | text      |       | nullable (Fortify) |
| two_factor_recovery_codes | text      |       | nullable           |
| two_factor_confirmed_at   | timestamp |       | nullable           |
| remember_token            | varchar   |       | nullable           |
| created_at / updated_at   | timestamp |       |                    |

#### `passkeys`

| Kolom         | Tipe      | Kunci    | Catatan             |
| ------------- | --------- | -------- | ------------------- |
| id            | bigint    | PK       |                     |
| user_id       | bigint    | FK→users | cascade delete, IDX |
| name          | varchar   |          |                     |
| credential_id | varchar   | U        |                     |
| credential    | json      |          |                     |
| last_used_at  | timestamp |          | nullable            |

#### `password_reset_tokens`

| Kolom      | Tipe      | Kunci |
| ---------- | --------- | ----- |
| email      | varchar   | PK    |
| token      | varchar   |       |
| created_at | timestamp |       |

#### `sessions`

| Kolom         | Tipe        | Kunci          |
| ------------- | ----------- | -------------- |
| id            | varchar     | PK             |
| user_id       | bigint      | IDX (nullable) |
| ip_address    | varchar(45) | nullable       |
| user_agent    | text        | nullable       |
| payload       | longtext    |                |
| last_activity | int         | IDX            |

### 2.2 Otorisasi (RBAC)

#### `roles`

| Kolom       | Tipe    | Kunci    |
| ----------- | ------- | -------- |
| id          | bigint  | PK       |
| name        | varchar | U        |
| label       | varchar |          |
| description | varchar | nullable |

#### `permissions`

| Kolom  | Tipe    | Kunci | Catatan                |
| ------ | ------- | ----- | ---------------------- |
| id     | bigint  | PK    |                        |
| name   | varchar | U     | format `module.action` |
| module | varchar |       |                        |
| label  | varchar |       |                        |

#### `permission_role` (pivot)

| Kolom         | Tipe   | Kunci                        |
| ------------- | ------ | ---------------------------- |
| permission_id | bigint | PK, FK→permissions (cascade) |
| role_id       | bigint | PK, FK→roles (cascade)       |

#### `role_user` (pivot)

| Kolom   | Tipe   | Kunci                  |
| ------- | ------ | ---------------------- |
| user_id | bigint | PK, FK→users (cascade) |
| role_id | bigint | PK, FK→roles (cascade) |

### 2.3 Data Master Akademik

#### `academic_years` (Tahun Ajaran)

| Kolom      | Tipe                   | Kunci         |
| ---------- | ---------------------- | ------------- |
| id         | bigint                 | PK            |
| name       | varchar                | U             |
| semester   | enum('ganjil','genap') |               |
| is_active  | boolean                | default false |
| start_date | date                   | nullable      |
| end_date   | date                   | nullable      |

#### `majors` (Jurusan)

| Kolom       | Tipe    | Kunci    |
| ----------- | ------- | -------- |
| id          | bigint  | PK       |
| code        | varchar | U        |
| name        | varchar |          |
| description | text    | nullable |

#### `subjects` (Mata Pelajaran)

| Kolom    | Tipe                               | Kunci        |
| -------- | ---------------------------------- | ------------ |
| id       | bigint                             | PK           |
| code     | varchar                            | U            |
| name     | varchar                            |              |
| category | enum('umum','jurusan','peminatan') | default umum |
| credits  | smallint                           | nullable     |

#### `teachers` (Guru)

| Kolom             | Tipe                         | Kunci                      |
| ----------------- | ---------------------------- | -------------------------- |
| id                | bigint                       | PK                         |
| user_id           | bigint                       | FK→users (U, nullOnDelete) |
| nip               | varchar                      | U, nullable                |
| name              | varchar                      |                            |
| gender            | enum('L','P')                |                            |
| birth_place       | varchar                      | nullable                   |
| birth_date        | date                         | nullable                   |
| phone             | varchar                      | nullable                   |
| address           | text                         | nullable                   |
| position          | varchar                      | nullable                   |
| employment_status | enum('pns','pppk','honorer') | default honorer            |
| status            | enum('aktif','nonaktif')     | default aktif              |

#### `staff` (Tenaga Kependidikan)

| Kolom             | Tipe                         | Kunci                      |
| ----------------- | ---------------------------- | -------------------------- |
| id                | bigint                       | PK                         |
| user_id           | bigint                       | FK→users (U, nullOnDelete) |
| nip               | varchar                      | U, nullable                |
| name              | varchar                      |                            |
| gender            | enum('L','P')                |                            |
| position          | varchar                      | nullable                   |
| phone             | varchar                      | nullable                   |
| address           | text                         | nullable                   |
| employment_status | enum('pns','pppk','honorer') | default honorer            |
| status            | enum('aktif','nonaktif')     | default aktif              |

#### `classes` (Kelas)

| Kolom               | Tipe     | Kunci                       |
| ------------------- | -------- | --------------------------- |
| id                  | bigint   | PK                          |
| name                | varchar  |                             |
| major_id            | bigint   | FK→majors (cascade)         |
| academic_year_id    | bigint   | FK→academic_years (cascade) |
| homeroom_teacher_id | bigint   | FK→teachers (nullOnDelete)  |
| capacity            | smallint | default 40                  |

#### `students` (Siswa)

| Kolom         | Tipe                           | Kunci                      |
| ------------- | ------------------------------ | -------------------------- |
| id            | bigint                         | PK                         |
| user_id       | bigint                         | FK→users (U, nullOnDelete) |
| class_id      | bigint                         | FK→classes (nullOnDelete)  |
| nis           | varchar                        | U                          |
| nisn          | varchar                        | U, nullable                |
| name          | varchar                        |                            |
| gender        | enum('L','P')                  |                            |
| birth_place   | varchar                        | nullable                   |
| birth_date    | date                           | nullable                   |
| phone         | varchar                        | nullable                   |
| address       | text                           | nullable                   |
| status        | enum('aktif','lulus','keluar') | default aktif              |
| entrance_year | smallint                       | nullable                   |

#### `guardians` (Orang Tua/Wali)

| Kolom   | Tipe          | Kunci                      |
| ------- | ------------- | -------------------------- |
| id      | bigint        | PK                         |
| user_id | bigint        | FK→users (U, nullOnDelete) |
| name    | varchar       |                            |
| gender  | enum('L','P') | nullable                   |
| phone   | varchar       | nullable                   |
| email   | varchar       | nullable                   |
| address | text          | nullable                   |

#### `student_guardian` (pivot)

| Kolom       | Tipe    | Kunci                      |
| ----------- | ------- | -------------------------- |
| student_id  | bigint  | PK, FK→students (cascade)  |
| guardian_id | bigint  | PK, FK→guardians (cascade) |
| relation    | varchar | default 'orang tua'        |

### 2.4 Akademik (Fase 2)

#### `schedules` (Jadwal Pelajaran)

| Kolom            | Tipe                   | Kunci                       | Catatan                      |
| ---------------- | ---------------------- | --------------------------- | ---------------------------- |
| id               | bigint                 | PK                          |                              |
| academic_year_id | bigint                 | FK→academic_years (cascade) |                              |
| class_id         | bigint                 | FK→classes (cascade)        |                              |
| subject_id       | bigint                 | FK→subjects (cascade)       |                              |
| teacher_id       | bigint                 | FK→teachers (nullOnDelete)  |                              |
| day              | enum('senin'..'sabtu') |                             |                              |
| start_time       | time                   |                             |                              |
| end_time         | time                   |                             |                              |
| room             | varchar                | nullable                    |                              |
|                  |                        |                             | U(class_id, day, start_time) |

#### `attendances` (Presensi)

| Kolom       | Tipe                                 | Kunci                   | Catatan                                  |
| ----------- | ------------------------------------ | ----------------------- | ---------------------------------------- |
| id          | bigint                               | PK                      |                                          |
| student_id  | bigint                               | FK→students (cascade)   |                                          |
| class_id    | bigint                               | FK→classes (cascade)    |                                          |
| date        | date                                 |                         |                                          |
| status      | enum('hadir','izin','sakit','alpha') |                         |                                          |
| note        | varchar                              | nullable                |                                          |
| recorded_by | bigint                               | FK→users (nullOnDelete) |                                          |
|             |                                      |                         | U(student_id, date); IDX(class_id, date) |

#### `materials` (Materi)

| Kolom        | Tipe    | Kunci                      |
| ------------ | ------- | -------------------------- |
| id           | bigint  | PK                         |
| teacher_id   | bigint  | FK→teachers (nullOnDelete) |
| class_id     | bigint  | FK→classes (cascade)       |
| subject_id   | bigint  | FK→subjects (cascade)      |
| title        | varchar |                            |
| content      | text    | nullable                   |
| file_path    | varchar | nullable                   |
| published_at | date    | nullable                   |

#### `assignments` (Tugas)

| Kolom       | Tipe     | Kunci                      |
| ----------- | -------- | -------------------------- |
| id          | bigint   | PK                         |
| teacher_id  | bigint   | FK→teachers (nullOnDelete) |
| class_id    | bigint   | FK→classes (cascade)       |
| subject_id  | bigint   | FK→subjects (cascade)      |
| title       | varchar  |                            |
| description | text     | nullable                   |
| due_date    | date     | nullable                   |
| max_score   | smallint | default 100                |

#### `submissions` (Pengumpulan Tugas)

| Kolom         | Tipe         | Kunci                    | Catatan                      |
| ------------- | ------------ | ------------------------ | ---------------------------- |
| id            | bigint       | PK                       |                              |
| assignment_id | bigint       | FK→assignments (cascade) |                              |
| student_id    | bigint       | FK→students (cascade)    |                              |
| content       | text         | nullable                 |                              |
| file_path     | varchar      | nullable                 |                              |
| submitted_at  | datetime     |                          |                              |
| score         | decimal(5,2) | nullable                 |                              |
| feedback      | text         | nullable                 |                              |
| graded_by     | bigint       | FK→users (nullOnDelete)  |                              |
|               |              |                          | U(assignment_id, student_id) |

#### `grades` (Nilai)

| Kolom            | Tipe                                         | Kunci                       | Catatan                                                  |
| ---------------- | -------------------------------------------- | --------------------------- | -------------------------------------------------------- |
| id               | bigint                                       | PK                          |                                                          |
| student_id       | bigint                                       | FK→students (cascade)       |                                                          |
| class_id         | bigint                                       | FK→classes (cascade)        |                                                          |
| subject_id       | bigint                                       | FK→subjects (cascade)       |                                                          |
| academic_year_id | bigint                                       | FK→academic_years (cascade) |                                                          |
| type             | enum('harian','tugas','uts','uas','praktek') |                             |                                                          |
| label            | varchar                                      |                             | default ''                                               |
| score            | decimal(5,2)                                 |                             |                                                          |
| recorded_by      | bigint                                       | FK→users (nullOnDelete)     |                                                          |
|                  |                                              |                             | U(student_id, subject_id, academic_year_id, type, label) |

#### `teaching_journals` (Jurnal Mengajar)

| Kolom      | Tipe    | Kunci                      | Catatan                                    |
| ---------- | ------- | -------------------------- | ------------------------------------------ |
| id         | bigint  | PK                         |                                            |
| teacher_id | bigint  | FK→teachers (cascade)      |                                            |
| class_id   | bigint  | FK→classes (cascade)       |                                            |
| subject_id | bigint  | FK→subjects (nullOnDelete) | nullable                                   |
| date       | date    |                            |                                            |
| topic      | varchar |                            |                                            |
| notes      | text    | nullable                   |                                            |
|            |         |                            | IDX(teacher_id, date), IDX(class_id, date) |

### 2.5 Komunikasi (Fase 3)

#### `announcements` (Pengumuman)

| Kolom         | Tipe    | Kunci                     | Catatan                          |
| ------------- | ------- | ------------------------- | -------------------------------- |
| id            | bigint  | PK                        |                                  |
| title         | varchar |                           |                                  |
| content       | text    |                           |                                  |
| audience_type | varchar |                           | default 'all' (all/role/class)   |
| role_id       | bigint  | FK→roles (nullOnDelete)   | nullable                         |
| class_id      | bigint  | FK→classes (nullOnDelete) | nullable                         |
| published_at  | date    | nullable                  |                                  |
| created_by    | bigint  | FK→users (nullOnDelete)   |                                  |
|               |         |                           | IDX(audience_type, published_at) |

#### `notifications` (Notifikasi Laravel)

| Kolom           | Tipe      | Kunci    | Catatan                                      |
| --------------- | --------- | -------- | -------------------------------------------- |
| id              | uuid      | PK       |                                              |
| type            | varchar   |          | kelas notifikasi                             |
| notifiable_type | varchar   |          | morph                                        |
| notifiable_id   | bigint    |          | morph                                        |
| data            | text      |          | payload JSON                                 |
| read_at         | timestamp | nullable |                                              |
|                 |           |          | IDX(notifiable_id, notifiable_type, read_at) |

#### `messages` (Pesan Internal)

| Kolom        | Tipe      | Kunci              | Catatan                                                |
| ------------ | --------- | ------------------ | ------------------------------------------------------ |
| id           | bigint    | PK                 |                                                        |
| sender_id    | bigint    | FK→users (cascade) |                                                        |
| recipient_id | bigint    | FK→users (cascade) |                                                        |
| subject      | varchar   |                    |                                                        |
| body         | text      |                    |                                                        |
| read_at      | timestamp | nullable           |                                                        |
|              |           |                    | IDX(recipient_id, read_at), IDX(sender_id, created_at) |

### 2.6 Sistem & Audit

#### `activity_logs`

| Kolom        | Tipe        | Kunci                         |
| ------------ | ----------- | ----------------------------- |
| id           | bigint      | PK                            |
| user_id      | bigint      | FK→users (nullOnDelete)       |
| action       | varchar     |                               |
| module       | varchar     | nullable                      |
| subject_type | varchar     | nullable                      |
| subject_id   | bigint      | nullable                      |
| description  | text        |                               |
| ip_address   | varchar(45) | nullable                      |
| user_agent   | varchar     | nullable                      |
|              |             | IDX(subject_type, subject_id) |

#### `school_settings` (baris tunggal)

| Kolom       | Tipe    | Kunci                           |
| ----------- | ------- | ------------------------------- |
| id          | bigint  | PK                              |
| school_name | varchar | default 'SMKS As Syifa Kisaran' |
| npsn        | varchar | nullable                        |
| address     | varchar | nullable                        |
| city        | varchar | nullable                        |
| phone       | varchar | nullable                        |
| email       | varchar | nullable                        |
| website     | varchar | nullable                        |
| headmaster  | varchar | nullable                        |
| logo_path   | varchar | nullable                        |

#### `cache`, `cache_locks`, `jobs`, `job_batches`, `failed_jobs`

Tabel infrastruktur bawaan Laravel (cache, antrean, dan job yang gagal).
Tidak memiliki relasi terhadap entitas domain.

### 2.7 Penerimaan Murid Baru (PMB)

#### `pmb_applications` (Pendaftaran Calon Murid)

| Kolom                 | Tipe      | Kunci                         | Catatan                            |
| --------------------- | --------- | ----------------------------- | ---------------------------------- |
| id                    | bigint    | PK                            |                                    |
| registration_number   | varchar   | U                             | format `PMB-YYYY-####`             |
| major_id              | bigint    | FK→majors                     | pilihan jurusan                    |
| academic_year_id      | bigint    | FK→academic_years (nullOnDel) | nullable                           |
| name                  | varchar   |                               | nama calon murid                   |
| gender                | enum      |                               | `L` / `P`                          |
| nisn                  | varchar   | U, nullable                   |                                    |
| birth_place           | varchar   | nullable                      |                                    |
| birth_date            | date      | nullable                      |                                    |
| phone                 | varchar   |                               | nomor HP pendaftar                 |
| address               | text      | nullable                      |                                    |
| previous_school       | varchar   | nullable                      | asal sekolah                       |
| guardian_name         | varchar   |                               | nama orang tua/wali                |
| guardian_phone        | varchar   |                               |                                    |
| guardian_relation     | varchar   | nullable                      | `ortu` / `wali`                    |
| photo_path            | varchar   | nullable                      | disk privat `local`, folder `pmb/` |
| kk_path               | varchar   | nullable                      |                                    |
| akta_path             | varchar   | nullable                      |                                    |
| rapor_path            | varchar   | nullable                      |                                    |
| status                | enum      |                               | `pending`/`diterima`/`ditolak`     |
| review_note           | text      | nullable                      | wajib saat menolak                 |
| reviewed_by           | bigint    | FK→users (nullOnDelete)       | panitia peninjau                   |
| reviewed_at           | timestamp | nullable                      |                                    |
| submitted_at          | timestamp | nullable                      |                                    |
| created_at/updated_at | timestamp |                               |                                    |

---

## 3. Ringkasan Relasi

| Relasi                                               | Kardinalitas          | Melalui                                     |
| ---------------------------------------------------- | --------------------- | ------------------------------------------- |
| users ↔ roles                                        | many-to-many          | `role_user`                                 |
| roles ↔ permissions                                  | many-to-many          | `permission_role`                           |
| users → teachers/students/guardians/staff            | one-to-one (opsional) | `user_id` (unique)                          |
| students ↔ guardians                                 | many-to-many          | `student_guardian`                          |
| majors → classes                                     | one-to-many           | `major_id`                                  |
| academic_years → classes                             | one-to-many           | `academic_year_id`                          |
| teachers → classes (wali kelas)                      | one-to-many           | `homeroom_teacher_id`                       |
| classes → students                                   | one-to-many           | `class_id`                                  |
| academic_years/classes/subjects/teachers → schedules | one-to-many           | FK masing-masing                            |
| students/classes → attendances                       | one-to-many           | FK; `recorded_by`→users                     |
| teachers/classes/subjects → materials & assignments  | one-to-many           | FK                                          |
| assignments → submissions                            | one-to-many           | `assignment_id` (U per siswa)               |
| students/classes/subjects/academic_years → grades    | one-to-many           | FK                                          |
| teachers/classes/subjects → teaching_journals        | one-to-many           | FK                                          |
| roles/classes/users → announcements                  | one-to-many           | `role_id`/`class_id`/`created_by`           |
| users → notifications                                | one-to-many (morph)   | `notifiable_*`                              |
| users → messages                                     | one-to-many ×2        | `sender_id`, `recipient_id`                 |
| users → activity_logs / sessions / passkeys          | one-to-many           | FK                                          |
| majors/academic_years/users → pmb_applications       | one-to-many           | `major_id`/`academic_year_id`/`reviewed_by` |

## 4. Catatan Integritas

- **cascade delete**: pivot RBAC, `classes`→`majors/academic_years`, sebagian
  besar FK akademik, dan `messages` (sender/recipient).
- **nullOnDelete**: relasi opsional seperti `user_id` pada
  `teachers/students/guardians/staff`, `homeroom_teacher_id`, `recorded_by`,
  `graded_by`, `created_by`, `role_id`/`class_id` pengumuman,
  `academic_year_id`/`reviewed_by` pada `pmb_applications`.
- **Unique penting**: `attendances(student_id, date)`,
  `submissions(assignment_id, student_id)`,
  `grades(student_id, subject_id, academic_year_id, type, label)`,
  `schedules(class_id, day, start_time)`,
  `pmb_applications(registration_number)`, `pmb_applications(nisn)`.
