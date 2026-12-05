interface Caveman404SceneProps {
  className?: string;
}

/**
 * Exact Markus Magnusson animated caveman 404 scene with responsive framing.
 * The "404" heading sits in front (`z-10`) at the top of the 2:1 viewport so
 * when the caveman jumps or gets electrocuted, he rises directly behind it.
 */
export function Caveman404Scene({ className = "" }: Caveman404SceneProps) {
  return (
    <div
      className={`relative w-full max-w-[800px] aspect-[2/1] overflow-hidden select-none ${className}`}
    >
      <img
        src="/caveman-404.gif"
        alt="Animated caveman inspecting a broken cable and getting shocked"
        width={800}
        height={600}
        loading="eager"
        decoding="async"
        className="pointer-events-none absolute left-1/2 top-1/2 w-full h-auto -translate-x-1/2 -translate-y-1/2"
      />

      <p
        className="relative z-10 pt-1 text-center font-normal leading-none tracking-tight text-[#2E2F33]"
        style={{
          fontFamily: "'Arvo', 'Merriweather', Georgia, serif",
          fontSize: "clamp(48px, 9.5vw, 80px)",
        }}
      >
        404
      </p>
    </div>
  );
}
