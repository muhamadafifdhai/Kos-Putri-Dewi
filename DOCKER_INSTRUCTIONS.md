# Panduan Menjalankan & Hosting Aplikasi dengan Docker

Aplikasi ini menggunakan **Multi-Stage Build** (Node.js 22 Alpine untuk build dan Nginx Alpine untuk production runner) sehingga ukuran image sangat kecil (~25 MB) dan performanya sangat cepat.

---

### File yang Disediakan:
1. `Dockerfile`: Konfigurasi multi-stage build image Docker.
2. `nginx.conf`: Konfigurasi web server Nginx dengan dukungan Single Page Application (SPA fallback ke `index.html`), gzip compression, dan security headers.
3. `docker-compose.yml`: File orkestrasi untuk menjalankan container dengan mudah.
4. `.dockerignore`: Mencegah file yang tidak perlu (seperti `node_modules` dan `dist`) masuk ke dalam image Docker.

---

### Cara Menjalankan dengan Docker Compose (Direkomendasikan)

1. **Jalankan Container (Build & Run di background):**
   ```bash
   docker compose up -d --build
   ```

2. **Cek Status Container:**
   ```bash
   docker compose ps
   ```

3. **Melihat Log Aplikasi:**
   ```bash
   docker compose logs -f
   ```

4. **Menghentikan Container:**
   ```bash
   docker compose down
   ```

Akses aplikasi di browser: **`http://localhost`** (atau IP VPS Anda).

---

### Cara Menjalankan Manual dengan Docker CLI

1. **Build Docker Image:**
   ```bash
   docker build -t kost-griyo-putri:latest .
   ```

2. **Jalankan Container:**
   ```bash
   docker run -d --name kost-griyo-putri -p 80:80 --restart unless-stopped kost-griyo-putri:latest
   ```

---

### Tips Pengaturan Port:
Jika port 80 di server Anda sudah digunakan (misal oleh Apache atau Nginx utama):
- Buka file `docker-compose.yml`, ubah:
  ```yaml
  ports:
    - "3000:80"  # atau port lain misalnya "8080:80"
  ```
- Kemudian akses via `http://IP_SERVER:3000`.
