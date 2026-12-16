# StartupHub UZ 5.0

Startap asoschilari va investorlar uchun platforma. Frontend React, Vite, TypeScript va Tailwind CSS’da. API Node.js, baza SQLite’da.

## Lokal demo

Node.js 22.13 yoki yangiroq versiya kerak. Loyiha ildizida bajaring.

```bash
npm ci
npm run build
npm run demo
```

[http://127.0.0.1:8000](http://127.0.0.1:8000) manzilini oching. Port band bo‘lsa `npm run demo -- --port 8100` deb ishga tushiring.

| Rol | Email |
|---|---|
| Asoschi | asoschi@demo.uz |
| Investor | investor@demo.uz |

Lokal asoschi va investor demo paroli `StartupHub123!`. Asoschi hisobida **Kabinet → Loyihalarim** bo‘limidan **Mahalla Ustasi** va **SuvNavbat** qoralamalarini topasiz.

## Kodni o‘zgartirish

Birinchi terminalda backendni ishga tushiring.

```bash
npm ci
npm run api
```

Ikkinchi terminalda frontendni ishga tushiring.

```bash
npm run dev
```

Vite odatda [http://127.0.0.1:5173](http://127.0.0.1:5173) manzilida ochiladi va API so‘rovlarini 8000-portga yo‘naltiradi. Frontend o‘zgartirilgach, `npm run build` TypeScript tekshiruvini bajaradi va `dist/` papkasini qayta yig‘adi. `npm test` serverdagi so‘rov, chat, moderatsiya va fayl ruxsatlarini tekshiradi.

## Asosiy oqimlar

- Asoschi g‘oyani qoralama saqlaydi, PDF yuklaydi va moderatsiyaga yuboradi.
- Investor katalogdan mos loyiha topib saqlaydi. Saqlangan loyihalardan uchtagachasini katalogda yonma-yon taqqoslaydi.
- Asoschi investor katalogidan hamkor topib, unga e’lon qilingan loyihasini yuboradi. Investor ham asoschiga loyiha sahifasidan bog‘lanish so‘rovi yuborishi mumkin.
- Ikkinchi tomon qabul qilgach, suhbat va rozilik berilgan kontaktlar ochiladi. Chat oxirgi 100 xabarni ko‘rsatadi va 2,5 soniyada yangilanadi.

## Fayllar va ma’lumotlar

- `src/` — React sahifalari, shakllar, umumiy komponentlar va dizayn.
- `server.js`, `schema.sql` — sessiyalar, ruxsatlar, HTTP API va baza sxemasi.
- `demo.json`, `drafts.json` — lokal demo yozuvlari.
- `dist/` — ishga tushirishga tayyor frontend build.
- `TZ.md` — dastlabki texnik topshiriq. Joriy ishlatish tartibi shu README’da.

Baza server ishga tushganda `startuphub.db` nomi bilan yaratiladi. Eski loyiha va hisoblarni ko‘chirish uchun ikkala serverni to‘xtating, avvalgi bazaning xavfsiz zaxira nusxasini olib yangi papkaga `startuphub.db` nomi bilan qo‘ying. SQLite jadvallari ishga tushishda tekshiriladi. `npm run demo` joriy demo yozuvlarini takrorlamaydi.

[Render Free va Supabase rejasi](DEPLOYMENT.md). Ochiq joylash uchun hosting, HTTPS va haqiqiy admin hisobi kerak. Email tasdiqlash va parolni tiklash bu versiyaga kiritilmagan.
# startupuz

Admin avtomatik berilmaydi. Yangi admin uchun alohida email va 12–128 belgili noyob parolni lokal `.env` faylida `STARTUPHUB_ADMIN_EMAIL` hamda `STARTUPHUB_ADMIN_PASSWORD` orqali belgilang. `node --env-file=.env server.js --demo` bilan birinchi marta ishga tushiring. Mavjud hisobning roli yoki paroli o‘zgarmaydi. Eski standart admin paroli bloklangan. Sessiya formati yangilangani uchun qayta kirish kerak.

## Grant Edition baholash usuli

- Moslik 100 ball. Soha 35, bosqich 25, investitsiya oralig‘i 25, hudud 15. Yonma-yon bosqichlar 13, chegaraga 35% gacha yaqin summa 12 ball beradi. Turli valyutalar konvertatsiya qilinmaydi. Investor barcha bosqichlarni tanlasa 25 ball, maqsadli hudud tanlamagan bo‘lsa mos profil shahri 12 ball beradi.
- Tayyorlik 100 ball. Muammo va yechim 20, prototip va demo 25, biznes model 15, jamoa 15, bozor 10, PDF 15. Baholash matn uzunligi va mavjud maydonlarga tayanadi. Faktlar mustaqil tasdiqlanmaydi. Natija investitsiya olish ehtimolini bildirmaydi.
- Ko‘rsatkichlar bazadagi yozuvlardan hisoblanadi. Demo rejimida namuna yozuvlari ham hisobga kiradi.

## Brauzer sinovi

Builddan so‘ng Playwright mavjud bo‘lsa `node scripts/browser.cjs` buyrug‘ini bajaring. Tizim Chromium uchun `CHROMIUM_PATH` orqali bajariluvchi fayl manzilini ko‘rsating. Test alohida vaqtinchalik bazadan foydalanadi.
