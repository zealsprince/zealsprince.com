---
title: rox - A Modern Desktop Music Player in Rust
navigation: rox
heading: rox
description: A desktop music player for large, carefully tagged local libraries. Rust on gpui, gapless playback, panels you compose yourself. The end of a ten year road that started as a foobar2000 theme.
image: /og/rox.jpg
date: 2026-10-17
scene: none
order: 10
category: Projects
style: rox
kit: rox
links:
  - name: Website
    icon: globe
    url: https://rox.music
  - name: GitHub
    icon: github
    url: https://github.com/zealsprince/rox
---

rox is a desktop music player for people with large, carefully tagged local libraries. The UI is panels you compose yourself, duplicate with independent configs, and pop out into real OS windows. Themes are token sets you can share as a single file. Tagging is deep enough to trust with a real collection, and it stays fast at tens of thousands of tracks.

::cta{actions: [{label: 'Download rox', href: 'https://rox.music/download/', icon: download}, {label: 'Source on GitHub', href: 'https://github.com/zealsprince/rox'}], note: 'Linux, macOS and Windows.'}::

Built in Rust on [gpui](https://www.gpui.rs/), the same UI framework behind Zed. Linux, macOS and Windows are all first-class. If it doesn't start in under a second, it isn't rox.

::rox-race{players: [{name: 'rox', up: 0.3, loaded: 2.3, memory: 180, cpu: 0.5, self: true}, {name: 'Elisa', up: 0.7, memory: 206, cpu: 74}, {name: 'fooyin', up: 0.3, loaded: 18, memory: 364, cpu: 0}, {name: 'Quod Libet', loaded: 19, memory: 384, cpu: 0.2}, {name: 'Strawberry', up: 0.3, loaded: 32, memory: 434, cpu: 0.8}, {name: 'Museeks', loaded: 3, memory: 436, cpu: 0}, {name: 'Tauon', up: 8.7, loaded: 12, memory: 2800, cpu: 0}], rig: 'Ryzen 9 5950X, Linux on Wayland, 50k tracks on an external SSD'}
Every player gets the same machine, the same 50k-track library on an external SSD and one harness. Memory is PSS across the app's whole process tree, loaded is when the CPU settles after launch, and idle is a paused player with the window visible. A dash means the run never produced a window time.

DeaDBeeF would have come in at 44 MB, but it never got a row: its MP3 parser segfaults partway through importing this library, every attempt. rox indexes all 50k tracks, including the truncated files that trip it.

rox reads full tags and true durations from every file on import rather than skimming headers. The scanner is parallel and outruns the storage: with the file data cached, a full import of this library takes about 3 seconds. From a cold external SSD it's around 3 minutes, the drive maxed out with CPU to spare. Like for like, fooyin re-imports the same collection from a reset in about 30 seconds where rox takes 3.

::

## Ten years of the same argument

This is not the first time I have tried to build this player. It is the third.

::rox-lineage{eras: [
{name: 'CaTRoX', host: 'foobar2000', kicker: 'The one I lived in', text: "CaTRoX is a foobar2000 theme, eXtremeHunter1972's design in the CaTRoX_QWR edition TheQwertiest maintains. I didn't write it, I lived in it. I loved foobar2000 because of panel UI you build yourself, a theme community on top of it, and tag and library management that held up at scale."},
{name: 'NekoRoX', host: 'foobar2000', kicker: 'My fork, as Catlinman, 2018', text: "NekoRoX was CaTRoX with a pile of custom panels, plugins and quality-of-life modules on top. It picked up a light fork of its own in AlphaRoX, and its layout lives on as rox's default workspace.", href: '/catlinman/', cta: 'The Catlinman years'},
{name: 'Go and Wails', host: 'Wails', kicker: 'On and off, over the years', text: "I worked on and off on variations of rox in Go and its fragmented GUI ecosystem, and landed on Wails. Progress took ages, and I noticed I was just doing another webapp, which killed a lot of my motivation. It had to be fast, be native and look as close as possible to CaTRoX."},
{name: 'rox', host: 'gpui', kicker: 'The first commit, 1 July 2026', text: "At the start of 2026 I moved to Linux full time, and running CaTRoX through Wine surfaced just how hacky it all is. I'd been evaluating gpui on the side and realised I had most of the foundation written. rox 1.0.0 shipped on 21 July 2026."}
]}::

foobar2000 is remarkable software and its component system goes further than anyone expects. But a theme is a guest. Layout is bounded by what the host exposes, performance is bounded by decisions made a decade before you arrived, and none of it leaves Windows. There came a point where every remaining thing I wanted to fix lived below the layer I was allowed to touch.

So rox is the same set of opinions with the constraint removed. The name is not a coincidence. CaTRoX, then NekoRoX, then rox.

## What's in it

::rox-features{areas: [
{name: 'Library', group: 'Library', text: "Point it at your folders and it's fast. You add your library directories, it scans and caches, and from then on you browse tens of thousands of tracks with no lag. rox pulls full tags and true durations from every file instead of skimming headers, so the library you browse matches what's actually in the files.", items: ["Parallel scanner reading full tags, true durations and each file's codec, sample rate and bit depth", 'Live folder watching that survives renames', 'Files with unreadable tags indexed by filename, so nothing silently drops', 'Cue sheets split into real tracks', 'Full dates read from tags however the tagger wrote them', 'Untagged compilations grouped under Various Artists', 'Folder tree, filters and search', 'Library groups that fold down to their headers', 'A quick-play box on one key', 'A duplicate finder', 'Move to Trash, through the system trash', 'ffmpeg-backed conversion', 'Romanized readings for Japanese, Korean and Chinese names', 'A Library Health window that opens the tracks missing each tag']},
{name: 'Playback', group: 'Sound', text: "Gapless needs one stream for the whole session. Closing the stream at the end of a track and opening a new one for the next puts a device teardown between them, and that takes long enough to hear. So rox keeps one output stream open and swaps what's feeding it at the boundary.", items: ['Gapless single-stream engine', 'Queue with shuffle, repeat and play-next', 'Shuffle by random, by sound or by whole album', "Endless play that refills the queue from your browse order, what you've neglected or what the current track sounds like", 'Crossfade that leaves album boundaries alone', 'A-B repeat', 'A sleep timer that lets the track finish', 'Bookmarks dropped with a key', 'Recovery when an audio device disappears', 'Media keys and now-playing integration on all three platforms']},
{name: 'Sound', group: 'Sound', text: "rox describes your tracks off their own audio, tempo included, and orders what's next by resemblance. The built-in extractor needs no download. It runs on your machine against your files, no service in the loop.", items: ['Optional local analysis describing how each track sounds', 'A sortable Similar column, Play Similar and a nearest-by-sound shuffle', 'A built-in extractor that needs no download', 'PANNs CNN10 or your own weights file for a heavier ear', 'Nothing leaves the machine']},
{name: 'Audio', group: 'Sound', text: "An equalizer in its own window, crossfade that leaves an album's splices alone, and exclusive output that says what the hardware agreed to. A large-library person relies on ReplayGain, so rox reads the gains from the tags and measures the files no tagger ever did.", items: ['Ten-band equalizer in its own window', 'Spatial audio for headphones', 'ReplayGain from the tags, with an EBU R128 pass for the files no tagger ever measured', 'Opus decoded in pure Rust', 'Windowed-sinc resampling', 'Exclusive output on ALSA, WASAPI and CoreAudio']},
{name: 'Panels', group: 'Look', text: "The UI is panels. You drag to reorder, split and resize them into a layout that's yours. Two things Foobar people specifically reach for and generic players can't do: duplicate a panel with a different config, and pop a panel out into its own window. The visualizer on a second monitor, the tag editor floating while you work.", items: ['Dozens of panel types composed freely', 'Duplicated with independent configs', 'Popped out into OS windows', 'Built-in panel presets, plus your own for one workspace or all of them', 'Drawers that slide out over a panel', 'A mini layout to shrink into', 'A design mode switch so a finished layout stays put']},
{name: 'Theming', group: 'Look', text: "Colours, fonts, spacing, accent. A theme should be something a person can share, and a whole look travels as one file. While a track plays, each colour's hue is pulled toward the cover art while its lightness is left alone, so the album can recolour the app without any pair of roles collapsing into each other.", items: ['Workspaces as single shareable files covering layout, palette and appearance', "Palette tinting from the playing album's cover, per window", "Light and dark following the cover's brightness"]},
{name: 'Shaders', group: 'Look', text: "Visualizers are a first-class surface: panels in the layout you look at while listening. Write a WGSL shader over one panel or the whole window, and named signals off the spectrum ride the shader inputs. Shaders travel inside a workspace and never run until you approve them.", items: ['Music-reactive WGSL shaders in a panel or over the whole window', 'Multi-pass pipelines', 'Cover-art and image bindings', 'Shipped examples or your own files', 'A signals window for tuning what drives them', 'They travel in workspace bundles and never run without your approval']},
{name: 'MilkDrop', group: 'Look', text: "A MilkDrop preset isn't a fragment shader, and the preset corpus is the entire reason anyone wants the feature. So rox links libprojectM rather than reimplementing the format, renders it off-thread, and the result docks, tabs and pops out like any other panel.", items: ['MilkDrop presets through libprojectM, in a panel or as a backdrop behind every window', 'A preset browser', "Colour modes that keep the preset's palette, follow the theme or tint from the playing cover", 'A render thread that stops when nothing plays']},
{name: 'Tagging', group: 'Library', text: "Select a run of tracks, batch-edit fields, fix a messy import, correct album art, all keyboard-driven and fast. rox has to win here or the rest doesn't matter. A batch of several thousand files is the realistic case, so every write goes through a copy, verify and rename step.", items: ['Full editor with atomic writes', 'Batch edits and previewed find and replace', 'Multi-value genres', 'Ratings stored in the files themselves', 'Tag and cover lookup through MusicBrainz, iTunes, Deezer and TheAudioDB', 'Artist biographies', 'Measured tempo written back as whole beats per minute', 'A pass that embeds lyrics, gains and acoustic descriptions into the files so another player reads them too']},
{name: 'Lyrics', group: 'Library', text: "Synced or plain, from sidecar files, tags or lrclib, with an editor that writes back where it read.", items: ['Synced and plain lyrics from sidecar files, tags or lrclib', 'Word-timed and syllable-timed sheets that build up as they play', 'An editor that writes back where it read from']},
{name: 'History', group: 'Library', text: "Every real listen is written to disk: play counts, first and last played, rolled up by artist, album and genre. A skip ten seconds in doesn't count; an album on repeat all week does. The record is yours and local, and scrobbling is a copy sent out.", items: ['A full listen log driving the history panel and stats window', 'Scrobbling to Last.fm, ListenBrainz and Libre.fm', 'Last.fm loved tracks synced in both directions', 'Last.fm scrobble counts in Track Info']},
{name: 'Playlists', group: 'Library', text: "Favourites, drag reorder, M3U, PLS and XSPF in and out, and smart playlists that re-run a saved query rather than hold a snapshot. Entries survive a file leaving and returning.", items: ['Favourites', 'Drag reorder across playlists', 'M3U, PLS and XSPF import and export', 'Smart playlists that stay a query with their own sort and limit', 'Entries that survive their files leaving and returning']},
{name: 'Sources', group: 'Outside', text: "The local library is the core, but it's one source among several. A plugin brings something from outside into rox. rox publishes the contract, an example plugin that talks to no service at all, and the host that runs them. A community plugin updates on its own release cycle, and rox itself is never the thing that's broken.", items: ['Web radio you can pause and rewind', 'A Subsonic or Navidrome library synced into your catalog', 'Plugins that bring an outside source into the library, off until you switch them on', 'Plugins that answer lyrics, tag lookups and artist info for every track, each behind its own switch']},
{name: 'Sharing', group: 'Outside', text: "Discord rich presence whose card lines are patterns over the playing track. And a source client that pushes what rox plays as MP3 at your Icecast mount. Outward only: a dead server never stalls playback.", items: ['Discord rich presence with card lines you pattern yourself', 'An Icecast source client that pushes what rox plays out as MP3 without ever touching local playback']},
{name: 'Language', group: 'Desktop', text: "Translations beyond the English source, following the OS by default. The source is Canadian English, since the app already spelled it favourites. Numbers and dates go through ICU4X, so adding a locale is adding data rather than adding code.", items: ['Translations beyond the English source', 'Follows the OS by default', 'Numbers, dates and plurals rendered per locale']},
{name: 'Control', group: 'Outside', text: "Other players get this by bundling a web server: outside programs read the library and drive playback, so anyone can build their own front end. rox does it over a local socket and never hosts an HTTP server. A web UI would throw away rox's theming, and a server means owning an attack surface, which is a lot of security work for a music player to be carrying.", items: ['A JSON-RPC socket that reads the library, drives the transport and queue and pushes playback events', "A rox-mcp proxy so an MCP client can ask what's playing, search the library and work the transport", 'Off until you turn AI features on']},
{name: 'System', group: 'Desktop', text: "Media keys and the OS transport surface, and a tray presence with quit-to-tray. Expected of a desktop player, invisible until missing.", items: ['Tray with quit-to-tray', 'One instance per data directory', 'Portable mode', 'A self-updater that checksum-verifies each release', 'A keymap where every shortcut rebinds, chords included', 'A tasks window for the long library jobs']}
]}::

## Under the hood

rox is one process with four ownership domains that talk over channels, not shared locks. The split follows the hard constraint that the audio output callback runs on an OS real-time thread and must never block, allocate, or touch the database or UI. The UI runs on the gpui main thread and must stay responsive, so anything slow is a message to another domain, never a blocking call.

The engine, the library, the control socket and the plugin host are crates of their own, and none of them depends on gpui. A plugin runs as its own process and never runs code in the UI or touches the engine. Pick a flow and follow it through.

::rox-architecture{layers: [
{name: 'Interface', nodes: [{id: 'ui', name: 'Panels and windows', sub: 'gpui main thread'}, {id: 'state', name: 'Shared state', sub: 'entities the views read'}]},
{name: 'Engine', nodes: [{id: 'queue', name: 'Queue', sub: 'a timeline with a cursor'}, {id: 'decode', name: 'Decode thread', sub: 'decode, gain, chain'}, {id: 'output', name: 'Output callback', sub: 'real-time thread'}, {id: 'tap', name: 'Visualizers', sub: 'fed by the PCM tap'}]},
{name: 'Library', nodes: [{id: 'scanner', name: 'Scanner', sub: 'tags read on every core'}, {id: 'store', name: 'SQLite store', sub: 'source of truth'}, {id: 'projection', name: 'Projection', sub: 'in-memory read path'}]},
{name: 'Outside', nodes: [{id: 'files', name: 'Your files'}, {id: 'device', name: 'Audio device'}, {id: 'plugin', name: 'Plugin', sub: 'its own process'}, {id: 'socket', name: 'Control socket', sub: 'local socket or pipe'}, {id: 'mcp', name: 'rox-mcp', sub: 'MCP over stdio'}]}
], flows: [
{name: 'Play an album gaplessly', steps: [
{nodes: ['ui', 'queue'], text: "Play, pause, seek and enqueue cross a channel into the engine rather than calling into the real-time thread. The queue is one flat timeline with a cursor, the structure the engine already runs on."},
{nodes: ['files', 'decode'], text: "The decode thread owns everything that can block: decoding, resampling and the processing chain. It pushes frames into a ring allocated once, when the stream opens."},
{nodes: ['output', 'device'], text: "The output callback only reads from that pre-allocated ring and writes to the device. No allocation, no lock, no logging, no database."},
{nodes: ['decode', 'files'], text: "At the end of a track the decode thread drops the finished decoder, opens the next track's and keeps pushing into the same ring under the same live stream. No flush, no stream teardown. That's the whole mechanism."},
{nodes: ['output', 'tap'], text: "The callback pushes a copy of every frame it plays into a second ring for the visualizers. A slow visualizer loses samples, never slows audio."},
{nodes: ['state', 'ui'], text: "Playback state comes back out as the UI's shared entity updates, so views re-render on the next frame."}
]},
{name: 'Import a library', steps: [
{nodes: ['ui', 'scanner'], text: "A scan runs on the background executor while the UI stays live behind a status line."},
{nodes: ['scanner', 'files'], text: "It walks the folders, and a file whose size and modified time match its stored row is skipped without being opened. That's why a rescan of an unchanged library is cheap."},
{nodes: ['scanner', 'files'], text: "Everything else has its tags read in parallel. A malformed file that panics the parser costs that one file its tags, never the scan, and a file whose tags won't read at all is still indexed under its filename."},
{nodes: ['scanner', 'store'], text: "Rows go into SQLite in batches, one transaction each. SQLite is the durable source of truth and the write path."},
{nodes: ['store', 'projection'], text: "The projection is rebuilt from SQLite and swapped whole. That rebuild is the consistency mechanism."},
{nodes: ['projection', 'state', 'ui'], text: "One change event goes out per swap, so open views refresh together."}
]},
{name: 'Search as you type', steps: [
{nodes: ['ui', 'projection'], text: "Browsing never touches SQLite. Browse order, search, filter and sort all derive from the in-memory projection, and the search box never waits on a plugin."},
{nodes: ['projection'], text: "Repeated strings like artist, album and genre are interned to integer symbols. A search matches each symbol table once, then scans titles in chunks split across cores."},
{nodes: ['projection', 'state'], text: "A result is a list of row indices. The projection itself never reorders, and a sort reorders integers against precomputed keys without comparing a single string."},
{nodes: ['state', 'ui'], text: "gpui virtualizes fixed-height rows, so a huge view only renders the rows on screen and render cost stops tracking library size."}
]},
{name: 'Play from a plugin', steps: [
{nodes: ['plugin'], text: "A plugin is a manifest and a program. Switching it on approves exactly its files, by a hash over every one of them. When any file changes, it switches off until you switch it on again."},
{nodes: ['plugin'], text: "rox starts the program as a subprocess and speaks JSON-RPC with it over stdin and stdout. The host never trusts a byte the plugin sends, and nothing it starts outlives it."},
{nodes: ['plugin', 'store', 'projection'], text: "A source syncs into the library as rows under its own source id, so its tracks play, queue and sit in playlists like any other source's."},
{nodes: ['queue', 'decode', 'plugin'], text: "A plugin row stores no URL. The engine opens a stream the plugin serves and decodes its bytes like a file, so gapless, ReplayGain and visualizers all work."}
]},
{name: 'Drive it from outside', steps: [
{nodes: ['socket'], text: "rox's machine interface is newline-delimited JSON-RPC over a local socket: a Unix domain socket on Linux and macOS, a named pipe on Windows. rox never hosts an HTTP server."},
{nodes: ['socket'], text: "A connection opens with a handshake naming the protocol generation it speaks. Every other method is refused until then."},
{nodes: ['socket', 'state', 'queue', 'projection'], text: "Past the handshake and subscriptions, every method crosses to the app and comes back through its responder, so the app stays the single place that touches the player and the library."},
{nodes: ['state', 'socket'], text: "Events flow the other way. The app decides what happened and pushes playback, track and queue changes to whoever subscribed."},
{nodes: ['mcp', 'socket'], text: "MCP clients spawn stdio servers, which a GUI can't be, so rox-mcp is a thin binary that proxies MCP over stdio to the socket. Every tool is one socket method, behind switches checked on every call."}
]}
]}::

## Workspaces

::rox-workspaces{shots: [
{name: 'Default', dark: '/img/rox/default-dark-1024.webp', light: '/img/rox/default-light-1024.webp', note: "What rox looks like out of the box: translucent surfaces, art tinting off."},
{name: 'CaTRoX', dark: '/img/rox/catrox-dark-1024.webp', light: '/img/rox/catrox-light-1024.webp', note: "The CaTRoX foobar2000 skin you know and love that started it all."},
{name: 'Critters', dark: '/img/rox/critters-dark-1024.webp', light: '/img/rox/critters-light-1024.webp', note: "The whole app as a 1-bit print, with a noise wall behind the panels that moves with the song."},
{name: 'Diffuse', dark: '/img/rox/diffuse-dark-1024.webp', light: '/img/rox/diffuse-light-1024.webp', note: "Just the album that's playing, over a soft wash of its own cover. The library waits in a drawer on the right edge."},
{name: 'Foobar', dark: '/img/rox/foobar-dark-1024.webp', light: '/img/rox/foobar-light-1024.webp', note: "The layout this whole project is an argument with."},
{name: 'Llama (WinAmp)', dark: '/img/rox/llama-dark-1024.webp', light: '/img/rox/llama-light-1024.webp', note: "WinAmp, in the way you remember it rather than the way it was."},
{name: 'Metro', dark: '/img/rox/metro-dark-1024.webp', light: '/img/rox/metro-light-1024.webp', note: "Flat panels and comfortable rows with art theming on, so the palette follows whatever cover is playing."},
{name: 'Phosphor', dark: '/img/rox/phosphor-dark-1024.webp', light: '/img/rox/phosphor-light-1024.webp', note: "Monospace everything. A terminal that happens to play music."}
]}
A workspace is a whole look in one file: layout, palette, appearance, and any shaders and images it runs. These ship in the box.
::

## Plugins, renderers and control

::rox-reach{ways: [
{name: 'Plugins', text: "A plugin brings a source from outside rox into the library: rox browses, searches, syncs and plays it through a program the plugin supplies. rox doesn't ship plugins for streaming services.", wire: 'JSON-RPC 2.0 over stdin and stdout', href: 'https://github.com/zealsprince/rox/blob/main/README_PLUGINS.md'},
{name: 'Renderers', text: "A renderer is a program that draws a picture inside rox. rox starts it, hands it a block of shared memory to draw frames into, and sends it the music's signals and the playing position as it plays.", wire: 'JSON lines in, frames through shared memory'},
{name: 'Control socket', text: "rox's machine interface. Anything running as your user can read the library, watch the player, and drive playback through it. This is the surface for front ends and scripts.", wire: 'JSON-RPC 2.0 over a Unix socket or named pipe', href: 'https://github.com/zealsprince/rox/blob/main/README_IPC.md'},
{name: 'MCP', text: "rox speaks MCP through rox-mcp, a small binary that ships beside the rox executable. Every tool is a straight proxy of one socket method, behind switches that are off by default.", wire: 'MCP over stdio', href: 'https://github.com/zealsprince/rox/blob/main/README_MCP.md'}
]}::
