import { defineMarkdocConfig, component } from '@astrojs/markdoc/config';

const story = (name) => component(`./src/components/story/${name}.astro`);

// Current/Updated review of a case (docs/claude-code-notes-chdc.md): these tags exist on the dev server only. In the
// build, Updated blocks and review chips are dropped and Current blocks and marked text become plain content, so the
// production page is the Current page, with none of the review markup and no Updated text.
const DEV = process.env.NODE_ENV !== 'production';
const devOnly = (tag, prod) => (DEV ? tag : { ...tag, render: undefined, transform: prod });
const keep = (node, config) => node.transformChildren(config);
const drop = () => null;

export default defineMarkdocConfig({
  // No tag says inline: true. Markdoc only uses it to check placement, and the CMS writes a paragraph that holds
  // nothing but an inline tag (a source line, a tip) as a line of its own, which that check would reject.
  tags: {
    carousel: {
      render: component('./src/components/Carousel.astro'),
      attributes: { caption: { type: String } },
    },
    video: {
      render: component('./src/components/Video.astro'),
      selfClosing: true,
      attributes: {
        src: { type: String, required: true },
        alt: { type: String },
        portrait: { type: Boolean },
        webm: { type: String },
        poster: { type: String },
        device: { type: String, matches: ['', 'desktop', 'phone'] },
      },
    },

    // Case study blocks (story template, see docs/case-study-design-brief-for-claude-code.md)
    glance: { render: story('Glance') },
    stats: {
      render: story('Stats'),
      attributes: { variant: { type: String, matches: ['panel', 'strip'] }, label: { type: String }, caption: { type: String } },
    },
    stat: {
      render: story('Stat'),
      selfClosing: true,
      attributes: { value: { type: String, required: true }, label: { type: String, required: true } },
    },
    scope: { render: story('Scope') },
    need: { render: story('Need') },
    friction: { render: story('Friction') },
    move: { render: story('Move'), attributes: { label: { type: String } } },
    result: { render: story('Result'), attributes: { value: { type: String }, label: { type: String }, note: { type: String }, kind: { type: String, matches: ['', 'testing', 'interviews', 'partners'] } } },
    figure: {
      render: story('Figure'),
      selfClosing: true,
      attributes: {
        badges: { type: String }, // numbered badges over the image: "x,y|x,y" in % of its width and height (1, 2…)
        spots: { type: String }, // with badges: the part each one points at ("x1,x2,y1,y2|…" in %), lit in turn under a dim overlay
        src: { type: String, required: true },
        alt: { type: String, required: true },
        caption: { type: String },
        frame: { type: String, matches: ['', 'before', 'after', 'compare'] },
        size: { type: String, matches: ['wide', 'text', 'column', 'half', 'phone', 'narrow', 'page'] },
        notes: { type: String },
        related: { type: Boolean }, // shows a result's own data: kept close to it
      },
    },
    // a small label above a group of visuals (not a heading: no side-navigation entry)
    grouplabel: { render: story('GroupLabel'), selfClosing: true, attributes: { text: { type: String, required: true } } },
    pair: { render: story('Pair'), attributes: { caption: { type: String }, side: { type: Boolean } } },
    quote: { render: story('Quote'), attributes: { by: { type: String, required: true } } },
    reflection: { render: story('Reflection') },
    labeltable: { render: story('LabelTable') }, // a table whose rows stack on phones with the column names as labels
    note: { render: story('Note'), attributes: { title: { type: String } } }, // a note set apart from the story, in a thin border
    confirm: {
      render: story('Confirm'),
      selfClosing: true,
      attributes: { note: { type: String, required: true }, label: { type: String } },
    },
    // one sentence in the site's orange marker highlight, drawn in when it reaches the middle of the screen
    // a term with a short note on hover, focus or tap (dotted underline)
    tip: { render: story('Tip'), selfClosing: true, attributes: { text: { type: String, required: true }, note: { type: String, required: true } } },
    // a numbered problem: title in the headline style, number in a paper-cut circle (review notes item 33)
    problem: { render: story('Problem'), attributes: { n: { type: String, required: true }, title: { type: String, required: true } } },
    // a small grey source line under a list item (review notes item 26): {% sourceline text="…" /%}
    sourceline: { render: story('SourceLine'), selfClosing: true, attributes: { text: { type: String, required: true } } },
    mark: { render: story('Mark'), selfClosing: true, attributes: { text: { type: String, required: true }, color: { type: String, matches: ['', 'green'] } } },
    // Simple INSO case: icon + narrative title + paragraph (results: + a source line). Not called "block": that name
    // clashes with the CMS editor's own and stops it opening any case
    iconblock: {
      render: story('Block'),
      attributes: {
        icon: { type: String, matches: ['', 'eye', 'friction', 'did', 'testing', 'interviews', 'partners', 'pushback', 'bricks', 'face-confused', 'face-bulb', 'face-smiling', 'face-introspect', 'face-happy', 'face-satisfied', 'face-sad', 'face-doubtful'] }, // optional: each icon is used once
        title: { type: String }, // optional: an icon can sit beside a plain paragraph
        source: { type: String },
        result: { type: Boolean }, // a finding with no source line
        note: { type: Boolean }, // a tinted box pointing elsewhere (review notes item 26)
        plain: { type: Boolean }, // a result in regular text, only its **bold** parts (figures) bold
      },
    },
    // a flow shown one screen at a time, like a short video (images: src/assets paths, comma-separated; alts: |)
    // a table that can be folded away (open by default); label: what the toggle names
    tablebox: { render: story('TableBox'), attributes: { label: { type: String } } },
    // usability results: one row per task group, one dot per attempt (story/Attempts.astro)
    attempts: { render: story('Attempts'), selfClosing: true, attributes: { rows: { type: String, required: true }, caption: { type: String } } },
    // a long page scrolling inside a desktop monitor (story/Scrollshot.astro)
    scrollshot: { render: story('Scrollshot'), selfClosing: true, attributes: { src: { type: String, required: true }, alt: { type: String, required: true }, caption: { type: String }, former: { type: String }, formerAlt: { type: String } } },
    usertable: { render: story('UserTable'), attributes: { label: { type: String }, photos: { type: String }, alts: { type: String } } }, // Users: Who · Needs · Pains, with photos
    // a numbered badge in the text, matching one on a visual
    n: { render: story('Num'), selfClosing: true, attributes: { v: { type: String, required: true } } },
    // a small square of a colour, before its hex code
    swatch: { render: story('Swatch'), selfClosing: true, attributes: { color: { type: String, required: true } } },
    sequence: { render: story('Sequence'), selfClosing: true, attributes: { thumbs: { type: Boolean }, fulls: { type: String }, images: { type: String, required: true }, alts: { type: String }, caption: { type: String }, captions: { type: String }, frame: { type: String, matches: ['', 'before', 'after', 'compare'] }, landscape: { type: Boolean }, still: { type: Boolean }, once: { type: Boolean } } },
    // the character reacting to old screens, one problem highlighted per slide (slides in lib/reactions.ts)
    reactions: { render: story('Reactions'), selfClosing: true, attributes: { set: { type: String, required: true } } },
    // a part proposed for cutting, for review: a labelled start marker and an end marker (story/Cut.astro)
    ab: { render: story('Ab'), attributes: { v: { type: String, required: true, matches: ['a', 'b'] } } }, // A/B wording pair, for review
    // Current/Updated review (dev only, see devOnly above): a version of a block, added text, cut text, a pending value
    ver: devOnly({ render: story('Ver'), attributes: { v: { type: String, required: true, matches: ['current', 'updated'] }, tag: { type: String }, gone: { type: Boolean }, goneItems: { type: String }, chgItems: { type: String } } }, (node, config) => (node.attributes.v === 'updated' ? null : keep(node, config))),
    chg: devOnly({ render: story('Chg') }, keep),
    gone: devOnly({ render: story('Gone') }, keep),
    pending: devOnly({ render: story('Pending'), selfClosing: true, attributes: { text: { type: String, required: true }, note: { type: String } } }, drop),
    // a line with a text link to an image in src/assets, opened in a new tab
    imagelink: { render: story('ImageLink'), selfClosing: true, attributes: { src: { type: String, required: true }, label: { type: String, required: true } } },
    cut: { render: story('Cut'), selfClosing: true, attributes: { note: { type: String }, end: { type: Boolean } } },
    // a verdict after results: its paragraph gets the class cs-verdict (a tag rather than {% .cs-verdict %}, which the CMS drops)
    // an aside: its paragraphs in italic with extra space around them (the author stepping out of the story: a scope
    // note, a personal aside). A tag rather than {% .cs-aside %}, which the CMS drops
    aside: { transform: (node, config) => node.transformChildren(config).map((c) => (c?.name === 'p' ? Object.assign(c, { attributes: { ...c.attributes, class: 'cs-aside' } }) : c)) },
    verdict: { transform: (node, config) => node.transformChildren(config).map((c) => (c?.name === 'p' ? Object.assign(c, { attributes: { ...c.attributes, class: 'cs-verdict' } }) : c)) },
    // text kept for review, struck through
    del: { render: 'del' },
    // the "Take a look" button, wherever the case places it
    cta: { render: story('CaseCta'), selfClosing: true, attributes: { href: { type: String, required: true }, label: { type: String } } },
    // a line break inside a heading or title
    br: { render: 'br', selfClosing: true },
    // "Pros:" (green) / "Cons:" (red) at the start of a line about an idea
    pc: { render: story('ProsCons'), selfClosing: true, attributes: { kind: { type: String, required: true, matches: ['pros', 'cons'] } } },
    // two or more options weighed against each other: cards side by side on wide screens
    options: { render: story('Options') },
    option: { render: story('Option'), attributes: { title: { type: String, required: true } } },
    // the INSO app's monthly active and returning users since launch (src/data/monthly-active-users.csv)
    usagechart: { render: story('UsageChart'), selfClosing: true, attributes: { caption: { type: String } } },
    // one line month by month (story/MonthChart.astro): set names a data set there, e.g. chdc-new-users
    monthchart: { render: story('MonthChart'), selfClosing: true, attributes: { set: { type: String, required: true, matches: ['chdc-new-users', 'chdc-active-users'] }, caption: { type: String } } },
    missing: {
      render: story('Missing'),
      selfClosing: true,
      attributes: { file: { type: String, required: true }, label: { type: String } },
    },
  },
});
