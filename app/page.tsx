"use client";

import { useEffect, useRef, useState } from "react";

export default function GridFridge2066UI() {
  const inventory = [
    { name: "Filtered Water", qty: "12%", status: "Critical" },
    { name: "Milk", qty: "18%", status: "Low" },
    { name: "Eggs", qty: "3 units", status: "Limited" },
    { name: "Butter", qty: "9%", status: "Critical" },
    { name: "Greens", qty: "21%", status: "Consume Soon" },
  ];

  const suggestions = [
    "Hydration reserve predicted to fall below household baseline by 18:40.",
    "Milk depletion trend exceeds weekly average by 1.8 days.",
    "Auto-Replenishment is available for essential items.",
  ];

  const [hours, setHours] = useState("08");
  const [minutes, setMinutes] = useState("42");
  const [showColon, setShowColon] = useState(true);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraDenied, setCameraDenied] = useState(false);
  const [doorOpenCount, setDoorOpenCount] = useState(0);

  const [showAd, setShowAd] = useState(false);
  const [showLockedMessage, setShowLockedMessage] = useState(false);
  const [lockedVisible, setLockedVisible] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hiddenCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const previousBrightnessRef = useRef<number | null>(null);
  const cooldownRef = useRef(false);
  const streamRef = useRef<MediaStream | null>(null);
  const lockedFadeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lockedHideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setHours(String(now.getHours()).padStart(2, "0"));
      setMinutes(String(now.getMinutes()).padStart(2, "0"));
    };

    updateClock();

    const clockInterval = setInterval(updateClock, 1000);
    const blinkInterval = setInterval(() => {
      setShowColon((prev) => !prev);
    }, 500);

    return () => {
      clearInterval(clockInterval);
      clearInterval(blinkInterval);
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
          },
          audio: false,
        });

        if (!mounted) return;

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        setCameraReady(true);
        setCameraDenied(false);
      } catch (error) {
        console.error("Camera access failed:", error);
        if (!mounted) return;
        setCameraDenied(true);
        setCameraReady(false);
      }
    };

    startCamera();

    return () => {
      mounted = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (!cameraReady) return;
    if (showAd) return;

    let animationFrameId = 0;

    const analyzeBrightness = () => {
      const video = videoRef.current;
      const canvas = hiddenCanvasRef.current;

      if (!video || !canvas) {
        animationFrameId = requestAnimationFrame(analyzeBrightness);
        return;
      }

      if (video.readyState < 2) {
        animationFrameId = requestAnimationFrame(analyzeBrightness);
        return;
      }

      const width = 64;
      const height = 48;

      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) {
        animationFrameId = requestAnimationFrame(analyzeBrightness);
        return;
      }

      ctx.drawImage(video, 0, 0, width, height);

      const frame = ctx.getImageData(0, 0, width, height).data;
      let total = 0;

      for (let i = 0; i < frame.length; i += 4) {
        const r = frame[i];
        const g = frame[i + 1];
        const b = frame[i + 2];
        total += (r + g + b) / 3;
      }

      const averageBrightness = total / (frame.length / 4);

      const prev = previousBrightnessRef.current;

      if (prev !== null) {
        const difference = averageBrightness - prev;

        const strongLightDetected =
          difference > 35 && averageBrightness > 90 && !cooldownRef.current;

        if (strongLightDetected) {
          cooldownRef.current = true;

          setDoorOpenCount((prevCount) => {
            const nextCount = prevCount + 1;

            if (nextCount >= 5) {
              setShowAd(true);
              setShowLockedMessage(false);
              setLockedVisible(false);
              return 0;
            }

            return nextCount;
          });

          setTimeout(() => {
            cooldownRef.current = false;
          }, 2500);
        }
      }

      previousBrightnessRef.current = averageBrightness;
      animationFrameId = requestAnimationFrame(analyzeBrightness);
    };

    animationFrameId = requestAnimationFrame(analyzeBrightness);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [cameraReady, showAd]);

  const handleAdClick = () => {
    if (lockedFadeTimeoutRef.current) {
      clearTimeout(lockedFadeTimeoutRef.current);
    }
    if (lockedHideTimeoutRef.current) {
      clearTimeout(lockedHideTimeoutRef.current);
    }

    setShowLockedMessage(true);
    setLockedVisible(true);

    lockedFadeTimeoutRef.current = setTimeout(() => {
      setLockedVisible(false);
    }, 2500);

    lockedHideTimeoutRef.current = setTimeout(() => {
      setShowLockedMessage(false);
    }, 3000);
  };

  const handleAdEnded = () => {
    setShowAd(false);
    setShowLockedMessage(false);
    setLockedVisible(false);

    if (lockedFadeTimeoutRef.current) {
      clearTimeout(lockedFadeTimeoutRef.current);
    }
    if (lockedHideTimeoutRef.current) {
      clearTimeout(lockedHideTimeoutRef.current);
    }
  };

  useEffect(() => {
    return () => {
      if (lockedFadeTimeoutRef.current) {
        clearTimeout(lockedFadeTimeoutRef.current);
      }
      if (lockedHideTimeoutRef.current) {
        clearTimeout(lockedHideTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#f5f7f8] p-6 font-sans text-[#111111] md:p-8">
      <video ref={videoRef} className="hidden" autoPlay playsInline muted />
      <canvas ref={hiddenCanvasRef} className="hidden" />

      <div className="mx-auto max-w-7xl overflow-hidden rounded-[28px] border border-black/10 bg-white shadow-[0_10px_40px_rgba(0,0,0,0.04)]">
        <div className="flex items-center justify-between border-b border-black/10 px-6 py-4 md:px-8 md:py-5">
          <div>
            <div className="text-[11px] uppercase tracking-[0.35em] text-black/40">
              Grid Domestic Interface
            </div>

            <div className="mt-1 flex items-center gap-3">
              <img
                src="/Grid.png"
                alt="Grid logo"
                className="h-8 w-auto object-contain md:h-10"
              />
              <span className="text-2xl font-medium tracking-[-0.04em] md:text-3xl">
                Kitchen Access Node
              </span>
            </div>
          </div>

          <div className="text-right">
            <div className="text-[11px] uppercase tracking-[0.3em] text-black/35">
              Local Time
            </div>

            <div className="mt-1 flex items-center justify-end font-semibold tracking-[-0.08em]">
              <span className="text-5xl md:text-6xl">{hours}</span>
              <span
                className={`mx-1 text-5xl transition-opacity duration-150 md:text-6xl ${
                  showColon ? "opacity-100" : "opacity-15"
                }`}
              >
                :
              </span>
              <span className="text-5xl md:text-6xl">{minutes}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12">
          <aside className="border-b border-black/10 bg-[#fafbfb] p-6 md:p-8 xl:col-span-3 xl:border-r xl:border-b-0">
            <div className="space-y-6">
              <div>
                <div className="text-[11px] uppercase tracking-[0.3em] text-black/35">
                  Date
                </div>
                <p className="mt-2 text-lg font-medium">11 March 2066</p>
              </div>

              <div>
                <div className="text-[11px] uppercase tracking-[0.3em] text-black/35">
                  Outdoor Weather
                </div>
                <div className="mt-2 flex items-end justify-between">
                  <div>
                    <p className="text-4xl font-semibold tracking-[-0.06em]">
                      14°C
                    </p>
                    <p className="mt-1 text-sm text-black/55">
                      Clouded / Light wind
                    </p>
                  </div>

                  <div className="flex h-12 w-12 items-center justify-center rounded-full border border-black/10 bg-white text-black/55">
                    ☁
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <MetricCard label="Indoor Temp" value="22°C" />
                <MetricCard label="Indoor Humidity" value="46%" />
                <MetricCard label="Fridge Temp" value="3.2°C" />
                <MetricCard label="Cooling Status" value="Stable" />
              </div>

              <div className="rounded-2xl border border-black/10 bg-white p-4">
                <div className="text-[11px] uppercase tracking-[0.3em] text-black/35">
                  System State
                </div>
                <div className="mt-3 space-y-2 text-sm text-black/65">
                  <p>Freshness retention operating within safe range.</p>
                  <p>Predictive restock model active.</p>
                  <p>Household consumption tracking enabled.</p>
                </div>
              </div>

              <div className="rounded-2xl border border-black/10 bg-white p-4">
                <div className="text-[11px] uppercase tracking-[0.3em] text-black/35">
                  Camera / Door Activity
                </div>
                <div className="mt-3 space-y-2 text-sm text-black/65">
                  <p>
                    Camera status:{" "}
                    <span className="font-medium text-black">
                      {cameraReady
                        ? "Active"
                        : cameraDenied
                        ? "Permission Denied"
                        : "Connecting..."}
                    </span>
                  </p>
                  <p>
                    Light-trigger count:{" "}
                    <span className="font-medium text-black">
                      {doorOpenCount} / 5
                    </span>
                  </p>
                  <p className="text-black/50">
                    Sudden high light exposure is interpreted as door access.
                  </p>
                </div>
              </div>
            </div>
          </aside>

          <main className="border-b border-black/10 p-6 md:p-8 xl:col-span-6 xl:border-r xl:border-b-0">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] uppercase tracking-[0.3em] text-black/35">
                  Refrigerated Inventory
                </div>
                <h2 className="mt-2 text-2xl font-medium tracking-[-0.04em]">
                  Current Shelf Status
                </h2>
              </div>

              <div className="rounded-full border border-black/10 px-3 py-1.5 text-xs uppercase tracking-[0.25em] text-black/45">
                Synced 08:41
              </div>
            </div>

            <div className="mt-6 grid gap-3">
              {inventory.map((item) => (
                <div
                  key={item.name}
                  className="grid grid-cols-[1.4fr_0.8fr_0.8fr] items-center rounded-2xl border border-black/10 bg-[#fcfcfc] px-4 py-4"
                >
                  <div>
                    <p className="text-base font-medium tracking-[-0.02em]">
                      {item.name}
                    </p>
                    <p className="mt-1 text-xs uppercase tracking-[0.22em] text-black/35">
                      Tracked Consumption Unit
                    </p>
                  </div>

                  <div className="text-sm text-black/70">{item.qty}</div>

                  <div className="justify-self-end">
                    <span className="rounded-full border border-black/10 px-3 py-1 text-xs uppercase tracking-[0.2em] text-black/55">
                      {item.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-[24px] border border-black/10 bg-[#f8fafb] p-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-[11px] uppercase tracking-[0.3em] text-black/35">
                    Consumption Forecast
                  </div>
                  <h3 className="mt-2 text-lg font-medium tracking-[-0.03em]">
                    Essential depletion predicted within 24 hours
                  </h3>
                </div>

                <div className="text-sm text-black/45">Confidence 96.2%</div>
              </div>

              <div className="mt-4 h-3 overflow-hidden rounded-full bg-black/5">
                <div className="h-full w-[78%] rounded-full bg-black/70" />
              </div>

              <div className="mt-3 flex items-center justify-between text-sm text-black/55">
                <span>Restock threshold approaching</span>
                <span>ETA prediction: 19:10</span>
              </div>
            </div>
          </main>

          <section className="bg-[#fbfcfc] p-6 md:p-8 xl:col-span-3">
            <div>
              <div className="text-[11px] uppercase tracking-[0.3em] text-black/35">
                Algorithm Notice
              </div>
              <h2 className="mt-2 text-2xl font-medium tracking-[-0.04em]">
                Auto-Replenishment Prompt
              </h2>
            </div>

            <div className="mt-6 rounded-[24px] border border-black/10 bg-white p-5 shadow-[0_8px_30px_rgba(0,0,0,0.03)]">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-[0.25em] text-black/35">
                  Priority Alert
                </span>
                <span className="rounded-full border border-black/10 px-2.5 py-1 text-[10px] uppercase tracking-[0.25em] text-black/45">
                  Grid AI
                </span>
              </div>

              <p className="mt-4 text-lg font-medium leading-snug tracking-[-0.03em]">
                Detected shortage in essential hydration and breakfast inventory.
              </p>

              <div className="mt-5 space-y-3">
                {suggestions.map((item) => (
                  <div
                    key={item}
                    className="rounded-2xl border border-black/10 bg-[#f7f8f8] px-4 py-3 text-sm leading-relaxed text-black/68"
                  >
                    {item}
                  </div>
                ))}
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <button className="rounded-2xl border border-black/10 bg-black px-4 py-3 text-sm tracking-[0.02em] text-white">
                  Approve Order
                </button>
                <button className="rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm tracking-[0.02em] text-black/70">
                  Delay 6h
                </button>
              </div>

              <button className="mt-3 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm tracking-[0.02em] text-black/70">
                Review Alternatives
              </button>
            </div>

            <div className="mt-6 rounded-[24px] border border-black/10 bg-white p-5">
              <div className="text-[11px] uppercase tracking-[0.3em] text-black/35">
                Delivery / Subscription
              </div>
              <div className="mt-4 space-y-3 text-sm text-black/65">
                <div className="flex items-center justify-between">
                  <span>Grid Essentials Plan</span>
                  <span>Active</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Next delivery slot</span>
                  <span>10:10–10:25</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Household Stability Score</span>
                  <span>92</span>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {showAd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 md:p-6">
          <div
            className="relative w-full max-w-6xl overflow-hidden rounded-[28px] border border-white/15 bg-black shadow-2xl"
            onClick={handleAdClick}
          >
            <video
              src="/ad.mp4"
              autoPlay
              playsInline
              className="h-auto w-full"
              onEnded={handleAdEnded}
            />

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

            <div className="absolute left-6 top-6 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs uppercase tracking-[0.25em] text-white/80 backdrop-blur-sm">
              Sponsored Interruption
            </div>

            {showLockedMessage && (
              <div
                className={`absolute inset-0 flex items-center justify-center p-6 transition-opacity duration-500 md:p-10 ${
                  lockedVisible ? "opacity-100" : "opacity-0"
                }`}
              >
                <div className="flex w-full max-w-2xl flex-col items-center justify-center rounded-[28px] border border-white/15 bg-black/80 p-8 text-center backdrop-blur-md md:p-12">
                  <img
                    src="/Locked.png"
                    alt="Locked icon"
                    className="mb-6 h-24 w-auto object-contain md:h-32"
                  />

                  <div className="text-4xl font-semibold tracking-[-0.05em] text-white md:text-6xl">
                    LOCKED
                  </div>

                  <p className="mt-4 text-base text-white/80 md:text-xl">
                    Upgrade to Premium Gridism to unlock!
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function MetricCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-black/10 bg-white p-4">
      <div className="text-[10px] uppercase tracking-[0.24em] text-black/35">
        {label}
      </div>
      <div className="mt-2 text-lg font-medium tracking-[-0.03em]">
        {value}
      </div>
    </div>
  );
}