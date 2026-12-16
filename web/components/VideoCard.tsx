"use client";
import { useState } from "react";
import { Icon } from "./Icons";

// Shows a still until tapped, then loads the YouTube player (privacy-enhanced, no autoplay before a tap).
// Without JavaScript the card is a plain link to the Short on YouTube.
export function VideoCard({ id, title }: { id: string; title: string }) {
  const [playing, setPlaying] = useState(false);
  if (playing) {
    return (
      <div className="vid">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&modestbranding=1`}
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
      target="_blank"
      rel="noopener"
      data-yt={id}
      onClick={(e) => { e.preventDefault(); setPlaying(true); }}
      aria-label={`Play video: ${title}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/images/videos/${id}.webp`} alt="" loading="lazy" width={540} height={960} />
      <span className="vid-play" aria-hidden="true"><Icon name="play" size={22} /></span>
      <span className="vid-title">{title}</span>
    </a>
  );
}
