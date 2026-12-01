import { band } from "../content";
export function pageMeta(title: string, description: string, path: string) {
  const uppercaseTitle = `${title} - Djentries`.toLocaleUpperCase("hu-HU");
  const uppercaseDescription = description.toLocaleUpperCase("hu-HU");
  return [{ title: uppercaseTitle }, { name: "description", content: uppercaseDescription }, { property: "og:title", content: uppercaseTitle }, { property: "og:description", content: uppercaseDescription }, { property: "og:url", content: `${band.siteUrl}${path}` }, { tagName: "link", rel: "canonical", href: `${band.siteUrl}${path}` }];
}
