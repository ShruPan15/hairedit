import Link from "next/link";
import type { Metadata } from "next";
import { PageHead } from "@/components/Todo";

export const metadata: Metadata = {
  title: "Ammonia-free straightening",
  description: "How ammonia-free straightening works at Hair Edit, who it may not suit, and aftercare. Starts with a free consultation and strand test.",
};

export default function TreatmentsPage() {
  return (
    <div className="wrap page">
      <PageHead
        eyebrow="Treatments"
        title="Ammonia-free straightening"
        lede="Smoother, straighter hair — planned around your hair, not a one-size-fits-all formula. Every straightening begins with a free consultation and strand test."
      />
      <div className="book-layout">
        <div className="prose">
          <p className="draft-note">Draft text for Hair Edit to review. Please check it matches the products and method you use before going live.</p>

          <h2>How it works</h2>
          <ul>
            <li><strong>Consultation (free).</strong> We look at your hair&rsquo;s history — colour, bleach, previous straightening, henna — and talk about the result you want.</li>
            <li><strong>Strand test (free).</strong> We test the treatment on a small, hidden section to see how your hair responds.</li>
            <li><strong>Treatment.</strong> Only after a passed strand test can you book the full treatment. It usually takes several hours; your artist will confirm the time for your hair length.</li>
          </ul>

          <h2>Who it may not suit</h2>
          <p>Your artist may advise against it, or suggest waiting, if:</p>
          <ul>
            <li>your hair is heavily bleached, very fragile or breaking;</li>
            <li>you have used henna or other metallic or plant dyes recently;</li>
            <li>you have a sensitive, irritated or broken scalp;</li>
            <li>you have had a reaction to hair treatments before;</li>
            <li>you are pregnant or breastfeeding — please check with your doctor first.</li>
          </ul>
          <p>If the strand test doesn&rsquo;t pass, we&rsquo;ll suggest care that suits your hair better.</p>

          <h2>Aftercare</h2>
          <ul>
            <li>Follow your artist&rsquo;s advice on when you can first wash, tie or pin your hair.</li>
            <li>Use a gentle, sulphate-free shampoo and conditioner.</li>
            <li>Protect your hair from heat with a heat protectant, and keep styling heat moderate.</li>
            <li>Book a trim and a check-up as your artist recommends.</li>
          </ul>
        </div>
        <aside className="summary" aria-label="Start here">
          <h2>Start here</h2>
          <p className="on-dark-muted">A free consultation and strand test, at a salon near you.</p>
          <Link href="/book?service=consultation" className="btn btn-gold btn-block">Book a free consultation &amp; strand test</Link>
        </aside>
      </div>
    </div>
  );
}
