import { ArrowDown, Download } from "lucide-react";
import { band } from "../content";
import {
  Booking,
  Downloads,
  Kicker,
  FeaturedVideo,
  PageHeading,
  Placeholder,
} from "../components/site";
import { Button } from "../components/ui/button";
import { pageMeta } from "../lib/meta";
import { safeExternalUrl } from "../lib/utils";
export const meta = () =>
  pageMeta(
    "Sajtó / EPK",
    "Djentries elektronikus sajtóanyag. Biográfia, videó, sajtófotók, technikai dokumentumok és booking.",
    "/epk",
  );
export default function Epk() {
  const pack = band.downloads.find((d) => d.label === "Teljes sajtóanyag");
  return (
    <>
      <PageHeading title="Sajtóanyag" />
      <div className="wrap epk-actions">
        {pack?.href ? (
          <Button asChild>
            <a href={pack.href} download>
              Teljes sajtóanyag
              <Download size={17} />
            </a>
          </Button>
        ) : (
          <Button asChild variant="outline">
            <a href="#anyagok">
              Sajtóanyagokhoz
              <ArrowDown size={17} />
            </a>
          </Button>
        )}
        <a href="#kapcsolat" className="text-link">
          Booking & kapcsolat ↗
        </a>
      </div>
      <section className="wrap section epk-grid">
        <div>
          <h2>Djentries</h2>
          {band.shortBio ? (
            <p>{band.shortBio}</p>
          ) : (
            <Placeholder>A jóváhagyott rövid biográfia helye.</Placeholder>
          )}
          {band.fullBio && (
            <div className="prose-copy">
              {band.fullBio.split("\n\n").map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          )}
          <img
            className="epk-portrait"
            src={band.portrait}
            alt="A Djentries négy tagja"
            width="800"
            height="534"
            loading="lazy"
          />
        </div>
        <dl className="facts">
          <div>
            <dt>Műfaj</dt>
            <dd>{band.genre}</dd>
          </div>
          {(band.homeBase || band.preview) && (
            <div>
              <dt>Székhely</dt>
              <dd>{band.homeBase ?? "Megadásra vár"}</dd>
            </div>
          )}
          {(band.setLengths || band.preview) && (
            <div>
              <dt>Műsoridő / formátum</dt>
              <dd>{band.setLengths ?? "Egyeztetésre vár"}</dd>
            </div>
          )}
          {(band.lineup.length > 0 || band.preview) && (
            <div>
              <dt>Felállás</dt>
              <dd>
                {band.lineup.length
                  ? band.lineup.map((m) => (
                      <span className="block" key={m.name}>
                        {m.url && safeExternalUrl(m.url) ? (
                          <a
                            className="member-link"
                            href={m.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {m.name}
                          </a>
                        ) : (
                          m.name
                        )}{" "}
                        - {m.role}
                      </span>
                    ))
                  : "A végleges taglista hamarosan."}
              </dd>
            </div>
          )}
        </dl>
      </section>
      {(band.preview || band.video.youtubeId) && (
        <section className="wrap section pt-0">
          <FeaturedVideo />
        </section>
      )}
      {band.credentials.length > 0 && (
        <section className="wrap section">
          <Kicker>Eddig / mérföldkövek</Kicker>
          <ul className="credential-list">
            {band.credentials.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </section>
      )}
      {band.pressQuotes.length > 0 && (
        <section className="wrap section">
          <Kicker>Rólunk írták</Kicker>
          {band.pressQuotes.map((q) => (
            <figure className="press-quote" key={q.url}>
              <blockquote>„{q.text}”</blockquote>
              <figcaption>
                <a href={q.url} target="_blank" rel="noopener noreferrer">
                  {q.source} ↗
                </a>
              </figcaption>
            </figure>
          ))}
        </section>
      )}
      <section className="epk-downloads" id="anyagok">
        <div className="wrap section">
          <h2>Letöltések</h2>
          <Downloads />
        </div>
      </section>
      <Booking />
    </>
  );
}
