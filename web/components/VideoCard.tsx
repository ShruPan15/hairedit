"use client";
import { useState } from "react";
import { Icon } from "./Icons";

// Shows a still until tapped, then plays the Short in place on every device, without leaving the page.
// Phones and tablets start it muted: browsers there only autoplay muted video, and an unmuted start would
// need a second tap. The player's own button turns the sound on.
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
  const [playing, setPlaying] = useState<null | { muted: boolean }>(null);
  if (playing) {
    return (
      <div className="vid vid-on">
        <iframe
          src={`https://www.youtube.com/embed/${id}?autoplay=1&playsinline=1&rel=0&modestbranding=1${playing.muted ? "&mute=1" : ""}`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </div>
    );
  }
  return (
    <a
      className="vid"
      href={`https://www.youtube.com/shorts/${id}`}
      data-yt={id}
      onPointerEnter={warmUp}
      onPointerDown={warmUp}
      onFocus={warmUp}
      onClick={(e) => {
        e.preventDefault();
        setPlaying({ muted: window.matchMedia("(hover: none)").matches });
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
