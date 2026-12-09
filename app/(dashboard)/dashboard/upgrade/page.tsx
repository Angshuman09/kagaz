"use client";

import Pricing from "@/app/pricing";
import Header from "@/app/(dashboard)/components/header";

const Upgrade = () => {
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[var(--bg)]">
      <Header name="Upgrade" />
      <main className="flex-1 overflow-y-auto">
        <Pricing />
      </main>
    </div>
  );
};

export default Upgrade;
