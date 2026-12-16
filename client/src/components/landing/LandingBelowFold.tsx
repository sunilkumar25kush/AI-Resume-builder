import { LandingBenefits } from "@/components/landing/LandingBenefits";
import { LandingCta } from "@/components/landing/LandingCta";
import { LandingFaq } from "@/components/landing/LandingFaq";
import { LandingFeatureSpotlights } from "@/components/landing/LandingFeatureSpotlights";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingHowItWorks } from "@/components/landing/LandingHowItWorks";
import { LandingShowcase } from "@/components/landing/LandingShowcase";
import { LandingTemplateGalleries } from "@/components/landing/LandingTemplateGalleries";
import { LandingTrustedFeatures } from "@/components/landing/LandingTrustedFeatures";

/**
 * Everything on the landing page that sits below the hero.
 *
 * Shipped as its own lazily-loaded chunk so the hero can paint without
 * waiting for framer-motion and the heavier interactive sections
 * (showcase, galleries, FAQ accordion) to download & execute.
 */
export default function LandingBelowFold() {
  return (
    <>
      {/* 2. Trusted Features Section */}
      <LandingTrustedFeatures />

      {/* 3. How It Works */}
      <LandingHowItWorks />

      {/* 4, 5, 6, 9. Product Spotlights (AI Resume Builder, ATS Checker, Portfolio Generator, GitHub README) */}
      <LandingFeatureSpotlights />

      {/* Live Interactive Showcase Frame */}
      <LandingShowcase />

      {/* 7 & 8. Resume Templates Gallery (10) & Portfolio Templates Gallery */}
      <LandingTemplateGalleries />

      {/* 10. Product Benefits */}
      <LandingBenefits />

      {/* 11. Frequently Asked Questions */}
      <LandingFaq />

      {/* 12. Final Conversion CTA */}
      <LandingCta />
    </>
  );
}

export { LandingFooter };
