import type { ReactNode } from "react";

export interface PhilosophyCardProps {
  title: string;
  description: string;
  variant: "cream" | "sky" | "lavender" | "pink";
  iconBg: "green" | "purple" | "pink";
  icon: ReactNode;
}

/** Individual pastel philosophy card with floating circular icon badge. */
export default function PhilosophyCard({
  title,
  description,
  variant,
  iconBg,
  icon,
}: PhilosophyCardProps) {
  return (
    <article className={`about-card about-card--${variant} about-reveal-card`}>
      <div className="about-card__icon-ring" aria-hidden="true">
        <div className={`about-card__icon-inner about-card__icon-inner--${iconBg}`}>
          {icon}
        </div>
      </div>

      <h3 className="about-card__title">{title}</h3>
      <p className="about-card__desc">{description}</p>
    </article>
  );
}
