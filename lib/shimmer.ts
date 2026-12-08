/**
 * next/image placeholder: an animated warm shimmer shown until the photo loads.
 * Next removes it once the image paints, so nothing keeps animating behind loaded photos.
 */
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">
<defs><linearGradient id="g"><stop offset="0" stop-color="#efe9e1"/><stop offset=".5" stop-color="#f9f5ef"/><stop offset="1" stop-color="#efe9e1"/></linearGradient></defs>
<rect width="100" height="100" fill="#efe9e1"/>
<rect width="100" height="100" fill="url(#g)"><animate attributeName="x" from="-100" to="100" dur="1.4s" repeatCount="indefinite"/></rect>
</svg>`;

/** URL-encoded, not base64, so it works in client components where Buffer does not exist. */
export const shimmer = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace(/\n/g, ""))}` as const;
