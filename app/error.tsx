'use client'
export default function ErrorBoundary({reset}:{reset:()=>void}){
 return <main className="lost" dir="rtl"><img width="75" src="/z.svg" alt="Z"/><h1>تعذّر تحميل الصفحة</h1><button className="action" onClick={reset}>إعادة المحاولة</button><a href="/">العودة إلى الرئيسية</a></main>
}
