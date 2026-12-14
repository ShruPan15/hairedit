/** Product photo, or an honest "photo to come" panel. Product photos are never generated. */
export function ProductImage({ path, alt, large = false }: { path: string | null; alt: string; large?: boolean }) {
  if (!path) return <div className="p-img" role="img" aria-label={`${alt} — photo to come`}><span>Photo to come</span></div>;
  const sm = path.replace(/\.webp$/, "-sm.webp");
  return (
    <div className="p-img">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/media/${large ? path : sm}`} srcSet={`/media/${sm} 640w, /media/${path} 1600w`} sizes={large ? "(min-width: 900px) 50vw, 100vw" : "(min-width: 900px) 25vw, 50vw"} alt={alt} loading={large ? "eager" : "lazy"} />
    </div>
  );
}
