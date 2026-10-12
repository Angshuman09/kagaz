"use client";
import { motion, type Variants } from "motion/react";
import {
  FileText,
  LayoutGrid,
  MessageSquareText,
  PenLine,
} from "lucide-react";

const features = [
  {
    icon: FileText,
    title: "Upload any PDF",
    description:
      "Drop in a PDF or text file. Kagaz extracts, chunks, and embeds it so your document is ready to question in moments.",
  },
  {
    icon: MessageSquareText,
    title: "Ask your documents",
    description:
      "Chat with any file. Answers are grounded in your document's own content and streamed back as the model reads.",
  },
  {
    icon: PenLine,
    title: "Notes that sit beside the page",
    description:
      "A rich-text editor with headings, highlights, and underlines lives next to your PDF, so context is never a tab away.",
  },
  {
    icon: LayoutGrid,
    title: "One tidy workspace",
    description:
      "Every document lives in a grid with first-page previews. Open, revisit, or delete without digging through folders.",
  },
];

const container: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: "easeOut" },
  },
};

const Features = () => {
  return (
    <section id="features" className="container mx-auto px-4 sm:px-6 py-12 sm:py-20 max-w-6xl">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="text-center mb-8 sm:mb-12"
      >
        <span className="inline-flex items-center gap-2 px-3 py-1 mb-4 bg-white border border-slate-200 rounded-full text-[11px] sm:text-xs font-medium text-slate-600">
          <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]"></span>
          Features
        </span>
        <h2 className="text-2xl sm:text-3xl font-bold mb-2 sm:mb-3 text-slate-900">
          Everything you need to think on paper
        </h2>
        <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto">
          Write, read, and ask in the same place. Kagaz keeps your documents and
          your thoughts side by side.
        </p>
      </motion.div>

      <motion.div
        variants={container}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6"
      >
        {features.map((feature) => (
          <motion.div
            key={feature.title}
            variants={item}
            whileHover={{ y: -4 }}
            transition={{ type: "spring", stiffness: 300, damping: 22 }}
            className="group p-5 sm:p-6 bg-white border border-slate-200 rounded-xl hover:border-slate-300 hover:shadow-lg hover:shadow-slate-200/60 transition-colors"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 mb-4 rounded-lg bg-slate-900 text-white flex items-center justify-center group-hover:bg-[#D4AF37] group-hover:text-black transition-colors duration-300">
              <feature.icon className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <h3 className="text-sm sm:text-base font-semibold text-slate-900 mb-1.5">
              {feature.title}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {feature.description}
            </p>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
};

export default Features;
