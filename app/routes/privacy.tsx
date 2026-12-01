import { band } from "../content";
import { PageHeading, Placeholder } from "../components/site";
import { pageMeta } from "../lib/meta";
export const meta = () =>
  pageMeta(
    "Adatvédelem",
    "Tájékoztatás a Djentries oldal külső lejátszóiról és szolgáltatásairól.",
    "/adatvedelem",
  );
export default function Privacy() {
  return (
    <>
      <PageHeading title="Adatvédelem" />
      <section className="wrap section pt-0 prose-copy">
        {band.privacyText ? (
          band.privacyText.split("\n\n").map((p, i) => <p key={i}>{p}</p>)
        ) : (
          <Placeholder>
            Előnézeti tájékoztató. A végleges adatkezelési tájékoztatót és az
            adatkezelő elérhetőségét a zenekar adja meg publikálás előtt.
          </Placeholder>
        )}
        <h2>Külső tartalmak</h2>
        <p>
          A YouTube-lejátszó és a Bandsintown-koncertlista az őket megjelenítő
          oldallal együtt betöltődik, és ekkor kapcsolatot létesít a
          szolgáltatóval. A videó lejátszása kattintásra indul. A Spotify-lejátszó
          a hozzá tartozó gomb megnyomásakor töltődik be. A külső szolgáltatók
          a saját adatkezelési feltételeik szerint működnek.
        </p>
        <p>
          A megnyitott Spotify-lejátszó belső oldalváltáskor működésben marad.
          A bezárás gombbal állíthatod le.
        </p>
        <h2>Kapcsolat és vásárlás</h2>
        <p>
          A booking e-mail- és telefonlinkek a saját leveleződet vagy
          telefonalkalmazásodat nyitják meg. A kapcsolatfelvételi űrlap a küldés
          gomb megnyomásakor továbbítja a nevedet, e-mail-címedet, az üzeneted
          tárgyát és tartalmát a FormSubmit szolgáltatásnak, amely e-mailben
          juttatja el a zenekarhoz. Az űrlap betöltésekor nem létesül kapcsolat
          a FormSubmittal. Az oldal nem menti a kitöltött üzenetet a böngésző
          tárhelyére. A shop megnyitásakor az oldal a Shopify-tól tölti be a
          termékadatokat. A fizetés és a rendelés kezelése a Shopify pénztárán
          keresztül történik.
        </p>
        <div className="policy-links">
          <a
            href="https://formsubmit.co/privacy.pdf"
            target="_blank"
            rel="noopener noreferrer"
          >
            FormSubmit adatvédelem ↗
          </a>
          <a
            href="https://www.spotify.com/legal/privacy-policy/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Spotify adatvédelem ↗
          </a>
          <a
            href="https://corp.bandsintown.com/privacy"
            target="_blank"
            rel="noopener noreferrer"
          >
            Bandsintown adatvédelem ↗
          </a>
          <a
            href="https://policies.google.com/privacy"
            target="_blank"
            rel="noopener noreferrer"
          >
            YouTube adatvédelem ↗
          </a>
          <a
            href="https://www.shopify.com/legal/privacy"
            target="_blank"
            rel="noopener noreferrer"
          >
            Shopify adatvédelem ↗
          </a>
        </div>
      </section>
    </>
  );
}
