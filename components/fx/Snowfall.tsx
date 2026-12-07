/**
 * Falling snow, in CSS only (see .snow-* in globals.css). Positions come from
 * a fixed seed, so the server and the browser draw the same flakes. Hidden for
 * visitors who ask for reduced motion.
 */

const FLAKES = 44;

/** Small deterministic pseudo-random sequence. */
function seq(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export function Snowfall({ className = "" }: { className?: string }) {
  const rnd = seq(7);
  const flakes = Array.from({ length: FLAKES }, (_, i) => {
    const size = 2 + rnd() * 4;
    return {
      i,
      left: rnd() * 100,
      size,
      duration: 9 + rnd() * 12,
      delay: -rnd() * 20,
      drift: (rnd() - 0.5) * 60,
      opacity: 0.35 + rnd() * 0.55,
    };
  });

  return (
    <div aria-hidden className={`snow pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {flakes.map((f) => (
        <span
          key={f.i}
          className="snow-flake"
          style={
            {
              left: `${f.left}%`,
              width: f.size,
              height: f.size,
              opacity: f.opacity,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              "--snow-drift": `${f.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

/** A string of twinkling Christmas lights across the top of a section. */
export function ChristmasLights({ className = "" }: { className?: string }) {
  const colours = ["#FF4D5E", "#F5C451", "#3DDC97", "#4C8DFF", "#C084FC"];
  const bulbs = 36;
  return (
    <div aria-hidden className={`xmas-lights pointer-events-none absolute inset-x-0 top-0 h-6 overflow-hidden ${className}`}>
      <svg viewBox="0 0 1000 20" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-3 w-full">
        <path d="M0 2 Q 14 12 28 2 T 56 2 T 84 2 T 112 2 T 140 2 T 168 2 T 196 2 T 224 2 T 252 2 T 280 2 T 308 2 T 336 2 T 364 2 T 392 2 T 420 2 T 448 2 T 476 2 T 504 2 T 532 2 T 560 2 T 588 2 T 616 2 T 644 2 T 672 2 T 700 2 T 728 2 T 756 2 T 784 2 T 812 2 T 840 2 T 868 2 T 896 2 T 924 2 T 952 2 T 980 2 T 1008 2" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="absolute inset-x-0 top-[5px] flex justify-between px-[1.4%]">
        {Array.from({ length: bulbs }, (_, i) => (
          <span
            key={i}
            className="xmas-bulb"
            style={
              {
                "--bulb": colours[i % colours.length],
                animationDelay: `${(i % 7) * 0.35}s`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}

/** A small Santa hat, drawn to sit tilted on the corner of the logo mark. */
export function SantaHat({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 64 52" className={`pointer-events-none ${className}`}>
      <defs>
        <linearGradient id="santa-hat-red" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FF4D5E" />
          <stop offset="1" stopColor="#B3122A" />
        </linearGradient>
      </defs>
      {/* Cone, flopping over to the right */}
      <path d="M8 38 C 12 18, 26 6, 44 8 C 52 9, 56 16, 54 26 C 50 20, 44 18, 40 22 C 46 28, 50 33, 52 38 Z" fill="url(#santa-hat-red)" />
      {/* Fur brim */}
      <rect x="3" y="34" width="52" height="12" rx="6" fill="#F4F4F6" />
      <rect x="3" y="34" width="52" height="5" rx="2.5" fill="#FFFFFF" opacity="0.9" />
      {/* Pom-pom */}
      <circle cx="54" cy="27" r="7" fill="#FFFFFF" />
      <circle cx="52" cy="25" r="2.5" fill="#E9E9EE" />
    </svg>
  );
}
