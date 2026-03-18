# Türkiye Simülasyonu

Günlük Türkiye gündemini "oyun patch note" diliyle sunan, topluluk etkileşimli bir web uygulaması.

## Özellikler (MVP)

- **Günlük sürüm kartı** (`vYYYY.MM.DD`)
- **Chaos Level oylaması** (1–5 seviye, gün bazlı ortalama)
- **Caption yarışması**
  - Günlük prompt
  - Cihaza/fingerprint’e göre günlük tek caption
  - Top 5 görünümü
- **Caption listesi**
  - Sayfalama
  - Upvote / downvote
  - Bildir (report)
- **Arşiv**
  - Son günlerin özeti
  - Gün kazanan caption

## Teknoloji

- React 19 + TypeScript
- Vite
- Tailwind CSS
- Supabase (DB + RLS + RPC)

## Proje Yapısı

- `src/pages/`
  - `HomePage.tsx` → ana ekran
  - `CaptionsPage.tsx` → tüm caption’lar
  - `ArchivePage.tsx` → arşiv
- `src/components/`
  - `PatchNotesCard.tsx`, `AbsurdMeter.tsx`, `CaptionContest.tsx`, `TopBar.tsx`, `Footer.tsx`
- `src/lib/`
  - `supabase.ts` → client
  - `db.ts` → day yönetimi
  - `absurd.ts` → chaos RPC/insert
  - `captions.ts` → caption RPC/insert/vote
  - `reports.ts` → report insert
  - `fingerprint.ts` → anonim cihaz kimliği
- `docs/`
  - `SUPABASE_SCHEMA.sql`
  - `SUPABASE_HARDENING.sql`

## Kurulum

```bash
npm install
```

### Ortam Değişkenleri

`.env` oluştur:

```env
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
# Opsiyonel
# VITE_DEBUG_FINGERPRINT=
```

## Supabase Kurulumu

1. Supabase projesi oluştur.
2. SQL Editor’da sırasıyla çalıştır:
   - `docs/SUPABASE_SCHEMA.sql`
   - `docs/SUPABASE_HARDENING.sql`
3. Project Settings > API’den URL ve anon key’i `.env` dosyasına yaz.

## Çalıştırma

```bash
npm run dev
```

## Build / Lint

```bash
npm run build
npm run lint
```

## Güvenlik Notları

- Fingerprint alanlarını doğrudan public SELECT ile açmamak için kritik okumalarda **RPC** kullanılır.
- `days` insert yalnızca `current_date` için açıktır.
- `captions` insert sadece `pending` statüsüyle yapılır.
- Moderasyon/admin işlemleri client yerine servis rolü veya ayrı admin paneliyle yapılmalıdır.

## Bilinen MVP Sınırları

- Bazı aksiyonlarda hâlâ placeholder (`alert`) davranışları var.
- Gerçek moderasyon paneli henüz yok.
- Günlük prompt üretimi manuel/varsayılan akışta.
- Anti-abuse katmanı temel seviyede.

## Lisans

Şimdilik private proje.
