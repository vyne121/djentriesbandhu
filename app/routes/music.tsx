import { ReleaseCarousel } from "../components/release-carousel";
import { band } from "../content";
import {
  Kicker,
  FeaturedVideo,
  PageHeading,
  Placeholder,
} from "../components/site";
import { ListenButton } from "../components/player";
import { pageMeta } from "../lib/meta";
export const meta = () =>
  pageMeta(
    "Zene",
    "Hallgass bele a Djentries dalaiba, fedezd fel a megjelenéseket és nézd meg a zenekart élőben.",
    "/zene",
  );
export default function Music() {
  return (
    <>
      <PageHeading title="Zene" />
      <section className="wrap section pt-0">
        <div className="release-list">
          {band.releases.length ? (
            <ReleaseCarousel releases={band.releases} />
          ) : (
            <div className="release-grid">
              <img
                className="album-cover"
                src="/images/record.svg"
                alt="Lemezborító látványterv"
                width="700"
                height="700"
              />
              <div className="release-copy">
                <Kicker>Djentries / {band.genre}</Kicker>
                <h2>
                  A mi hangunk.
                  <br />A te füledben.
                </h2>
                <p>
                  A Spotify-lejátszóval itt, az oldalon hallgathatod a
                  megjelenéseinket.
                </p>
                <ListenButton />
                <Placeholder>
                  A jóváhagyott megjelenések és borítók feltöltésére várunk.
                </Placeholder>
              </div>
            </div>
          )}
        </div>
      </section>
      {(band.preview || band.video.youtubeId) && (
        <section className="wrap section">
          <h2 className="mb-8">Videó</h2>
          <FeaturedVideo />
        </section>
      )}
    </>
  );
}
