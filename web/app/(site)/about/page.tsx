import type { Metadata } from "next";
import Link from "next/link";
import { home } from "@/lib/home-content";
import { TODO } from "@/lib/site";
import { T } from "@/components/Todo";

export const metadata: Metadata = { title: "About Hair Edit" };

// Placeholder About page until it is redesigned; the full page comes later.
export default function About() {
  return (
    <section className="section">
      <div className="wrap prose">
        <p className="eyebrow">About</p>
        <h1>A legacy of hair artistry spanning {home.legacyYears} years.</h1>
        <p>
          Hair Edit is led by {home.owner} across {home.salonCount} signature locations, carrying forward a family legacy
          of hair artistry with modern technique and professional products.
        </p>
        <p>{home.ownerBio ?? <T v={TODO("Rishabh’s story: training, specialities and what he’s known for")} />}</p>
        <p><Link href="/book">Book an appointment</Link></p>
      </div>
    </section>
  );
}
