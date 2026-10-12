"use client";
import { useState } from "react";
import { AnimatePresence, motion, type Variants } from "motion/react";
import { Plus } from "lucide-react";

const faqs = [
  {
    question: "What is Kagaz?",
    answer:
      "Kagaz is an intelligent notebook for documents. Upload a PDF, take rich-text notes beside it, and ask questions that get answered from your own file instead of the open web.",
  },
  {
    question: "How does the AI answer my questions?",
    answer:
      "When you upload a file we extract its text, split it into chunks, and generate embeddings. Your question is matched against those chunks, and the most relevant passages are passed to the model, so answers stay grounded in the document.",
  },
  {
    question: "What files can I upload?",
    answer:
      "PDF and text files work today. Very large PDFs can hit model token limits, which means only part of the document gets embedded and answers may miss content near the end of a huge file.",
  },
  {
    question: "Is there a free plan?",
    answer:
      "Yes. The free plan is $0 forever and includes 5 credits and up to 20 notes. Pro is $20 and unlocks unlimited credits, unlimited notes, and priority support.",
  },
  {
    question: "Do I need an account?",
    answer:
      "Yes. Signing in keeps your documents, notes, and credits attached to your library so everything is waiting for you on any device.",
  },
  {
    question: "Is my data private?",
    answer:
      "Your files belong to your account and are only used to answer your questions. You can delete a document at any time and it is removed along with its notes.",
  },
];

const list: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
};

const row: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" } },
};

const Faq = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="container mx-auto px-4 sm:px-6 py-12 sm:py-20 max-w-3xl">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="text-center mb-8 sm:mb-12"
      >
        <span className="inline-flex items-center gap-2 px-3 py-1 mb-4 bg-white border border-slate-200 rounded-full text-[11px] sm:text-xs font-medium text-slate-600">
          <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]"></span>
          FAQ
        </span>
        <h2 className="text-2xl sm:text-3xl font-bold mb-2 sm:mb-3 text-slate-900">
          Questions, answered
        </h2>
        <p className="text-sm sm:text-base text-slate-600">
          The short version of how Kagaz works and what you get.
        </p>
      </motion.div>

      <motion.div
        variants={list}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        className="space-y-3"
      >
        {faqs.map((faq, index) => {
          const isOpen = openIndex === index;
          return (
            <motion.div
              key={faq.question}
              variants={row}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden transition-colors hover:border-slate-300"
            >
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : index)}
                aria-expanded={isOpen}
                className="w-full flex items-center justify-between gap-4 px-4 sm:px-5 py-3.5 sm:py-4 text-left cursor-pointer"
              >
                <span className="text-sm sm:text-base font-medium text-slate-900">
                  {faq.question}
                </span>
                <motion.span
                  animate={{ rotate: isOpen ? 45 : 0 }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                  className="shrink-0 w-6 h-6 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center"
                >
                  <Plus className="w-3.5 h-3.5" />
                </motion.span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    key="content"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.28, ease: "easeInOut" }}
                    className="overflow-hidden"
                  >
                    <p className="px-4 sm:px-5 pb-4 sm:pb-5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {faq.answer}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </motion.div>

      <motion.p
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="text-center text-xs sm:text-sm text-slate-500 mt-6"
      >
        Still curious?{" "}
        <a
          href="https://github.com/Angshuman09/kagaz"
          target="_blank"
          rel="noopener noreferrer"
          className="text-slate-900 font-medium hover:text-[#D4AF37] transition-colors"
        >
          Read the docs on GitHub →
        </a>
      </motion.p>
    </section>
  );
};

export default Faq;
