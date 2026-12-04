# StartupHub UZ 4.0

Startap asoschilari va investorlar uchun platforma. Frontend React, Vite, TypeScript va Tailwind CSS’da. API Node.js, baza SQLite’da.

## Lokal demo

Node.js 22.13 yoki yangiroq versiya kerak. ZIP arxivni oching.

```bash
cd StartupHub_UZ_v4
npm run demo
```

[http://127.0.0.1:8000](http://127.0.0.1:8000) manzilini oching. Arxivdagi tayyor `dist/` build bilan demo uchun npm paketlarini o‘rnatish talab qilinmaydi. Port band bo‘lsa `npm run demo -- --port 8100` deb ishga tushiring.

| Rol | Email |
|---|---|
| Asoschi | asoschi@demo.uz |
| Investor | investor@demo.uz |
| Admin | admin@demo.uz |

Demo paroli `StartupHub123!`. Asoschi hisobida **Kabinet → Loyihalarim** bo‘limidan **Mahalla Ustasi** va **SuvNavbat** qoralamalarini topasiz.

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

ZIP lokal ishga tushirishga sozlangan. Ochiq joylash uchun hosting, HTTPS va haqiqiy admin hisobi kerak. Email tasdiqlash va parolni tiklash bu versiyaga kiritilmagan.
# startupuz
