import Navbar from "@/components/nav/navbar";
// import { getDictionary } from "@/lib/lang/getDictionary";
// import { ValidLocale } from "@/lib/lang/i18n";

// export default async function AuthLayout({ children, params }: { children: React.ReactNode, params: { lang: ValidLocale } }) {
export default async function AuthLayout({ children }: { children: React.ReactNode }) {
    // const { lang } = await params
    // const dict = await getDictionary(lang)
    return (
        <div className="flex flex-col">
            {/* <Navbar dict={dict} /> */}
            <Navbar />
            <main className="flex items-center justify-center min-h-[calc(100vh-4rem)] pt-16">
                <div className="w-full max-w-2xl px-4">
                    {children}
                </div>
            </main>
        </div>
    );
}