// IGDB's long platform names, as printed under a sticker.
const SHORT_NAMES: Readonly<Record<string, string>> = {
    'PC (Microsoft Windows)': 'PC',
    'Web browser': 'Web',
    PlayStation: 'PS1',
    'PlayStation 2': 'PS2',
    'PlayStation 3': 'PS3',
    'PlayStation 4': 'PS4',
    'PlayStation 5': 'PS5',
    'PlayStation Portable': 'PSP',
    'PlayStation Vita': 'PS Vita',
    'Nintendo Switch': 'Switch',
    'Nintendo Switch 2': 'Switch 2',
    'Nintendo GameCube': 'GameCube',
    'Nintendo Entertainment System': 'NES',
    'Super Nintendo Entertainment System': 'SNES',
    'Xbox Series X|S': 'Xbox Series',
    'Sega Mega Drive/Genesis': 'Mega Drive',
    'Sega Master System/Mark III': 'Master System',
    'Commodore C64/128/MAX': 'C64',
};

/** The full name stays wherever there is room for it. */
export function shortPlatform(name: string): string {
    return SHORT_NAMES[name] ?? name;
}
