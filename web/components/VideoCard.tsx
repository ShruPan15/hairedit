"use client";
import { useState } from "react";
import { Icon } from "./Icons";

// Shows a still until tapped. On phones the tap opens the Short in the YouTube app or site, which starts
// faster and more reliably than an embedded player. On larger screens it plays in place.
// Without JavaScript the card is a plain link to the Short on YouTube.
let warmed = false;
function warmUp() {
  if (warmed) return;
  warmed = true;
  for (const href of ["https://www.youtube.com", "https://i.ytimg.com", "https://www.google.com"]) {
    const l = document.createElement("link");
    l.rel = "preconnect";
    l.href = href;
    l.crossOrigin = "";
    document.head.appendChild(l);
  }
}

export function VideoCard({ id, title }: { id: string; title: string }) {
  const [playing, setPlaying] = useState(false);
  const url = `https://www.youtube.com/shorts/${id}`;
  if (playing) {
    return (
      <div className="vid vid-on">
        <iframe
          src={`https://www.youtube.com/embed/${id}?autoplay=1&playsinline=1&rel=0&modestbranding=1`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
        <a className="vid-open" href={url} target="_blank" rel="noopener">Open on YouTube</a>
      </div>
    );
  }
  return (
    <a
      className="vid"
      href={url}
      target="_blank"
      rel="noopener"
      data-yt={id}
      onPointerEnter={warmUp}
      onFocus={warmUp}
      onClick={(e) => {
        if (window.matchMedia("(hover: none), (max-width: 899px)").matches) return; // phones: open YouTube
        e.preventDefault();
        setPlaying(true);
      }}
      aria-label={`Play video: ${title}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/images/videos/${id}.webp`} alt="" loading="lazy" decoding="async" width={540} height={960} />
      <span className="vid-play" aria-hidden="true"><Icon name="play" size={22} /></span>
      <span className="vid-title">{title}</span>
    </a>
  );
}
