// Mapas FICTÍCIOS calculados em 10/12/2026 pelo swetest (Swiss Ephemeris 3.00.01, astro.com/cgi/swetest.cgi), casas Placidus.
// Longitude geocêntrica em graus, na ordem Sol, Lua, Mercúrio, Vênus, Marte, Júpiter, Saturno, Urano, Netuno, Plutão.
export const REFERENCIA = [
  { nome: 'São Paulo, em horário de verão', nascimento: '1987-11-15', hora: '23:30', utc: '1987-11-16T01:30:00.000Z',
    cidade: { nome: 'São Paulo', regiao: 'SP', latitude: -23.5475, longitude: -46.6361, fuso: 'America/Sao_Paulo' },
    astros: [233.1453453, 170.0800813, 214.3718460, 255.0580823, 204.7311198, 21.2213843, 260.1279161, 264.9594108, 276.1695015, 220.4345073],
    retrogrados: ['jupiter'],
    cuspides: [108.6976276, 144.1566621, 180.5360397, 212.6614804, 239.6050235, 263.8023304, 288.6976276, 324.1566621, 0.5360397, 32.6614804, 59.6050235, 83.8023304] },
  { nome: 'Manaus', nascimento: '1962-03-08', hora: '06:45', utc: '1962-03-08T10:45:00.000Z',
    cidade: { nome: 'Manaus', regiao: 'AM', latitude: -3.1019, longitude: -60.025, fuso: 'America/Manaus' },
    astros: [347.3881403, 15.8684159, 320.8190412, 357.1073808, 326.9514211, 326.0685111, 307.2748303, 147.6944511, 223.3509036, 158.6296489],
    retrogrados: ['urano', 'netuno', 'plutao'],
    cuspides: [356.6826161, 28.5046106, 58.7413738, 87.1411150, 115.3233900, 145.0884510, 176.6826161, 208.5046106, 238.7413738, 267.1411150, 295.3233900, 325.0884510] },
  { nome: 'Lisboa, quando Portugal usava o fuso da Europa central', nascimento: '1995-07-21', hora: '14:10', utc: '1995-07-21T12:10:00.000Z',
    cidade: { nome: 'Lisboa', regiao: 'Portugal', latitude: 38.7167, longitude: -9.1333, fuso: 'Europe/Lisbon' },
    astros: [118.2762471, 50.9955104, 110.6357459, 109.8879337, 180.0692158, 245.7584887, 354.5619132, 298.5044797, 294.0463125, 237.9060944],
    retrogrados: ['jupiter', 'saturno', 'urano', 'netuno', 'plutao'],
    cuspides: [197.8889754, 225.4820299, 256.7471361, 290.4892377, 323.5795327, 353.0650695, 17.8889754, 45.4820299, 76.7471361, 110.4892377, 143.5795327, 173.0650695] },
  { nome: 'Reykjavik, latitude alta', nascimento: '2004-02-29', hora: '18:05', utc: '2004-02-29T18:05:00.000Z',
    cidade: { nome: 'Reykjavik', regiao: 'Islândia', latitude: 64.1355, longitude: -21.8954, fuso: 'Atlantic/Reykjavik' },
    astros: [340.4952401, 87.9554641, 337.6189206, 24.3949076, 46.8191674, 164.4151132, 96.3308552, 333.2258134, 313.8781336, 262.0877762],
    retrogrados: ['jupiter', 'saturno'],
    cuspides: [156.1312888, 171.9807912, 195.2707700, 230.6831009, 278.2078752, 312.1468225, 336.1312888, 351.9807912, 15.2707700, 50.6831009, 98.2078752, 132.1468225] },
];
