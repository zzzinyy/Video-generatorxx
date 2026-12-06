export interface SimpleGeoJsonFeature {
  type: "Feature";
  properties: Record<string, unknown>;
  geometry:
    | { type: "Polygon"; coordinates: number[][][] }
    | { type: "LineString"; coordinates: number[][] };
}

export interface SimpleGeoJsonCollection {
  type: "FeatureCollection";
  features: SimpleGeoJsonFeature[];
}

// Simplified world landmass GeoJSON + graticules for deterministic offline-capable MapLibre 3D rendering
export const WORLD_LAND_GEOJSON: SimpleGeoJsonCollection = {
  type: "FeatureCollection",
  features: [
    // North America
    {
      type: "Feature",
      properties: { name: "North America" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [-168, 65], [-140, 70], [-95, 70], [-60, 52], [-66, 44], [-75, 35],
          [-81, 25], [-90, 29], [-97, 26], [-92, 16], [-83, 9], [-78, 8],
          [-87, 13], [-105, 20], [-115, 31], [-124, 40], [-125, 49], [-138, 59], [-168, 65],
        ]],
      },
    },
    // South America
    {
      type: "Feature",
      properties: { name: "South America" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [-78, 9], [-72, 12], [-61, 10], [-50, 1], [-35, -6], [-39, -18],
          [-48, -28], [-54, -34], [-65, -42], [-68, -54], [-74, -52], [-73, -38],
          [-70, -18], [-81, -5], [-78, 9],
        ]],
      },
    },
    // Europe
    {
      type: "Feature",
      properties: { name: "Europe" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [-9, 37], [-9, 43], [-2, 43], [-4, 48], [2, 51], [8, 54], [6, 61],
          [16, 69], [28, 71], [42, 68], [55, 68], [58, 52], [45, 44], [30, 46],
          [28, 41], [22, 37], [16, 38], [12, 44], [8, 44], [3, 42], [-5, 36], [-9, 37],
        ]],
      },
    },
    // UK & Ireland
    {
      type: "Feature",
      properties: { name: "UK" },
      geometry: {
        type: "Polygon",
        coordinates: [[[-6, 50], [1, 51], [2, 53], [-2, 58], [-6, 57], [-6, 50]]],
      },
    },
    // Africa
    {
      type: "Feature",
      properties: { name: "Africa" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [-17, 15], [-16, 28], [-6, 36], [10, 37], [25, 32], [33, 31],
          [43, 12], [51, 11], [42, -2], [40, -15], [33, -26], [20, -35],
          [15, -26], [12, -12], [9, 4], [2, 6], [-8, 5], [-17, 15],
        ]],
      },
    },
    // Asia
    {
      type: "Feature",
      properties: { name: "Asia" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [28, 41], [45, 44], [58, 52], [60, 68], [105, 76], [170, 66],
          [160, 55], [140, 52], [130, 42], [122, 38], [122, 30], [115, 22],
          [108, 16], [104, 2], [98, 8], [90, 22], [80, 10], [72, 20],
          [62, 25], [52, 26], [44, 13], [35, 31], [28, 41],
        ]],
      },
    },
    // Australia
    {
      type: "Feature",
      properties: { name: "Australia" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [114, -22], [129, -14], [142, -11], [153, -26], [150, -37],
          [138, -35], [126, -33], [115, -34], [114, -22],
        ]],
      },
    },
  ],
};

export function buildGridGeoJson(): SimpleGeoJsonCollection {
  const features: SimpleGeoJsonFeature[] = [];
  for (let lon = -160; lon <= 160; lon += 20) {
    features.push({
      type: "Feature",
      properties: {},
      geometry: {
        type: "LineString",
        coordinates: [
          [lon, -75],
          [lon, 75],
        ],
      },
    });
  }
  for (let lat = -60; lat <= 60; lat += 20) {
    features.push({
      type: "Feature",
      properties: {},
      geometry: {
        type: "LineString",
        coordinates: [
          [-180, lat],
          [180, lat],
        ],
      },
    });
  }
  return { type: "FeatureCollection", features };
}
