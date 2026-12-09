"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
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
      "Yes. The free plan is $0 forever and includes up to 5 documents and 20 notes. Pro is $20 one-time and unlocks unlimited documents and notes.",
  },
  {
    question: "Is my data private?",
    answer:
      "Your files belong to your account and are only used to answer your questions. You can delete a document at any time and it is removed along with its notes.",
  },
];

const Faq = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="mx-auto max-w-[1100px] px-6 py-16 sm:py-24">
      <div className="max-w-[640px]">
        <h2 className="font-serif text-[28px] font-medium leading-[1.2] text-[var(--ink)] sm:text-[36px]">
          Questions, answered
        </h2>
        <p className="mt-3 text-[16px] leading-[1.7] text-[var(--ink-muted)] sm:text-[17px]">
          The short version of how Kagaz works and what you get.
        </p>
      </div>

      <div className="mt-10 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
        {faqs.map((faq, index) => {
          const isOpen = openIndex === index;
          return (
            <div key={faq.question}>
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : index)}
                aria-expanded={isOpen}
                className="flex min-h-[56px] w-full items-center justify-between gap-4 py-4 text-left cursor-pointer"
              >
                <span className="text-base font-medium text-[var(--ink)]">
                  {faq.question}
                </span>
                <motion.span
                  animate={{ rotate: isOpen ? 45 : 0 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className="shrink-0 text-[var(--ink-muted)]"
                >
                  <Plus className="h-4 w-4" strokeWidth={1.5} />
                </motion.span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    key="content"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: "easeOut" }}
                    className="overflow-hidden"
                  >
                    <p className="max-w-[60ch] pb-5 text-sm leading-[1.7] text-[var(--ink-muted)]">
                      {faq.answer}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default Faq;
