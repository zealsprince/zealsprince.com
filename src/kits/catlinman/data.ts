// Transcribed from catlinman.com (content/projects.md and content/gallery.md).
// Names keep the spelling they have there.

const IMG = '/img/catlinman'

export interface Clip {
  title: string
  artist: string
  year: number
  image: string
  /** YouTube id of the upload the still comes from */
  video: string
  note?: string
}

// The first four are picked to lead. The rest run oldest first, 2015 to 2020.
export const REEL: Clip[] = [
  { artist: 'meganeko', title: 'Velocity, from Nascens', year: 2018, image: `${IMG}/reel/u7pWEgNXJVE.webp`, video: 'u7pWEgNXJVE' },
  { artist: 'Chantaro', title: 'Universe Radio', year: 2017, image: `${IMG}/chantaro.webp`, video: 'sfeLtBcedlk', note: 'A whole visualization suite for a radio show. Rendering it took almost a week' },
  { artist: 'The Tech Thieves', title: 'What\'s Love (Dex Arson Remix)', year: 2018, image: `${IMG}/reel/m_CJvu9_M1c.webp`, video: 'm_CJvu9_M1c', note: 'Animation, lyrics and visualization, made in a day' },
  { artist: 'meganeko', title: 'Monolith, from Eclipse', year: 2020, image: `${IMG}/reel/cfkyOUsctb0.webp`, video: 'cfkyOUsctb0' },
  { artist: 'meganeko', title: 'boy irl girl url', year: 2015, image: `${IMG}/meganeko.webp`, video: '_97Nw6Tqf24', note: 'Album visuals, done in After Effects CS6' },
  { artist: 'Bossfight', title: 'Elevatia', year: 2016, image: `${IMG}/reel/efJCOooHM2Q.webp`, video: 'efJCOooHM2Q', note: 'The first Bossfight visuals, right after their intro animation' },
  { artist: 'Sound Remedy', title: 'Leaving You', year: 2017, image: `${IMG}/reel/GSj7ucTImHk.webp`, video: 'GSj7ucTImHk' },
  { artist: 'Ephixa & Bossfight', title: 'Subside', year: 2017, image: `${IMG}/reel/m_jC6XxVm6s.webp`, video: 'm_jC6XxVm6s', note: 'Came out on Monstercat' },
  { artist: 'Bossfight', title: 'Nock Em', year: 2017, image: `${IMG}/reel/sYCvmJ_DnnA.webp`, video: 'sYCvmJ_DnnA', note: 'Over 11 million views' },
  { artist: 'TweakerRay', title: 'Zorin', year: 2017, image: `${IMG}/reel/RbcmOOt3MuU.webp`, video: 'RbcmOOt3MuU', note: 'Three days of work and a hundred hours of rendering' },
  { artist: 'zYnthetic', title: 'Killing Floor 2, Krampus Christmas Soundtrack', year: 2017, image: `${IMG}/reel/l1v6UEhyvuU.webp`, video: 'l1v6UEhyvuU', note: '1.3 million views, still my most viewed upload' },
  { artist: 'Bossfight', title: 'Work, teaser', year: 2018, image: `${IMG}/visuals.webp`, video: 'HAc7jcB_oIc' },
  { artist: 'Falcon Funk & Bossfight', title: 'Comeback', year: 2018, image: `${IMG}/reel/vvHtEzODBdM.webp`, video: 'vvHtEzODBdM', note: 'Monstercat\'s release runs this cover animation behind it' },
  { artist: 'Jan Dolanský', title: 'Endless Inside Soundtrack', year: 2018, image: `${IMG}/reel/aQbK5hmGPC8.webp`, video: 'aQbK5hmGPC8', note: 'Animated and rendered in Unity in two days' },
  { artist: 'Dex Arson & Incandescent', title: 'Of Light And Fire', year: 2018, image: `${IMG}/reel/oUr_DTDqy4g.webp`, video: 'oUr_DTDqy4g' },
  { artist: 'nanobii', title: 'Digital Heart', year: 2018, image: `${IMG}/reel/VzPO3KhYXQU.webp`, video: 'VzPO3KhYXQU' },
  { artist: 'meganeko', title: 'The Cyber Grind', year: 2020, image: `${IMG}/reel/e9EqU9y69vU.webp`, video: 'e9EqU9y69vU', note: 'Made with the visualization suite I built him. Past 22 million views' },
]

export interface Piece {
  name: string
  year: string
  /** The 480 wide thumbnail on the wall */
  file: string
  /** The bigger copy the slideshow opens, up to 1600 on its long side */
  full: string
  width: number
  height: number
}

function piece(name: string, year: string, file: string, width: number, height: number): Piece {
  return { name, year, file: `${IMG}/wall/${file}.webp`, full: `${IMG}/wall/full/${file}.webp`, width, height }
}

// Newest first, from the gallery on catlinman.com, picked to look unlike each
// other. Width and height are the thumbnail's, which keeps the original's
// shape.
export const WALL: Piece[] = [
  piece('Dex Arson X Incandescent, Of Light And Fire', '2018', 'of_light_and_fire', 480, 480),
  piece('Jan Dolansky, Endless Inside Soundtrack', '2018', 'endless_inside', 480, 480),
  piece('The Tech Thieves, What\'s Love (Dex Arson Remix)', '2018', 'whats_love', 480, 480),
  piece('Chantaro, Apex Nine', '2018', 'chantaro_apex_nine', 480, 480),
  piece('Takeshi Watanabe, Fallin\' Angel (Chantaro Remix)', '2018', 'fallin_angel', 480, 480),
  piece('Jan Dolansky, Delightful', '2018', 'delightful', 480, 480),
  piece('Dead Prayer', '2017', 'dead_prayer', 480, 854),
  piece('Bossfight, Elevatia (Meganeko Remix)', '2017', 'bossfight_elevatia_meganeko_remix', 480, 480),
  piece('Strong Independent Woman', '2017', 'strong_independent_woman', 480, 240),
  piece('Rocket League, Dominus Lightwave Wallpaper', '2017', 'dominus_lightwave', 480, 201),
  piece('World Incision', '2016', 'world_incision', 480, 480),
  piece('Technicolour Jungle EP', '2016', 'technicolour_jungle_ep_cover', 480, 480),
  piece('Jan Dolansky, Gazing Beyond', '2015', 'jan_dolansky_gazing_beyond', 480, 480),
  piece('Jan Dolanský, Fight or Flight', '2015', 'jandolansky_fof', 480, 480),
  piece('Feralfire', '2014', 'artwork_feralfire', 480, 480),
  piece('Interior Architecture Study', '2014', 'interior_room', 480, 631),
]
