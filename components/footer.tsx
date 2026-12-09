import Link from "next/link";

const Footer = () => {
  return (
    <footer className="border-t border-[var(--hairline)] bg-[var(--bg)]">
      <div className="mx-auto flex max-w-[1100px] flex-col items-start justify-between gap-4 px-6 py-8 text-sm text-[var(--ink-muted)] sm:flex-row sm:items-center">
        <Link
          href="/"
          className="font-serif text-lg font-medium text-[var(--ink)]"
        >
          कागज़
        </Link>

        <div className="flex items-center gap-6">
          <a
            href="https://github.com/Angshuman09/kagaz"
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors duration-200 hover:text-[var(--brand)]"
          >
            GitHub
          </a>
          <a
            href="https://x.com/AngshumanSpace"
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors duration-200 hover:text-[var(--brand)]"
          >
            X
          </a>
          <a
            href="https://discord.com/users/1085467785389420615"
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors duration-200 hover:text-[var(--brand)]"
          >
            Discord
          </a>
        </div>

        <p>© {new Date().getFullYear()} Kagaz</p>
      </div>
    </footer>
  );
};

export default Footer;
