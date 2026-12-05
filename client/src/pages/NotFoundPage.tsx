import { useEffect } from "react";
import { Link } from "react-router";

import { Caveman404Scene } from "@/components/common/Caveman404Scene";

export default function NotFoundPage() {
  useEffect(() => {
    const previous = document.title;
    document.title = "404 - Page Not Found | ResumeBuddy";
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <main className="flex min-h-dvh w-full flex-col items-center justify-center bg-white px-4 py-8 text-center text-[#2E2F33]">
      <div className="flex w-full max-w-[800px] flex-col items-center">
        <Caveman404Scene />

        <div className="relative z-10 -mt-2 flex flex-col items-center sm:-mt-12">
          <h1
            className="text-2xl font-normal tracking-tight text-[#2E2F33] sm:text-[30px]"
            style={{ fontFamily: "'Arvo', 'Merriweather', Georgia, serif" }}
          >
            Look like you&apos;re lost
          </h1>
          <p
            className="mt-1.5 text-sm text-[#5A5B60] sm:text-[15px]"
            style={{ fontFamily: "'Arvo', 'Merriweather', Georgia, serif" }}
          >
            the page you are looking for is not available!
          </p>

          <Link
            to="/"
            className="mt-5 inline-flex items-center justify-center bg-[#39AC31] px-5 py-2.5 text-sm font-normal text-white transition-colors hover:bg-[#31962A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#39AC31] sm:text-[15px]"
            style={{ fontFamily: "'Arvo', 'Merriweather', Georgia, serif" }}
          >
            Go to Home
          </Link>
        </div>
      </div>
    </main>
  );
}
