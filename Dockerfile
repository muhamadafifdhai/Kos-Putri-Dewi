# ==========================================
# 1. Tahap Build (Node.js)
# ==========================================
FROM node:22-alpine AS builder

WORKDIR /app

# Salin file dependensi terlebih dahulu untuk memanfaatkan Docker Layer Caching
COPY package.json package-lock.json* bun.lock* ./

# Install dependensi
RUN npm install

# Salin seluruh kode proyek
COPY . .

# Build aplikasi React SPA Vite ke folder dist
RUN npm run build

# ==========================================
# 2. Tahap Production Runner (Nginx Alpine)
# ==========================================
FROM nginx:alpine AS runner

# Hapus konfigurasi default bawaan Nginx
RUN rm -rf /etc/nginx/conf.d/*

# Salin konfigurasi kustom Nginx untuk SPA Vite
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Salin hasil build Vite dari tahap builder ke direktori public Nginx
COPY --from=builder /app/dist /usr/share/nginx/html

# Expose port HTTP standar
EXPOSE 80

# Healthcheck untuk memverifikasi container berjalan dengan baik
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost/ || exit 1

# Jalankan Nginx di foreground
CMD ["nginx", "-g", "daemon off;"]
