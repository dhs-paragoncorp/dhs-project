# Supabase Setup untuk DHS 2.0

Dokumen ini menyiapkan Supabase sebagai database permanen utama. Google Sheet tidak boleh digunakan sebagai sumber data operasional.

## 1. Buat project Supabase

1. Masuk ke [Supabase](https://supabase.com/dashboard).
2. Buat organization dan project baru.
3. Pilih region terdekat dengan perusahaan/pengguna.
4. Simpan database password dengan aman.
5. Jangan gunakan password database di source code.

## 2. Jalankan migration

1. Buka **SQL Editor** pada project Supabase.
2. Jalankan isi file `backend/supabase-migration.sql`.
3. Pastikan semua tabel berhasil dibuat:
   - `line_floor_mappings`
   - `app_state`
   - `request_history`
   - `active_requests`
   - `milkrun_events`
   - `ritase_schedules`
   - `milkrun_audit`

   Jawaban detail form Milkrun disimpan dalam `milkrun_events.data.googleForm` (JSONB). Kolom ini sudah tersedia pada migration, jadi field Google Form baru tidak memerlukan penambahan kolom database.

## 3. Ambil credentials

Buka **Project Settings -> API**.

Wajib digunakan backend:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

Jangan mengirim `SUPABASE_SERVICE_ROLE_KEY` ke frontend. Jangan menempatkan service-role key pada HTML atau repository.

Untuk versi awal, backend dapat memakai REST API Supabase. Key frontend hanya diperlukan bila direct client access akan digunakan dan RLS sudah dikonfigurasi.

## 4. Konfigurasi Render

Tambahkan environment variables pada service backend Render:

```text
SUPABASE_URL=https://PROJECT_ID.supabase.co
SUPABASE_SERVICE_ROLE_KEY=ISI_SERVICE_ROLE_KEY
SUPABASE_ENABLED=true
```

Variabel lama Google Sheet dapat dihapus setelah migrasi benar-benar selesai:

```text
GOOGLE_SHEETS_WEB_APP_URL
LINE_FLOOR_CONFIG_URL
LINE_FLOOR_CONFIG_SECRET
```

Jangan menghapus data atau variabel lama sebelum verifikasi migrasi.

## 5. Konfigurasi backend

Backend harus memakai Supabase untuk:

- `request_history`
- `active_requests`
- `line_floor_mappings`
- `app_state`
- `milkrun_events`
- `ritase_schedules`
- `milkrun_audit`

Google Sheet tidak boleh dibaca atau ditulis dari dashboard runtime.

## 6. Urutan aktivasi

1. Jalankan SQL migration.
2. Isi data awal mapping line/lantai.
3. Masukkan credentials hanya ke Render.
4. Jalankan `npm install` pada folder backend.
5. Restart backend.
6. Panggil `/api/storage/status` untuk memastikan `provider: supabase`.
7. Pastikan tabel dan environment variable terbaca.
8. Aktifkan form milkrun web.
9. Aktifkan monitor ritase.
10. Matikan seluruh endpoint Google Sheet.
