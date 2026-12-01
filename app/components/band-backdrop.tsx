import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { Button } from "./ui/button";

const montage = "/media/zenekar-montazs.mp4";
const poster = "/media/zenekar-montazs.webp";

function playMontage(video: HTMLVideoElement) {
  if (!video.hasAttribute("src")) video.src = montage;
  void video.play().catch(() => {
    // The poster and playback button remain available if playback is blocked.
  });
}

export function BandBackdrop() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const preference = useRef<"play" | "pause" | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;

    function syncPlayback() {
      if (!video) return;
      const wantsPlayback =
        preference.current === "play" ||
        (preference.current === null && !motion.matches);

      if (visible && wantsPlayback) playMontage(video);
      else video.pause();
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncPlayback();
    });
    observer.observe(video);
    motion.addEventListener("change", syncPlayback);

    return () => {
      observer.disconnect();
      motion.removeEventListener("change", syncPlayback);
      video.pause();
    };
  }, []);

  function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      preference.current = "play";
      playMontage(video);
    } else {
      preference.current = "pause";
      video.pause();
    }
  }

  const label = playing
    ? "Háttérvideó szüneteltetése"
    : "Háttérvideó lejátszása";

  return (
    <>
      <div className="band-backdrop" aria-hidden="true">
        <video
          ref={videoRef}
          poster={poster}
          muted
          playsInline
          loop
          preload="none"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => setPlaying(false)}
        />
      </div>
      <div className="wrap band-backdrop-controls">
        <Button
          className="band-backdrop-toggle"
          size="icon"
          variant="outline"
          type="button"
          aria-label={label}
          title={label}
          onClick={togglePlayback}
        >
          {playing ? <Pause size={17} /> : <Play size={17} />}
        </Button>
      </div>
    </>
  );
}
