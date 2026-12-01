import { Link } from "react-router";
import { Play } from "lucide-react";
import { band, brandAssets, pageAvailable } from "../content";
import {
  Booking,
  FeaturedVideo,
  MerchPreview,
  SectionHeader,
} from "../components/site";
import { ListenButton } from "../components/player";
import { Button } from "../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "../components/ui/dialog";
import { BandBackdrop } from "../components/band-backdrop";
import { Events } from "../components/events";
import { pageMeta } from "../lib/meta";

export const meta = () =>
  pageMeta(
    "Ébredj fel",
    "Ébredj fel – videórészlet a budapesti Djentriestől. Zenék, koncertdátumok és sajtóanyag.",
    "/",
  );

const aboutPhotos = [
  { src: "/images/brand/band-portrait.webp", width: 1024, height: 768, fullBand: true, position: "about-photo-01" },
  { src: "/images/live/395.jpg", width: 1200, height: 801, fullBand: true, position: "about-photo-02" },
  { src: "/images/live/433.jpg", width: 1200, height: 801, fullBand: true, position: "about-photo-03" },
  { src: "/images/live/439.jpg", width: 1200, height: 801, fullBand: true, position: "about-photo-04" },
  { src: "/images/live/560.jpg", width: 1200, height: 801, fullBand: true, position: "about-photo-05" },
  { src: "/images/live/188.jpg", width: 1200, height: 801, fullBand: false, position: "about-photo-06" },
  { src: "/images/live/235.jpg", width: 1200, height: 801, fullBand: false, position: "about-photo-07" },
  { src: "/images/live/248.jpg", width: 1200, height: 801, fullBand: false, position: "about-photo-08" },
  { src: "/images/live/254.jpg", width: 1200, height: 801, fullBand: false, position: "about-photo-09" },
  { src: "/images/live/270.jpg", width: 1200, height: 801, fullBand: false, position: "about-photo-10" },
  { src: "/images/live/300.jpg", width: 1200, height: 801, fullBand: false, position: "about-photo-11" },
  { src: "/images/live/304.jpg", width: 1200, height: 801, fullBand: false, position: "about-photo-12" },
  { src: "/images/live/329.jpg", width: 1200, height: 801, fullBand: false, position: "about-photo-13" },
  { src: "/images/live/336.jpg", width: 1200, height: 801, fullBand: false, position: "about-photo-14" },
  { src: "/images/live/356.jpg", width: 1200, height: 801, fullBand: false, position: "about-photo-15" },
  { src: "/images/live/367.jpg", width: 1200, height: 801, fullBand: false, position: "about-photo-16" },
  { src: "/images/live/380.jpg", width: 801, height: 1200, fullBand: false, position: "about-photo-17" },
  { src: "/images/live/405.jpg", width: 1200, height: 801, fullBand: false, position: "about-photo-18" },
  { src: "/images/live/417.jpg", width: 801, height: 1200, fullBand: false, position: "about-photo-19" },
  { src: "/images/live/448.jpg", width: 1200, height: 801, fullBand: false, position: "about-photo-20" },
  { src: "/images/live/454.jpg", width: 801, height: 1200, fullBand: false, position: "about-photo-21" },
  { src: "/images/live/461.jpg", width: 1200, height: 801, fullBand: false, position: "about-photo-22" },
  { src: "/images/live/470.jpg", width: 1200, height: 801, fullBand: false, position: "about-photo-23" },
  { src: "/images/live/494.jpg", width: 1200, height: 801, fullBand: false, position: "about-photo-24" },
];

export default function Home() {
  const release = band.releases[0];
  const campaign = brandAssets.campaign;

  return (
    <>
      <section className="intro" id="felfedezes" aria-labelledby="band-heading">
        <BandBackdrop />
        <div className="wrap section intro-copy">
          <h2 id="band-heading">
            <img
              src="/images/brand/djentries-wordmark.svg"
              alt="DJENTRIES"
              width="1100"
              height="84"
            />
          </h2>
          <p className="kicker">
            {band.homeBase} · {band.genre}
          </p>
        </div>
      </section>

      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <p className="kicker hero-kicker">
              <span />
              {band.genre} · {band.homeBase}
            </p>
            <h1>
              <img
                src={campaign.title}
                alt="Ébredj fel"
                width="640"
                height="120"
              />
            </h1>
            <div className="hero-actions">
              <Dialog>
                <DialogTrigger asChild>
                  <Button>
                    <Play size={16} fill="currentColor" />
                    Videórészlet
                  </Button>
                </DialogTrigger>
                <DialogContent className="campaign-dialog">
                  <DialogTitle className="dialog-title">Ébredj fel</DialogTitle>
                  <DialogDescription>
                    Részlet a Djentries videójából.
                  </DialogDescription>
                  <video
                    controls
                    playsInline
                    preload="metadata"
                    poster={campaign.videoPoster}
                    src={campaign.video}
                    aria-label="Ébredj fel – videórészlet"
                  />
                  <a className="text-link" href={campaign.video}>
                    Videórészlet megnyitása
                  </a>
                </DialogContent>
              </Dialog>
              <ListenButton label="Hallgass minket!" outline />
            </div>
          </div>
          <picture className="hero-media">
            <source
              media="(max-width: 767px)"
              srcSet={campaign.mobileArtwork}
            />
            <img
              className="hero-image"
              src={campaign.artwork}
              alt="Vörösen izzó, repedezett bolygó a víztükör fölött"
              width="1440"
              height="1440"
              fetchPriority="high"
            />
          </picture>
        </div>
      </section>

      <section className="about-section" aria-labelledby="about-heading">
        <div className="about-gallery" aria-hidden="true">
          {aboutPhotos.map((photo) => (
            <img
              key={photo.src}
              className={`about-photo ${photo.position}${photo.fullBand ? " about-photo-full-band" : ""}`}
              src={photo.src}
              alt=""
              width={photo.width}
              height={photo.height}
              loading="lazy"
              decoding="async"
            />
          ))}
        </div>
        <div className="about-shade" />
        <div className="wrap section about-copy">
          <div className="about-copy-inner">
            <h2 id="about-heading">RÓLUNK</h2>
            {band.shortBio && <p className="lead">{band.shortBio}</p>}
            {pageAvailable("/epk") && (
              <Link className="text-link" to="/epk">
                Sajtóanyag és zenekari infók
              </Link>
            )}
          </div>
        </div>
      </section>

      {(release || band.spotifyArtist) && (
        <section className="release-section">
          <div className="wrap section release-grid">
            {release && (
              <div className="record-art">
                <img
                  src={release.artwork}
                  alt={`${release.title} – borító`}
                  width="1000"
                  height="1000"
                  loading="lazy"
                />
              </div>
            )}
            <div className="release-copy">
              <p className="kicker">Djentries · Zene</p>
              <h2>
                {release?.title === "Ébredj fel" ? (
                  <img
                    src={campaign.title}
                    alt={release.title}
                    width="640"
                    height="120"
                  />
                ) : (
                  (release?.title ?? "Megjelenések")
                )}
              </h2>
              <ListenButton
                label="Hallgasd meg Spotify-on!"
                url={release?.spotify ?? null}
              />
              {pageAvailable("/zene") && (
                <Link className="text-link" to="/zene">
                  Minden megjelenés
                </Link>
              )}
            </div>
          </div>
        </section>
      )}

      {(band.preview || band.bandsintown) && (
        <section className="wrap section">
          <SectionHeader
            title="Koncertek"
            href="/koncertek"
            link="Összes koncert"
          />
          <Events compact />
          {band.credentials.length > 0 && (
            <div className="credentials">
              {band.credentials.map((credential) => (
                <span key={credential}>{credential}</span>
              ))}
            </div>
          )}
        </section>
      )}

      {(band.preview || band.video.youtubeId) && (
        <section className="video-section">
          <div className="wrap section">
            <SectionHeader title="Videó" />
            <FeaturedVideo />
          </div>
        </section>
      )}

      {band.shopify && (
        <section className="merch-section">
          <div className="wrap section">
            <SectionHeader title="Merch" href="/shop" link="Shop" />
            <MerchPreview />
          </div>
        </section>
      )}
      {(band.preview || band.booking.email || band.booking.phone) && (
        <Booking />
      )}
    </>
  );
}
