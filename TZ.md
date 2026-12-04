# StartupHub UZ

## Texnik topshiriq · 1.0

**Maqsad.** Startap asoschisi o‘z loyihasini taqdim etadi. Investor mos loyihani topadi, taqdimotni ko‘radi va asoschiga bog‘lanish so‘rovini yuboradi.

**Ishchi qarorlar.** Nom — StartupHub UZ. Birinchi bozor — O‘zbekiston. Birlamchi interfeys tili — o‘zbekcha. Asosiy valyutalar — UZS va USD. Birinchi relizda bog‘lanish so‘rovi va aloqa ma’lumotlarini ulashish ishlaydi. Bitim, to‘lov va platforma ichidagi chat alohida relizlarda ko‘rib chiqiladi. Hujjatdagi miqdor va muddatlar boshlang‘ich sozlamalar sifatida belgilangan.

## 1. Foydalanuvchilar va ruxsatlar

| Rol | Asosiy imkoniyatlar |
|---|---|
| Mehmon | Bosh sahifa, ochiq katalog, e’lon qilingan loyiha va ochiq taqdimotni ko‘rish |
| Asoschi | Profil, loyiha qoralamasi, PDF yuklash, moderatsiyaga yuborish, o‘z loyihalari va kelgan so‘rovlarni boshqarish |
| Investor | Profil, katalog, saqlangan loyihalar, bog‘lanish so‘rovi, yuborilgan so‘rovlar tarixi |
| Admin | Moderatsiya navbati, shikoyatlar, hisoblarni cheklash, kategoriyalar va audit jurnali |

Ro‘yxatdan o‘tishda asoschi yoki investor roli tanlanadi. Birinchi relizda hisobga bitta ommaviy rol beriladi. Admin ruxsati serverda alohida tayinlanadi. Hisob email orqali tasdiqlanadi. Parolni tiklash, seansdan chiqish va profilni tahrirlash mavjud. Himoyalangan amal uchun kirish so‘ralganda, foydalanuvchi muvaffaqiyatli kirgach o‘sha sahifaga qaytadi. Qaytish manzili faqat platforma ichidagi yo‘l bo‘lishi mumkin.

### Profil

- **Asoschi:** ism yoki jamoa nomi, avatar, qisqa bio, shahar, sayt, ixtiyoriy LinkedIn.
- **Investor:** ism, tashkilot yoki mustaqil investor belgisi, bio, qiziqish sohalari, bosqichlar va ixtiyoriy investitsiya diapazoni.
- **Bog‘lanish uchun:** tomonlar ulashiladigan email yoki Telegram manzilini oldindan tanlaydi. Kirish emaili avtomatik e’lon qilinmaydi. Investorga so‘rov yuborish, asoschiga esa qabul qilish oldidan aynan qaysi kontakt ulashilishi ko‘rsatiladi.

## 2. Sahifalar va navigatsiya

| Yo‘l | Sahifa va vazifasi |
|---|---|
| / | Platforma qanday ishlashi, so‘nggi startaplar, «Startaplarni topish» va «Loyiha joylash» |
| /startaplar | Qidiruv, filtrlar, saralash, natijalar soni va sahifalash |
| /startaplar/:slug | Loyiha tafsilotlari, jamoa, PDF/demo, saqlash, ulashish, shikoyat va bog‘lanish |
| /kirish, /royxatdan-otish | Hisobga kirish va yaratish |
| /kabinet | Rolga mos umumiy ko‘rinish va oxirgi faoliyat |
| /kabinet/loyihalar | Asoschi loyihalari, qoralama, tahrir va arxiv |
| /kabinet/loyihalar/yangi | Bosqichli loyiha formasi |
| /kabinet/saqlangan | Investor saqlagan loyihalar |
| /kabinet/sorovlar | Rolga qarab kiruvchi yoki chiquvchi so‘rovlar |
| /kabinet/bildirishnomalar | O‘qilgan va o‘qilmagan bildirishnomalar |
| /kabinet/sozlamalar | Profil, aloqa, bildirishnoma va hisob sozlamalari |
| /admin | Moderatsiya, shikoyatlar, foydalanuvchilar va audit |

Mobil navigatsiya katalog, kabinet va bildirishnomalarga tez kirish beradi. Loyiha tafsilotida mobil ekranda asosiy amal pastda qulay joylashadi va kontentni to‘sib qo‘ymaydi.

## 3. Loyiha formasi

| Bosqich | Maydonlar va tekshiruv |
|---|---|
| Asosiy ma’lumot | Nomi 3–80 belgi, qisqa tavsif 20–160 belgi, kategoriya, bosqich va hudud majburiy. Logo ixtiyoriy |
| Muammo va yechim | Muammo va yechim har biri 30–2000 belgi. Bozor, biznes modeli, raqobatchilar va hozirgi natijalar ixtiyoriy |
| Jamoa va mablag‘ | Kamida bitta jamoa a’zosi va roli. Investitsiya izlanayotgan bo‘lsa, musbat summa va valyuta majburiy. Mablag‘dan foydalanish rejasi ixtiyoriy |
| Materiallar | Pitch deck PDF 20 MB gacha. Logo JPG, PNG yoki WebP 5 MB gacha. Demo yoki sayt uchun HTTPS manzil. Materiallar ixtiyoriy |
| Oldindan ko‘rish | Asoschi katalog kartasi va loyiha tafsilotini ko‘radi. «Qoralama saqlash» yoki «Tekshiruvga yuborish»ni tanlaydi |

**Bosqichlar:** g‘oya, prototip, MVP, ilk mijozlar, o‘sish. **Boshlang‘ich kategoriyalar:** EdTech, FinTech, AgroTech, HealthTech, AI, E-commerce, SaaS va boshqa. Hudud tanlovida Qoraqalpog‘iston Respublikasi, viloyatlar, Toshkent shahri va «O‘zbekistondan tashqarida» varianti bo‘ladi.

- Qoralama to‘liq to‘ldirilmasdan saqlanadi. Formada «Saqlanmoqda», «Saqlandi» yoki «Saqlanmadi. Qayta urinish» holatlari ko‘rinadi. Qoralama qayta ochilganda oxirgi saqlangan bosqich tiklanadi.
- Majburiy maydon xatoligi yonida izoh ko‘rsatiladi. Yuborishda fokus birinchi xatoga o‘tadi. Internet uzilsa, joriy tabdagi matn qoladi va so‘rov qayta yuborilishi mumkin.
- PDF yuklashda foiz, bekor qilish va qayta urinish mavjud. Asoschi PDF uchun «Ochiq» yoki «So‘rov qabul qilingandan keyin»ni tanlaydi. Boshlang‘ich tanlov — ikkinchisi.
- Loyiha holatlari — qoralama, tekshiruvda, tuzatish so‘ralgan, e’lon qilingan, arxivlangan va admin yashirgan. «Tuzatish so‘ralgan» holatida sabab ko‘rinadi va asoschi qayta yubora oladi.
- E’lon qilingan loyiha tahririda yangi versiya tekshiruvga yuboriladi. Tasdiqlanguncha joriy versiya katalogda turadi. PDF maxfiyligini kuchaytirish va loyihani arxivlash darhol qo‘llanadi. Arxivdan qaytarish qayta ko‘rib chiqiladi.

## 4. Katalog va loyiha tafsiloti

Qidiruv nom, qisqa tavsif va kategoriya bo‘yicha. Lotin apostrofining keng tarqalgan yozilishlari bir xil talqin qilinadi. Qidiruv matni yozish to‘xtaganidan 300 ms o‘tib yuboriladi. Eski qidiruv javobi yangi natijani almashtirmaydi.

- Filtrlar — soha, bosqich, hudud, investitsiya izlayotgani, valyuta va summa oralig‘i. Turli filtr guruhlari birgalikda, bir guruhdagi bir nechta qiymat muqobil sifatida ishlaydi. Summa filtri tanlangan valyutada qo‘llanadi.
- Saralash — eng yangi, summa o‘sish yoki kamayish tartibi. Summa bo‘yicha saralash valyuta tanlanganda yoqiladi. Min va max diapazon xatosi tushunarli ko‘rsatiladi.
- Faol filtrlar o‘chiriladigan tugmachalar ko‘rinishida chiqadi. «Tozalash» hammasini tiklaydi. Mobil filtr panelida «Natijalarni ko‘rsatish» tugmasi bo‘ladi.
- Qidiruv, filtr va sahifa URL’da saqlanadi. Orqaga qaytilganda katalog parametrlari tiklanadi. Har sahifada 12 ta loyiha.
- Kartada logo, loyiha nomi, qisqa izoh, soha, bosqich va investitsiya holati chiqadi. Investor saqlash tugmasini kartadan bosadi. Tizim xatosida tugma oldingi holatga qaytadi.
- Tafsilotda muammo, yechim, jamoa, investitsiya va materiallar bloklari bo‘ladi. Ma’lumot mavjud bo‘lmasa, ixtiyoriy blok yashiriladi. «Havolani nusxalash» natijani bildirish bilan yakunlanadi.
- Yuklanishda skelet, natija bo‘lmasa filtrlarni tozalash amali, xatoda «Qayta urinish» ko‘rsatiladi. Yashirilgan yoki mavjud bo‘lmagan loyiha ochiq manzilda 404 holatini beradi.

## 5. Bog‘lanish oqimi

1. Investor «Asoschi bilan bog‘lanish»ni bosadi. Dialogda xabar (20–1000 belgi), profil va ulashiladigan kontakt ko‘rinadi. So‘rov faqat e’lon qilingan, faol loyiha uchun yuboriladi.
2. Yuborilgach, tugma «So‘rov yuborildi» holatiga o‘tadi. Asoschiga ichki bildirishnoma tushadi. Investor bo‘limida loyiha, yuborilgan vaqt va holat ko‘rinadi.
3. Asoschi investor profili va xabarini ko‘rib, qabul qiladi yoki rad etadi. Rad sababi ixtiyoriy. Investor natija haqida xabardor qilinadi.
4. Qabul qilinganda kelishilgan kontaktlar ikki tomonga ochiladi. Cheklangan PDF ham investor uchun ochiladi, loyiha va ruxsat hali faol bo‘lsa.
5. Investor kutayotgan so‘rovni bekor qilishi mumkin. 30 kun javobsiz qolgan so‘rov muddati tugagan holatga o‘tadi. Rad etilgan yoki bekor qilingan so‘rovdan keyin shu loyihaga qayta yuborish 7 kundan keyin mumkin. Muddati tugagach darhol qayta yuborish mumkin.

| Holat | Keyingi holatlar |
|---|---|
| Kutilmoqda | Qabul qilindi, rad etildi, bekor qilindi, muddati tugadi |
| Qabul qilindi, rad etildi, bekor qilindi, muddati tugadi | Yakuniy holatlar. Ruxsat yopilishi alohida qayd etiladi |

Bir investor va loyiha uchun bitta kutilayotgan yoki qabul qilingan so‘rovga ruxsat beriladi. Bir vaqtning o‘zida ikki qaror kelganda, server faqat birinchi qonuniy o‘tishni bajaradi. Arxivlash yoki admin yashirish kutayotgan so‘rovlarni yopadi va cheklangan PDFga kirishni bekor qiladi. Ishtirokchi bloklansa, shu hisob orqali yangi so‘rovlar hamda kontakt va PDFga kirish to‘xtaydi. Allaqachon ko‘rilgan kontaktni foydalanuvchi qurilmasidan qaytarib olib bo‘lmaydi.

## 6. Kabinet, bildirishnoma va admin

- **Asoschi kabineti:** holat bo‘yicha loyiha filtrlari, yangi loyiha, moderatsiya sababi, kiruvchi so‘rovlar va kutilayotgan so‘rovlar soni. Arxivlashdan avval oqibat tushuntiriladi.
- **Investor kabineti:** saqlangan loyihalar va so‘rovlar. Olib tashlangan loyiha saqlangan ro‘yxatda «Hozir mavjud emas» deb chiqadi va kartani o‘chirish mumkin.
- **Bildirishnomalar:** yangi so‘rov, qaror, moderatsiya natijasi. Joriy tabda ruxsatga bog‘langan jonli yangilanish. Ulanish qaytganda ro‘yxat serverdan yangilanadi. Bildirishnoma tegishli obyektga olib boradi va o‘qilgan deb belgilanadi. Email xabarlari keyingi relizda sozlanadi.
- **Admin:** moderatsiya navbatini ochadi, versiyani ko‘radi, e’lon qiladi yoki sabab bilan qaytaradi. Shikoyat sabablari — spam, chalg‘ituvchi kontent, huquqbuzarlik va boshqa. Admin ko‘rib chiqadi, sabab kiritib loyiha yoki foydalanuvchini cheklaydi va ishni yopadi. Admin amallari, obyekt, vaqt va sabab auditga yoziladi.
- Ko‘p marta bosishni cheklash uchun yozuvchi tugmalar so‘rov davomida bloklanadi. Muvaffaqiyat yoki xato bildirishnomasi klaviatura va ekran o‘quvchisida ham ishlaydi.

## 7. Dizayn va qulaylik

- Mobil, planshet va desktop. Tekshiruv kengliklari — 360, 768 va 1440 px. Desktopda katalog filtrlari yon panelda, mobil ekranda ochiladigan panelda.
- Interfeys komponentlari — loyiha kartasi, holat belgisi, filtr, modal, tasdiqlash oynasi, bildirishnoma, skeleton, bo‘sh sahifa va fayl yuklash.
- Hover, fokus, bosilgan va yuklanayotgan holatlar farqlanadi. Holat matn bilan ifodalanadi. Modal Escape bilan yopiladi, fokus uni ochgan tugmaga qaytadi.
- Asosiy amallar mobil qurilmada kamida 44×44 px. Kontrast WCAG 2.2 AA mezoniga yo‘naltiriladi. Klaviatura navigatsiyasi, label va foydalanuvchining kamaytirilgan animatsiya sozlamasi qo‘llanadi.
- Oddiy o‘zbekcha matnlar, lotin yozuvi, UZS/USD alohida ko‘rinishi. Sana va raqamlar foydalanuvchi tiliga mos formatlanadi. Tarjimalar interfeys kodidan ajratiladi.

## 8. Texnik arxitektura

**Frontend:** React, Vite, TypeScript, Tailwind CSS va React Router. **Backend:** Supabase Auth, PostgreSQL, Storage va bildirishnoma uchun Supabase Realtime. **Joylash:** frontend uchun Netlify yoki Vercel, backend uchun Supabase. Ishlab chiqish, sinov va ishlab turgan muhit alohida sozlanadi.

| Jadval | Asosiy ma’lumot |
|---|---|
| profiles | user_id, rol, ism, bio, hudud, ommaviy havolalar, holat |
| profile_contacts | user_id, kontakt turi va qiymati, ulashish tanlovi |
| investor_preferences | user_id, soha/bosqich tanlovlari, min/max va valyuta |
| startups | id, owner_id, slug, holat, published_version_id, created_at |
| startup_versions | id, startup_id, maydonlar, moderatsiya holati, reviewer_id, sabab, published_at |
| startup_assets | id, version_id, object_key, turi, hajmi, ko‘rinish |
| categories | id, slug, nom, faol holat |
| favorites | investor_id, startup_id, created_at, noyob juftlik |
| contact_requests | id, startup_id, investor_id, founder_id, xabar, holat, expiry_at, decided_at |
| request_contacts | request_id, egasi, tasdiqlangan kontakt qiymati, revoked_at |
| notifications | recipient_id, turi, entity_id, read_at, created_at |
| reports | reporter_id, startup_id, sabab, holat, admin qarori |
| audit_logs | actor_id, action, entity_id, reason, created_at |

Aloqa holatini o‘zgartirish va bildirishnoma yozish bitta tranzaksiyada ishlaydi. Qoralama yangilanishi versiya raqami bilan tekshiriladi. Jadval darajasida tashqi kalitlar, noyob cheklovlar va katalog/qidiruv indekslari bo‘ladi. Pul qiymati aniq son turida saqlanadi, valyuta alohida yoziladi. Sana-vaqtlar UTC’da saqlanadi.

| Operatsiya | Ruxsat va shart |
|---|---|
| Katalogni o‘qish | Hammasi, faqat tasdiqlangan faol versiyalar |
| Qoralama yaratish yoki yuborish | Asoschi, faqat o‘z loyihasi |
| So‘rov yuborish yoki bekor qilish | Investor, o‘z so‘rovi va ruxsat etilgan holat |
| So‘rovni hal qilish | Loyiha egasi, faqat kutilayotgan so‘rov |
| PDF havolasini olish | Server ko‘rinish, loyiha holati va investor ruxsatini tekshiradi |
| Moderatsiya amali | Admin, sabab va audit bilan |

## 9. Xavfsizlik va ekspluatatsiya

- RLS har bir jadvalda rol va egani tekshiradi. Ochiq katalog faqat ommaviy maydonlarni qaytaradi. Shaxsiy aloqa va so‘rov matni faqat ruxsatli taraflarga beriladi. Admin maxfiy ma’lumotlarni faqat moderatsiya uchun zarur bo‘lgan doirada ko‘radi. Maxfiy server kaliti brauzerga chiqmaydi.
- Tizim yuklamaning hajmi va haqiqiy fayl turini serverda tekshiradi. PDF xususiy fayl omborida turadi. Ruxsat tekshirilgach qisqa muddatli havola beriladi. Yuklama tugamaguncha hujjatga murojaat ochilmaydi. Yuklanmagan yoki bog‘lanmagan obyektlar avtomatik tozalanadi.
- Forma maydonlari serverda qayta tekshiriladi. Xabarlar va tavsif oddiy matn sifatida chiqariladi. So‘rov boshlang‘ich limiti — har investor uchun 24 soatda 10 ta. Takroriy yuborishlar bitta natijaga birlashtiriladi.
- HTTPS, admin uchun ko‘p bosqichli autentifikatsiya, audit va xatolar monitoringi. Loglarda token, kontakt va xabar matni saqlanmaydi. Hisobni o‘chirish oqimi loyiha va shaxsiy ma’lumotlarni yopadi, auditga oid saqlash davri ishga tushirish oldidan tasdiqlanadi.
- Sinov hajmi — 1 000 e’lon qilingan loyiha. Katalog so‘rovining 95 foizi sinov muhitida 1 soniyadan tez bajarilishi maqsad qilinadi. Mobil katalogda LCP maqsadi — 2,5 soniya. Rasm o‘lchamlari mos beriladi, og‘ir materiallar talab bo‘yicha yuklanadi.
- Migratsiyalar versiyalanadi. Kundalik backup va sinov muhitida qayta tiklash tekshiruvi ko‘zda tutiladi. Ochiq relizdan oldin foydalanish shartlari, maxfiylik siyosati va yordam manzili tayyorlanadi.

## 10. Ishlab chiqish tartibi va qabul mezonlari

| Bosqich | Natija |
|---|---|
| 1. Asos | Figma navigatsiya va asosiy sahifalar, auth, rollar, DB migratsiyalari, ruxsatlar |
| 2. Startaplar | Bosqichli forma, qoralama, PDF, moderatsiya, ochiq katalog va tafsilot |
| 3. Investor oqimi | Saqlash, aloqa so‘rovi, qaror, kontakt va bildirishnomalar |
| 4. Beta | Mobil va klaviatura sinovlari, ruxsatlar sinovi, monitoring va demo ma’lumotlar |
| 5. Keyingi reliz | Platforma ichidagi chat, investor verifikatsiyasi, taqvim, tavsiyalar va qo‘shimcha tillar |

### Ishlaydigan reliz uchun tekshiruv

1. Mehmon katalogni ko‘radi va filtrlaydi. Himoyalangan amal uchun kirgach, aynan o‘sha loyiha sahifasiga qaytadi.
2. Asoschi qoralama ochadi, sahifani yangilagach oxirgi saqlangan qiymatlarni ko‘radi va tekshiruvga yuboradi. Majburiy maydon yoki yaroqsiz fayl bo‘lsa, tizim aniq sabab beradi.
3. Admin tasdiqlamaguncha loyiha mehmon, investor va bevosita URL orqali ko‘rinmaydi. Tasdiqlangach katalogda chiqadi. Tahrir tasdiqlanguncha eski versiya ochiq qoladi.
4. Investor loyiha saqlaydi, sahifani yangilaydi va saqlangan yozuvni ko‘radi. Saqlashni olib tashlaganda ro‘yxat yangilanadi.
5. Investor ikki marta yuborsa ham bitta so‘rov yaratiladi. Asoschi bildirishnoma oladi. Ruxsatsiz hisob so‘rovni bevosita o‘qish yoki hal qilishga uringanda server rad etadi.
6. Rad qilingan yoki bekor qilingan so‘rov kontaktlarni ochmaydi. Qabul qilingan so‘rov kontakt va cheklangan PDFni faqat tegishli shaxslarga ochadi. Arxivdan keyingi yangi PDF so‘rovi rad etiladi.
7. Katalog URL’i yangi tabda ayni filtrlarni tiklaydi. 360 px ekranda keraksiz gorizontal aylantirish yo‘q. Forma, filtr va modallar klaviatura bilan bajariladi.
8. Tarmoq uzilishi, kechikish, takroriy tasdiqlash, muddati tugagan seans va server xatosida interfeys foydalanuvchiga yo‘l ko‘rsatadi. Bir xil so‘rov xavfsiz qayta yuboriladi.

**Beta kuzatuvi:** tasdiqlangan loyihalar, aktiv investorlar, yuborilgan va qabul qilingan so‘rovlar, so‘rovga birinchi javobgacha o‘tgan vaqt. Analitikaga shaxsiy kontakt va xabar matni uzatilmaydi.

**Topshirish tarkibi:** Figma dizayni, frontend va migratsiyalar yozilgan Git repo, muhit o‘zgaruvchilari namunasi, demo hisoblar, ishga tushirish yo‘riqnomasi va qabul sinovlari natijalari.
