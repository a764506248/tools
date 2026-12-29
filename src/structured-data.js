export function publisherOrganization(origin) {
  return {
    "@type": "Organization",
    "@id": origin + "/#organization",
    name: "binorytools",
    url: origin + "/",
    logo: origin + "/mark.svg",
  };
}

export function jsonLd(data) {
  const json = JSON.stringify({ "@context": "https://schema.org", ...data });
  return `<script type="application/ld+json">${json.replaceAll("<", "\\u003c")}</script>`;
}
