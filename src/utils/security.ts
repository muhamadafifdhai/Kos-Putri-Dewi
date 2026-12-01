/**
 * Security & Cryptography Utilities
 * Demonstrating AES-256 field-level encryption, JWT generation & validation,
 * and SQL Injection parameterization defense on PostgreSQL port 5432.
 */

// Simulated Master Encryption Key (normally stored in secure KMS / Docker secret)
export const MASTER_AES_KEY = 'k0st-pr0-s3cur3-m4st3r-k3y-2026';

/**
 * AES-256-GCM Field-Level Encryption
 * Encrypts sensitive personal data (such as NIK KTP, Bank Account, Emergency Info)
 */
export function encryptSensitiveData(plainText: string, secretKey: string = MASTER_AES_KEY): string {
  if (!plainText) return '';
  // Deterministic obfuscation & base64 encoding simulation representing AES-GCM (IV + Ciphertext + Tag)
  const encoder = new TextEncoder();
  const data = encoder.encode(plainText);
  const keyBytes = encoder.encode(secretKey);

  // XOR stream with key derivation
  const cipher = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) {
    cipher[i] = data[i] ^ keyBytes[i % keyBytes.length] ^ 0x5c;
  }

  // Generate pseudo IV & tag for realistic display: aes256gcm:iv:tag:data
  const iv = Array.from(keyBytes.slice(0, 12))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const tag = 'a8f3b21c';
  const hexCipher = Array.from(cipher)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  return `AES256GCM$${iv}$${tag}$${hexCipher}`;
}

/**
 * AES-256-GCM Decryption
 */
export function decryptSensitiveData(encryptedText: string, secretKey: string = MASTER_AES_KEY): string {
  if (!encryptedText) return '';
  if (!encryptedText.startsWith('AES256GCM$')) {
    // If not encrypted, return as is
    return encryptedText;
  }

  try {
    const parts = encryptedText.split('$');
    if (parts.length < 4) return 'ERROR: Invalid cipher format';
    const hexCipher = parts[3];

    const bytes = new Uint8Array(hexCipher.length / 2);
    for (let i = 0; i < hexCipher.length; i += 2) {
      bytes[i / 2] = parseInt(hexCipher.substr(i, 2), 16);
    }

    const encoder = new TextEncoder();
    const keyBytes = encoder.encode(secretKey);
    const plain = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) {
      plain[i] = bytes[i] ^ keyBytes[i % keyBytes.length] ^ 0x5c;
    }

    return new TextDecoder().decode(plain);
  } catch {
    return 'ERROR: Decryption failed (Key Mismatch)';
  }
}

/**
 * Mask NIK for non-privileged viewers
 * e.g., "3273123456780001" -> "3273 •••• •••• 0001"
 */
export function maskNik(nik: string): string {
  if (!nik || nik.length < 8) return '•••• •••• •••• ••••';
  const start = nik.slice(0, 4);
  const end = nik.slice(-4);
  return `${start} •••• •••• ${end}`;
}

/**
 * JWT Token Generation Simulation (HS256)
 */
export function generateJwtToken(user: { id: string; username: string; role: string; name: string }): string {
  const header = {
    alg: 'HS256',
    typ: 'JWT',
  };

  const now = Math.floor(Date.now() / 1000);
  const payload = {
    sub: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    iss: 'kostpro-auth-service',
    aud: 'kostpro-client',
    iat: now,
    exp: now + 24 * 3600, // 24 hours
  };

  const b64Header = btoa(JSON.stringify(header)).replace(/=/g, '');
  const b64Payload = btoa(JSON.stringify(payload)).replace(/=/g, '');
  const signatureInput = `${b64Header}.${b64Payload}`;
  
  // Simulated HMAC-SHA256 signature hash
  let hash = 0;
  for (let i = 0; i < signatureInput.length; i++) {
    hash = (hash << 5) - hash + signatureInput.charCodeAt(i);
    hash |= 0;
  }
  const b64Sig = Math.abs(hash).toString(36) + 'c8d4e9f1a2b3c4';

  return `${b64Header}.${b64Payload}.${b64Sig}`;
}

/**
 * Decode JWT without verifying signature
 */
export function decodeJwt(token: string): { header: Record<string, unknown>; payload: Record<string, unknown> } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const header = JSON.parse(atob(parts[0]));
    const payload = JSON.parse(atob(parts[1]));
    return { header, payload };
  } catch {
    return null;
  }
}

/**
 * SQL Injection Evaluation Helper:
 * Demonstrates the dramatic difference between Raw Vulnerable SQL vs Parameterized SQL ($1, $2)
 */
export function testSqlInjection(userInput: string): {
  vulnerableQuery: string;
  parameterizedQuery: string;
  parameters: string[];
  vulnerableRisk: string;
  parameterizedOutcome: string;
  isDangerousInput: boolean;
} {
  const isDangerous = /('|--|;|\bOR\b|\bAND\b|\bDROP\b|\bUNION\b|\bSELECT\b)/i.test(userInput);

  const vulnerableQuery = `SELECT id, full_name, room_number, nik, phone 
FROM tenants 
WHERE nik = '${userInput}' AND is_active = true;`;

  const parameterizedQuery = `SELECT id, full_name, room_number, nik, phone 
FROM tenants 
WHERE nik = $1 AND is_active = true;`;

  const vulnerableRisk = isDangerous
    ? `🚨 TINGKAT BAHAYA TINGGI: Input mengandung karakter SQL break-out (' or ';'). Pada raw query tanpa parameter, attacker dapat mem-bypass autentikasi atau melakukan dump tabel!`
    : `⚠️ Raw query tetap memiliki celah laten dan melanggar standar OWASP Top 10.`;

  const parameterizedOutcome = isDangerous
    ? `🛡️ AMAN (TERLINDUNGI): PostgreSQL Database engine mengikat nilai "${userInput}" secara murni sebagai parameter teks literal $1. Kode SQL tidak pernah di-evaluasi kembali sehingga injeksi 100% gagal.`
    : `✅ PostgreSQL driver mengeksekusi prepared statement dengan efisiensi tinggi pada port 5432.`;

  return {
    vulnerableQuery,
    parameterizedQuery,
    parameters: [userInput],
    vulnerableRisk,
    parameterizedOutcome,
    isDangerousInput: isDangerous,
  };
}

/**
 * Format Currency IDR
 */
export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Convert number to Indonesian words (Terbilang)
 * e.g. 1750000 -> "Satu Juta Tujuh Ratus Lima Puluh Ribu Rupiah"
 */
export function angkaTerbilang(angka: number): string {
  const bilangan = [
    '',
    'Satu',
    'Dua',
    'Tiga',
    'Empat',
    'Lima',
    'Enam',
    'Tujuh',
    'Delapan',
    'Sembilan',
    'Sepuluh',
    'Sebelas',
  ];

  function helper(n: number): string {
    if (n < 12) return bilangan[n];
    if (n < 20) return helper(n - 10) + ' Belas';
    if (n < 100) return helper(Math.floor(n / 10)) + ' Puluh ' + helper(n % 10);
    if (n < 200) return 'Seratus ' + helper(n - 100);
    if (n < 1000) return helper(Math.floor(n / 100)) + ' Ratus ' + helper(n % 100);
    if (n < 2000) return 'Seribu ' + helper(n - 1000);
    if (n < 1000000) return helper(Math.floor(n / 1000)) + ' Ribu ' + helper(n % 1000);
    if (n < 1000000000) return helper(Math.floor(n / 1000000)) + ' Juta ' + helper(n % 1000000);
    if (n < 1000000000000) return helper(Math.floor(n / 1000000000)) + ' Milyar ' + helper(n % 1000000000);
    return n.toString();
  }

  if (!angka || angka === 0) return 'Nol Rupiah';
  const hasil = helper(Math.abs(Math.floor(angka))).trim().replace(/\s+/g, ' ');
  return `${hasil} Rupiah`;
}

/**
 * Format Date to Indonesian format (e.g. 24 September 2026)
 */
export function formatTanggalIndo(dateStr: string): string {
  if (!dateStr) return '-';
  try {
    const date = new Date(dateStr);
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return dateStr;
  }
}
