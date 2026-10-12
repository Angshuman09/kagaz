"use client";
import { StarIcon } from "lucide-react";
import { GithubIcon } from "lucide-react";
import Link from "next/link";
import { UserButton, useUser } from "@clerk/clerk-react";
import { useRouter } from "next/navigation";
import Pricing from "./pricing";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useEffect } from "react";
import { Playfair_Display } from "next/font/google";
import Footer from "@/components/footer";
import Features from "@/components/features";
import Faq from "@/components/faq";
import { motion, type Variants } from "motion/react";

const elegantFont = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

const MotionLink = motion(Link);

const pills = ["Lightning fast", "Secure & private", "AI-powered"];

const pillContainer: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.35 } },
};

const pillItem: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" } },
};

export default function Home() {
  const { user } = useUser();
  const router = useRouter();

  const createUser = useMutation(api.user.createUser);
  // console.log(user)
  useEffect(() => {
    user && checkUser();
  }, [user]);

  const checkUser = async () => {
    const result = await createUser({
      email: user?.primaryEmailAddress?.emailAddress as string,
      userName: user?.firstName as string,
      imageUrl: user?.imageUrl as string,
    });

    console.log(result);
  };

  const handleGetStarted = async () => {
    if (user) {
      router.push("/dashboard");
    } else {
      router.push("/sign-in");
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };
  return (
    <div className="min-h-screen bg-[#FAFAFA] text-slate-800">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#FAFAFA]/95 backdrop-blur-sm border-b border-slate-200/50">
        <nav className="container mx-auto px-4 sm:px-6 py-3 sm:py-4 flex justify-between items-center max-w-6xl">
          <div
            onClick={() => router.push("/")}
            className="text-xl sm:text-2xl font-semibold text-slate-900 cursor-pointer"
          >
            कागज़
          </div>
          <div className="flex gap-2 sm:gap-4 items-center">
            <button
              onClick={() => scrollToSection("features")}
              className="hidden sm:block text-slate-600 hover:text-slate-900 transition-colors text-xs sm:text-sm font-medium cursor-pointer"
            >
              Features
            </button>
            <button
              onClick={() => scrollToSection("faq")}
              className="hidden sm:block text-slate-600 hover:text-slate-900 transition-colors text-xs sm:text-sm font-medium cursor-pointer"
            >
              FAQ
            </button>
            <button
              onClick={() => scrollToSection("pricing")}
              className="text-slate-600 hover:text-slate-900 transition-colors text-xs sm:text-sm font-medium cursor-pointer"
            >
              Pricing
            </button>
            {!user ? (
              <>
                <button
                  onClick={() => router.push("/sign-in")}
                  className="px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  Log in
                </button>
                <button
                  onClick={() => router.push("/sign-up")}
                  className="px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium bg-slate-900 text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                >
                  Get started
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => router.push("/dashboard")}
                  className="px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium bg-slate-900 text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                >
                  Dashboard
                </button>

                <UserButton />
              </>
            )}
          </div>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 sm:px-6 py-12 sm:py-20 text-center max-w-4xl">
        <MotionLink
          href="https://github.com/Angshuman09/kagaz"
          target="_blank"
          rel="noopener noreferrer"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="group inline-flex items-center gap-2 px-3 py-1.5 mb-6 sm:mb-8 bg-white border border-slate-200 rounded-full text-xs font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all"
        >
          <GithubIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-beat transition-colors" />

          <span className="hidden sm:inline">Star on GitHub</span>
          <span className="sm:hidden">Star us</span>

          <div className="w-px h-4 bg-black/10"></div>

          <StarIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-colors text-yellow-400 group-hover:fill-yellow-400" />
        </MotionLink>

        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08, ease: "easeOut" }}
          className="text-3xl sm:text-5xl md:text-6xl font-bold mb-4 sm:mb-6 text-slate-900 tracking-tight leading-tight px-2 font-(family-name:var(--font-outfit))"
        >
          Your{" "}
          <span
            className={`text-[#D4AF37] text-[1.08em] font-(family-name:var(--font-outfit))`}
          >
            intelligent
          </span>{" "}
          notebook <br className="hidden sm:block" />
          <span className="sm:hidden">for </span>
          <span className="hidden sm:inline">for any </span>document.
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.16, ease: "easeOut" }}
          className="text-base sm:text-lg text-slate-600 mb-8 sm:mb-10 max-w-2xl mx-auto leading-relaxed px-4"
        >
          Write, organize, and ask questions. Kagaz turns your notes into
          answers.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.24, ease: "easeOut" }}
          className="flex flex-col sm:flex-row gap-3 justify-center px-4"
        >
          <button
            onClick={handleGetStarted}
            className="px-6 py-3 bg-slate-900 text-white font-medium rounded-lg hover:bg-slate-800 transition-all text-sm w-full sm:w-auto cursor-pointer"
          >
            Get started free →
          </button>
          <button
            onClick={() => router.push("/video")}
            className="px-6 py-3 bg-white text-slate-700 font-medium rounded-lg hover:bg-slate-50 border border-slate-200 transition-all text-sm w-full sm:w-auto cursor-pointer"
          >
            See how it works
          </button>
        </motion.div>

        {/* Simple Feature Pills */}
        <motion.div
          variants={pillContainer}
          initial="hidden"
          animate="show"
          className="flex flex-wrap gap-2 sm:gap-3 justify-center mt-8 sm:mt-12 px-4"
        >
          {pills.map((pill) => (
            <motion.div
              key={pill}
              variants={pillItem}
              whileHover={{ y: -2 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="px-3 sm:px-4 py-2 bg-white border border-black/10 rounded-full text-xs sm:text-sm text-black flex items-center gap-2
                transition-colors hover:shadow-sm hover:border-black/20"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]"></span>
              <span className="whitespace-nowrap">{pill}</span>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Features Section */}
      <Features />

      {/* FAQ Section */}
      <Faq />

      {/* Pricing Section */}
      <Pricing />
      {/* Footer */}
      <Footer />
    </div>
  );
}
