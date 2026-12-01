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
import { Events } from "../components/events";
import { pageMeta } from "../lib/meta";

export const meta = () =>
  pageMeta(
    "Ébredj fel",
    "Ébredj fel – videórészlet a budapesti Djentriestől. Zenék, koncertdátumok és sajtóanyag.",
    "/",
  );

export default function Home() {
  const release = band.releases[0];
  const campaign = brandAssets.campaign;

  return (
    <>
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
              <h2>{release?.title ?? "Megjelenések"}</h2>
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

      <section className="wrap section intro" id="felfedezes">
        <div className="intro-grid">
          <img
            className="intro-portrait"
            src={band.portrait}
            alt="A Djentries négy tagja"
            width="800"
            height="534"
            loading="lazy"
          />
          <div>
            <p className="kicker">
              {band.homeBase} · {band.genre}
            </p>
            <h2>A zenekar</h2>
            {band.shortBio && <p className="lead">{band.shortBio}</p>}
            {pageAvailable("/epk") && (
              <Link className="text-link" to="/epk">
                Sajtóanyag és zenekari infók
              </Link>
            )}
          </div>
        </div>
        <div className="live-photo-pair">
          {brandAssets.bandPhotos.map((photo) => (
            <img
              key={photo.src}
              src={photo.src}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              loading="lazy"
            />
          ))}
        </div>
      </section>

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
