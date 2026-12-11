import type { ExternalPluginConfig } from '@windy/interfaces';

const config: ExternalPluginConfig = {
    name: 'windy-plugin-racetrack',
    version: '1.2.18',
    icon: '⛵',
    // the name in Windy's list of plugins (Windy needs more than 7 characters)
    title: 'Race Tracker',
    description: 'Follow Koen Darras on the Windy map as he tries to be the first to cross the Atlantic on a kite: his track, his day on the water and the wind where he is.',
    author: 'Sophia Stoltz',
    repository: 'https://github.com/svqs/Race-Tracker-for-Windy.com',
    desktopUI: 'rhpane',
    mobileUI: 'small',
    desktopWidth: 400,
    routerPath: '/racetrack',
    // public: Windy's team sees it in the plugin publisher and can review it for the gallery
    private: false,
};

export default config;
