// A project's case study page: copy into the case study folder's tools/ and fill CASE. It builds
// preview/index.html, a page to look at before anything goes into WordPress. The skill's page kit supplies the
// devices, the looping recordings and the motion; this file holds the words and the order of the sections.
// The sections below are in the markup of infogr8.com's case study template (read on 2026-11-27). For another
// site, or after that template changes, take the markup from the example page.
//   CASE_STUDY_SKILL=<skill folder> node tools/build-page.cjs
// Before it: node <skill>/site-shell.cjs <a case study's address> preview tools/site-shell
const fs = require('fs');
const path = require('path');

// The case-study skill: CASE_STUDY_SKILL, or the copy installed in this project.
const SKILL = process.env.CASE_STUDY_SKILL ?? path.resolve(__dirname, '../../../.claude/skills/case-study');
const { escape, laptop, phone, gap, page } = require(path.join(SKILL, 'page-kit.cjs'));

const PREVIEW = path.resolve(__dirname, '../preview');

// The case study's words, in the shape and at the length the site's own case studies share (read-all.cjs prints
// their word counts: write to them). Every statement about the product is one a visitor can check on it. A
// quote stays null until its author has given one: the page then shows a marked gap.
const CASE = {
	// The small line above the title: the kind of thing that was made ("Interactive tool", "Data hub").
	label: 'Kind of product',
	title: "Client's product name",
	// The live product, linked from the hero and from the button under the summary.
	site: { label: 'example.com', href: 'https://example.com/' },
	// One or two sentences: who you worked with and what was made. `figure` counts up when it scrolls into view;
	// give it as written, decimals included, or fold it into `before` and leave `figure` and `after` empty.
	lead: { before: 'We partnered with the client to design and build the product, a plain description of it with its ', figure: '0.0', after: ' headline figure.' },
	// Only the services that applied, in the site's own names for them.
	services: ['Data Analysis & Visualisation', 'UX & UI Design', 'Web Development'],
	// Who the client is, in its own published words, and what you made for it.
	context: 'Who the client is. What the product is. What you designed and built.',
	// The recordings show what the product looks like and does. These words are about the work a visitor cannot
	// see: how the data was checked, how the build was reviewed, what was tested. Say what you did, never what the
	// client wanted, needed or plans.
	solution: {
		before: ['What you were given and what you made of it.', 'How the work was checked and reviewed, and with whom.'],
		listIntro: 'The work also included:',
		// Four or five pieces of work, each a bold lead and a few plain words. A count says more than an adjective.
		list: [
			{ lead: 'A piece of work', text: ' and what it did' },
			{ lead: 'Another', text: ' and what it did' },
			{ lead: 'A third', text: ' and what it did' },
			{ lead: 'A fourth', text: ' and what it did' }
		],
		after: []
	},
	// The site's case studies follow "Our solution" with three numbered cards naming the client's challenges. Fill
	// this only with challenges the team or the client has told you, in their words:
	// { intro: 'There were three main challenges:', points: [{ title, text, color }, …] }. Left null, the page has
	// no cards.
	cards: null,
	// { text, name, role } once the person has given their own words; null shows a marked gap.
	teamQuote: null,
	summary: 'One plain sentence of fact about where the product stands now.',
	cta: 'Visit the product',
	clientQuote: null
};

// What this case study adds to the kit: the product's colours, the hero with both devices, and the bands that
// hold the recordings. Set the colours from the product's own palette.
const CSS = `
	.cs { --brand: #412468; --brand-deep: #2a1746; --brand-tint: #e5deed; --brand-subtle: #f6f6f6; --brand-accent: #fdc41f; }
	.cs .hero.hero-cs { background: linear-gradient(130deg, var(--brand-deep) 0%, var(--brand) 60%); color: #fff; padding-top: clamp(5.5rem, 9vw, 8rem); }
	.cs .hero h1 { text-wrap: balance; }
	.cs .hero-link { color: inherit; text-underline-offset: .25em; }
	.cs .hero-link:hover { color: var(--brand-accent); }
	/* The phone stands beside the laptop on one baseline: neither covers the other's screen, and both show whole. */
	.cs .hero-devices { display: flex; align-items: flex-end; gap: 4%; padding-bottom: clamp(1.5rem, 4vw, 3.5rem); }
	.cs .hero-devices .hero-phone { flex: 0 0 17%; }
	.cs .hero-devices .laptop { flex: 1 1 0; min-width: 0; }
	.cs .band { padding: clamp(2.5rem, 6vw, 5.5rem) 0; }
	.cs .band-tint { background: var(--brand-tint); }
	.cs .band-brand { background: linear-gradient(160deg, var(--brand), var(--brand-deep)); color: #fff; }
	.cs .band-dark { background: #242424; }
	.cs .band-subtle { background: var(--brand-subtle); }
	.cs .pair { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 3.4fr); gap: clamp(1.5rem, 5vw, 5rem); align-items: center; }
	.cs .items .card { transition: transform .35s cubic-bezier(.2, .7, .2, 1), box-shadow .35s ease; }
	.cs .items .card:hover { transform: translateY(-6px); box-shadow: 0 1.2rem 2.4rem rgba(0, 0, 0, .14); }
	.cs .portrait-gap { display: grid; width: min(100%, 15rem); aspect-ratio: 1; margin: 0 auto; place-items: center; border: 2px dashed currentColor; border-radius: 50%; opacity: .7; }
	@media (max-width: 991.98px) {
		.cs .hero-devices { margin-top: 1.5rem; }
		.cs .hero-devices .hero-phone { flex-basis: 20%; }
		.cs .pair { grid-template-columns: minmax(0, 1fr); }
		.cs .pair .phone { width: 46%; margin: 0 auto; }
	}`;

/** A band with one thing in it, centred. */
const band = (tone, columns, content, extra = '') => `
	<section class="band band-${tone} ${extra}">
		<div class="container"><div class="row justify-content-center"><div class="${columns}">${content}</div></div></div>
	</section>`;

/** A text section in the template's own markup: a heading over a body that is already HTML. */
const textSection = (heading, body) => `
	<section class="py-2" style="background-color: #fff;">
		<div class="container"><div class="row"><div class="col-12" data-reveal>
			<h2 class="mb-3 fs-40 font-bold">${escape(heading)}</h2>
			<div class="body mb-0 fs-20">${body}</div>
		</div></div></div>
	</section>`;

const paragraphs = (texts) => texts.map((text) => `<p>${escape(text)}</p>`).join('');

/** "Our solution" as the site's case studies write it: what was done, a list with bold leads, and, when there are cards, the line that hands over to them. */
const solutionBody = ({ before, listIntro, list, after }, cards) =>
	[
		paragraphs([...before, listIntro]),
		`<ul>${list.map(({ lead, text }) => `<li><b>${escape(lead)}</b>${escape(text)}</li>`).join('')}</ul>`,
		paragraphs([...after, ...(cards ? [cards.intro] : [])])
	].join('');

/** A sentence set large, as the template sets its lead and its summary; `below` goes under it. */
const largeLine = (html, below = '') => `
	<section class="py-3">
		<div class="container"><div class="row"><div class="col-12">
			<div class="body mb-0 fs-60" data-reveal><p>${html}</p></div>${below}
		</div></div></div>
	</section>`;

const point = ({ title, text, color }, index) => `
	<div class="col mb-3 mb-lg-0" data-reveal style="--delay: ${index * 110}ms">
		<div class="card border-0 h-100 rounded-4 overflow-hidden d-flex flex-column gap-4" style="background-color: ${color};">
			<span class="pt-3 ps-3 fs-30 font-bold">${String(index + 1).padStart(2, '0')}</span>
			<div class="card-body bottom-0 w-100 p-3 pt-2 mt-auto flex-grow-0">
				<h3 class="card-title fs-30 font-bold">${escape(title)}</h3>
				<div class="card-text body fs-30 font-light lh-sm"><p>${escape(text)}</p></div>
			</div>
		</div>
	</div>`;

const cardsSection = ({ points }) => `
	<section class="items">
		<div class="container"><div class="row justify-content-center"><div class="col-12">
			<div class="row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-3 justify-content-center">${points.map(point).join('')}</div>
		</div></div></div>
	</section>`;

const teamQuote = (quote) =>
	quote
		? `<blockquote class="blockquote fs-30 mb-4 pb-2 text-start"><p>${escape(quote.text)}</p></blockquote>
			<figcaption class="mb-0"><div class="fs-20"><div class="font-bold">${escape(quote.name)}</div><cite class="fst-normal">${escape(quote.role)}</cite></div></figcaption>`
		: gap('A quote from someone on the team goes here, with their name, role and portrait.');

const clientQuote = (quote) =>
	quote
		? `<blockquote class="blockquote text-black mb-0"><p>${escape(quote.text)}</p></blockquote>
			<figcaption class="text-black m-0 text-center"><span class="font-bold">${escape(quote.name)}</span>&nbsp; <cite class="fst-normal">${escape(quote.role)}</cite></figcaption>`
		: gap('A quote from the client goes here, with a name and role.');

// The sections, in the template's order. A recording that needs no device (an animation the product already has)
// goes in a band of its own: band('subtle', 'col-12 col-lg-10', a <div class="plain-loop" data-reveal="scale"> holding the kit's
// loop(name, label)); take `loop` from the kit above when you use it.
const main = `
	<section class="hero hero-cs d-flex flex-column justify-content-end rounded-bottom-5 position-relative overflow-hidden">
		<div class="container z-3">
			<div class="row align-items-end g-4">
				<div class="col-12 col-lg-4 pb-2 pb-lg-5">
					<div class="fs-24 mb-2 ps-1" data-reveal>${escape(CASE.label)}</div>
					<h1 class="font-medium" data-reveal style="--delay: 90ms">${escape(CASE.title)}</h1>
					<a class="hero-link fs-20" href="${CASE.site.href}" target="_blank" rel="noopener" data-reveal style="--delay: 160ms">${escape(CASE.site.label)} <span aria-hidden="true">↗</span></a>
				</div>
				<div class="col-12 col-lg-8">
					<div class="hero-devices" data-reveal="scale" style="--delay: 180ms">
						<div class="hero-phone">${phone('phone-home', "The product's home page on a phone")}</div>
						${laptop('home-scroll', "The product's home page on a laptop, scrolling from top to bottom")}
					</div>
				</div>
			</div>
		</div>
	</section>

	${largeLine(`${escape(CASE.lead.before)}<span data-count="${CASE.lead.figure}">${CASE.lead.figure}</span>${escape(CASE.lead.after)}`)}

	${textSection('Services', `<p>${CASE.services.map(escape).join('&nbsp; |&nbsp; ')}</p>`)}
	<div class="container mt-lg-n4"><hr class="my-0"></div>
	${textSection('Context', paragraphs([CASE.context]))}

	${band('tint', 'col-12 col-lg-11', `<div data-reveal="scale">${laptop('feature', 'What the recording shows, in a sentence')}</div>`)}

	${textSection('Our solution', solutionBody(CASE.solution, CASE.cards))}

	${CASE.cards ? cardsSection(CASE.cards) : ''}

	<section class="band band-brand mb-n4 mb-lg-n5">
		<div class="container">
			<div class="pair">
				<div data-reveal>${phone('phone-feature', 'The same screen on a phone')}</div>
				<div data-reveal="scale" style="--delay: 140ms">${laptop('feature', 'One screen of the product on a laptop')}</div>
			</div>
		</div>
	</section>

	<section class="py-5" style="background-color: #9ba6a0; color: #000;">
		<div class="container"><div class="row justify-content-center"><div class="col-12">
			<div class="card border-0 bg-transparent" data-reveal>
				<div class="row g-4 g-lg-5 align-items-center">
					<div class="col-12 col-md-5 col-lg-3"><div class="portrait-gap">Portrait</div></div>
					<div class="col-12 col-md-7 col-lg-9">
						<div class="card-body p-0 pt-4 pt-lg-0">
							<h2 class="fs-20 font-normal text-end mb-4">FROM THE TEAM</h2>
							${teamQuote(CASE.teamQuote)}
						</div>
					</div>
				</div>
			</div>
		</div></div></div>
	</section>

	${largeLine(
		escape(CASE.summary),
		`<div class="mt-4 mt-lg-5 mb-2 text-center" data-reveal style="--delay: 120ms">
				<a href="${CASE.site.href}" target="_blank" rel="noopener" class="btn btn-lg btn-outline-dark rounded-pill px-4" role="button">${escape(CASE.cta)}</a>
			</div>`
	)}

	${band('dark', 'col-12 col-lg-11', `<div data-reveal="scale">${laptop('feature', 'A second screen of the product')}</div>`)}

	<section class="testimonials py-4">
		<div class="container"><div class="row justify-content-center"><div class="col-12">
			<div class="testimonials-carousel carousel slide rounded-4" data-reveal>
				<div class="carousel-inner"><div class="carousel-item active"><div class="row"><div class="col-12">
					<figure class="m-0">${clientQuote(CASE.clientQuote)}</figure>
				</div></div></div></div>
			</div>
		</div></div></div>
	</section>

	<section class="get-in-touch-cta py-5">
		<div class="container"><div class="row g-0 align-items-center">
			<div class="col-12 d-flex flex-column flex-md-row gap-3 gap-lg-5 align-items-center justify-content-between" data-reveal>
				<h2 class="mb-0 mb-md-1 fst-italic font-bold lh-1 text-center text-xl-start text-black">Let's Talk!</h2>
				<a href="https://infogr8.com/contact-us" class="btn btn-lg btn-outline-dark rounded-pill text-nowrap pt-3 pb-2 border-2" role="button"><span class="d-inline-block lh-1 me-1 fs-28">Get in Touch</span></a>
			</div>
		</div></div>
	</section>`;

const html = page({
	title: CASE.title,
	shellDir: path.join(__dirname, 'site-shell'),
	css: CSS,
	main,
	// The classes infogr8.com's case study template gives its <main> and <article>.
	mainClass: 'flex-grow-1 d-flex flex-column gap-2 gap-lg-3 pb-3 pb-lg-4 mb-4 mb-lg-5',
	articleClass: 'h-entry d-flex flex-column gap-4 gap-lg-5 case-study type-case-study'
});
fs.writeFileSync(path.join(PREVIEW, 'index.html'), html);
console.log(`preview/index.html written, ${(html.length / 1024).toFixed(0)} KB`);
