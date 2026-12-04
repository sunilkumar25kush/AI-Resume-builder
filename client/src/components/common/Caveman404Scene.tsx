import { useEffect, useState } from "react";

const CYCLE_DURATION = 11.4; // seconds for complete loop

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number) {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutQuad(t: number) {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * clamp01(t);
}

interface Caveman404SceneProps {
  className?: string;
}

/**
 * Animated Caveman 404 illustration faithfully recreating the 6-phase loop:
 * 1. Sitting confused with intact cable
 * 2. Floor spark between feet & startled airborne jump behind "404"
 * 3. Standing & inspecting disconnected plug ends
 * 4. Chewing/biting the right cable while glancing & squinting
 * 5. Electricity racing up the cable toward his mouth
 * 6. Mid-air electrocution behind "404" with X-Ray skeleton & rock rim-light flashes
 */
export function Caveman404Scene({ className = "" }: Caveman404SceneProps) {
  const [time, setTime] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = ((now - start) / 1000) % CYCLE_DURATION;
      setTime(elapsed);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion]);

  // Phase timing (in seconds across 11.4s loop)
  // 0.0 - 2.2 : Sitting idle (looking confused)
  // 2.2 - 2.6 : Floor spark between feet
  // 2.6 - 3.4 : Startled jump high behind 404
  // 3.4 - 5.2 : Standing, inspecting both plug ends
  // 5.2 - 7.3 : Standing, biting/chewing right cable
  // 7.3 - 8.2 : Squint + yellow electricity shoots up right wire
  // 8.2 - 10.4: Mid-air electrocution & X-ray skeleton strobe behind 404
  // 10.4 - 11.4: Released drop & return to sitting

  const t = reducedMotion ? 3.8 : time;

  const isSitting = t < 2.6 || t >= 10.85;
  const isSparkFloor = t >= 2.15 && t < 2.65;
  const isStartledJump = (t >= 2.6 && t < 3.4) || (t >= 10.4 && t < 10.85);
  const isInspecting = t >= 3.4 && t < 5.2;
  const isBiting = t >= 5.2 && t < 8.2;
  const isWireShock = t >= 7.25 && t < 8.2;
  const isElectrocuted = t >= 8.2 && t < 10.4;

  // X-ray strobe toggle (~11 Hz flicker during electrocution)
  const xrayFlash = isElectrocuted && Math.floor((t - 8.2) * 12) % 2 === 0;
  const leftWireWhip = isElectrocuted && t >= 9.2;

  // Vertical character offset relative to ground (y = 0 is standing on floor)
  let bodyY = 0;
  let bodyRot = 0;
  if (isSitting) {
    bodyY = 58 + Math.sin(t * 2.4) * 1.1;
  } else if (t >= 2.6 && t < 3.4) {
    const p = (t - 2.6) / 0.8;
    const arc = Math.sin(p * Math.PI);
    bodyY = lerp(58, 0, easeOutCubic(p)) - arc * 105;
  } else if (isInspecting) {
    bodyY = Math.sin(t * 4) * 0.8;
  } else if (isBiting) {
    // Subtle chewing/tugging motion
    bodyY = Math.sin((t - 5.2) * 10) * 1.4;
  } else if (isElectrocuted) {
    // Blasted high behind 404, shaking violently
    const enter = easeOutCubic((t - 8.2) / 0.2);
    const jitterX = Math.sin(t * 65) * 3.5;
    const jitterY = Math.cos(t * 58) * 3.5;
    bodyY = lerp(0, -114, enter) + jitterY;
    bodyRot = jitterX * 0.65;
  } else if (t >= 10.4 && t < 10.85) {
    const p = (t - 10.4) / 0.45;
    bodyY = lerp(-114, 58, easeInOutQuad(p));
  }

  const bodyX = isElectrocuted ? Math.sin(t * 72) * 3.2 : 0;

  // Head / eyes animation
  const blink = (t > 1.0 && t < 1.13) || (t > 4.2 && t < 4.32) || (t > 6.1 && t < 6.22);
  const squintRightEye = t >= 7.15 && t < 8.2;
  let pupilOffsetX = 0;
  let pupilOffsetY = 0;
  if (isSitting) {
    pupilOffsetX = Math.sin(t * 1.8) * 1.2;
    pupilOffsetY = 0.6;
  } else if (isInspecting) {
    pupilOffsetX = Math.sin((t - 3.4) * 4.5) * 2.2;
    pupilOffsetY = 1.6;
  } else if (isBiting) {
    pupilOffsetX = t > 6.5 ? 2 : Math.sin((t - 5.2) * 3.5) * 2.2;
    pupilOffsetY = 0.4;
  }

  // Chewing jaw/head bob
  const chewAngle = isBiting ? Math.sin((t - 5.2) * 12) * 3.5 : 0;

  // Wire shock bolt progress (0 -> 1 along right wire)
  const shockProgress = isWireShock ? clamp01((t - 7.25) / 0.85) : 0;

  // Ground shadow
  const shadowScale = isElectrocuted || isStartledJump ? 0.55 : isSitting ? 1.15 : 0.9;
  const shadowOpacity = isElectrocuted || isStartledJump ? 0.25 : 0.6;

  // Mouth center coordinates in SVG space (for wire connection when biting or electrocuted)
  const mouthTargetX = 325 + bodyX;
  const mouthTargetY = 197 + bodyY;

  return (
    <div className={`relative w-full max-w-[660px] mx-auto select-none ${className}`}>
      {/* Main SVG Stage */}
      <svg
        viewBox="0 0 640 340"
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="404 - Animated caveman getting shocked while inspecting a broken cable"
      >
        {/* ============================================================
            BACKGROUND MONUMENTS, BUSHES, PEBBLES & FLOOR SHADOW
            ============================================================ */}
        <g id="environment">
          {/* Left green bushes behind cairn */}
          <path
            d="M 102 315 C 102 299, 114 290, 127 294 C 132 280, 152 278, 160 293 C 169 291, 177 299, 177 315 Z"
            fill="#289B1B"
          />
          <path
            d="M 176 315 C 178 302, 189 299, 196 305 C 202 298, 214 301, 216 315 Z"
            fill="#38B224"
          />
          {/* Small pebble far left */}
          <path d="M 88 315 C 88 306, 104 306, 104 315 Z" fill="#DCDEE2" />

          {/* Left Stacked Stone Cairn */}
          <g id="left-cairn">
            {/* Base conical stone */}
            <path
              d="M 135 315 C 136 276, 146 218, 160 218 C 174 218, 184 276, 187 315 Z"
              fill="#EAEBED"
            />
            {xrayFlash && (
              <path
                d="M 160 218 C 174 218, 184 276, 187 315 L 179 315 C 176 278, 168 232, 157 220 Z"
                fill="#FEF08A"
                opacity="0.95"
              />
            )}
            {/* Wide horizontal slab */}
            <rect x="122" y="185" width="76" height="33" rx="16.5" fill="#E3E5E8" />
            {xrayFlash && (
              <path
                d="M 181.5 185 C 190.6 185, 198 192.4, 198 201.5 C 198 210.6, 190.6 218, 181.5 218 L 174 218 C 182 216, 188 209.5, 188 201.5 C 188 193.5, 182 187, 174 185 Z"
                fill="#FEF08A"
                opacity="0.9"
              />
            )}
            {/* Small flat pebble */}
            <rect x="148" y="172" width="32" height="14" rx="7" fill="#ECEEEF" />
            {xrayFlash && (
              <path
                d="M 173 172 C 176.9 172, 180 175.1, 180 179 C 180 182.9, 176.9 186, 173 186 L 167 186 C 171 185, 173.5 182.5, 173.5 179 C 173.5 175.5, 171 173, 167 172 Z"
                fill="#FEF08A"
                opacity="0.85"
              />
            )}
            {/* Top vertical stone */}
            <path
              d="M 146 155 C 145 140, 151 128, 159 128 C 167 128, 171 141, 169 156 C 168 167, 163 173, 157 173 C 150 173, 146 165, 146 155 Z"
              fill="#E5E7EA"
            />
            {xrayFlash && (
              <path
                d="M 159 128 C 167 128, 171 141, 169 156 C 168 167, 163 173, 157 173 C 161 169, 163.5 162, 164 154 C 165 142, 162 132, 157 129 Z"
                fill="#FEF08A"
                opacity="0.9"
              />
            )}
          </g>

          {/* Right green bushes behind monolith */}
          <path
            d="M 380 315 C 380 301, 391 294, 400 299 C 406 284, 424 282, 432 298 L 432 315 Z"
            fill="#2E9F1D"
          />
          <path
            d="M 526 315 C 527 303, 539 299, 546 307 C 552 304, 560 308, 560 315 Z"
            fill="#3CB527"
          />

          {/* Right Tall Smooth Monolith Stone */}
          <g id="right-monolith">
            <path
              d="M 426 315 C 425 235, 434 94, 476 94 C 518 94, 528 235, 527 315 Z"
              fill="#ECEEEF"
            />
            {/* Yellow inner rim glow when shocked */}
            {xrayFlash && (
              <path
                d="M 426 315 C 425 235, 434 94, 476 94 C 446 98, 436 225, 436 315 Z"
                fill="#FEF08A"
                opacity="0.95"
              />
            )}
          </g>

          {/* Foreground small pebbles */}
          <path d="M 412 315 C 412 303, 434 301, 436 315 Z" fill="#DCDFE3" />
          <path d="M 538 315 C 538 308, 550 308, 550 315 Z" fill="#DCDFE3" />

          {/* Ground shadow under caveman */}
          <ellipse
            cx={320 + bodyX * 0.4}
            cy="316"
            rx={44 * shadowScale}
            ry={4.5}
            fill="#E5E7EB"
            opacity={shadowOpacity}
          />
        </g>

        {/* ============================================================
            BACKGROUND CABLES (FLOOR / LEFT WIRE BEHIND CAVEMAN)
            ============================================================ */}
        <g id="cables-back" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {isSitting ? (
            /* Intact horizontal cable along the ground */
            <>
              <path d="M 186 314 L 426 314" stroke="#222327" strokeWidth="4" />
              {/* Plug/socket junction at feet */}
              <rect x="313" y="310.5" width="14" height="7" rx="1.5" fill="#1C1D20" />
              {/* Spark flash on floor right before jump */}
              {isSparkFloor && (
                <g>
                  <path
                    d="M 320 313 L 312 302 L 319 306 L 323 296 L 326 306 L 334 303 L 325 313 Z"
                    fill="#FDE047"
                    stroke="#FACC15"
                    strokeWidth="1"
                  />
                  <circle cx="320" cy="311" r="8" fill="#FEF08A" opacity="0.55" />
                </g>
              )}
            </>
          ) : isStartledJump ? (
            /* Disconnected floor cables during jump */
            <>
              <path d="M 186 314 L 306 314" stroke="#222327" strokeWidth="4" />
              <rect x="303" y="310.5" width="11" height="7" rx="1.5" fill="#1C1D20" />

              {/* Right wire with curled up 2-prong plug */}
              <path
                d="M 426 314 C 375 314, 340 314, 326 308 C 321 305, 319 301, 321 298"
                stroke="#222327"
                strokeWidth="4"
              />
              <g transform="translate(318, 294) rotate(-32)">
                <rect x="-4" y="0" width="8" height="8" rx="1.5" fill="#1C1D20" />
                <line x1="-2" y1="-4" x2="-2" y2="0" stroke="#FACC15" strokeWidth="1.8" />
                <line x1="2" y1="-4" x2="2" y2="0" stroke="#FACC15" strokeWidth="1.8" />
              </g>
            </>
          ) : isInspecting ? (
            /* Lower portion of cables curving smoothly up from rocks toward hands */
            <>
              <path
                d="M 186 314 C 245 314, 292 304, 304 248"
                stroke="#222327"
                strokeWidth="4"
              />
              <path
                d="M 426 314 C 370 314, 336 302, 333 248"
                stroke="#222327"
                strokeWidth="4"
              />
            </>
          ) : (
            /* Left cable lying on floor (or whipping up cleanly below body) */
            <>
              {leftWireWhip ? (
                <>
                  <path
                    d={`M 186 314 C 258 314, 294 298, ${318 + bodyX} ${276 + bodyY}`}
                    stroke="#222327"
                    strokeWidth="4"
                  />
                  <g transform={`translate(${318 + bodyX}, ${272 + bodyY}) rotate(8)`}>
                    <rect x="-4.5" y="-5" width="9" height="8" rx="1.5" fill="#1C1D20" />
                  </g>
                </>
              ) : (
                <>
                  <path d="M 186 314 L 308 314" stroke="#222327" strokeWidth="4" />
                  <rect x="303" y="310.5" width="10" height="7" rx="1.5" fill="#1C1D20" />
                </>
              )}
            </>
          )}
        </g>

        {/* ============================================================
            CAVEMAN CHARACTER (NORMAL OR X-RAY SKELETON FRAME)
            ============================================================ */}
        <g
          id="caveman"
          transform={`translate(${bodyX}, ${bodyY}) rotate(${bodyRot}, 320, 230)`}
        >
          {xrayFlash ? (
            /* --------------------------------------------------------
               X-RAY ELECTROCUTION FRAME (Jagged Aura + White Skeleton)
               -------------------------------------------------------- */
            <g id="caveman-xray">
              {/* Jagged yellow electric aura */}
              <path
                d="
                  M 320 144 L 330 154 L 344 148 L 347 162 L 362 164 L 354 176
                  L 372 184 L 392 178 L 406 189 L 392 200 L 403 212 L 386 216
                  L 372 208 L 355 215 L 360 232 L 374 252 L 366 266 L 354 258
                  L 344 270 L 335 256 L 320 264 L 305 256 L 296 270 L 286 258
                  L 274 266 L 266 252 L 280 232 L 285 215 L 268 208 L 254 216
                  L 237 212 L 248 200 L 234 189 L 248 178 L 268 184 L 286 176
                  L 278 164 L 293 162 L 296 148 L 310 154 Z
                "
                fill="#FEF08A"
                stroke="#FDE047"
                strokeWidth="2"
              />

              {/* Translucent glowing orange-amber body silhouette */}
              <path
                d="
                  M 297 175 C 297 159, 343 159, 343 175 L 347 192
                  L 382 186 C 390 185, 396 198, 386 203 L 347 212
                  L 348 238 L 365 262 C 369 267, 360 275, 354 270 L 335 246
                  L 320 249 L 305 246 L 286 270 C 280 275, 271 267, 275 262 L 292 238
                  L 293 212 L 254 203 C 244 198, 250 185, 258 186 L 293 192 Z
                "
                fill="#FDBA57"
              />

              {/* Hair silhouette outline subtly tinted */}
              <path
                d="M 294 180 C 294 162, 346 162, 346 180 C 346 192, 338 208, 320 208 C 302 208, 294 192, 294 180 Z"
                fill="#854D1E"
                opacity="0.72"
              />

              {/* Full White X-Ray Skeleton */}
              <g fill="#FFFDF7" stroke="#FFFDF7" strokeLinecap="round" strokeLinejoin="round">
                {/* Skull cranium */}
                <circle cx="320" cy="176" r="14" />
                {/* Eye sockets */}
                <circle cx="314" cy="175" r="4" fill="#3B2314" stroke="none" />
                <circle cx="326" cy="175" r="4" fill="#3B2314" stroke="none" />
                {/* Spiral/wide shocked pupils */}
                <circle cx="314" cy="175" r="1.6" fill="#FFFDF7" stroke="none" />
                <circle cx="326" cy="175" r="1.6" fill="#FFFDF7" stroke="none" />
                {/* Gritting teeth jaw */}
                <rect x="311" y="185" width="18" height="7" rx="2.5" />
                <line x1="315" y1="185" x2="315" y2="192" stroke="#D97706" strokeWidth="1" />
                <line x1="320" y1="185" x2="320" y2="192" stroke="#D97706" strokeWidth="1" />
                <line x1="325" y1="185" x2="325" y2="192" stroke="#D97706" strokeWidth="1" />

                {/* Spine */}
                <line x1="320" y1="194" x2="320" y2="233" strokeWidth="4" strokeDasharray="3 2.5" />

                {/* Clavicles */}
                <line x1="300" y1="201" x2="340" y2="201" strokeWidth="3.5" />

                {/* Ribcage */}
                <path d="M 307 207 Q 320 211 333 207" fill="none" strokeWidth="2.8" />
                <path d="M 306 213 Q 320 217 334 213" fill="none" strokeWidth="2.8" />
                <path d="M 308 219 Q 320 223 332 219" fill="none" strokeWidth="2.8" />
                <path d="M 310 225 Q 320 228 330 225" fill="none" strokeWidth="2.5" />

                {/* Pelvis */}
                <path d="M 307 234 C 307 239, 315 241, 320 237 C 325 241, 333 239, 333 234 Z" />

                {/* Left & Right Arm Bones */}
                <line x1="298" y1="201" x2="256" y2="194" strokeWidth="4.2" />
                <circle cx="252" cy="193" r="4" />
                <line x1="342" y1="201" x2="384" y2="194" strokeWidth="4.2" />
                <circle cx="388" cy="193" r="4" />

                {/* Left & Right Leg Bones */}
                <line x1="311" y1="238" x2="282" y2="265" strokeWidth="4.5" />
                <line x1="329" y1="238" x2="358" y2="265" strokeWidth="4.5" />
              </g>

              {/* Glowing yellow wire overlapping mouth */}
              <circle cx="325" cy="189" r="3" fill="#FEF08A" />
            </g>
          ) : isSitting ? (
            /* --------------------------------------------------------
               SITTING CROSS-LEGGED POSE
               -------------------------------------------------------- */
            <g id="caveman-sitting">
              {/* Arms behind head/cheeks, elbows out */}
              <path
                d="M 296 202 L 274 224 L 296 244"
                fill="none"
                stroke="#FBC8A5"
                strokeWidth="14"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 344 202 L 366 224 L 344 244"
                fill="none"
                stroke="#FBC8A5"
                strokeWidth="14"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Forearm hair hash marks */}
              <g stroke="#3E200C" strokeWidth="1.2" strokeLinecap="round">
                <line x1="283" y1="227" x2="287" y2="223" />
                <line x1="286" y1="230" x2="290" y2="226" />
                <line x1="289" y1="233" x2="293" y2="229" />
                <line x1="357" y1="227" x2="353" y2="223" />
                <line x1="354" y1="230" x2="350" y2="226" />
                <line x1="351" y1="233" x2="347" y2="229" />
              </g>

              {/* Leopard tunic torso */}
              <path d="M 294 214 L 346 214 L 349 252 L 291 252 Z" fill="#F5931E" />
              {/* Shoulder strap slant */}
              <path d="M 320 206 L 346 214 L 346 224 L 294 224 L 294 218 Z" fill="#F5931E" />
              {/* Leopard spots */}
              <g fill="#D96B16">
                <circle cx="304" cy="226" r="3.5" />
                <circle cx="322" cy="222" r="2.8" />
                <circle cx="337" cy="228" r="3.8" />
                <circle cx="312" cy="240" r="3.2" />
                <circle cx="330" cy="242" r="3.5" />
                <circle cx="342" cy="245" r="2.5" />
              </g>

              {/* Crossed legs / knees */}
              <path
                d="M 291 247 L 311 256 L 296 258 L 284 251 Z"
                fill="#FBC8A5"
              />
              <path
                d="M 349 247 L 329 256 L 344 258 L 356 251 Z"
                fill="#FBC8A5"
              />
              {/* Bare feet tucked up in front */}
              <rect x="292" y="236" width="11" height="22" rx="5.5" transform="rotate(-12 297 247)" fill="#F9BD94" />
              <rect x="337" y="236" width="11" height="22" rx="5.5" transform="rotate(12 342 247)" fill="#F9BD94" />

              {/* Head, Hair, Beard & Face */}
              <CavemanHead
                cx={320}
                cy={183}
                blink={blink}
                squintRight={false}
                pupilX={pupilOffsetX}
                pupilY={pupilOffsetY}
                mouth="o"
                brows="worried"
              />
            </g>
          ) : (
            /* --------------------------------------------------------
               STANDING / JUMPING / ELECTRO-NORMAL POSE
               -------------------------------------------------------- */
            <g id="caveman-standing">
              {/* Legs */}
              {isStartledJump || isElectrocuted ? (
                /* Splayed / bent airborne legs */
                <>
                  <path
                    d="M 304 252 L 286 270 L 294 277 L 315 256 Z"
                    fill="#FBC8A5"
                  />
                  <path
                    d="M 336 252 L 354 270 L 346 277 L 325 256 Z"
                    fill="#FBC8A5"
                  />
                </>
              ) : (
                /* Standing straight legs */
                <>
                  <rect x="303" y="252" width="11" height="63" rx="3" fill="#FBC8A5" />
                  <rect x="297" y="309" width="16" height="6" rx="3" fill="#FBC8A5" />
                  <rect x="326" y="252" width="11" height="63" rx="3" fill="#FBC8A5" />
                  <rect x="327" y="309" width="16" height="6" rx="3" fill="#FBC8A5" />
                </>
              )}

              {/* Arms (when inspecting, upper shoulders behind tunic while forearms+plugs render in front!) */}
              {isInspecting ? (
                /* Upper arm shoulders behind tunic */
                <>
                  <path
                    d="M 296 206 L 274 228"
                    fill="none"
                    stroke="#FBC8A5"
                    strokeWidth="13"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 344 206 L 366 228"
                    fill="none"
                    stroke="#FBC8A5"
                    strokeWidth="13"
                    strokeLinecap="round"
                  />
                </>
              ) : isStartledJump || isElectrocuted ? (
                /* Flung wide out in air */
                <>
                  <path
                    d="M 296 206 L 254 198"
                    fill="none"
                    stroke="#FBC8A5"
                    strokeWidth="13"
                    strokeLinecap="round"
                  />
                  <circle cx="250" cy="197" r="7" fill="#FBC8A5" />
                  <path
                    d="M 344 206 L 386 198"
                    fill="none"
                    stroke="#FBC8A5"
                    strokeWidth="13"
                    strokeLinecap="round"
                  />
                  <circle cx="390" cy="197" r="7" fill="#FBC8A5" />
                  <g stroke="#3E200C" strokeWidth="1.2" strokeLinecap="round">
                    <line x1="268" y1="196" x2="269" y2="201" />
                    <line x1="272" y1="197" x2="273" y2="202" />
                    <line x1="372" y1="196" x2="371" y2="201" />
                    <line x1="368" y1="197" x2="367" y2="202" />
                  </g>
                </>
              ) : (
                /* Relaxed down at sides (~45°) while chewing wire */
                <>
                  <path
                    d="M 295 206 L 272 232"
                    fill="none"
                    stroke="#FBC8A5"
                    strokeWidth="13"
                    strokeLinecap="round"
                  />
                  <circle cx="270" cy="234" r="7" fill="#FBC8A5" />
                  <path
                    d="M 345 206 L 368 232"
                    fill="none"
                    stroke="#FBC8A5"
                    strokeWidth="13"
                    strokeLinecap="round"
                  />
                  <circle cx="370" cy="234" r="7" fill="#FBC8A5" />
                  <g stroke="#3E200C" strokeWidth="1.2" strokeLinecap="round">
                    <line x1="281" y1="220" x2="285" y2="223" />
                    <line x1="278" y1="223" x2="282" y2="226" />
                    <line x1="359" y1="220" x2="355" y2="223" />
                    <line x1="362" y1="223" x2="358" y2="226" />
                  </g>
                </>
              )}

              {/* Leopard-spotted tunic torso */}
              <path d="M 293 207 L 346 218 L 348 258 L 292 258 Z" fill="#F5931E" />
              <path d="M 293 207 L 315 207 L 346 218 L 346 230 L 293 230 Z" fill="#F5931E" />
              {/* Leopard spots */}
              <g fill="#D96B16">
                <circle cx="304" cy="218" r="3.5" />
                <circle cx="319" cy="227" r="3.2" />
                <circle cx="337" cy="226" r="3.8" />
                <circle cx="303" cy="240" r="3.6" />
                <circle cx="324" cy="246" r="4" />
                <circle cx="340" cy="245" r="3.2" />
                <circle cx="311" cy="252" r="2.8" />
              </g>

              {/* Head & facial expressions */}
              <g transform={`rotate(${chewAngle}, 320, 195)`}>
                <CavemanHead
                  cx={320}
                  cy={183}
                  blink={blink}
                  squintRight={squintRightEye}
                  pupilX={pupilOffsetX}
                  pupilY={pupilOffsetY}
                  mouth={isBiting ? "biting" : "o"}
                  brows={isStartledJump || isElectrocuted ? "shocked" : "furrowed"}
                />
              </g>

              {/* Forearms + Inspected Plugs rendered IN FRONT of tunic & torso */}
              {isInspecting && (
                <g id="inspect-foreground">
                  {/* Left & right plugs gripped in front of tunic */}
                  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                    {/* Left socket connector held in right hand */}
                    <rect x="299" y="241" width="10" height="8" rx="1.5" fill="#1C1D20" />
                    {/* Right 2-prong yellow plug held in left hand */}
                    <g transform="translate(334, 245)">
                      <rect x="-4.5" y="-5" width="9" height="8" rx="1.5" fill="#1C1D20" />
                      <line x1="-2" y1="3" x2="-2" y2="8.5" stroke="#FACC15" strokeWidth="2" />
                      <line x1="2" y1="3" x2="2" y2="8.5" stroke="#FACC15" strokeWidth="2" />
                    </g>
                  </g>

                  {/* Forearms crossing over tunic edge */}
                  <path
                    d="M 274 228 L 298 242"
                    fill="none"
                    stroke="#FBC8A5"
                    strokeWidth="12.5"
                    strokeLinecap="round"
                  />
                  <circle cx="300" cy="242" r="6" fill="#FBC8A5" />
                  <path
                    d="M 366 228 L 339 242"
                    fill="none"
                    stroke="#FBC8A5"
                    strokeWidth="12.5"
                    strokeLinecap="round"
                  />
                  <circle cx="337" cy="242" r="6" fill="#FBC8A5" />

                  {/* Forearm hair hash marks */}
                  <g stroke="#3E200C" strokeWidth="1.2" strokeLinecap="round">
                    <line x1="282" y1="234" x2="285" y2="230" />
                    <line x1="286" y1="236" x2="289" y2="232" />
                    <line x1="290" y1="238" x2="293" y2="234" />
                    <line x1="358" y1="234" x2="355" y2="230" />
                    <line x1="354" y1="236" x2="351" y2="232" />
                    <line x1="350" y1="238" x2="347" y2="234" />
                  </g>
                </g>
              )}
            </g>
          )}
        </g>

        {/* ============================================================
            FOREGROUND CABLE (BITING / ELECTROCUTION RIGHT WIRE TO MOUTH)
            ============================================================ */}
        {(isBiting || isElectrocuted) && (
          <g id="cables-front" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path
              d={`M 426 314 C 368 310, 326 266, ${mouthTargetX} ${mouthTargetY}`}
              stroke={xrayFlash ? "#FEF08A" : "#222327"}
              strokeWidth={xrayFlash ? "4.5" : "4"}
            />

            {/* Yellow lightning bolts racing up the front wire into his mouth */}
            {isWireShock && (
              <g>
                {(() => {
                  const p = shockProgress;
                  const sx = lerp(418, mouthTargetX + 4, p);
                  const sy = lerp(310, mouthTargetY + 10, Math.pow(p, 1.15));
                  return (
                    <g transform={`translate(${sx}, ${sy})`}>
                      <path
                        d="M 12 8 L 2 2 L 6 -3 L -8 -10 L -1 -2 L -5 3 Z"
                        fill="#FDE047"
                        stroke="#FEF08A"
                        strokeWidth="1.2"
                      />
                      <path
                        d="M -10 12 L -2 5 L 8 10 L 0 0 L 9 -6 L -3 -3 Z"
                        fill="#FEF08A"
                        opacity="0.85"
                      />
                    </g>
                  );
                })()}
              </g>
            )}
          </g>
        )}

        {/* "404" layered IN FRONT of the caveman so jumping/electrocution passes right behind it */}
        <text
          x="320"
          y="74"
          textAnchor="middle"
          fill="#2E2F33"
          style={{
            fontFamily: "'Arvo', 'Merriweather', Georgia, serif",
            fontSize: "72px",
            fontWeight: 700,
            letterSpacing: "2px",
          }}
        >
          404
        </text>
      </svg>
    </div>
  );
}

interface CavemanHeadProps {
  cx: number;
  cy: number;
  blink: boolean;
  squintRight: boolean;
  pupilX: number;
  pupilY: number;
  mouth: "o" | "biting";
  brows: "worried" | "furrowed" | "shocked";
}

function CavemanHead({
  cx,
  cy,
  blink,
  squintRight,
  pupilX,
  pupilY,
  mouth,
  brows,
}: CavemanHeadProps) {
  return (
    <g transform={`translate(${cx}, ${cy})`}>
      {/* Ears */}
      <circle cx="-22" cy="1" r="6.5" fill="#FBC8A5" />
      <circle cx="-22" cy="1" r="3" fill="#E5A482" />
      <circle cx="22" cy="1" r="6.5" fill="#FBC8A5" />
      <circle cx="22" cy="1" r="3" fill="#E5A482" />

      {/* Back Hair Crown */}
      <path
        d="M -22 -4 C -24 -22, -10 -30, 4 -29 C 16 -28, 25 -17, 23 -3 L 22 4 L -22 4 Z"
        fill="#5A2D12"
      />
      {/* Messy top tuft */}
      <path
        d="M -16 -23 L -12 -32 L -4 -26 L 3 -33 L 10 -24 L 18 -27 L 14 -18 Z"
        fill="#5A2D12"
      />

      {/* Face Skin */}
      <rect x="-18" y="-17" width="36" height="28" rx="11" fill="#FBC8A5" />

      {/* Front hair bangs over forehead */}
      <path
        d="M -19 -12 C -14 -21, 8 -23, 19 -12 C 12 -10, 4 -12, -2 -10 C -8 -12, -14 -10, -19 -12 Z"
        fill="#5A2D12"
      />

      {/* Full Rounded Beard */}
      <path
        d="M -21 -2 C -26 7, -23 23, -10 28 C -3 31, 6 31, 13 28 C 24 23, 26 7, 21 -2 L 15 1 C 10 -3, -10 -3, -15 1 Z"
        fill="#5A2D12"
      />

      {/* Eyes */}
      {blink || squintRight ? (
        <line
          x1="-12"
          y1="-4"
          x2="-4"
          y2="-4"
          stroke="#1F1A17"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      ) : (
        <circle cx={-8 + pupilX * 0.45} cy={-4 + pupilY * 0.45} r="2.2" fill="#1F1A17" />
      )}

      {blink ? (
        <line
          x1="4"
          y1="-4"
          x2="12"
          y2="-4"
          stroke="#1F1A17"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      ) : (
        <circle cx={8 + pupilX * 0.45} cy={-4 + pupilY * 0.45} r="2.2" fill="#1F1A17" />
      )}

      {/* Eyebrows */}
      {brows === "worried" && (
        <g stroke="#4A230D" strokeWidth="2.4" strokeLinecap="round">
          <line x1="-13" y1="-9" x2="-4" y2="-10.5" />
          <line x1="4" y1="-10.5" x2="13" y2="-9" />
        </g>
      )}
      {brows === "furrowed" && (
        <g stroke="#4A230D" strokeWidth="2.5" strokeLinecap="round">
          <line x1="-13" y1="-10.5" x2="-3" y2="-8.5" />
          <line x1="3" y1="-8.5" x2="13" y2="-10.5" />
        </g>
      )}
      {brows === "shocked" && (
        <g stroke="#4A230D" strokeWidth="2.4" strokeLinecap="round">
          <line x1="-13" y1="-12" x2="-4" y2="-13" />
          <line x1="4" y1="-13" x2="13" y2="-12" />
        </g>
      )}

      {/* Pinkish-Red Nose */}
      <ellipse cx="0" cy="-0.5" rx="4.6" ry="5.5" fill="#E86A54" />

      {/* Mouth */}
      {mouth === "biting" ? (
        <ellipse cx="5" cy="9.5" rx="3.4" ry="2.5" fill="#2A1208" />
      ) : (
        <circle cx="0" cy="9" r="2.6" fill="#2A1208" />
      )}
    </g>
  );
}
