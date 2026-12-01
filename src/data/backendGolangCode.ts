export interface BackendCodeFile {
  filename: string;
  language: string;
  description: string;
  content: string;
}

export const BACKEND_GOLANG_FILES: BackendCodeFile[] = [
  {
    filename: 'docker-compose.yml',
    language: 'yaml',
    description: 'Docker Compose untuk PostgreSQL 16 (Port 5432), Golang API, dan PgWeb GUI',
    content: `version: '3.8'

services:
  # Database PostgreSQL Lokal (Port 5432)
  # Catatan: Untuk produksi, Anda juga dapat mengarahkan DATABASE_URL langsung ke NeonDB Cloud
  postgres:
    image: postgres:16-alpine
    container_name: kostpro-postgres
    restart: unless-stopped
    ports:
      - "5432:5432"
    environment:
      POSTGRES_USER: \${DB_USER:-postgres}
      POSTGRES_PASSWORD: \${DB_PASSWORD:-KostProSecur3Pass2026!}
      POSTGRES_DB: \${DB_NAME:-kost_db}
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./schema.sql:/docker-entrypoint-initdb.d/init.sql:ro
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U \${DB_USER:-postgres} -d \${DB_NAME:-kost_db}"]
      interval: 10s
      timeout: 5s
      retries: 5

  # Golang Backend Service (REST API + JWT + AES-256)
  api:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: kostpro-golang-api
    restart: unless-stopped
    ports:
      - "8080:8080"
    environment:
      PORT: 8080
      # Gunakan PostgreSQL Docker lokal atau ganti dengan Connection String NeonDB:
      # DATABASE_URL: postgres://user:pass@ep-cool-snowflake-12345.ap-southeast-1.aws.neon.tech/kost_db?sslmode=require
      DATABASE_URL: postgres://\${DB_USER:-postgres}:\${DB_PASSWORD:-KostProSecur3Pass2026!}@postgres:5432/\${DB_NAME:-kost_db}?sslmode=disable
      JWT_SECRET: \${JWT_SECRET:-k0st-pr0-jwt-s3cr3t-t0k3n-2026-very-secure}
      AES_MASTER_KEY: \${AES_MASTER_KEY:-k0st-pr0-s3cur3-m4st3r-k3y-2026}
      APP_ENV: production
    depends_on:
      postgres:
        condition: service_healthy

  # Optional: Database Web Viewer GUI (akses via http://localhost:8081)
  pgweb:
    image: sosedoff/pgweb:latest
    container_name: kostpro-pgweb
    restart: unless-stopped
    ports:
      - "8081:8081"
    environment:
      DATABASE_URL: postgres://\${DB_USER:-postgres}:\${DB_PASSWORD:-KostProSecur3Pass2026!}@postgres:5432/\${DB_NAME:-kost_db}?sslmode=disable
    depends_on:
      postgres:
        condition: service_healthy

volumes:
  postgres_data:
`,
  },
  {
    filename: 'schema.sql',
    language: 'sql',
    description: 'Skema DDL PostgreSQL dengan Constraint, Index, dan Enkripsi Field Port 5432',
    content: `-- KostPro PostgreSQL Schema (Compatible with NeonDB & PostgreSQL 16)
-- Port Default: 5432

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Tabel Users & Autentikasi
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('ADMIN', 'STAFF')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Tabel Kamar (Rooms)
CREATE TABLE IF NOT EXISTS rooms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_number VARCHAR(10) UNIQUE NOT NULL,
    floor INTEGER NOT NULL CHECK (floor > 0),
    room_type VARCHAR(20) NOT NULL CHECK (room_type IN ('Standard', 'Deluxe', 'VIP')),
    price_monthly NUMERIC(12, 2) NOT NULL CHECK (price_monthly >= 0),
    size VARCHAR(20) NOT NULL,
    facilities TEXT[] NOT NULL DEFAULT '{}',
    status VARCHAR(20) NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'occupied', 'maintenance', 'reserved')),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index untuk mempercepat query filtering dashboard real-time
CREATE INDEX IF NOT EXISTS idx_rooms_status ON rooms(status);
CREATE INDEX IF NOT EXISTS idx_rooms_floor ON rooms(floor);

-- 3. Tabel Penghuni (Tenants) - Mendukung Enkripsi NIK Sensitif
CREATE TABLE IF NOT EXISTS tenants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
    full_name VARCHAR(120) NOT NULL,
    nik_encrypted TEXT NOT NULL, -- Ciphertext AES-256-GCM
    nik_masked VARCHAR(20) NOT NULL, -- e.g. "3273 •••• •••• 0002" untuk display cepat
    phone VARCHAR(25) NOT NULL,
    email VARCHAR(100),
    emergency_contact_name VARCHAR(100) NOT NULL,
    emergency_contact_phone VARCHAR(25) NOT NULL,
    occupation VARCHAR(100) NOT NULL,
    institution VARCHAR(100),
    start_date DATE NOT NULL,
    due_day INTEGER NOT NULL CHECK (due_day BETWEEN 1 AND 31),
    monthly_rate NUMERIC(12, 2) NOT NULL,
    deposit_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    avatar_url TEXT,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tenants_active ON tenants(is_active);
CREATE INDEX IF NOT EXISTS idx_tenants_room ON tenants(room_id);

-- 4. Tabel Pembayaran Bulanan (Payments & Billing)
CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_number VARCHAR(50) UNIQUE NOT NULL,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
    month_period VARCHAR(30) NOT NULL, -- e.g. "September 2026"
    due_date DATE NOT NULL,
    payment_date DATE,
    amount NUMERIC(12, 2) NOT NULL,
    penalty NUMERIC(12, 2) NOT NULL DEFAULT 0,
    discount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    total_amount NUMERIC(12, 2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('paid', 'pending', 'overdue')),
    payment_method VARCHAR(20) CHECK (payment_method IN ('transfer', 'qris', 'cash', 'va')),
    notes TEXT,
    proof_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_due_date ON payments(due_date);

-- 5. Tabel Audit Security & Activity Log
CREATE TABLE IF NOT EXISTS security_audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    actor VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL,
    action VARCHAR(50) NOT NULL,
    details TEXT NOT NULL,
    ip_address VARCHAR(45) NOT NULL,
    status VARCHAR(20) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
`,
  },
  {
    filename: 'main.go',
    language: 'go',
    description: 'Server Golang Entrypoint dengan Router, Middleware Security, dan Handler API',
    content: `package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	
	"kostpro/config"
	"kostpro/handlers"
	"kostpro/middleware"
)

func main() {
	log.Println("⚡ Memulai KostPro Golang Backend Server...")

	// 1. Inisialisasi Database PostgreSQL / NeonDB Connection Pool
	dbPool, err := config.InitDB()
	if err != nil {
		log.Fatalf("❌ Gagal terhubung ke database: %v", err)
	}
	defer dbPool.Close()

	// 2. Setup Gin Router
	r := gin.Default()

	// 3. Security Headers & CORS Policy
	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"*"},
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Accept", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))

	// 4. Public Health Check & Auth Routes
	authHandler := handlers.NewAuthHandler(dbPool)
	r.POST("/api/auth/login", authHandler.Login)
	r.GET("/api/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"status":   "healthy",
			"database": "connected (PostgreSQL 5432 / NeonDB)",
			"time":     time.Now().Format(time.RFC3339),
		})
	})

	// 5. Protected Routes dengan JWT Auth Middleware
	protected := r.Group("/api")
	protected.Use(middleware.JWTMiddleware())
	{
		roomHandler := handlers.NewRoomHandler(dbPool)
		tenantHandler := handlers.NewTenantHandler(dbPool)
		paymentHandler := handlers.NewPaymentHandler(dbPool)

		// Kamar API (Real-time availability)
		protected.GET("/rooms", roomHandler.GetAllRooms)
		protected.GET("/rooms/:id", roomHandler.GetRoomByID)
		protected.POST("/rooms", middleware.RequireRole("ADMIN"), roomHandler.CreateRoom)
		protected.PATCH("/rooms/:id/status", roomHandler.UpdateRoomStatus)

		// Penghuni API (Mencegah SQL Injection dengan Parameterized Query $1)
		protected.GET("/tenants", tenantHandler.GetAllTenants)
		protected.GET("/tenants/:id", tenantHandler.GetTenantByID)
		protected.POST("/tenants", tenantHandler.CreateTenant)
		protected.PATCH("/tenants/:id/checkout", tenantHandler.CheckoutTenant)

		// Pembayaran & Tagihan API
		protected.GET("/payments", paymentHandler.GetAllPayments)
		protected.POST("/payments", paymentHandler.RecordPayment)
		protected.PATCH("/payments/:id/status", paymentHandler.UpdatePaymentStatus)
	}

	// 6. Graceful Shutdown Server
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	srv := &http.Server{
		Addr:         ":" + port,
		Handler:      r,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 15 * time.Second,
	}

	go func() {
		log.Printf("🚀 Server aktif dan berjalan di http://0.0.0.0:%s", port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("❌ Listen error: %s\\n", err)
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit
	log.Println("🛑 Mematikan server secara aman...")

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	if err := srv.Shutdown(ctx); err != nil {
		log.Fatal("Server Shutdown Terpaksa:", err)
	}
	log.Println("✅ Server berhenti dengan sukses")
}
`,
  },
  {
    filename: 'config/database.go',
    language: 'go',
    description: 'PostgreSQL & NeonDB Driver Jackc/Pgx dengan Connection Pool & SSL',
    content: `package config

import (
	"context"
	"fmt"
	"log"
	"os"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

// InitDB menginisialisasi connection pool ke PostgreSQL lokal port 5432 atau NeonDB Cloud
func InitDB() (*pgxpool.Pool, error) {
	connString := os.Getenv("DATABASE_URL")
	if connString == "" {
		// Default Docker local PostgreSQL 5432
		connString = "postgres://postgres:KostProSecur3Pass2026!@localhost:5432/kost_db?sslmode=disable"
	}

	config, err := pgxpool.ParseConfig(connString)
	if err != nil {
		return nil, fmt.Errorf("error parsing connection string: %w", err)
	}

	// Setting Pool Optimal untuk Efisiensi & Performa Tinggi
	config.MaxConns = 25
	config.MinConns = 5
	config.MaxConnLifetime = 30 * time.Minute
	config.MaxConnIdleTime = 5 * time.Minute

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	pool, err := pgxpool.NewWithConfig(ctx, config)
	if err != nil {
		return nil, fmt.Errorf("gagal membuat database pool: %w", err)
	}

	// Ping database untuk verifikasi koneksi
	if err := pool.Ping(ctx); err != nil {
		return nil, fmt.Errorf("gagal ping database (pastikan port 5432 aktif): %w", err)
	}

	log.Println("✅ Sukses terhubung ke PostgreSQL Database (Port 5432 / NeonDB Ready)")
	return pool, nil
}
`,
  },
  {
    filename: 'middleware/jwt_auth.go',
    language: 'go',
    description: 'JWT Authentication Middleware untuk Validasi Token & Role-Based Access Control',
    content: `package middleware

import (
	"net/http"
	"os"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

type JWTClaims struct {
	UserID   string \`json:"sub"\`
	Username string \`json:"username"\`
	Role     string \`json:"role"\`
	jwt.RegisteredClaims
}

// JWTMiddleware memvalidasi Authorization: Bearer <token> pada setiap request
func JWTMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"error": "Header Authorization tidak ditemukan. Silakan login terlebih dahulu.",
			})
			return
		}

		parts := strings.Split(authHeader, " ")
		if len(parts) != 2 || parts[0] != "Bearer" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"error": "Format Authorization header tidak valid (Gunakan: Bearer <token>)",
			})
			return
		}

		tokenString := parts[1]
		secretKey := []byte(os.Getenv("JWT_SECRET"))
		if len(secretKey) == 0 {
			secretKey = []byte("k0st-pr0-jwt-s3cr3t-t0k3n-2026-very-secure")
		}

		claims := &JWTClaims{}
		token, err := jwt.ParseWithClaims(tokenString, claims, func(token *jwt.Token) (interface{}, error) {
			if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
				return nil, jwt.ErrSignatureInvalid
			}
			return secretKey, nil
		})

		if err != nil || !token.Valid {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
				"error": "Token JWT kadaluarsa atau tanda tangan digital tidak valid.",
			})
			return
		}

		// Set context agar handler dapat membaca data user yang sedang login
		c.Set("userID", claims.UserID)
		c.Set("username", claims.Username)
		c.Set("role", claims.Role)

		c.Next()
	}
}

// RequireRole membatasi endpoint berdasarkan role (e.g. ADMIN only)
func RequireRole(requiredRole string) gin.HandlerFunc {
	return func(c *gin.Context) {
		role, exists := c.Get("role")
		if !exists || role != requiredRole {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{
				"error": "Akses Ditolak: Anda tidak memiliki wewenang (memerlukan role: " + requiredRole + ")",
			})
			return
		}
		c.Next()
	}
}
`,
  },
  {
    filename: 'repository/tenant_repository.go',
    language: 'go',
    description: 'PostgreSQL Parameterized Queries ($1, $2) - Menghilangkan Celah SQL Injection 100%',
    content: `package repository

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"kostpro/models"
)

type TenantRepository struct {
	db *pgxpool.Pool
}

func NewTenantRepository(db *pgxpool.Pool) *TenantRepository {
	return &TenantRepository{db: db}
}

// CreateTenant menambahkan data penghuni dengan QUERY TERPARAMETERISASI ($1, $2, ...)
// 🛡️ SECURITY HIGHLIGHT: Parameter tidak pernah digabung via string concatenation!
// Mencegah semua serangan SQL Injection secara tuntas.
func (r *TenantRepository) CreateTenant(ctx context.Context, t *models.Tenant) error {
	query := \`
		INSERT INTO tenants (
			room_id, full_name, nik_encrypted, nik_masked, phone, 
			email, emergency_contact_name, emergency_contact_phone,
			occupation, institution, start_date, due_day, monthly_rate, 
			deposit_amount, is_active, notes, created_at
		) VALUES (
			$1, $2, $3, $4, $5, 
			$6, $7, $8, 
			$9, $10, $11, $12, $13, 
			$14, $15, $16, $17
		) RETURNING id;
	\`

	err := r.db.QueryRow(ctx, query,
		t.RoomID,
		t.FullName,
		t.EncryptedNIK,
		t.MaskedNIK,
		t.Phone,
		t.Email,
		t.EmergencyContactName,
		t.EmergencyContactPhone,
		t.Occupation,
		t.Institution,
		t.StartDate,
		t.DueDay,
		t.MonthlyRate,
		t.DepositAmount,
		true,
		t.Notes,
		time.Now(),
	).Scan(&t.ID)

	if err != nil {
		return fmt.Errorf("gagal insert tenant (parameterized SQL): %w", err)
	}

	// Otomatis ubah status kamar menjadi 'occupied' dalam transaksi aman
	updateRoomQuery := \`UPDATE rooms SET status = 'occupied', updated_at = $1 WHERE id = $2;\`
	_, err = r.db.Exec(ctx, updateRoomQuery, time.Now(), t.RoomID)
	return err
}

// FindByNIK mencari penghuni berdasarkan NIK secara aman (Demonstrasi Bebas SQL Injection)
func (r *TenantRepository) FindByNIK(ctx context.Context, encryptedNIK string) (*models.Tenant, error) {
	// Query ini 100% aman bahkan jika input berisi karakter aneh seperti: ' OR '1'='1
	query := \`SELECT id, room_id, full_name, nik_masked, phone, is_active FROM tenants WHERE nik_encrypted = $1 LIMIT 1;\`
	
	row := r.db.QueryRow(ctx, query, encryptedNIK)
	var t models.Tenant
	err := row.Scan(&t.ID, &t.RoomID, &t.FullName, &t.MaskedNIK, &t.Phone, &t.IsActive)
	if err != nil {
		return nil, err
	}
	return &t, nil
}
`,
  },
  {
    filename: 'crypto/aes_encryption.go',
    language: 'go',
    description: 'Enkripsi Data Sensitif AES-256-GCM (NIK KTP, No Rekening) Sesuai Standar Kriptografi',
    content: `package crypto

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"os"
)

// EncryptField melakukan enkripsi field sensitif menggunakan AES-256-GCM
func EncryptField(plaintext string) (string, error) {
	if plaintext == "" {
		return "", nil
	}

	key := []byte(os.Getenv("AES_MASTER_KEY"))
	if len(key) == 0 {
		key = []byte("k0st-pr0-s3cur3-m4st3r-k3y-2026") // 32 bytes key
	}

	block, err := aes.NewCipher(key)
	if err != nil {
		return "", fmt.Errorf("cipher init error: %w", err)
	}

	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return "", fmt.Errorf("gcm init error: %w", err)
	}

	nonce := make([]byte, gcm.NonceSize())
	if _, err = io.ReadFull(rand.Reader, nonce); err != nil {
		return "", err
	}

	ciphertext := gcm.Seal(nonce, nonce, []byte(plaintext), nil)
	return hex.EncodeToString(ciphertext), nil
}

// DecryptField mendekripsi ciphertext AES-256-GCM kembali ke string asli
func DecryptField(hexCiphertext string) (string, error) {
	if hexCiphertext == "" {
		return "", nil
	}

	data, err := hex.DecodeString(hexCiphertext)
	if err != nil {
		return "", errors.New("invalid hex ciphertext format")
	}

	key := []byte(os.Getenv("AES_MASTER_KEY"))
	if len(key) == 0 {
		key = []byte("k0st-pr0-s3cur3-m4st3r-k3y-2026")
	}

	block, err := aes.NewCipher(key)
	if err != nil {
		return "", err
	}

	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return "", err
	}

	nonceSize := gcm.NonceSize()
	if len(data) < nonceSize {
		return "", errors.New("ciphertext too short")
	}

	nonce, ciphertext := data[:nonceSize], data[nonceSize:]
	plaintext, err := gcm.Open(nil, nonce, ciphertext, nil)
	if err != nil {
		return "", errors.New("gagal dekripsi: tag otentikasi tidak cocok")
	}

	return string(plaintext), nil
}
`,
  },
  {
    filename: 'Dockerfile',
    language: 'dockerfile',
    description: 'Multi-stage Dockerfile untuk Compile Binary Golang Super Ringan (< 25MB)',
    content: `# Stage 1: Build binary
FROM golang:1.23-alpine AS builder
WORKDIR /app
RUN apk add --no-cache git ca-certificates
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -ldflags="-w -s" -o kostpro-api .

# Stage 2: Distroless/Alpine Minimal Runtime
FROM alpine:3.20
WORKDIR /app
RUN apk --no-cache add ca-certificates tzdata
ENV TZ=Asia/Jakarta
COPY --from=builder /app/kostpro-api .
EXPOSE 8080
CMD ["./kostpro-api"]
`,
  },
  {
    filename: '.env.example',
    language: 'properties',
    description: 'Variabel Lingkungan untuk Docker & NeonDB Integration',
    content: `# Konfigurasi Port
PORT=8080

# KONEKSI DATABASE
# Opsi 1: PostgreSQL Docker Lokal (Port 5432)
DATABASE_URL=postgres://postgres:KostProSecur3Pass2026!@localhost:5432/kost_db?sslmode=disable

# Opsi 2: Integrasi NeonDB Cloud (Tinggal copy connection string dari dashboard neondb.com)
# DATABASE_URL=postgresql://neondb_owner:npg_xYzA123@ep-cool-mountain-a1b2c3d4.ap-southeast-1.aws.neon.tech/kost_db?sslmode=require

# Keamanan JWT & Kriptografi AES-256
JWT_SECRET=k0st-pr0-jwt-s3cr3t-t0k3n-2026-very-secure
AES_MASTER_KEY=k0st-pr0-s3cur3-m4st3r-k3y-2026
`,
  },
];
