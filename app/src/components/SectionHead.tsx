type SectionHeadProps = {
  eyebrow: string
  title: string
  lede?: string
  /** Optional id on the heading (e.g. to satisfy a section's aria-labelledby). */
  id?: string
}

/** Eyebrow + title + optional lede, using the global .section-head styles. */
export default function SectionHead({ eyebrow, title, lede, id }: SectionHeadProps) {
  return (
    <div className="section-head">
      <p className="eyebrow">{eyebrow}</p>
      <h2 id={id}>{title}</h2>
      {lede ? <p className="lede">{lede}</p> : null}
    </div>
  )
}
