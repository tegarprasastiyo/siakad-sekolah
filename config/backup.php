<?php

return [
    // Lokasi biner mysqldump. Laragon: C:/laragon/bin/mysql/mysql-8.4.3-winx64/bin/mysqldump.exe
    'mysqldump' => env('BACKUP_MYSQLDUMP', 'mysqldump'),

    // Folder cadangan lokal (di dalam disk privat, tidak bisa diakses publik).
    'directory' => storage_path('app/private/backups'),

    // Berapa hari cadangan lokal disimpan (SEC-06: 30 hari).
    'retention_days' => (int) env('BACKUP_RETENTION_DAYS', 30),

    // Disk filesystem tujuan salinan di luar server (mis. s3/ftp/sftp yang
    // didefinisikan di config/filesystems.php). Kosong = hanya simpan lokal.
    'offsite_disk' => env('BACKUP_DISK'),
];
