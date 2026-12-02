# SpendWise

Хувийн санхүүгээ бүртгэх, орлого зарлагаа хянах Next.js demo v1.

## Demo v1-ийн үндсэн урсгал

1. **Тойм** — үлдэгдэл, орлого/зарлага, сарын төсөв болон сүүлийн гүйлгээг харах.
2. **Гүйлгээ нэмэх** — зарлага эсвэл орлого сонгох → нэр, ангилал, дүн, огноо оруулах → хадгалах.
3. **Гүйлгээ хянах** — жагсаалт нээх → орлого/зарлагаар шүүх → нэр, ангиллаар хайх → гүйлгээг устгах.
4. **Төсөв харах** — сарын ангилал тус бүрийн төсөв, зарцуулалт, үлдэгдлийг харах.
5. **Бүртгэл** — Supabase тохируулсан үед имэйлээр бүртгүүлэх/нэвтрэх; тохируулаагүй үед demo горимд төхөөрөмж дээр хадгалах.

## Ажиллуулах

```bash
npm install
npm run dev
```

`.env.example` файлыг `.env.local` болгон хуулж, Supabase холбох бол URL болон anon key-гээ оруулна. Дараа нь `supabase/migrations/001_initial_schema.sql`-ийг Supabase SQL Editor дээр ажиллуулна.

Supabase тохируулаагүй үед demo гүйлгээнүүд болон шинээр оруулсан мэдээлэл тухайн browser-ийн `localStorage`-д хадгалагдана. Supabase тохируулсан үед browser client нь Supabase-тай шууд холбогдоно; хүснэгтийн Row Level Security хэрэглэгчдийн мэдээллийг тусгаарлана.

## GitHub Pages deploy

`main` руу push хийхэд GitHub Actions static export үүсгэж Pages-д байршуулна. Repository-ийн Actions secrets-д `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` нэмснээр Pages хувилбар Supabase ашиглана; secrets байхгүй бол localStorage demo горим ажиллана. Supabase Auth тохируулж байгаа бол Site URL болон redirect URL-д `https://undrmdlgrbtr-cloud.github.io/SpendWise/`-г нэмнэ.

## Технологи

- Frontend: React, Next.js App Router, TypeScript
- Hosting: GitHub Pages (Next.js static export)
- Өгөгдөл ба auth: Supabase browser client, PostgreSQL Row Level Security

GitHub Pages нь Node.js API ажиллуулахгүй. Node.js API шаардлагатай бол backend-ийг Vercel/Render зэрэг серверт тусад нь deploy хийх хэрэгтэй.

## Demo v1-д хамаарахгүй

Олон валют, банкны дансны автомат холболт, тогтмол гүйлгээ, төсөв засах/нэмэх, экспорт болон санхүүгийн зөвлөгөө.
