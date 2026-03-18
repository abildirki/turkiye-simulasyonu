# Türkiye Simülasyonu — Roadmap

Bu roadmap, projeyi MVP’den güvenilir ve büyüyebilir bir ürüne taşımak için önceliklendirilmiş bir plandır.

---

## 0) Şu Anki Durum (Baseline)

- Çekirdek akışlar hazır: ana sayfa, chaos oylama, caption yarışması, arşiv.
- Supabase schema + RLS + temel hardening mevcut.
- Build başarılı, lint temiz.
- Ürün dili ve konsept güçlü.

---

## Faz 1 — Stabilizasyon & Üretim Hijyeni (1–2 hafta)

**Hedef:** "Kırılmayan MVP".

### 1.1 Kod kalitesi
- [x] TypeScript `any` temizliği (kritik dosyalar)
- [ ] ESLint kurallarını CI’da zorunlu kılma
- [ ] Prettier + format script

### 1.2 Hata yönetimi
- [ ] Kullanıcıya görünen tüm `alert` çağrılarını toast sistemine taşıma
- [ ] Network/RPC hata mesajlarını normalize etme (TR dilinde, aksiyon odaklı)
- [ ] Basit error boundary ekleme

### 1.3 DX/Operasyon
- [ ] `.env.example` ekleme
- [ ] NPM script standardizasyonu (`typecheck`, `check`)
- [ ] README’ye ekran görüntüsü + akış diyagramı

**Çıkış kriteri:** Hata durumları öngörülebilir, yerel kurulum tek komutla sorunsuz.

---

## Faz 2 — Ürün Deneyimi ve Moderasyon (2–3 hafta)

**Hedef:** Topluluk tarafını gerçekten kullanılabilir yapmak.

### 2.1 Caption yaşam döngüsü
- [ ] Pending/approved akışını görünür hale getirme
- [ ] Admin onay mekanizması (MVP admin panel veya Supabase dashboard prosedürü)
- [ ] Reddedilen içerikler için reason kodu

### 2.2 Oylama ve adalet
- [ ] Oy kilidi/limit kurallarını net UI ile anlatma
- [ ] Duplicate vote mesajlarını daha iyi UX ile gösterme
- [ ] Şüpheli aktivite için rate-limit stratejisi

### 2.3 Arşiv deneyimi
- [ ] `/day/:dayKey` detay sayfası (şu an placeholder)
- [ ] Günlük chaos ortalamasını arşive taşıma
- [ ] Kazanan caption yanında runner-up’lar

**Çıkış kriteri:** Kullanıcı, gönderdiği içeriğin ne olduğunu ve neden görünmediğini net anlar.

---

## Faz 3 — İçerik Motoru & Otomasyon (2–4 hafta)

**Hedef:** Her gün otomatik, canlı ve tutarlı içerik üretimi.

### 3.1 Günlük içerik üretimi
- [ ] Günlük `seed_prompt` otomasyonu (cron + güvenli backend)
- [ ] Patch note satırlarını dinamik üretme (şablon + varyasyon)
- [ ] Versiyon/gün geçişinde veri hazırlama job’ı

### 3.2 Kalite kontrol
- [ ] Uygunsuz içerik filtresi (keyword + basit heuristics)
- [ ] Manuel override paneli
- [ ] İçerik loglama/audit izi

### 3.3 Yayın akışı
- [ ] "Günün kartını paylaş" akışını gerçek hale getirme (görsel export)
- [ ] Sosyal paylaşım metni şablonları

**Çıkış kriteri:** Günlük içerik akışı manuel müdahale olmadan çalışır.

---

## Faz 4 — Ölçeklenebilirlik & Güven (3+ hafta)

**Hedef:** Trafik artsa da sistemin ayakta kalması.

### 4.1 Backend sertleştirme
- [ ] RPC’ler için versiyonlama ve sözleşme dokümantasyonu
- [ ] Kritik tablolarda ek index/performans analizi
- [ ] Audit-friendly log şeması

### 4.2 Güvenlik
- [ ] Abuse önleme (IP/fingerprint karma strateji)
- [ ] Rate limiting (edge ya da backend katmanı)
- [ ] RLS politika denetimi checklist’i

### 4.3 Gözlemlenebilirlik
- [ ] Basit metrik paneli (günlük caption sayısı, oy sayısı, hata oranı)
- [ ] Alarm eşiği (ani spam/hata artışı)

**Çıkış kriteri:** Üretimde davranış ölçülebilir ve saldırıya dayanıklılık artmış olur.

---

## Paralel İş Paketleri (Her Fazda)

- [ ] UI erişilebilirlik iyileştirmeleri (klavye, aria, kontrast)
- [ ] Mobilde layout/padding iyileştirmeleri
- [ ] Performans bütçesi (bundle split, lazy load)
- [ ] Kullanıcı geri bildirim havuzu (istek listesi + öncelik)

---

## Öncelik Önerisi (Kısa Liste)

1. **Faz 1.2** (alert → toast, hata UX)
2. **Faz 2.3** (`/day/:dayKey` detay sayfası)
3. **Faz 2.1** (onay/moderasyon akışı)
4. **Faz 3.1** (günlük prompt otomasyonu)

Bu sıra, hem kullanıcı deneyimini hızla toparlar hem teknik borcu kontrollü azaltır.

---

## Riskler

- Moderasyon paneli gecikirse pending içerik birikir.
- Sadece fingerprint tabanlı koruma abuse’a karşı sınırlı kalır.
- Otomasyon güvenli backend olmadan client’a bırakılırsa manipülasyon riski doğar.

---

## Başarı Metrikleri (Öneri)

- Günlük aktif kullanıcı (DAU)
- Günlük caption gönderimi
- Caption onay süresi (median)
- Oy başına hata oranı
- Arşiv detay sayfası ziyaret oranı
- Paylaşım aksiyonu dönüşümü
