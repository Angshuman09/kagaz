"use client";

import { useRouter } from "next/navigation";
import { DodoPayments } from "dodopayments-checkout";
import { useEffect, useState } from "react";
import { useUser } from "@clerk/clerk-react";
import { toast } from "sonner";
import { Check } from "lucide-react";

const Pricing = () => {
  const router = useRouter();
  const { user } = useUser();
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const mode = (process.env.NEXT_PUBLIC_DODO_PAYMENTS_MODE || "test") as
      | "test"
      | "live";
    DodoPayments.Initialize({
      mode,
      onEvent: (event) => {
        if (event.event_type === "checkout.opened") {
          setIsLoading(false);
        } else if (event.event_type === "checkout.error") {
          setIsLoading(false);
          console.error("Checkout error:", event.data);
          toast.error("Checkout error. Please try again.");
        } else if (event.event_type === "checkout.closed") {
          setIsLoading(false);
        }
      },
    });
  }, []);

  const handleUpgrade = async () => {
    if (!user) {
      toast.error("Please sign in to upgrade");
      router.push("/sign-in");
      return;
    }

    try {
      setIsLoading(true);

      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productId:
            process.env.NEXT_PUBLIC_DODO_PRODUCT_ID ||
            "pdt_0Np0uOEX0S3ENoriL45Hf",
          customer: {
            email: user.primaryEmailAddress?.emailAddress,
            name: user.fullName || user.firstName || "Customer",
          },
          metadata: {
            userId: user.id,
            email: user.primaryEmailAddress?.emailAddress || "",
          },
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.checkout_url) {
        throw new Error(
          data.error || data.message || "Failed to create checkout session",
        );
      }

      await DodoPayments.Checkout.open({
        checkoutUrl: data.checkout_url,
      });
    } catch (error: unknown) {
      console.error("Checkout error:", error);
      const message =
        error instanceof Error
          ? error.message
          : "Failed to start checkout. Please try again.";
      toast.error(message);
      setIsLoading(false);
    }
  };

  return (
    <section
      id="pricing"
      className="mx-auto max-w-[1100px] px-6 py-16 sm:py-24"
    >
      <div className="max-w-[640px]">
        <h2 className="font-serif text-[28px] font-medium leading-[1.2] text-[var(--ink)] sm:text-[36px]">
          Simple pricing
        </h2>
        <p className="mt-3 text-[16px] leading-[1.7] text-[var(--ink-muted)] sm:text-[17px]">
          Start free, and upgrade only when your library grows.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Free Tier */}
        <div className="flex flex-col justify-between rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-8">
          <div>
            <h3 className="text-lg font-medium text-[var(--ink)]">Free</h3>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-serif text-4xl font-medium text-[var(--ink)]">
                $0
              </span>
              <span className="text-sm text-[var(--ink-muted)]">forever</span>
            </div>

            <ul className="mt-8 space-y-3 text-sm text-[var(--ink-muted)]">
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 text-[var(--ink-muted)]" strokeWidth={1.5} />
                <span>Up to 5 PDF documents</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 text-[var(--ink-muted)]" strokeWidth={1.5} />
                <span>Up to 20 saved notes</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="mt-8 inline-flex min-h-[44px] w-full items-center justify-center rounded-[10px] border border-[var(--hairline)] bg-transparent px-[22px] py-3 text-sm font-medium text-[var(--ink)] transition-all duration-200 hover:-translate-y-px hover:bg-[var(--bg)] cursor-pointer"
          >
            Get started
          </button>
        </div>

        {/* Pro Tier */}
        <div className="flex flex-col justify-between rounded-[16px] border border-[var(--hairline)] bg-[var(--surface)] p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-8">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-[var(--ink)]">Pro</h3>
              <span className="text-xs font-medium text-[var(--brand)]">
                Full access
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-serif text-4xl font-medium text-[var(--ink)]">
                $20
              </span>
              <span className="text-sm text-[var(--ink-muted)]">one-time</span>
            </div>

            <ul className="mt-8 space-y-3 text-sm text-[var(--ink-muted)]">
              {["Unlimited PDF uploads", "Unlimited notes", "Priority support"].map(
                (item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <Check
                      className="h-4 w-4 text-[var(--brand)]"
                      strokeWidth={1.5}
                    />
                    <span>{item}</span>
                  </li>
                ),
              )}
            </ul>
          </div>

          <button
            type="button"
            onClick={handleUpgrade}
            disabled={isLoading}
            className="mt-8 inline-flex min-h-[44px] w-full items-center justify-center rounded-[10px] bg-[var(--brand)] px-[22px] py-3 text-sm font-medium text-white transition-all duration-200 hover:-translate-y-px hover:bg-[var(--brand-hover)] disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
          >
            {isLoading ? "Creating checkout..." : "Upgrade to Pro"}
          </button>
        </div>
      </div>
    </section>
  );
};

export default Pricing;
