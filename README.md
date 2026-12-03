# Flourish (Sekolah Digital) - Core Development Wrapper

Selamat datang di repositori **Flourish (Sekolah Digital)**, platform manajemen sekolah terintegrasi berbasis arsitektur modular-monolith modern yang menggabungkan **Next.js (App Router)** untuk antarmuka pengguna (frontend) dan **Elysia.js** untuk backend API berkinerja tinggi.

---

## 🏗️ Architecture: Modular-Monolith

* **Isolated Modules**: Setiap sub-aplikasi di dalam direktori `app/` (seperti `kurikulum`, `presensi`, `jurnal`, `tatib`, `konseling`) beroperasi secara independen dengan halaman frontend dan API handler mandiri via ElysiaJS.
* **Shared Infrastructure**: Utilitas generik, styling tokens, dan komponen UI reusable dikelola terpusat di `externals/` dan `internals/`.
* **Multi-Database Support**: Mendukung koneksi ke beberapa database via `knexfile.mjs` dan `externals/utils/db.ts`.

---

## 📂 Dokumentasi Penting

1. **[`architecture.md`](.agents/rules/architecture.md)**: Arsitektur sistem, integrasi Next.js & Elysia Catch-All route, lapisan kustom Knex ORM, mekanisme otentikasi token (AES-GCM), dan scoping rules.
2. **[`project-component-guide.md`](.agents/rules/project-component-guide.md)**: Katalog lengkap komponen UI reusable (`externals/components/`), design system tokens, layout modes, form manager (`useFormManager`), Knex extensions, dan checklist implementasi.
3. **[`GEMINI.md`](.agents/GEMINI.md)**: Aturan baku AI Agent (Frontend-First, batasan root config, penamaan komponen bahasa Inggris, larangan build/test otomatis).
4. **[`feature-catalog.md`](.agents/skills/flourish-features-reference/references/feature-catalog.md)**: Dokumentasi analisis dan daftar fitur lengkap seluruh modul Flourish.

---

## ⚙️ Root Configuration

File konfigurasi root (seperti `package.json`, `knexfile.mjs`, `next.config.ts`) dikelola di level parent wrapper dan dimasukkan ke dalam `.gitignore` secara default untuk menjaga kebersihan repositori.

---

## 🧑💻 Development Constraints

> [!CAUTION]
> **Dilarang memodifikasi file konfigurasi root secara langsung.** Seluruh perubahan kode harus dibatasi di dalam folder modul spesifik Anda di dalam direktori `app/`.

---

## 🧑💻 Requirements

* [Bun](https://bun.sh) (v1.2+)
* PostgreSQL

---

## 🧩 Modular System & CLI

Variabel `APP_PRIMARY_MODULE` di berkas `.env` menentukan modul target saat menjalankan perintah database:

```bash
APP_PRIMARY_MODULE=kurikulum
```

---

## 🛠️ Setup & Perintah Database

### 1. Instalasi Dependensi

```bash
bun install
```

### 2. Environment Variables

Buat file `.env` berdasarkan template `.env.example`. Pastikan variabel koneksi database yang relevan (seperti `DB_*` atau `KURIKULUM_DB_*`) telah dikonfigurasi.

### 3. Perintah Database Knex

#### Menjalankan Migrasi
```bash
bunx --bun knex migrate:latest
```

#### Membatalkan Migrasi (Rollback)
```bash
bunx --bun knex migrate:rollback
```

#### Membuat Migrasi Baru
```bash
bunx --bun knex migrate:make nama_migrasi
```

#### Menjalankan Seeds (Data Awal)
```bash
bunx --bun knex seed:run
```

---

## 📦 Pembagian Modul & Helper

1. **`externals/`**: Submodule / repository terpisah untuk komponen UI, style tokens, dan utility murni agnostic.
2. **`internals/`**: Logika server & otentikasi global spesifik aplikasi.
3. **`app/*`**: Modul-modul fitur independen (`kurikulum`, `presensi`, `jurnal`, `tatib`, `konseling`, `(home)`).

---

## 📄 License

Proyek ini bersifat open-source di bawah lisensi [MIT License](LICENSE).
