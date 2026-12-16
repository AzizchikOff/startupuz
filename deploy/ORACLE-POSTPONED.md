# StartupHub UZ 5.0 — Oracle Cloud Infrastructure (OCI) Deployment Guide

Ushbu yo‘riqnoma platformani **Oracle Cloud Infrastructure Always Free** muhitiga (Ubuntu 24.04 LTS ARM64 / Ampere A1) joylashtirish uchun tayyorlangan.

> **Eslatma:** Ushbu hujjat faqat tayyorgarlik yo‘riqnomasidir. Server tayyor bo‘lmaguncha va ruxsat berilmaguncha hech qanday deploy amali bajarilmaydi.

---

## 1. Maqsadli muhit

- **OS:** Ubuntu 24.04 LTS (ARM64)
- **Runtime:** Node.js 22 LTS (`>=22.13.0` — o‘rnatilgan `node:sqlite` moduli bilan)
- **Reverse Proxy:** Nginx (TLS/HTTPS bilan)
- **Process Manager:** `systemd`
- **Database:** SQLite (WAL rejimida doimiy saqlash: `/var/lib/startuphub/startuphub.db`)
- **Health Check:** `GET /api/health`

---

## 2. Serverni tayyorlash (Ubuntu 24.04 LTS ARM64)

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl nginx certbot python3-certbot-nginx sqlite3 ufw
```

### Node.js 22 LTS o‘rnatish

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node -v   # v22.13+ bo‘lishi kerak
```

### Firewall (UFW va OCI Security List)

OCI Console → VCN → Security List’da `80` va `443` TCP portlarni oching, so‘ng Ubuntu ichida:

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
```

---

## 3. Foydalanuvchi, kataloglar va ilovani yig‘ish

```bash
sudo useradd --system --home /opt/startuphub --shell /usr/sbin/nologin startuphub
sudo mkdir -p /opt/startuphub /var/lib/startuphub /var/backups/startuphub
sudo chown -R startuphub:startuphub /opt/startuphub /var/lib/startuphub
```

Ilova kodini `/opt/startuphub` ga joylashtiring, so‘ng bog‘liqliklarni o‘rnatib production build oling:

```bash
cd /opt/startuphub
sudo -u startuphub npm ci
sudo -u startuphub npm run build
```

`.env` faylini `.env.example` asosida yarating:

```bash
sudo cp /opt/startuphub/.env.example /opt/startuphub/.env
sudo chown startuphub:startuphub /opt/startuphub/.env
sudo chmod 600 /opt/startuphub/.env
```

Production muhitida admin hisobini demo parolsiz, xavfsiz parol bilan yarating (birinchi adminni serverdagi SQLite’da xavfsiz `scrypt` hash bilan belgilang va demo hisoblarni ishlab chiqarish serveriga qo‘shmang).

---

## 4. Systemd xizmatini yoqish

```bash
sudo cp /opt/startuphub/deploy/startuphub.service.example /etc/systemd/system/startuphub.service
sudo systemctl daemon-reload
sudo systemctl enable --now startuphub
sudo systemctl status startuphub
```

Mahalliy health-checkni tekshiring:

```bash
curl -fsS http://127.0.0.1:8000/api/health
```

Kutilgan javob:
```json
{"ok":true,"status":"healthy","db":"connected","uptime":12,"timestamp":"..."}
```

---

## 5. Nginx va HTTPS (Let's Encrypt)

```bash
sudo cp /opt/startuphub/deploy/nginx.conf.example /etc/nginx/sites-available/startuphub
# /etc/nginx/sites-available/startuphub ichida your-domain.uz ni haqiqiy domeningizga almashtiring
sudo ln -s /etc/nginx/sites-available/startuphub /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

SSL sertifikat olish:

```bash
sudo certbot --nginx -d your-domain.uz -d www.your-domain.uz
```

Certbot avtomatik yangilashni tekshirish:

```bash
sudo certbot renew --dry-run
```

---

## 6. SQLite Zaxira nusxa (Backup) va Tiklash (Recovery)

SQLite WAL rejimida ishlagani uchun oddiy `cp` o‘rniga `sqlite3 .backup` buyrug‘idan foydalaning — bu yozish jarayonida ham butun (consistent) zaxira nusxa beradi.

### Kunlik zaxira nusxa skripti

```bash
sqlite3 /var/lib/startuphub/startuphub.db ".backup '/var/backups/startuphub/startuphub-$(date +%F).db'"
gzip -f "/var/backups/startuphub/startuphub-$(date +%F).db"
# 14 kundan eski nusxalarni tozalash
find /var/backups/startuphub -name '*.db.gz' -mtime +14 -delete
```

### Tiklash (Recovery) tartibi

```bash
sudo systemctl stop startuphub
gunzip -c /var/backups/startuphub/startuphub-YYYY-MM-DD.db.gz > /tmp/restore.db
sudo rm -f /var/lib/startuphub/startuphub.db-wal /var/lib/startuphub/startuphub.db-shm
sudo mv /tmp/restore.db /var/lib/startuphub/startuphub.db
sudo chown startuphub:startuphub /var/lib/startuphub/startuphub.db
sudo systemctl start startuphub
curl -fsS http://127.0.0.1:8000/api/health
```

---

## 7. Lokal ishlab chiqish mosligi

Lokal kompyuterda hech qanday `.env` siz ham standart sozlamalar (`127.0.0.1:8000`, `./startuphub.db`) saqlanadi:

```bash
npm run demo    # http://127.0.0.1:8000
```
