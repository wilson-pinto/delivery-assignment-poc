export const DEPOT = {
  id: "depot",
  lat: 13.058366643980982,
  lon: 74.84972757367441,
};

// 50 delivery points with consumer info
export const DELIVERY_POINTS: Array<{
  id: string;
  name: string;
  mobile: string;
  address: string;
  lat: number;
  lon: number;
  demand: number;
}> = [
  {
    id: 27,
    name: "Consumer 27",
    mobile: "9748742842",
    address: "Nearby location (13.0588, 74.8677)",
    lat: 13.058801442404718,
    lon: 74.86772626360468,
  },
  {
    id: 28,
    name: "Consumer 28",
    mobile: "9962901383",
    address: "Nearby location (13.0586, 74.8681)",
    lat: 13.058571340542207,
    lon: 74.86805898159697,
  },
  {
    id: 29,
    name: "Consumer 29",
    mobile: "9825547678",
    address: "Nearby location (13.0584, 74.8681)",
    lat: 13.058383075222569,
    lon: 74.86814484430467,
  },
  {
    id: 30,
    name: "Consumer 30",
    mobile: "9680292124",
    address: "Nearby location (13.0576, 74.8683)",
    lat: 13.057567257179485,
    lon: 74.8683273025585,
  },
  {
    id: 31,
    name: "Consumer 31",
    mobile: "9973609807",
    address: "Nearby location (13.0610, 74.8682)",
    lat: 13.061029235716378,
    lon: 74.86823070701233,
  },
  {
    id: 32,
    name: "Consumer 32",
    mobile: "9925244122",
    address: "Nearby location (13.0629, 74.8669)",
    lat: 13.062943239273228,
    lon: 74.86692130072014,
  },
  {
    id: 33,
    name: "Consumer 33",
    mobile: "9511679108",
    address: "Nearby location (13.0611, 74.8649)",
    lat: 13.061060612943466,
    lon: 74.86491425992801,
  },
  {
    id: 34,
    name: "Consumer 34",
    mobile: "9682449114",
    address: "Nearby location (13.0595, 74.8648)",
    lat: 13.059502205847323,
    lon: 74.86483913005881,
  },
  {
    id: 35,
    name: "Consumer 35",
    mobile: "9314622525",
    address: "Nearby location (13.0619, 74.8637)",
    lat: 13.061907796567896,
    lon: 74.86369071634353,
  },
  {
    id: 36,
    name: "Consumer 36",
    mobile: "9743064673",
    address: "Nearby location (13.0632, 74.8636)",
    lat: 13.06321517300125,
    lon: 74.86359412079737,
  },
  {
    id: 37,
    name: "Consumer 37",
    mobile: "9547867853",
    address: "Nearby location (13.0665, 74.8677)",
    lat: 13.066451464827967,
    lon: 74.86769434525736,
  },
  {
    id: 38,
    name: "Consumer 38",
    mobile: "9113283885",
    address: "Nearby location (13.0680, 74.8683)",
    lat: 13.067978451721697,
    lon: 74.86830611704961,
  },
  {
    id: 39,
    name: "Consumer 39",
    mobile: "9575705753",
    address: "Nearby location (13.0682, 74.8697)",
    lat: 13.068156250951528,
    lon: 74.86965845469565,
  },
  {
    id: 40,
    name: "Consumer 40",
    mobile: "9631815751",
    address: "Nearby location (13.0664, 74.8633)",
    lat: 13.066420088285906,
    lon: 74.86327241581162,
  },
  {
    id: 41,
    name: "Consumer 41",
    mobile: "9334947167",
    address: "Nearby location (13.0647, 74.8612)",
    lat: 13.064694372331621,
    lon: 74.86117951231181,
  },
  {
    id: 42,
    name: "Consumer 42",
    mobile: "9335661307",
    address: "Nearby location (13.0650, 74.8586)",
    lat: 13.06497676304047,
    lon: 74.85857143256592,
  },
  {
    id: 43,
    name: "Consumer 43",
    mobile: "9271331164",
    address: "Nearby location (13.0668, 74.8530)",
    lat: 13.06681752419065,
    lon: 74.85296889088949,
  },
  {
    id: 44,
    name: "Consumer 44",
    mobile: "9137785831",
    address: "Nearby location (13.0680, 74.8544)",
    lat: 13.067988910503468,
    lon: 74.85442855692014,
  },
  {
    id: 45,
    name: "Consumer 45",
    mobile: "9906737218",
    address: "Nearby location (13.0645, 74.8531)",
    lat: 13.064527029536922,
    lon: 74.85310841778949,
  },
  {
    id: 46,
    name: "Consumer 46",
    mobile: "9745556677",
    address: "Nearby location (13.0637, 74.8512)",
    lat: 13.063658936969247,
    lon: 74.85121943822044,
  },
  {
    id: 47,
    name: "Consumer 47",
    mobile: "9605122814",
    address: "Nearby location (13.0610, 74.8490)",
    lat: 13.061033722804043,
    lon: 74.84897627498216,
  },
  {
    id: 48,
    name: "Consumer 48",
    mobile: "9196628954",
    address: "Nearby location (13.0596, 74.8484)",
    lat: 13.059642661756117,
    lon: 74.84836450318994,
  },
] as any[];
export const AGENTS: Array<{
  id: string;
  capacity: number;
  color: string;
  truckName?: string;
}> = [
  { id: "A1", capacity: 12, color: "#e11d48", truckName: "Truck-101" },
  { id: "A2", capacity: 10, color: "#f59e0b", truckName: "Truck-102" },
  { id: "A3", capacity: 14, color: "#06b6d4", truckName: "Truck-103" },
];
