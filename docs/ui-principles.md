# UI Principles (Sprint 1)

Bu not, projede yaptığımız UX cilasının mantığını özetler.

## 1) No Redesign, Only Polish
- Mevcut görsel dili koru.
- Büyük layout kırılımı yapma.
- Küçük ama etkili iyileştirmelerle akışı netleştir.

## 2) Predictable States
Her kritik ekranda 3 durum görünür olmalı:
- Loading: Kullanıcı beklediğini anlasın.
- Error: Ne olduğunu ve ne yapabileceğini anlasın.
- Empty: Sonraki adımı görsün.

## 3) Copy Tone
- İnternet/Twitter vibe korunur.
- Tamamen resmi veya tamamen teknik dilden kaçınılır.
- Hata metinleri kısa + aksiyon odaklı olur.

## 4) Form Ergonomics
- Input'lar controlled state ile yönetilir.
- Submit öncesi temel doğrulama yapılır.
- Sorun olduğunda kullanıcıya anlaşılır geri bildirim verilir.
- `autocomplete` kullanılmalı.

## 5) CTA Hierarchy
- Bir ekranda bir ana aksiyon (primary) baskın olmalı.
- Diğer aksiyonlar secondary/ghost kalmalı.

## Sprint 1 kapsamında uygulananlar
- Login/Register form kontrol ve mikro kopya iyileştirmeleri.
- Toast okunabilirliği (ikon + error için daha uzun görünüm süresi).
- Archive/Captions/Day ekranlarında loading-error-empty state netleştirmesi.
- CaptionContest boş durum mesajı eklendi.
