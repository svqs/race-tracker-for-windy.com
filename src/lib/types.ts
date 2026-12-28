/** Units: the viewer's own Windy units (read from @windy/metrics, see fromWindy in units.ts) */
export type WindUnit = 'kt' | 'ms' | 'kmh' | 'mph' | 'bft';
export type DistUnit = 'nm' | 'km' | 'mi';
export type HeightUnit = 'm' | 'ft';
export type TempUnit = 'C' | 'F';
export interface Settings { wind: WindUnit; dist: DistUnit; height: HeightUnit; temp: TempUnit }

export interface Place { name: string; lat: number; lon: number }
/** A link on the About tab: "Website", "Instagram"… */
export interface Link { label: string; url: string }

/**
 * The race and the person we follow: data/race.json in the GitHub repository.
 * Change this file (not the plugin) to follow someone else in another race.
 */
export interface RaceInfo {
    athlete: {
        name: string; short: string; boat: string; boatName: string; country: string; url: string;
        /** two-letter country code for the flag ("CZ") */
        flag: string;
        /** the photo for the map and the panel: a file next to race.json ("milan.jpg") or an https address */
        photo: string;
        /** a photo of the boat behind the whole panel ("boat-bg.jpg", upright), optional */
        background: string;
        /** a photo of the boat filling the top card ("boat.jpg"), optional */
        cover: string;
        /** a photo of the boat behind "The boat" on the Now page ("boat-top.jpg"), optional */
        boatPhoto: string;
        /** a few words about them (About tab) */
        about: string;
        /** one short line under the name, e.g. "Windy athlete"; '' = none */
        tagline: string;
        /** what they do it for, e.g. "Kitesurf for Clean Water" (race.json athlete.mission); '' = none */
        mission: string;
        /** a button to support that cause, e.g. "Support clean water" → a donation page (athlete.donate); null = none */
        donate: Link | null;
        /** their website and social media */
        links: Link[];
    };
    race: { name: string; short: string; url: string; about: string; links: Link[] };
    /**
     * where and when it starts. confirmed false: the start is a window, not a fixed time (Koen Darras leaves "when the
     * trade winds allow"); the plugin then says "soon", shows the target day, and stays before the start until
     * race.json says confirmed (no countdown that runs out while he waits in port)
     */
    start: Place & { time: number; confirmed: boolean };
    finish: Place;
    /** "racing" by default; "finished" or "retired" when it's over */
    status: 'racing' | 'finished' | 'retired';
    /** when they crossed the line (or stopped racing) */
    endTime: number | null;
    /**
     * race.json "words": the plugin's wording for this athlete, by copy.ts key (e.g. "actWhole": "Whole crossing" for
     * a crossing that isn't a race). Only keys copy.ts has; everything else keeps copy.ts's words.
     */
    words: Record<string, string>;
    /** others to follow on the athlete's page: a sponsor, the organiser… */
    follow: { name: string; links: Link[] }[];
    /**
     * "Things to look out for" on the Now page: Windy layers with one line each, written by hand while the race goes on
     * (empty: racetrack's own lines for the phase, see src/lib/layers.ts)
     */
    watch: Watch[];
    /** videos from the athlete (YouTube), newest first; empty: the Video page says they're coming */
    videos: Video[];
    /** the YouTube playlist of the athlete's videos (race.json youtube.playlist): phones open the newest video in it */
    playlist: string;
    /** where the positions come from, shown on About */
    source: string;
    /** the track file next to race.json (or a full https URL) */
    track: string;
    /** the organisers' own race tracker (race.json official.url): the quiet link to the whole fleet; '' = none */
    officialUrl: string;
    /** its name in "See the whole fleet on the … tracker" (race.json official.name) */
    officialName: string;
    /** the athlete's rank in their class from the organisers' tracker (data/ranking.json, update-track); null = none yet */
    ranking: Ranking | null;
    /**
     * race.json "teaser": a short article shown instead of the Now page while the start is still a window
     * (start.confirmed false), with no other pages: "Soon over the Atlantic" (owner, 2 Dec). null = no teaser
     */
    teaser: Teaser | null;
    /** race.json "layout": "dashboard" = the live dashboard (Koen; owner, 2 Dec), anything else = the classic pages (Milan) */
    layout: 'classic' | 'dashboard';
}

/** the teaser before an unconfirmed start (race.json "teaser") */
export interface Teaser {
    /** a small line above the title ("Coming in January") */
    eyebrow: string;
    /** the first paragraph; {short} is the athlete */
    lead: string;
    /** rows next to the route ring ({ "label": "Leaves", "value": "Second half of January" }); the distance comes first by itself */
    facts: { label: string; value: string }[];
    /** short sections with a title ("Why the Atlantic") */
    sections: { title: string; text: string }[];
    /** a quiet last line ("Keep Race Tracker in your plugins…") */
    footer: string;
}

/** data/ranking.json: rank in the class in the organisers' latest report (about hourly) */
export interface Ranking {
    rank: number;
    of: number;
    class: string;
}

/** One position from the tracker. Speed is stored in m/s like every speed here (the file has knots). */
/** one of Windy's map layers racetrack can switch to (src/lib/layers.ts) */
/** a YouTube video: its id (11 characters), upright (a Short, or "vertical": true) or wide, a title and when it was posted */
export interface Video { id: string; vertical: boolean; title: string; date: number | null }

export type LayerId = 'wind' | 'gust' | 'waves' | 'swell1' | 'pressure' | 'currents' | 'currentsTide' | 'rain' | 'dustsm';
/** phase: only before the start, or only once racing (and after); none: always */
export interface Watch { layer: LayerId; text: string; phase?: 'before' | 'racing' }

/** measured on the boat (its own instruments, e.g. through ActisenseCloud): wind over the ground (m/s, from °),
 *  the strongest wind in the few minutes it stands for, heading (° true), speed through water (m/s), sea temperature (°C) */
export interface OnBoard { tws: number | null; twd: number | null; gust: number | null; hdg: number | null; stw: number | null; sea: number | null }
export interface TrackPoint { t: number; lat: number; lon: number; sog: number | null; cog: number | null; on?: OnBoard }
export interface RaceTrack { updated: number | null; points: TrackPoint[] }

/** Windy's forecast for one hour at one place (SI units: m/s, °C, m) */
export interface Hour {
    ts: number;
    wind: number | null; gust: number | null; dir: number | null; temp: number | null; rain: number | null;
    waves: number | null; wavesDir: number | null; wavesPeriod: number | null;
}
