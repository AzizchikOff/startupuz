# StartupHub UZ 5.0 · Render Free demo

Bitta Node.js servisi React buildini va API’ni taqdim etadi. [Render Free](https://render.com/docs/free) lokal fayllarni doimiy saqlamaydi. Servis uyquga ketganda, qayta ishga tushganda yoki yangilanganda hisoblar, chatlar va PDF fayllar yo‘qolishi mumkin. Faqat namuna ma’lumotlarini ishlating. Oracle bo‘yicha avvalgi qo‘llanma `deploy/ORACLE-POSTPONED.md` ichida saqlangan.

## Tasdiqlangan deploy uchun

1. Toza nusxada Node.js 24 bilan `npm ci --include=dev`, `npm test`, `npm run build` va brauzer tekshiruvini bajaring. Git tarkibiga SQLite, WAL, zaxiralar, .env va kalitlar kirmaganini tekshiring.
2. Faqat deploy uchun ruxsat olingach Render’da [Blueprint](https://render.com/docs/blueprint-spec) orqali `render.yaml` ni qo‘llang. Birinchi yaratish deployni boshlaydi. Keyingi avtomatik deploylar o‘chirilgan. Bitta Frankfurt Web Service, Free tarif, disk va qo‘shimcha pullik servislar yo‘qligini tekshiring.
3. Dashboard orqali `STARTUPHUB_ADMIN_EMAIL` va `STARTUPHUB_ADMIN_PASSWORD` uchun alohida maxfiy qiymatlar kiriting. Demo paroli avtomatik yaratiladi. Administratorga boshqa parol kerak. Eski bazada bu sozlamalar parolni almashtirmaydi. Maxfiy qiymatlarni VITE_ o‘zgaruvchilariga yozmang.
4. Build `npm ci --include=dev && npm run build`, start `node server.js --demo`. HOST 0.0.0.0, PORT platformadan keladi. SQLite fayli `/tmp/startuphub.db`. Standart demo paroli production rejimida qabul qilinmaydi.
5. HTTPS orqali `/api/health` uchun 200 va connected, `/`, `/startaplar/1` va JS/CSS uchun 200 kuting. Demo ogohlantirishini, login va logoutni, Secure cookie, uchta rol ruxsatlarini, admin statistikasi va PDF maxfiyligini tekshiring. Tashqi Origin bilan yozish 403 qaytarishi kerak. Proxy ortida IP limitini va sovuq start vaqtini tekshiring.
6. Nosozlikda oldingi tasdiqlangan buildga qayting. Kod rollbacki lokal SQLite ma’lumotini tiklamaydi.

## Keyingi bosqich · Supabase Free

Hozir PostgreSQL adapteri mavjud emas. DATABASE_URL o‘zi bazani almashtirmaydi. Arxitektura o‘zgarishi alohida tasdiqlanadi.

1. Lokal SQLite rejimini saqlang. Serverda [Supabase ulanishi](https://supabase.com/docs/guides/database/connecting-to-postgres) uchun TLS va kichik pg pool ishlating. PostgreSQL ishlamasa lokal bazaga avtomatik o‘tmang. Migratsiya va ilova rollarini ajrating. Ochiq sxemalarda [RLS va minimal ruxsatlarni](https://supabase.com/docs/guides/database/secure-data) tekshiring.
2. SQLite online backup orqali WAL bilan konsistent nusxa oling. Nusxada integrity_check va foreign_key_check bajaring. Har jadval sonini, ID va fayl SHA-256 qiymatlarini saqlang. Tiklashni alohida katalogda sinang.
3. Avval izolyatsiyalangan bazada importni mashq qiling. Foydalanuvchilar va parol xeshlarini, keyin loyihalar, so‘rovlar, chat va boshqa bog‘liq yozuvlarni ko‘chiring. Sessiyalarni qayta oching. JSONB, UTC vaqtlar, identity sequence, FK va qisman unique indekslarni tekshiring. Har tranzaksiya bitta connection ishlatsin.
4. PDF fayllarni private Storage’ga joylang. Metadata va checksumni bazada saqlang. Yuklab olishda server ruxsatni tekshirsin. [Bepul limitlar](https://supabase.com/pricing) va pauzani kuzating.
5. Yozishni vaqtincha to‘xtating, yakuniy nusxani import qiling. Sonlar, ID, checksum, ruxsatlar, login, chat va qayta ishga tushganda saqlanish testlari o‘tmaguncha yozishni ochmang. Productionda --demo ni olib tashlang.
6. Yozish ochilguncha eski bazaga qaytish mumkin. Keyingi rollbackdan oldin yangi yozuvlarni eksport qilib, farqlarni tekshiring va tiklashni sinang. Asl SQLite faylini saqlang.

## GitHub va Render’da relizni topshirish

1. GitHub repository [AzizchikOff/startupuz](https://github.com/AzizchikOff/startupuz), branch `main`. Pushdan oldin mavjud Render xizmatlari, Blueprint avtomatik sinxronlash va boshqa hosting integratsiyalarini tekshiring. Avtomatik deployni o‘chiring. GitHub’dagi commit lokal relizga mosligini tasdiqlang.
2. Alohida deploy ruxsatidan keyin [Render Blueprint](https://render.com/deploy?repo=https://github.com/AzizchikOff/startupuz) havolasini oching. Muqobil yo‘l — Dashboard → New → Blueprint. GitHub’ni ulang, faqat shu repoga ruxsat bering. Branch `main`, ildizdagi `render.yaml` va commitni tekshiring. CLI ulangan bo‘lsa `render blueprints validate render.yaml` bajaring.
3. Oldindan ko‘rishda faqat bitta `startuphub-uz` Web Service, Node 24, Frankfurt, Free va Auto-Deploy Off bo‘lishi kerak. Pullik resurs ko‘rinsa yaratishni to‘xtating. Blueprint Auto Sync sozlamasini ham alohida o‘chiring. Apply birinchi deployni boshlaydi.
4. Maxfiy parametrlar yuqorida ko‘rsatilgan. Blueprint `NODE_ENV`, `NODE_VERSION`, `HOST`, `STARTUPHUB_SECURE_COOKIE`, `STARTUPHUB_TRUST_PROXY` va `STARTUPHUB_DB` ni belgilaydi. `PORT` ni Render beradi. `STARTUPHUB_DEMO_PASSWORD` avtomatik generatsiya qilinadi. `STARTUPHUB_ADMIN_EMAIL` va `STARTUPHUB_ADMIN_PASSWORD` ni Dashboard’da kiriting. Admin paroli 12–128 belgili va demo parolidan farqli bo‘lsin. Hech birini brauzer buildiga kiritmang.
5. Events va Logs orqali build va health holatini tekshiring. Dashboard bergan HTTPS URL uchun `curl -fsS "$BASE_URL/api/health"` bajaring. Yuqoridagi rol sinovlarini faqat sun’iy ma’lumotlar bilan bajaring. PDF hisob bo‘yicha 60 MB, demo umumiy 200 MB, fayl bo‘yicha 20 MB. Yuklangan, ammo loyihaga biriktirilmagan fayllar ham hisobga kiradi.
6. Xatolikda Dashboard → Events orqali avvalgi muvaffaqiyatli deployni tanlab Rollback bajaring. Agar mavjud bo‘lmasa Manual Deploy → Deploy a specific commit orqali tasdiqlangan xavfsiz commitni tanlang. Dastlabki relizda xavfsiz oldingi build bo‘lmasa servisni Suspend qiling. Eski standart adminli versiyani qayta ochmang.

### Vercel va Render

Render Free xizmatida render.yaml sozlamalarini qo‘llang. STARTUPHUB_PUBLIC_ORIGIN brauzerdagi aniq HTTPS manziliga mos bo‘lsin. Demo uchun faqat sun’iy ma’lumot, @example.test email va sinov hujjatlarini ishlating.

Render bergan manzilda /api/health va /api/bootstrap javoblarini tekshiring. Vercel loyihasida STARTUPHUB_RENDER_ORIGIN qiymatini shu HTTPS manzilga o‘rnating (oxirida / bo‘lmasin). Vercel marshrutlari vercel.json ichida statik berilgan. Backend o‘zgarsa, API destination manzilini ham yangilang. Preview ham shu demo API ga yo‘naltiriladi. Yangi deploydan so‘ng Vercel orqali JSON, sessiya cookie, SPA refresh va PDF ruxsatlarini qayta tekshiring.
