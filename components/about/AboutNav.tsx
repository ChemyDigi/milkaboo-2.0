import Link from "next/link";

/** Section 01: Top navigation links & CTA, positioned beside the existing fixed Header logo. */
export default function AboutNav() {
  return (
    <nav className="about-nav-wrap" aria-label="About page navigation">
      <div className="about-nav-links">
        <Link href="/" className="about-nav-link">
          Home
        </Link>
        <Link href="/menu" className="about-nav-link">
          Menu
        </Link>
        <Link
          href="/about"
          className="about-nav-link about-nav-link--active"
          aria-current="page"
        >
          About
        </Link>
      </div>

      <Link href="/menu" className="about-btn-primary about-nav-cta">
        Explore the Menu <span aria-hidden="true">→</span>
      </Link>
    </nav>
  );
}
