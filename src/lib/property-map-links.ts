/** The Google Maps links shown on each hotel page, shared with the website chat. */
export function propertyMapLinks({
  title,
  city,
  query,
  directionsTo,
}: {
  title: string;
  city: string;
  query?: string;
  /** Exact "lat,lng" for directions when the Google listing routes drivers elsewhere. */
  directionsTo?: string;
}) {
  const mapQuery = query?.trim() || `${title} ${city}`;
  return {
    mapQuery,
    embedUrl: `https://www.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed`,
    openMapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`,
    directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(directionsTo || mapQuery)}`,
  };
}
