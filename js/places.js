/* Places on the map. Latitude/longitude in degrees; elev = approximate ground height in meters above
   Lake Erie (the lake is about 174 m above sea level). Everything here is illustrative: the gift
   origins stand for "every community in the county", and the grant neighborhoods match the earlier
   prototype; they are not actual grants. */

// One shared community fund, floating above Public Square downtown.
export const FUND = { name: 'One shared community fund', lat: 41.4993, lon: -81.6937, elev: 10, lift: 700 };

// Gifts rise from communities across Cuyahoga County. big: businesses and larger gifts downtown.
export const GIFTS = [
  ['Lakewood', 41.4819, -81.7982, 15], ['Rocky River', 41.4756, -81.8393, 20], ['Bay Village', 41.4848, -81.9221, 10],
  ['Westlake', 41.4553, -81.9179, 40], ['North Olmsted', 41.4156, -81.9235, 55], ['Fairview Park', 41.4417, -81.8643, 45],
  ['Olmsted Falls', 41.3751, -81.9082, 50], ['Berea', 41.3661, -81.8543, 60], ['Strongsville', 41.3145, -81.8357, 90],
  ['North Royalton', 41.3137, -81.7246, 210], ['Broadview Heights', 41.3140, -81.6851, 200], ['Brecksville', 41.3198, -81.6268, 120],
  ['Parma', 41.4048, -81.7229, 90], ['Parma Heights', 41.3900, -81.7596, 70], ['Seven Hills', 41.3953, -81.6762, 150],
  ['Brook Park', 41.3984, -81.8046, 55], ['Middleburg Heights', 41.3614, -81.8129, 60], ['Independence', 41.3687, -81.6379, 100],
  ['Garfield Heights', 41.4170, -81.6060, 85], ['Maple Heights', 41.4153, -81.5660, 110], ['Bedford', 41.3931, -81.5365, 120],
  ['Solon', 41.3898, -81.4412, 140], ['Chagrin Falls', 41.4303, -81.3909, 125], ['Pepper Pike', 41.4781, -81.4637, 190],
  ['Beachwood', 41.4645, -81.5087, 190], ['Shaker Heights', 41.4739, -81.5371, 180], ['Cleveland Heights', 41.5201, -81.5562, 150],
  ['University Heights', 41.4978, -81.5379, 180], ['South Euclid', 41.5231, -81.5185, 160], ['Lyndhurst', 41.5201, -81.4887, 165],
  ['Mayfield Heights', 41.5192, -81.4579, 170], ['Euclid', 41.5931, -81.5268, 20], ['East Cleveland', 41.5331, -81.5790, 60],
  ['Richmond Heights', 41.5528, -81.5101, 90], ['Bratenahl', 41.5428, -81.6265, 5],
  ['Downtown', 41.5005, -81.6880, 15, 1], ['Downtown', 41.4970, -81.6840, 20, 1], ['Downtown', 41.5040, -81.6930, 12, 1],
  ['University Circle', 41.5080, -81.6080, 30, 1], ['Downtown', 41.4980, -81.6990, 10, 1], ['Midtown', 41.5036, -81.6460, 25, 1]
].map(([name, lat, lon, elev, big]) => ({ name, lat, lon, elev, big: !!big }));

// Grants go out to neighborhoods, each in its Impact Agenda pillar color.
export const GRANTS = [
  { name: 'Hough', pillar: 'pink', lat: 41.5080, lon: -81.6380, elev: 25 },
  { name: 'Ohio City', pillar: 'blue', lat: 41.4840, lon: -81.7080, elev: 20 },
  { name: 'Slavic Village', pillar: 'orange', lat: 41.4570, lon: -81.6450, elev: 30 },
  { name: 'Glenville', pillar: 'red', lat: 41.5330, lon: -81.6150, elev: 25 },
  { name: 'Clark-Fulton', pillar: 'aqua', lat: 41.4650, lon: -81.7120, elev: 25 },
  { name: 'Midtown', pillar: 'pink', lat: 41.5040, lon: -81.6600, elev: 20 },
  { name: 'Detroit Shoreway', pillar: 'blue', lat: 41.4840, lon: -81.7330, elev: 20 },
  { name: 'Buckeye-Shaker', pillar: 'orange', lat: 41.4840, lon: -81.5980, elev: 95 },
  { name: 'Tremont', pillar: 'red', lat: 41.4750, lon: -81.6900, elev: 25 },
  { name: 'St. Clair-Superior', pillar: 'aqua', lat: 41.5220, lon: -81.6480, elev: 15 },
  { name: 'Old Brooklyn', pillar: 'pink', lat: 41.4370, lon: -81.7050, elev: 50 },
  { name: 'Fairfax', pillar: 'blue', lat: 41.4920, lon: -81.6270, elev: 45 },
  { name: 'Central', pillar: 'orange', lat: 41.4920, lon: -81.6650, elev: 25 }
];
