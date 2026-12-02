
CREATE DATABASE IF NOT EXISTS lapanganku_db
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE lapanganku_db;

-- 1. TABEL USERS
CREATE TABLE IF NOT EXISTS users (
    id INT NOT NULL AUTO_INCREMENT,
    nama VARCHAR(100) NOT NULL,
    username VARCHAR(50) NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('penyewa','petugas','admin')
        NOT NULL DEFAULT 'penyewa',
    no_hp VARCHAR(15) DEFAULT NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY username (username)
) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;

-- 2. TABEL JENIS LAPANGAN
CREATE TABLE IF NOT EXISTS jenis_lapangan (
    id INT NOT NULL AUTO_INCREMENT,
    nama VARCHAR(50) NOT NULL,

    PRIMARY KEY (id),
    UNIQUE KEY nama (nama)
) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;

-- 3. TABEL LAPANGAN
CREATE TABLE IF NOT EXISTS lapangan (
    id INT NOT NULL AUTO_INCREMENT,
    nama VARCHAR(50) NOT NULL,
    jenis_id INT NOT NULL,
    gambar VARCHAR(255) DEFAULT NULL,
    jam_buka TIME NOT NULL,
    jam_tutup TIME NOT NULL,
    jam_mulai_lampu TIME NOT NULL,
    status ENUM('aktif','nonaktif')
        NOT NULL DEFAULT 'aktif',
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    KEY fk_lapangan_jenis (jenis_id),

    CONSTRAINT fk_lapangan_jenis
        FOREIGN KEY (jenis_id)
        REFERENCES jenis_lapangan(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;

-- 4. TABEL TARIF
CREATE TABLE IF NOT EXISTS tarif (
    id INT NOT NULL AUTO_INCREMENT,
    lapangan_id INT NOT NULL,
    tipe_hari ENUM('weekday','weekend') NOT NULL,
    pakai_lampu TINYINT(1) NOT NULL DEFAULT 0,
    harga_per_jam DECIMAL(10,0) NOT NULL,

    PRIMARY KEY (id),

    UNIQUE KEY unique_tarif (
        lapangan_id,
        tipe_hari,
        pakai_lampu
    ),

    CONSTRAINT fk_tarif_lapangan
        FOREIGN KEY (lapangan_id)
        REFERENCES lapangan(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;

-- 5. TABEL BOOKING
CREATE TABLE IF NOT EXISTS booking (
    id INT NOT NULL AUTO_INCREMENT,
    user_id INT NOT NULL,
    lapangan_id INT NOT NULL,
    tanggal DATE NOT NULL,
    jam_mulai TIME NOT NULL,
    jam_selesai TIME NOT NULL,
    durasi_jam INT NOT NULL,
    total_biaya DECIMAL(10,0) NOT NULL,
    status ENUM(
        'menunggu_pembayaran',
        'dikonfirmasi',
        'dibatalkan',
        'selesai'
    ) NOT NULL DEFAULT 'menunggu_pembayaran',
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    KEY idx_booking_jadwal (
        lapangan_id,
        tanggal,
        jam_mulai,
        jam_selesai,
        status
    ),

    KEY idx_booking_user (user_id),
    KEY idx_booking_tanggal (tanggal),

    CONSTRAINT fk_booking_lapangan
        FOREIGN KEY (lapangan_id)
        REFERENCES lapangan(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_booking_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;

-- 6. TABEL AUDIT LOG
CREATE TABLE IF NOT EXISTS audit_log (
    id INT NOT NULL AUTO_INCREMENT,
    user_id INT DEFAULT NULL,
    aksi ENUM(
        'login',
        'booking',
        'bayar',
        'batal',
        'ekspor'
    ) NOT NULL,
    booking_id INT DEFAULT NULL,
    waktu TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),

    KEY fk_audit_booking (booking_id),
    KEY idx_audit_waktu (waktu),
    KEY idx_audit_user (user_id),

    CONSTRAINT fk_audit_booking
        FOREIGN KEY (booking_id)
        REFERENCES booking(id)
        ON DELETE SET NULL
        ON UPDATE CASCADE,

    CONSTRAINT fk_audit_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE SET NULL
        ON UPDATE CASCADE
) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;
