import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, CalendarDays, Radio } from "lucide-react";
import { band } from "../content";
import { Button } from "./ui/button";
import { Placeholder } from "./site";
import { safeExternalUrl } from "../lib/utils";

export function Events({ compact = false }: { compact?: boolean }) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState("loading");
  const widget = useRef<HTMLDivElement>(null);
  const artist = band.bandsintown;
  useEffect(() => {
    const container = widget.current;
    if (!artist || !container) return;
    setState("loading");
    const timer = setTimeout(() => setState("error"), 18000);
    const observer = new MutationObserver(() => {
      if (container.querySelector(".bit-widget, iframe")) {
        setState("ready");
        clearTimeout(timer);
      }
    });
    observer.observe(container, { childList: true, subtree: true });
    const script = document.createElement("script");
    script.charset = "utf-8";
    script.src = "https://widgetv3.bandsintown.com/main.min.js";
    script.onerror = () => { setState("error"); clearTimeout(timer); };
    container.appendChild(script);
    return () => { clearTimeout(timer); observer.disconnect(); script.remove(); };
  }, [attempt, artist]);
  if (!artist) return <div className="events-placeholder"><div className="event-date"><CalendarDays size={32} /><span>ÉLŐBEN</span></div><div><h3>A következő találkozás.</h3><p>A koncertdátumok hamarosan itt.</p><Placeholder>A Bandsintown-profil csatlakoztatására várunk.</Placeholder></div><Radio size={26} className="event-radio" /></div>;
  return <div className="events-embed"><p className="small muted" role="status">{state === "loading" ? "Koncertek betöltése…" : state === "error" ? "A koncertlista most nem tölthető be. Ez nem jelenti azt, hogy nincs közelgő koncert." : "A koncertlistát a Bandsintown szolgáltatja."}</p><div ref={widget} key={attempt} className="bandsintown-widget"><a className="bit-widget-initializer" data-artist-name={artist.artist} data-display-limit={compact ? "3" : "all"} data-background-color="#161616" data-text-color="#f3f3f3" data-link-color="#f25660" data-display-past-dates="false" data-language="hu" data-button-label-capitalization="uppercase" data-event-ticket-text="JEGYEK" data-follow-section-cta-text="KÖVETÉS" data-display-play-my-city="false" /></div>{state === "error" && <Button variant="outline" onClick={() => setAttempt(value => value + 1)}>ÚJRAPRÓBÁLOM</Button>}{safeExternalUrl(artist.url) && <a className="text-link mt-6" href={artist.url} target="_blank" rel="noopener noreferrer">DJENTRIES A BANDSINTOWNON<ArrowUpRight size={16} /></a>}</div>;
}
