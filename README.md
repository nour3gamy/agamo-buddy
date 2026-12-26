# Agamo Desktop Buddy (Windows PC Edition)

برنامج شخصية **Agamo** بستايل 8-bit على سطح المكتب لويندوز، مبني بـ **Electron + HTML/CSS/JS** مع طقس **إسكندرية** وكلام بالمصري والإنجليزي.

## طريقة التشغيل (في Git Bash أو PowerShell)
1. تأكد إن **Node.js LTS** متثبت على جهازك.
2. فك ضغط الملف وافتح الفولدر في التيرمينال.
3. ثبّت المكتبات (ممكن تستخدم `pnpm` أو `npm`):
```bash
pnpm install
```
أو:
```bash
npm install
```
4. شغّل البرنامج:
```bash
pnpm start
```
أو:
```bash
npm start
```

## تحويله لملف exe (اختياري)
```bash
npm run package
```
هتلاقي النسخة الجاهزة جوه فولدر `dist/`. (لو طلعلك تحذير Windows SmartScreen في أول تشغيل اضغط **More info** ثم **Run anyway**).

## تعديل الكلام
تقدر تعدّل أي كلام أو إفيهات أو أسئلة بسهولة من ملف `lines.js` من غير ما تلمس باقي الكود.
