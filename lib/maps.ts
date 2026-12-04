type MapPlace = {
  latitude: number;
  longitude: number;
  legal_en: string;
  map_url: string;
};

export type MapLink = {
  id: "mapsGoogle" | "mapsWaze" | "mapsApple" | "maps2gis" | "mapsOther";
  href: string;
};

export function mapLinks(place: MapPlace): MapLink[] {
  const { latitude, longitude, legal_en, map_url } = place;
  const label = encodeURIComponent(legal_en);
  return [
    {
      id: "mapsGoogle",
      href: `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`,
    },
    {
      id: "mapsWaze",
      href: `https://www.waze.com/ul?ll=${latitude},${longitude}&navigate=yes`,
    },
    {
      id: "mapsApple",
      href: `https://maps.apple.com/?ll=${latitude},${longitude}&q=${label}`,
    },
    { id: "maps2gis", href: map_url },
    {
      id: "mapsOther",
      href: `geo:${latitude},${longitude}?q=${latitude},${longitude}(${label})`,
    },
  ];
}
