export function PosterHero() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_at_20%_20%,#1c2a5a_0%,transparent_55%),radial-gradient(ellipse_at_85%_80%,#0f3a2c_0%,transparent_50%)]"
    >
      <div className="absolute -left-10 top-10 size-40 rotate-12 rounded-3xl border border-bisnis/40 bg-bisnis/10 md:size-56" />
      <div className="absolute -right-6 bottom-8 size-32 -rotate-12 rounded-full border border-gamer/40 bg-gamer/10 md:size-48" />
      <div className="absolute right-1/3 top-6 size-16 rotate-45 rounded-xl border border-garis bg-permukaan/60" />
    </div>
  )
}
