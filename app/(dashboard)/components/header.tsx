"use client";

import { UserButton, useUser } from "@clerk/clerk-react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useEffect } from "react";

const Header = ({ name }: { name: string }) => {
  const { user } = useUser();

  const createUser = useMutation(api.user.createUser);
  useEffect(() => {
    if (!user) return;
    void createUser({
      email: user.primaryEmailAddress?.emailAddress as string,
      userName: (user.firstName as string) || "Reader",
      imageUrl: user.imageUrl as string,
    });
  }, [user, createUser]);

  const getUser = useQuery(api.user.getUser, {
    email: user?.primaryEmailAddress?.emailAddress as string,
  });

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-[var(--hairline)] bg-[var(--bg)]/90 px-4 backdrop-blur-md lg:px-8">
      <div className="flex items-center gap-4">
        <div className="ml-14 lg:ml-0">
          <h1 className="font-serif text-xl font-medium tracking-tight text-[var(--ink)]">
            {name}
          </h1>
          {name !== "Upgrade" && (
            <p className="hidden text-xs text-[var(--ink-muted)] sm:block">
              Your documents and notes
            </p>
          )}
        </div>
      </div>

      {/* Profile */}
      <div className="flex items-center gap-3">
        <div className="hidden text-right sm:block">
          <p className="text-sm font-medium text-[var(--ink)]">
            {user?.firstName}
          </p>
          <p
            className={`text-xs ${
              getUser?.upgrade
                ? "font-medium text-[var(--brand)]"
                : "text-[var(--ink-muted)]"
            }`}
          >
            {getUser?.upgrade ? "Pro plan" : "Free plan"}
          </p>
        </div>
        <UserButton
          appearance={{
            elements: {
              userButtonAvatar: "w-9 h-9",
              userButtonTrigger: "p-1",
            },
          }}
        />
      </div>
    </header>
  );
};

export default Header;
