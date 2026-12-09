"use client";

import { motion } from "motion/react";

const highlights = [
  {
    title: "Upload any PDF",
    description:
      "Drop in a file and Kagaz extracts and indexes every page in moments.",
  },
  {
    title: "Ask your document",
    description:
      "Get clear answers grounded in your own reading, streamed as you write.",
  },
  {
    title: "Notes beside the page",
    description:
      "Write with calm typography and formatting right next to your PDF.",
  },
];

const Features = () => {
  return (
    <>
      {/* 3. Highlights (3 items max, thin top border, no heavy cards or icons) */}
      <section
        id="features"
        className="mx-auto max-w-[1100px] px-6 py-16 sm:py-24"
      >
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        >
          <h2 className="max-w-[640px] font-serif text-[28px] font-medium leading-[1.2] text-[var(--ink)] sm:text-[36px]">
            Built for quiet focus
          </h2>

          <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-10">
            {highlights.map((item) => (
              <div
                key={item.title}
                className="border-t border-[var(--hairline)] pt-6"
              >
                <h3 className="text-[17px] font-medium text-[var(--ink)]">
                  {item.title}
                </h3>
                <p className="mt-2 text-[16px] leading-[1.7] text-[var(--ink-muted)]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* 4. Feature / Showcase (alternating visual + text) */}
      <section className="mx-auto max-w-[1100px] space-y-16 px-6 py-16 sm:space-y-24 sm:py-24">
        {/* Showcase 1: Visual left, text right */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-16"
        >
          <div className="lg:col-span-7">
            <div className="rounded-[20px] bg-[var(--brand-soft)] p-6 sm:p-8">
              <div className="grid grid-cols-1 overflow-hidden rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:grid-cols-2">
                <div className="border-b border-[var(--hairline)] p-5 sm:border-r sm:border-b-0">
                  <p className="text-xs text-[var(--ink-muted)]">
                    research-paper.pdf
                  </p>
                  <div className="mt-4 space-y-2.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                    <p className="font-medium text-[var(--ink)]">
                      3.2 Retrieval Grounding
                    </p>
                    <p>
                      Chunks are indexed with vector embeddings so every query
                      matches specific passages before synthesis.
                    </p>
                  </div>
                </div>

                <div className="p-5">
                  <p className="text-xs text-[var(--ink-muted)]">Notes</p>
                  <div className="mt-4 space-y-2.5">
                    <p className="font-serif text-base font-medium text-[var(--ink)]">
                      Key takeaway
                    </p>
                    <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
                      <span className="rounded bg-[var(--brand-soft)] px-1 py-0.5 text-[var(--ink)]">
                        Grounding answers in source chunks
                      </span>{" "}
                      keeps summaries verifiable alongside the page.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="max-w-[640px] lg:col-span-5">
            <h2 className="font-serif text-[28px] font-medium leading-[1.2] text-[var(--ink)] sm:text-[36px]">
              Read and write without switching tabs.
            </h2>
            <p className="mt-4 text-[16px] leading-[1.7] text-[var(--ink-muted)] sm:text-[17px]">
              Keep your PDF and your rich-text notebook side by side. Resize
              panels, focus on the page, or return to distraction-free writing
              in one click.
            </p>
          </div>
        </motion.div>

        {/* Showcase 2: Text left, visual right */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-16"
        >
          <div className="order-2 max-w-[640px] lg:order-1 lg:col-span-5">
            <h2 className="font-serif text-[28px] font-medium leading-[1.2] text-[var(--ink)] sm:text-[36px]">
              Ask the page, not the open web.
            </h2>
            <p className="mt-4 text-[16px] leading-[1.7] text-[var(--ink-muted)] sm:text-[17px]">
              Summarize chapters, clarify dense passages, or rewrite selected
              notes directly inside your editor, always anchored to your
              uploaded file.
            </p>
          </div>

          <div className="order-1 lg:order-2 lg:col-span-7">
            <div className="rounded-[20px] bg-[var(--brand-soft)] p-6 sm:p-8">
              <div className="rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                <p className="text-xs text-[var(--ink-muted)]">Question</p>
                <p className="mt-1.5 text-sm font-medium text-[var(--ink)]">
                  Summarize the main methodology in three points.
                </p>

                <div className="my-5 border-t border-[var(--hairline)]" />

                <p className="text-xs text-[var(--ink-muted)]">
                  Answer from document
                </p>
                <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                  <li>1. Extract and split text into overlapping sections.</li>
                  <li>2. Match each question to the closest source passages.</li>
                  <li>3. Insert the verified summary directly into your note.</li>
                </ul>
              </div>
            </div>
          </div>
        </motion.div>
      </section>
    </>
  );
};

export default Features;
