"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu, X } from "lucide-react";
import { UserButton, useUser } from "@clerk/clerk-react";
import { useMutation } from "convex/react";
import { motion } from "motion/react";
import { api } from "@/convex/_generated/api";
import Features from "@/components/features";
import Pricing from "./pricing";
import Footer from "@/components/footer";

export default function Home() {
  const { user } = useUser();
  const router = useRouter();
  const createUser = useMutation(api.user.createUser);

  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    void createUser({
      email: user.primaryEmailAddress?.emailAddress as string,
      userName: (user.firstName as string) || "Reader",
      imageUrl: user.imageUrl as string,
    });
  }, [user, createUser]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleGetStarted = () => {
    if (user) {
      router.push("/dashboard");
    } else {
      router.push("/sign-in");
    }
  };

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      {/* 1. Navbar */}
      <header
        className={`sticky top-0 z-50 bg-[var(--bg)]/85 backdrop-blur-md transition-colors duration-200 ${
          scrolled ? "border-b border-[var(--hairline)]" : "border-b border-transparent"
        }`}
      >
        <nav className="mx-auto flex max-w-[1100px] items-center justify-between px-6 py-4">
          <Link
            href="/"
            className="font-serif text-2xl font-medium tracking-tight text-[var(--ink)]"
          >
            कागज़
          </Link>

          {/* Desktop nav */}
          <div className="hidden items-center gap-6 sm:flex">
            <button
              type="button"
              onClick={() => scrollToSection("features")}
              className="text-sm text-[var(--ink-muted)] transition-colors duration-200 hover:text-[var(--ink)] cursor-pointer"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("pricing")}
              className="text-sm text-[var(--ink-muted)] transition-colors duration-200 hover:text-[var(--ink)] cursor-pointer"
            >
              Pricing
            </button>
            {!user ? (
              <>
                <Link
                  href="/sign-in"
                  className="text-sm text-[var(--ink-muted)] transition-colors duration-200 hover:text-[var(--ink)]"
                >
                  Log in
                </Link>
                <Link
                  href="/sign-up"
                  className="inline-flex min-h-[40px] items-center rounded-[10px] bg-[var(--brand)] px-4 py-2 text-sm font-medium text-white transition-all duration-200 hover:-translate-y-px hover:bg-[var(--brand-hover)]"
                >
                  Get started
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/dashboard"
                  className="inline-flex min-h-[40px] items-center rounded-[10px] bg-[var(--brand)] px-4 py-2 text-sm font-medium text-white transition-all duration-200 hover:-translate-y-px hover:bg-[var(--brand-hover)]"
                >
                  Dashboard
                </Link>
                <UserButton />
              </>
            )}
          </div>

          {/* Mobile menu toggle */}
          <div className="flex items-center gap-2 sm:hidden">
            {user && <UserButton />}
            <button
              type="button"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="grid h-11 w-11 place-items-center rounded-[10px] text-[var(--ink)] transition-colors hover:bg-[var(--brand-soft)] cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" strokeWidth={1.5} />
              ) : (
                <Menu className="h-5 w-5" strokeWidth={1.5} />
              )}
            </button>
          </div>
        </nav>

        {/* Mobile menu drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[var(--hairline)] bg-[var(--bg)] px-6 py-4 sm:hidden">
            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => scrollToSection("features")}
                className="flex min-h-[44px] items-center text-left text-base text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                Features
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("pricing")}
                className="flex min-h-[44px] items-center text-left text-base text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                Pricing
              </button>
              {!user ? (
                <>
                  <Link
                    href="/sign-in"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-[44px] items-center text-base text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  >
                    Log in
                  </Link>
                  <Link
                    href="/sign-up"
                    onClick={() => setMobileMenuOpen(false)}
                    className="mt-2 inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-[var(--brand)] px-[22px] py-3 text-sm font-medium text-white transition-colors hover:bg-[var(--brand-hover)]"
                  >
                    Get started
                  </Link>
                </>
              ) : (
                <Link
                  href="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="mt-2 inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-[var(--brand)] px-[22px] py-3 text-sm font-medium text-white transition-colors hover:bg-[var(--brand-hover)]"
                >
                  Dashboard
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <main>
        {/* 2. Hero (centered) */}
        <section className="mx-auto max-w-[1100px] px-6 py-16 text-center sm:py-24">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="mx-auto max-w-[720px]"
          >
            <h1 className="font-serif text-[40px] font-normal leading-[1.1] tracking-[-0.02em] text-[var(--ink)] sm:text-[64px] sm:font-medium">
              Your intelligent notebook for any document.
            </h1>

            <p className="mx-auto mt-6 max-w-[60ch] text-[16px] leading-[1.7] text-[var(--ink-muted)] sm:text-[17px]">
              Write, organize, and ask questions. Kagaz turns your notes into
              answers.
            </p>

            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-6">
              <button
                type="button"
                onClick={handleGetStarted}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[10px] bg-[var(--brand)] px-[22px] py-3 text-[15px] font-medium text-white transition-all duration-200 hover:-translate-y-px hover:bg-[var(--brand-hover)] sm:w-auto cursor-pointer"
              >
                Get started free
              </button>

              <Link
                href="/video"
                className="inline-flex min-h-[44px] items-center text-[15px] text-[var(--ink)] underline decoration-[var(--brand)] underline-offset-4 transition-colors duration-200 hover:text-[var(--brand)]"
              >
                See how it works
              </Link>
            </div>
          </motion.div>
        </section>

        {/* 3 & 4. Highlights + Feature Showcase */}
        <Features />

        {/* Pricing */}
        <Pricing />

        {/* 5. Call to action */}
        <section className="mx-auto max-w-[1100px] px-6 py-16 sm:py-24">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="flex flex-col items-start justify-between gap-6 rounded-[16px] bg-[var(--brand-soft)] px-6 py-10 sm:flex-row sm:items-center sm:px-12 sm:py-16"
          >
            <p className="max-w-[640px] font-serif text-[28px] font-medium leading-[1.2] text-[var(--ink)] sm:text-[36px]">
              Keep your documents and thoughts on the same page.
            </p>

            <button
              type="button"
              onClick={handleGetStarted}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-[10px] bg-[var(--brand)] px-[22px] py-3 text-[15px] font-medium text-white transition-all duration-200 hover:-translate-y-px hover:bg-[var(--brand-hover)] cursor-pointer"
            >
              Get started free
            </button>
          </motion.div>
        </section>
      </main>

      {/* 6. Footer */}
      <Footer />
    </div>
  );
}
