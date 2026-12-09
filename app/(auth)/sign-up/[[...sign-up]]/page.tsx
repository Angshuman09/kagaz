import Link from "next/link";
import { SignUp } from "@clerk/nextjs";

export default function Page() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] px-6 py-6">
      <header className="mx-auto w-full max-w-[1100px]">
        <Link
          href="/"
          className="font-serif text-2xl font-medium tracking-tight text-[var(--ink)]"
        >
          कागज़
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center py-8">
        <SignUp
          appearance={{
            variables: {
              colorPrimary: "#5B7F6B",
              colorBackground: "#FFFFFF",
              colorText: "#1C1C1A",
              colorTextSecondary: "#6B6B66",
              borderRadius: "10px",
            },
            elements: {
              card: "border border-[#E8E6E1] shadow-[0_1px_2px_rgba(0,0,0,0.04)] rounded-[16px]",
            },
          }}
        />
      </main>
    </div>
  );
}
