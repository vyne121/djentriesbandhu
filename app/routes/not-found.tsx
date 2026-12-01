import { BackHome } from "../components/site";
export const meta = () => [{ title: "404 - Djentries" }];
export default function NotFound() {
  return (
    <section className="wrap page-heading not-found">
      <p className="kicker">404</p>
      <h1>Az oldal nem található</h1>
      <BackHome />
    </section>
  );
}
