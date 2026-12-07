/**
 * Per-service landing page copy for /offers/<slug>.html
 *
 * GROUND RULES — every claim here must be defensible:
 *  - No invented client names, no invented statistics, no invented turnaround times.
 *  - Prices come from PRICING in generate-service-pages.js (real rate card).
 *  - Proof numbers are the real ones from proof.html (Trustpilot 4.2/5 and the
 *    four published case studies with their exact labels).
 *  - Testimonials are the real ones published on jetdigitalpro.com.
 *
 * Structure per service:
 *   headline     — sub-headline under the H1 (one sentence, concrete)
 *   stats        — 3 [value, label] pairs shown in the hero strip
 *   problem      — { title, intro, points[] } : the pain before buying
 *   outcomes     — what actually changes for the client afterwards
 *   steps        — [[title, body]] ordered process, service-specific
 *   detail       — [[title, body]] "what you actually get", per deliverable
 *   compare      — { them[], us[] } honest differentiation
 *   faq          — [[question, answer]]
 *   guarantee    — one concrete promise we can keep
 */

module.exports = {
  'virtual-assistant': {
    headline: 'A dedicated remote assistant who clears the admin work your billable hours are leaking into — briefed by an English PM, delivered under your brand.',
    stats: [['$3/hr', 'Starting rate'], ['20–160 hrs', 'Monthly capacity'], ['100%', 'White-label']],
    problem: {
      title: 'You are the bottleneck, and it is not the interesting work',
      intro: 'Agency owners and solo operators lose the same four hours every week to work that needs a human but not a specialist.',
      points: [
        'Prospect research and list building that has to be done by hand because the data is messy.',
        'CRM hygiene that slips the moment a busy week hits — duplicate records, dead leads, empty fields.',
        'Inbox and calendar triage that keeps interrupting deep work in 10-minute slices.',
        'Hiring locally costs a full-time salary for what is genuinely 20 hours of work.',
      ],
    },
    outcomes: [
      'Your CRM reflects reality, so follow-up sequences fire on the right people.',
      'Prospect lists arrive researched, deduplicated and ready to send.',
      'Admin stops eating your evenings and your billable output goes up without new clients.',
      'You brief once, in English, to a PM — not to five different freelancers.',
    ],
    steps: [
      ['Scope call with your PM', 'A 20-minute call to map the recurring tasks, the tools you already use, and what "done" looks like for each one.'],
      ['Match and onboarding', 'We assign a VA whose existing skill set fits the task list and run onboarding against your written SOPs so output is consistent from the first week.'],
      ['Written SOPs, then handover', 'Your PM converts the brief into written SOPs so quality does not depend on one person remembering a conversation.'],
      ['Daily execution, weekly reporting', 'The VA works your hours, logs output, and your PM sends a weekly summary — all under your brand name.'],
    ],
    detail: [
      ['Outreach & lead generation', 'Prospect research, list building, contact verification and first-touch personalisation prep — handed to you as a clean sheet, not a raw scrape.'],
      ['CRM management', 'Record creation, deduplication, field completion, pipeline stage updates and task assignment inside the CRM you already run.'],
      ['Manual research', 'Competitor teardowns, pricing checks, vendor shortlists, directory lookups — the research that is too fiddly to automate.'],
      ['Digital operations', 'File organisation, document formatting, data cleanup, recurring reporting pulls and general admin.'],
      ['Unlimited revisions', 'If an output misses the brief, it is redone. You are paying for the result, not the attempt.'],
    ],
    compare: {
      them: ['Local hire: full salary plus benefits for part-time output', 'Freelance marketplaces: you re-brief a new person every time one disappears', 'Automation tools: break the moment a task needs judgement'],
      us: ['Hourly pricing from $3/hr, scale up or down monthly', 'One named VA plus an English PM who owns continuity', 'Human judgement on tasks automation cannot finish'],
    },
    faq: [
      ['What can a VA actually take off my plate?', 'Anything repeatable that needs a human: research, list building, CRM upkeep, inbox triage, document work, data cleanup and reporting pulls. If a task has a describable "done" state, it can be delegated.'],
      ['How do I control quality?', 'You get written SOPs before the work starts and unlimited revisions on anything that misses the brief.'],
      ['Whose name is on the work?', 'Yours. Files, reports and dashboards carry your brand. We do not add our logo, our email signature or a "powered by" line.'],
      ['Can I change the task list later?', 'Yes. Hours are monthly and the task mix is yours to change — send the new list to your PM and it goes into the SOPs.'],
      ['Do I need to provide software licences?', 'For tools only your team can access, yes — usually a guest seat. Standard tools like Google Workspace or a CRM guest role are normally enough.'],
      ['What happens if the VA is not a fit?', 'Tell your PM. You are paying for the seat and the output, not a specific person.'],
    ],
    guarantee: 'Unlimited revisions on any deliverable that misses the written brief.',
  },

  'handsoff-writing-subscription': {
    headline: 'Your client blog, run end to end: keyword selection, human-written articles, custom imagery and direct publishing to WordPress or Webflow — under your brand.',
    stats: [['$32/mo', 'Entry tier'], ['1,500+', 'Words per article'], ['0', 'Logins you hand over']],
    problem: {
      title: 'Content is the first thing that slips when client work spikes',
      intro: 'Every agency knows the blog should publish weekly. Almost none do, because writing is the task that gets deferred until it becomes an emergency.',
      points: [
        'Briefing freelancers takes almost as long as writing the piece yourself.',
        'Cheap AI drafts need so much editing that the "saving" disappears.',
        'Nobody owns keyword selection, so articles target whatever seemed interesting that week.',
        'Publishing — formatting, images, alt text, meta fields — is pure overhead on top of the writing.',
      ],
    },
    outcomes: [
      'A predictable publishing cadence your clients can actually see in the calendar.',
      'Articles built around keywords chosen from live SERP data, not guesses.',
      'Images and WebP optimisation handled, so posts do not tank page speed.',
      'One monthly invoice instead of five freelancer invoices and a chase list.',
    ],
    steps: [
      ['Keyword and topic plan', 'We pull the keyword set from your niche, cluster it by intent, and agree a publishing order with you before a single word is written.'],
      ['Brief and draft', 'A vetted human writer drafts against the live SERP for that keyword — covering what the ranking pages cover, and the gaps they miss.'],
      ['Edit and fact-check pass', 'A second pass checks structure, claims, internal link placement and on-page metadata.'],
      ['Design and publish', 'Custom royalty-free imagery, WebP conversion, then direct staging into WordPress or Webflow with schema attached.'],
    ],
    detail: [
      ['1,500+ word article with schema', 'Long enough to compete for the term, structured with Article/FAQ schema where it earns rich results.'],
      ['Custom royalty-free images', 'Selected and sized per post, converted to WebP so the page does not pay a speed penalty.'],
      ['Direct CMS publishing', 'WordPress or Webflow, staged and formatted — you approve, you do not rebuild the post.'],
      ['On-page metadata', 'Meta title, meta description, heading structure and internal links set as part of the delivery.'],
      ['Tiered volume', 'From 1 article a month at $32 up to 90 articles a month at $1,297 — the per-article rate drops as volume rises.'],
    ],
    compare: {
      them: ['Freelance writers: you brief, chase, edit and publish yourself', 'Raw AI output: fast, but needs a rewrite and carries originality risk', 'Content mills: cheap per word, generic per article, no keyword strategy'],
      us: ['Brief, write, edit, design and publish in one subscription', 'Human-written by vetted writers, with revision rounds included', 'Keyword selection included, not sold as a separate strategy retainer'],
    },
    faq: [
      ['Is the content AI-generated?', 'No raw AI dumps. Articles are written by vetted human writers, and revision rounds are included until the piece matches the brief.'],
      ['Who picks the keywords?', 'We do, as part of the subscription — clustered by intent and agreed with you before writing starts. You can also supply your own list.'],
      ['Do you publish directly to my client site?', 'Yes, to WordPress or Webflow, staged and formatted with images, alt text and SEO plugin fields set.'],
      ['What if I need edits?', 'Revision rounds are included. Send the change notes to your PM and the article is reworked.'],
      ['Can the articles carry my agency brand?', 'Yes. Everything is white-label — the byline, the imagery and the delivery are yours.'],
      ['How fast does volume scale?', 'Monthly tiers run from 1 to 90 articles. You can move up or down between cycles.'],
    ],
    guarantee: 'Human-written articles with revision rounds included until the piece matches the brief.',
  },

  'press-release-distribution': {
    headline: 'A turnkey monthly digital PR subscription: newsjacking angle, release writing, infographic and syndication to 400+ news sites and Google News — with a white-label placement report.',
    stats: [['400+', 'News sites'], ['$80/mo', 'Entry tier'], ['4 tiers', '1-8 PRs/mo']],
    problem: {
      title: 'A press release nobody picks up is just an expensive PDF',
      intro: 'Most agencies can write a release. The part that actually creates visibility is distribution and the news hook behind it — and that is where the cost and the complexity live.',
      points: [
        'Wire services charge hundreds per send, and the cheap tiers land on sites nobody reads.',
        'Without a genuine news hook, the release is ignored no matter how well it is written.',
        'Placement reporting is usually an upsell, so you never actually know where it landed.',
        'Doing it in-house means someone learning media list building from scratch every month.',
      ],
    },
    outcomes: [
      'A monthly newsjacking angle identified for you, instead of waiting for something "big enough" to announce.',
      'Brand mentions on 400+ news sites you can screenshot and show a client.',
      'Google News inclusion, which is the part that keeps paying after the send.',
      'A white-label placement report your client can forward internally without edits.',
    ],
    steps: [
      ['Newsjacking angle', 'We identify a defensible hook for the month — a data point, a milestone, a market shift — rather than a generic company update.'],
      ['Draft and approve', 'The release is written in news style and sent to you for approval before anything goes out.'],
      ['Infographic and syndication', 'A supporting infographic is produced, then the release is distributed across the 400+ news site network.'],
      ['Placement report', 'You receive the live placement list and coverage report, branded to you, ready to send to the client.'],
    ],
    detail: [
      ['Professional release writing', 'News-style structure with a real hook, quote block and boilerplate — written to be picked up, not just published.'],
      ['400+ news site syndication', 'Distribution across 400+ news sites and networks, including the affiliate and regional outlets that actually index.'],
      ['Google News inclusion', 'The release is surfaced in Google News, which is where the durable visibility comes from.'],
      ['Infographic asset', 'A visual asset built to accompany the release, usable on social and in the client report.'],
      ['White-label placement report', 'Live URLs and coverage summary under your brand — no JDP branding anywhere in the document.'],
    ],
    compare: {
      them: ['Wire services: pay per send, no writing, no hook, no report', 'PR agencies: retainers in the thousands before a single placement', 'DIY: a release that lands on free PR sites with no domain authority'],
      us: ['$80/mo covering writing, infographic, distribution and reporting', 'A newsjacking hook identified for you each month', 'White-label report you can hand straight to the client'],
    },
    faq: [
      ['What counts as a news hook?', 'Something a journalist could justify covering: a funding or hiring milestone, a proprietary data point, a partnership, a market shift your client can speak to. We identify it, you approve it.'],
      ['Which outlets are included?', 'The 400+ news site syndication network, including Google News inclusion. The placement report lists exactly where each release landed.'],
      ['Can I approve the release before it goes out?', 'Yes. Nothing is distributed until you sign off on the draft.'],
      ['Is the report branded to me?', 'Yes, fully white-label. Your logo, your client, no mention of JDP.team.'],
      ['What if the client has nothing newsworthy that month?', 'That is what the newsjacking step is for. We find an angle in their existing data or market position rather than skipping the cycle.'],
      ['Does this replace a PR retainer?', 'It replaces the writing-and-distribution layer. Media relations, journalist pitching and interviews are a different scope.'],
    ],
    guarantee: 'You approve the release before distribution, and the placement report lists every live URL — so the deliverable is verifiable, not a claim.',
  },

  'youtube-listicle-mentions': {
    headline: 'Get your brand placed inside ranking YouTube listicles, so buyers searching "best X" see you recommended — and so AI engines pick the same signal up.',
    stats: [['10–100', 'Videos per month'], ['$127/mo', 'Entry tier'], ['4 tiers', 'Monthly']],
    problem: {
      title: 'You are absent from the exact videos buyers watch before they choose',
      intro: '"Best [category] 2026" listicles are where purchase decisions get made — and where ChatGPT and Perplexity look for corroboration.',
      points: [
        'Competitors appear in five ranking videos for your category; you appear in none.',
        'A text blog post cannot compete with a video that already ranks and gets embedded elsewhere.',
        'Paying for one-off placements means no continuity, so the mention ages out of relevance.',
        'Video SEO is a different discipline from page SEO, and most agencies quietly skip it.',
      ],
    },
    outcomes: [
      'Your brand named inside videos that already rank for high-intent buying terms.',
      'A description link that sends real referral traffic, not just an impression.',
      'Corroborating mentions that AI answer engines can cite when someone asks for a recommendation.',
      'Consistent monthly placement volume instead of a single spike that fades.',
    ],
    steps: [
      ['Category and keyword mapping', 'We identify the listicle terms where your buyers actually search, and the videos currently ranking for them.'],
      ['Placement negotiation', 'Placements are arranged inside those existing ranking videos — your brand added to the list, with a description link.'],
      ['Mention and link build', 'The brand mention is written into the video content and the link placed in the description where it is clickable.'],
      ['Video SEO layer', 'Titles, descriptions and tags are optimised so the video keeps ranking and the mention keeps being seen.'],
    ],
    detail: [
      ['Placement in ranking listicles', 'Your brand added to videos that already hold positions for the target terms — you inherit their existing ranking rather than starting from zero.'],
      ['Established channels, real viewership', 'Placements are on established channels with genuine viewership — not fresh upload farms.'],
      ['Structured transcripts', 'Each placement ships with a structured transcript, which is what lets search engines and AI models read the video content as text.'],
      ['VideoObject schema', 'VideoObject markup is applied so the video is machine-readable and eligible for video carousels and AI Overview citations.'],
      ['Multimodal targeting', 'Built for three surfaces at once: YouTube search, Google SERP video carousels, and multimodal AI Overviews.'],
      ['High-intent mention plus description link', 'A contextual mention in the video plus a clickable link in the description, which is where referral traffic comes from.'],
      ['Video search optimisation', 'Metadata work on the host video so the placement keeps ranking and keeps being seen.'],
      ['Volume tiers', '10, 20, 50 or 100 video placements per month depending on how broad your category is.'],
      ['White-label placement report', 'Monthly placement list with video URLs and timestamps, branded to you.'],
    ],
    compare: {
      them: ['Display ads: impressions that get skipped, no third-party endorsement', 'One-off video sponsorships: expensive, single-shot, no SEO compounding', 'Text-only link building: misses the video surface entirely'],
      us: ['Placement inside videos that already rank for buying terms', 'Structured transcripts and VideoObject schema included', 'Monthly volume so presence compounds rather than spikes'],
    },
    faq: [
      ['Are these my videos or existing ones?', 'Existing ranking listicle videos in your niche. You are added to the list, which is why the placement inherits an audience immediately.'],
      ['What does "high-intent" mean here?', 'Terms where the searcher is choosing a vendor — "best", "top", "alternatives", "vs". Not broad informational queries.'],
      ['What is VideoObject schema and why does it matter?', 'It is structured data that describes the video to search engines, making it eligible for video carousels and AI Overview citations rather than just a plain embedded player.'],
      ['Why do transcripts matter?', 'AI models cannot watch a video. A structured transcript turns the content into text they can read and cite, which is the whole mechanism behind video GEO.'],
      ['Do I get a link?', 'Yes, a link in the video description, which is the clickable placement. The in-video mention is the endorsement.'],
      ['How is this different from buying views?', 'Views are a vanity metric. This puts your brand inside content that already ranks and is already being watched by buyers.'],
      ['Can I choose the videos?', 'You approve the category and the target terms. The specific videos are the ones currently ranking for them.'],
    ],
    guarantee: 'Every placement is reported with the live video URL and timestamp, so you can verify each mention yourself before you bill the client.',
    video: {
      eyebrow: 'The method, explained',
      title: 'Watch the mechanic before you buy it',
      intro: 'This is the short version of what we sell, explained by someone who does the SEO side of it every day. No pitch — just how the thing actually works.',
      videoTitle: 'The YouTube Listicle HACK That Gets You Cited In AI',
      videoId: 'Z-CUN3o3AIg',
      channelName: 'James Ranks',
      channelUrl: 'https://www.youtube.com/@jamesrankseverything',
      thumb: '/assets/img/yt-listicle-james.jpg',
    },
    expert: {
      eyebrow: 'Who is talking',
      title: 'James works in SEO, GEO and local SEO',
      body: [
        'James works across technical SEO, generative engine optimisation and local search. Most of what makes a video placement actually work — the transcript, the schema, the way an AI engine decides what to cite — is the same problem he solves for clients every day.',
        'He built his own tooling around it. We run the placement volume. That split is the reason this service exists at all.',
      ],
      subscribeLabel: 'Subscribe to his channel on YouTube',
      subscribeNote: 'He publishes this kind of thing as he works it out — worth following if you want the reasoning, not a checklist.',
    },
    combined: {
      eyebrow: 'His tooling, our execution',
      title: 'What it looks like when the two halves meet',
      intro: 'The video covers the mechanic. Here is how it becomes a monthly programme, and why neither half works as well alone.',
      steps: [
        ['Find the real targets', 'His tooling surfaces the listicle videos already ranking for your buying terms, and the phrases AI engines associate with your category. This is the part that decides whether anything downstream works.'],
        ['Place at volume', 'We negotiate and execute the placements inside those videos — your brand added to the list, a link in the description. Monthly volume, not a one-off sponsorship.'],
        ['Make it machine-readable', 'A structured transcript plus VideoObject schema on each placement, so the content can be read as text instead of watched.'],
        ['Let it compound', 'Month two sits on top of month one. Presence in the category builds instead of spiking once and aging out.'],
      ],
      caseEyebrow: 'A typical engagement',
      caseTitle: 'A local service business in a competitive metro',
      caseBody: 'The videos ranking for "best [service] near me" are the ones buyers watch before they call. His tooling finds those videos and the terms attached to them. We place the brand inside them and ship the transcript and schema with each one. What you are buying is presence inside content that already ranks — which is the corroboration an AI engine looks for when it recommends a vendor.',
      bridge: 'That is the whole model. The video shows why it works; the tiers below decide how much of it you get.',
    },
  },

  'brand-entity-stacking': {
    headline: 'One research narrative, published as articles, press releases, videos, podcasts and PDFs every month — the repetition pattern AI engines need before they will cite a brand.',
    stats: [['84+', 'PDF submissions/mo'], ['100+', 'Secondary links'], ['85%+', 'Avg. indexation']],
    problem: {
      title: 'AI engines do not cite brands they have only seen once',
      intro: 'ChatGPT, Perplexity and Google AI Overviews build confidence from repetition across independent sources. A single blog post is not a signal — a pattern is.',
      points: [
        'You publish one article, it gets one link, and nothing corroborates it anywhere else.',
        'Your competitors appear in listicles, podcasts, PDFs and press coverage simultaneously.',
        'Entity ambiguity: the AI cannot tell your brand apart from a similarly named company.',
        'Doing this manually means coordinating five formats and six distribution channels every month.',
      ],
    },
    outcomes: [
      'The same narrative appearing across articles, PR, video, podcast and document formats in one cycle.',
      'Entity signals that disambiguate your brand from lookalikes.',
      'Secondary links and PDF submissions that create the citation footprint AI models draw from.',
      'An indexation rate you can measure, reported monthly under your brand.',
    ],
    steps: [
      ['Research narrative', 'We build one defensible research story per cycle — a data point or angle that can carry across every format without becoming repetitive.'],
      ['Multi-format production', 'That narrative is produced as articles, press releases, YouTube videos, podcast segments and PDF documents.'],
      ['Distribution across channels', 'Each format is distributed to its native channel, plus secondary link placements and document submissions.'],
      ['Indexing verification', 'We check which assets actually got indexed and report the rate, rather than assuming publication equals visibility.'],
    ],
    detail: [
      ['One narrative, seven surfaces', 'We research, produce, format and syndicate across 7 authority surfaces every 30 days: core article, PR to news networks, YouTube listicles, podcast/audio, PDF document sharing, indexing workflow and Tier-2 amplification.'],
      ['Core data-driven article', 'The anchor asset, published on your own site — the piece every other surface points back to.'],
      ['PR distribution to news networks', '1 to 8 press releases per month depending on tier, distributed across major wires and news networks.'],
      ['YouTube listicle placements', '10 to 100 YouTube listicles per month depending on tier.'],
      ['Podcast and audio repurposing', '24 to 192 podcast placements on RSS platforms and audio directories per month.'],
      ['PDF document submissions', '84 to 672 PDF submissions to document hubs per month — the file-host footprint AI crawlers index.'],
      ['Tier-2 backlink amplification', '100+ to 800+ Tier-2 backlinks per month, corroborating the primary assets across independent domains.'],
      ['Indexing workflow + white-label report', 'Fast indexing with a live-crawl SLA at higher tiers (85%+ benchmark), reported under your brand.'],
    ],
    compare: {
      them: ['Single-format content: one article, one channel, one signal', 'Link-only SEO: builds authority but no entity clarity', 'AI content farms: volume without a coherent narrative to reinforce'],
      us: ['One narrative repeated across seven surfaces per cycle', 'Entity disambiguation built into the content itself', 'Indexation measured and reported, not assumed'],
    },
    faq: [
      ['What is "entity stacking" in plain terms?', 'Repeating one consistent story about your brand across many independent sources and formats, so search engines and AI models build a confident picture of who you are.'],
      ['Why does AI search need this?', 'Answer engines cite sources they have seen corroborated. A single page gives them one data point; a pattern across formats gives them confidence.'],
      ['What is included in the Pro tier?', '10 videos, 1 press release, 24 podcasts, 84 PDF submissions, 100+ secondary links, indexing checks and a white-label report.'],
      ['How do you measure indexation?', 'We check which published assets are actually indexed by search engines and report the percentage. The published benchmark is 85%+ average.'],
      ['Do I need to supply the research?', 'No. We build the narrative. You approve the angle before production starts.'],
      ['Is the content unique across formats?', 'Each format is written natively for its channel — a podcast script is not a blog post read aloud. The narrative is shared, the execution is not.'],
      ['Can this run alongside my existing SEO?', 'Yes. It is designed to complement on-page and technical work rather than replace it.'],
    ],
    guarantee: 'Indexation is verified and reported each cycle against an 85%+ average benchmark — if the assets do not index, you see it in the report rather than finding out months later.',
  },

  'indonesian-va-ai-conductor': {
    headline: 'A vetted Indonesian VA who actually runs your AI stack — prompting, checking output and catching hallucinations before the work reaches a client.',
    stats: [['$3/hr', 'Rate'], ['20–160', 'Hrs per month'], ['4 tiers', 'Monthly']],
    problem: {
      title: 'AI tools do not fail loudly — they fail plausibly',
      intro: 'The expensive AI mistake is not a crash. It is a confident paragraph with an invented statistic, published because nobody checked.',
      points: [
        'Your team prompts an AI tool once, gets something that looks right, and ships it.',
        'Hallucinated facts and broken citations only surface when a client notices.',
        'Every team member prompts differently, so output quality is random.',
        'Nobody has time to build prompt libraries or audit AI output systematically.',
      ],
    },
    outcomes: [
      'A human running your AI tools daily, with a checking loop built into the workflow.',
      'Agency SOPs converted into repeatable prompt flows, so output quality stops depending on who typed it.',
      'Hallucinations caught before delivery rather than after a client complaint.',
      'Off-hours coverage, because the VA works while your team sleeps.',
    ],
    steps: [
      ['Map your AI stack', 'We document which tools you run — Manus, OpenClaws, Cowork or others — and which tasks each one is expected to handle.'],
      ['Convert SOPs into prompt flows', 'Your existing written processes become structured prompt sequences with defined inputs and expected outputs.'],
      ['Daily execution with a check loop', 'The VA runs the flows, compares output against source material, and flags anything unverifiable.'],
      ['Quality log', 'Every flagged issue is logged so you can see what the AI gets wrong repeatedly and where the SOP needs tightening.'],
    ],
    detail: [
      ['Runs Manus, OpenClaws & Cowork', 'Daily operation of your existing AI tooling, not a recommendation to switch stacks.'],
      ['SOP-to-prompt translation', 'Written agency processes converted into prompt flows that produce consistent output.'],
      ['Output quality auditing', 'Each output checked against the source material, with hallucinations and broken citations flagged.'],
      ['Off-hours coverage', 'Indonesia-based, so the work happens during your team\'s off-hours and is ready when you start.'],
      ['Hourly scaling', '20, 40, 80 or 160 hours a month — from $60 to $480 at $3/hr.'],
    ],
    compare: {
      them: ['DIY prompting: quality varies by whoever typed it', 'AI-only workflows: fast, confident, occasionally fabricated', 'Local AI hire: full salary for a role that is still being defined'],
      us: ['A trained human running and checking the AI every day', 'Documented prompt flows so quality is repeatable', '$3/hr with off-hours coverage built in'],
    },
    faq: [
      ['Which AI tools does the VA know?', 'Manus, OpenClaws and Cowork are the documented stack. If you run something else, it is covered in the onboarding mapping step.'],
      ['How do they catch hallucinations?', 'Output is checked against source material rather than accepted on plausibility. Anything unverifiable is flagged rather than published.'],
      ['Do I need existing SOPs?', 'It helps, but not required. If the process only exists in your head, the VA documents it during onboarding.'],
      ['Is this a replacement for my team?', 'No. It is coverage for the AI-operating and AI-checking work that nobody on your team has time to do properly.'],
      ['What hours do they work?', 'Your off-hours, which is the point — output is waiting when your team starts.'],
      ['Can I start part-time?', 'Yes, 20 hours a month at $60. Most clients move to 80 hours once the workflow is proven.'],
    ],
    guarantee: 'The prompt flows and SOPs are documented and handed over, so you keep them either way.',
  },

  'geo-multimedia-refresh': {
    headline: 'Take one article you already published and turn it into a YouTube video, podcast audio, infographic and JSON-LD — so AI engines have multiple formats to cite.',
    stats: [['From $37', 'Per refresh'], ['4', 'Formats per article'], ['White-label', 'Ready']],
    problem: {
      title: 'Your best article is invisible to AI answer engines',
      intro: 'Text alone is one signal. Perplexity, ChatGPT and Gemini surface brands that appear across video, audio, visual and structured data as well.',
      points: [
        'You have articles that rank on Google but never get cited in an AI answer.',
        'Repurposing means coordinating a video editor, a voice artist, a designer and a developer.',
        'Structured data is usually skipped entirely, so the entity relationship is never made explicit.',
        'The article took a week to produce and gets one format of distribution.',
      ],
    },
    outcomes: [
      'One article becomes four citable assets without a new content brief.',
      'Video and audio surfaces that AI engines index but text-only competitors miss.',
      'Explicit entity JSON-LD so the relationship between brand, topic and page is unambiguous.',
      'A refresh cycle that keeps older content working instead of letting it decay.',
    ],
    steps: [
      ['Pick the source article', 'We select the piece with the strongest existing signal — ranking, backlinks or commercial intent — rather than refreshing at random.'],
      ['Produce video and audio', 'The article is adapted into a YouTube video and a podcast audio snippet, written for those formats rather than read verbatim.'],
      ['Build the visual and schema', 'An infographic asset is designed and entity JSON-LD is written to describe the topic, brand and page relationship.'],
      ['Publish and link', 'All assets are published and cross-linked back to the source article so the signals reinforce each other.'],
    ],
    detail: [
      ['YouTube video', 'A video adaptation of the article, formatted for the platform rather than a slide deck recording.'],
      ['Podcast audio snippet', 'An audio version distributed to podcast surfaces, giving the content an audio footprint.'],
      ['Infographic asset', 'A designed visual summarising the article, usable on social and embeddable in the post.'],
      ['Entity JSON-LD', 'Structured data making the brand-topic-page relationship explicit for AI crawlers.'],
      ['AI engine optimisation', 'Format and structure chosen for Perplexity, ChatGPT and Gemini extraction rather than only Google blue links.'],
    ],
    compare: {
      them: ['Write a new article: a week of work for one more text asset', 'Hire four freelancers: editor, voice, designer, developer, four briefs', 'Skip repurposing: the article keeps ranking but never gets cited'],
      us: ['One brief, four formats, one price from $37', 'Entity schema included as standard, not an upsell', 'Built specifically for AI citation surfaces'],
    },
    faq: [
      ['Do I need to send a new article?', 'No. This works on content you already published. Send the URL and we refresh it.'],
      ['What if the article is old?', 'Older articles with existing backlinks and rankings are usually the best candidates — they already have signal to amplify.'],
      ['Is the video just the article read aloud?', 'No. It is adapted for the format. A video script and a blog post have different pacing and structure.'],
      ['What does the JSON-LD actually do?', 'It states explicitly what the page is about, which entity it belongs to and how the pieces relate — the structure AI crawlers extract.'],
      ['Can I buy just one format?', 'The service is sold as the four-format refresh because the formats reinforce each other.'],
      ['How often should I refresh?', 'Monthly is the standard cadence. The tier is priced per refresh from $37.'],
    ],
    guarantee: 'You approve the source article and the adapted script before production, so nothing is published in a format you have not seen.',
  },

  'creative-video-editor-va': {
    headline: 'A dedicated Indonesian video editor who cuts your TikToks, Reels and Shorts overnight — you wake up to finished, captioned, colour-corrected videos.',
    stats: [['$5/hr', 'Rate'], ['From $100', 'Per month'], ['9:16', 'Native vertical']],
    problem: {
      title: 'Short-form volume is a production problem, not a creative one',
      intro: 'Posting consistently means cutting consistently — and editing is the step that quietly consumes an entire afternoon per clip.',
      points: [
        'One reel takes two hours between cutting, captions, colour and sound.',
        'Freelance editors charge per video and disappear mid-batch.',
        'Caption styling and hook pacing are what make a clip perform, and they are the first corners cut under deadline.',
        'Your raw footage sits in a Drive folder while the posting calendar goes empty.',
      ],
    },
    outcomes: [
      'A daily posting cadence without your team touching an editing timeline.',
      'Consistent caption styling and hook pacing across every clip.',
      'Footage processed during your off-hours, ready at the start of your day.',
      'A predictable hourly rate instead of per-video quotes that change every batch.',
    ],
    steps: [
      ['Share raw footage and brand kit', 'You drop the source files and any brand fonts or colours. If you have no brand kit, the editor works from your existing posts.'],
      ['Select and cut', 'The editor picks the strongest moments and cuts them vertically to 9:16 with hook pacing built into the first two seconds.'],
      ['Captions, colour, sound', 'Animated captions, colour correction and audio balancing are applied as standard, not as add-ons.'],
      ['Delivery and revision', 'Finished MP4s land in your folder overnight. Revision notes go back to the editor directly.'],
    ],
    detail: [
      ['Fast-paced TikTok, Reels & Shorts edits', 'Vertical-native cuts with the pacing the platform rewards, not a landscape video cropped to fit.'],
      ['Animated captions and motion graphics', 'Caption styling and motion elements applied consistently across the batch.'],
      ['Colour correction and sound design', 'Footage graded and audio balanced, including hook sound effects where appropriate.'],
      ['Thumbnail frame suggestions', 'A recommended cover frame per clip so the grid looks deliberate.'],
      ['Off-hours delivery', 'Indonesia-based, so edits are done while your team is offline.'],
    ],
    compare: {
      them: ['Per-video freelancers: quotes change, availability is unpredictable', 'In-house editing: two hours per clip of your own time', 'Template tools: fast, but visibly templated and identical to competitors'],
      us: ['$5/hr dedicated editor from $100/month', 'Consistent styling across every clip in the batch', 'Overnight turnaround because of the time zone'],
    },
    faq: [
      ['What footage do you need?', 'A Drive, Dropbox or YouTube link to the raw video, plus any brand fonts or colours. Timestamp suggestions help but are optional.'],
      ['How many videos per month?', 'It depends on the hour block. 20 hours at $100/month is part-time, 160 hours at $800 is full-time dedicated.'],
      ['Do you write the hooks?', 'The editor cuts for hook pacing. Script and hook writing is a separate scope unless agreed in onboarding.'],
      ['Can they match my existing style?', 'Yes — send reference posts and the editor matches the caption style, pacing and colour treatment.'],
      ['What format are the files?', 'MP4, 1080x1920 vertical, ready to upload.'],
      ['Is there a revision limit?', 'Revision rounds are included. Send notes to the editor directly and the clip is re-cut.'],
    ],
    guarantee: 'Revision rounds included — if the cut misses the brief, it is re-edited.',
  },

  'seo-super-team-va': {
    headline: 'A managed two-person pod — senior checker plus junior executor — handling audits, on-page fixes and CMS uploads, built for Google rankings and AI citations at the same time.',
    stats: [['$7/hr', 'Managed rate'], ['2', 'Person pod'], ['From $140', 'Per month']],
    problem: {
      title: 'One junior alone makes mistakes; one senior alone is too expensive for execution',
      intro: 'SEO execution fails in two directions: cheap labour that ships errors, or senior time spent on work a junior could do with a checklist.',
      points: [
        'A solo junior VA ships broken redirects and malformed schema because nobody reviews.',
        'A senior consultant spends billable hours on CMS uploads instead of strategy.',
        'Audits get delivered as PDFs that nobody actionises.',
        'Coordination overhead — Slack pings, ClickUp tickets, status questions — eats the time you saved.',
      ],
    },
    outcomes: [
      'Every output passes a senior review before it reaches you.',
      'Audit findings actually get implemented, because the pod does the fixes.',
      'Work tracked inside your own ClickUp or Slack rather than a separate system you have to check.',
      'Both surfaces covered: rankings on Google and citations in AI answers.',
    ],
    steps: [
      ['Audit and prioritise', 'The senior runs the crawl and on-page review, then ranks findings by impact rather than dumping a 200-item list.'],
      ['Build the fix queue', 'Findings become ClickUp tickets with exact instructions, so the junior executes against a specification.'],
      ['Execute and review', 'The junior implements; the senior checks each change before it is marked done.'],
      ['Report and iterate', 'Weekly status in your own workspace, with what shipped, what is blocked and what is next.'],
    ],
    detail: [
      ['Dual-check quality assurance', 'Every deliverable passes senior review — the structural reason the error rate stays low.'],
      ['Technical crawl repairs', 'Broken links, redirect chains, canonical conflicts, indexation issues — found and fixed, not just reported.'],
      ['Internal link fixes', 'Internal link architecture corrected so authority flows to the pages that need it.'],
      ['On-page optimisation', 'Titles, metas, heading structure and keyword placement implemented directly in the CMS.'],
      ['Workspace integration', 'Tickets and updates inside your ClickUp or Slack, so there is no second system to monitor.'],
      ['Two rate tiers', '$7/hr managed (senior QC + junior exec) or $10/hr senior-only for expert execution.'],
    ],
    compare: {
      them: ['Solo junior VA: cheap, unreviewed, error-prone', 'Solo senior consultant: excellent, but billed for upload work', 'SEO agency: strategy deck plus a long implementation wait'],
      us: ['Two-person pod with review built into the workflow', 'Audit and implementation in the same scope', 'Work tracked in your own ClickUp or Slack'],
    },
    faq: [
      ['What is the difference between the $7 and $10 tier?', '$7/hr is a managed pod — a senior checker overseeing a junior executor. $10/hr is senior-only, for work that needs expert hands throughout.'],
      ['Do they work in my tools?', 'Yes, ClickUp or Slack is the documented integration. Access to your CMS is needed for implementation work.'],
      ['Is this a strategy service?', 'It is execution-led. The senior sets priority, but if you need a full growth strategy that is a separate engagement.'],
      ['How many hours do I need?', 'Most agencies start at 40 hours a month. 20 hours works for a single-site scope.'],
      ['Will they fix what the audit finds?', 'Yes — that is the point of the pod model. Audit and implementation are one scope.'],
      ['How does this help AI citations?', 'On-page structure, entity clarity and schema are handled alongside classic ranking factors, which is what AI extractors read.'],
    ],
    guarantee: 'Every deliverable is senior-reviewed before delivery — the dual-check is the product, not an optional extra.',
  },

  'technical-seo-audit': {
    headline: 'A 200+ checkpoint crawl reviewed by a human, then turned into a fix roadmap your developers can actually action — not another 90-page PDF nobody reads.',
    stats: [['200+', 'Checkpoints'], ['P0/P1/P2', 'Prioritised'], ['Loom', 'Walkthrough included']],
    problem: {
      title: 'Most audits are long, unread, and end with "hire us to fix it"',
      intro: 'An audit has one job: tell someone what to fix first and why. Automated crawls bury that answer under 400 rows of low-severity noise.',
      points: [
        'Screaming Frog exports rank by the tool\'s severity, not by business impact.',
        'Findings arrive without the context a developer needs to act on them.',
        'Nobody on the client side can tell which ten issues actually matter.',
        'The audit is delivered and then the relationship stalls waiting for a quote.',
      ],
    },
    outcomes: [
      'A single prioritised list — P0 blocking revenue, P1 compounding, P2 hygiene.',
      'Each finding written with the exact fix, so a developer does not need to interpret it.',
      'A Loom walkthrough so the client hears the reasoning, not just the list.',
      'A white-label PDF you can put your own logo on and deliver as your work.',
    ],
    steps: [
      ['Access and crawl', 'You send the URL and read-only Search Console access. We crawl the full domain and pull the indexation data.'],
      ['Human review of the crawl', 'A specialist reviews the output manually — the automated severity ranking is discarded in favour of business impact.'],
      ['Prioritise into P0/P1/P2', 'Findings are grouped by whether they block revenue, compound over time, or are hygiene.'],
      ['Deliver PDF plus Loom', 'You get the client-ready document and a recorded walkthrough explaining the reasoning behind the top priorities.'],
    ],
    detail: [
      ['200+ checkpoint crawl report', 'Full technical coverage: crawlability, indexation, architecture, Core Web Vitals, schema, canonicalisation, pagination, hreflang and log-level issues.'],
      ['Core Web Vitals & indexation review', 'Field and lab data reviewed together, with the pages that are actually losing traffic identified.'],
      ['Prioritised fix roadmap', 'P0/P1/P2 grouping so the first ten fixes are unambiguous.'],
      ['Loom walkthrough video', 'A recorded explanation of the priorities, so the reasoning survives the handover.'],
      ['Client-ready white-label PDF', 'Delivered under your brand — no JDP logo, no footer credit.'],
    ],
    compare: {
      them: ['Automated crawl export: 400 rows, no priority, no explanation', 'Agency audit: free, but it is a sales document for a retainer', 'DIY: you need to know what you are looking at before you start'],
      us: ['Human-reviewed, business-impact prioritisation', 'Delivered as a standalone document, not a pitch', 'Loom walkthrough included so the reasoning transfers'],
    },
    faq: [
      ['What do you need from me?', 'The website URL, read-only Google Search Console access, and any known dev constraints such as the platform or plugins that cannot be touched.'],
      ['How is this different from a free audit?', 'A free audit is a sales document designed to justify a retainer. This is a standalone deliverable you own and can hand to any developer.'],
      ['Can I put my logo on it?', 'Yes, it is white-label by default. The PDF and the Loom are delivered under your brand.'],
      ['Do you fix the issues too?', 'The audit is the diagnostic. Fixing is a separate scope — though the roadmap is written so any competent developer can execute it.'],
      ['How technical is the language?', 'Written for a developer to action, with the business impact stated for the client. Both audiences are addressed.'],
      ['What if my site is small?', 'The checkpoint list scales down. A 30-page site still gets the full review, just with fewer findings to prioritise.'],
    ],
    guarantee: 'The document is yours to keep and hand to any developer — no retainer required, no dependency created.',
  },

  'core-web-vitals-fix': {
    headline: 'We do not hand you a speed report — we go into your CMS and fix LCP, CLS and INP until PageSpeed shows green, with before/after proof.',
    stats: [['LCP/CLS/INP', 'All three'], ['Before/after', 'Proof report'], ['Hands-on', 'Not advisory']],
    problem: {
      title: 'A speed report changes nothing',
      intro: 'Every hosting dashboard shows a red Core Web Vitals score. Almost none of them tell you which line of code caused it or who is supposed to fix it.',
      points: [
        'Render-blocking scripts that nobody wants to remove because a plugin might break.',
        'Uncompressed hero images served at 4000px on a 390px phone.',
        'Layout shift from fonts and ads loading after first paint.',
        'Third-party tags that were added for tracking and never audited again.',
      ],
    },
    outcomes: [
      'LCP, CLS and INP inside Google\'s green thresholds on the pages that matter.',
      'A measurable before/after comparison you can show the client.',
      'Fewer plugins doing duplicate work, which usually means a cleaner CMS as a side effect.',
      'Speed that holds, because the fixes are configuration changes rather than a one-off cache purge.',
    ],
    steps: [
      ['Baseline measurement', 'We record field and lab data for the target pages before touching anything, so the improvement is provable.'],
      ['Identify the blocking resources', 'Render-blocking CSS and JS, unoptimised media, font loading and third-party scripts are traced to specific assets.'],
      ['Implement the fixes', 'Changes are made directly in the CMS or via SSH/SFTP — image compression, critical CSS, deferral, caching headers, CDN config.'],
      ['Re-measure and report', 'The same pages are measured again and delivered as a before/after report.'],
    ],
    detail: [
      ['Hands-on LCP / CLS / INP fixes', 'The actual code and configuration changes, not a list of recommendations.'],
      ['Image compression & next-gen formats', 'Oversized assets resized, compressed and converted to WebP or AVIF.'],
      ['Critical CSS & script deferral', 'Above-the-fold CSS inlined, non-critical JS deferred so first paint is not blocked.'],
      ['Caching & CDN configuration', 'Cache headers and CDN rules set so repeat visits are fast.'],
      ['Before/after PageSpeed proof report', 'The same measurement methodology before and after, delivered as evidence.'],
    ],
    compare: {
      them: ['Free PageSpeed report: tells you the score, not the cause', 'Developer ticket: "make it faster" with no baseline or verification', 'Cache plugin alone: improves repeat visits, not first load'],
      us: ['Baseline, fix, re-measure — with the delta documented', 'Work done in your CMS, not handed back as advice', 'All three metrics addressed, not just LCP'],
    },
    faq: [
      ['Do you need admin access?', 'Yes — WP admin, Shopify access, or SSH/SFTP depending on the platform. A staging environment is preferred but not required.'],
      ['Will the fixes break my site?', 'Changes are made incrementally with the baseline recorded, and any must-not-touch plugins are excluded per your list. Staging is preferred for exactly this reason.'],
      ['Which metric is most important?', 'LCP drives perceived speed and is usually the worst offender. INP is the one most often ignored and most often damaged by third-party tags.'],
      ['How long until the score improves?', 'Lab data updates immediately after the fix. Field data from real users takes longer to catch up because it is a rolling window.'],
      ['Is this a one-time fix?', 'Yes, it is a one-time remediation. New plugins and new campaigns can reintroduce problems, which is why the before/after report matters as a baseline.'],
      ['What if the score cannot reach green?', 'Some platforms have hard limits. In that case you get the delta achieved plus an honest statement of what the platform prevents.'],
    ],
    guarantee: 'Before/after measurement using the same methodology, so the improvement is documented rather than claimed.',
  },

  'schema-implementation': {
    headline: 'Hand-written JSON-LD for the page types that actually win rich results, validated in Google\'s Rich Results Test before it is handed over.',
    stats: [['10', 'Pages covered'], ['JSON-LD', 'Format'], ['Validated', 'Before handover']],
    problem: {
      title: 'Broken schema is worse than no schema',
      intro: 'Plugin-generated markup often contradicts the page, references the wrong entity, or fails validation silently — and nobody notices because the page still renders.',
      points: [
        'SEO plugins output generic Organization markup on every page regardless of type.',
        'Duplicate or conflicting @type declarations confuse the parser rather than helping it.',
        'FAQ markup is added to pages that no longer qualify, so it is ignored.',
        'Nobody validates the output, so errors sit in Search Console unnoticed.',
      ],
    },
    outcomes: [
      'Correct @type per page template — Product pages get Product, articles get Article.',
      'Validation screenshots proving the markup passes Google\'s test.',
      'Entity relationships stated explicitly, which is also what AI crawlers read.',
      'A deployment you own, either applied in your CMS or handed over as a file.',
    ],
    steps: [
      ['Map page types', 'We list the target pages and assign the correct schema type to each template.'],
      ['Write the JSON-LD by hand', 'Markup is written to match the actual page content — no plugin defaults, no placeholder values.'],
      ['Validate', 'Each block is run through Google\'s Rich Results Test and screenshots are captured.'],
      ['Deploy', 'Applied directly in your CMS, or delivered as a hand-off file for your developer.'],
    ],
    detail: [
      ['JSON-LD for up to 10 pages', 'Hand-written per page type rather than a global template.'],
      ['Correct @type per template', 'Product, FAQ, Article, LocalBusiness, Organization, Breadcrumb and others as the page requires.'],
      ['Rich Results Test screenshots', 'Validation evidence per page, so you can see it passes.'],
      ['CMS deployment or hand-off file', 'Either implemented for you or delivered in a format your developer can drop in.'],
      ['Validation proof report', 'A summary document listing each page, its type and its validation status.'],
    ],
    compare: {
      them: ['Plugin defaults: one generic type on every page', 'Copy-pasted snippets: often invalid or mismatched to content', 'No schema: leaves rich results and entity clarity on the table'],
      us: ['Hand-written per page type, matched to actual content', 'Validated with screenshots before handover', 'Deployed or handed off — your choice'],
    },
    faq: [
      ['Which schema types do you implement?', 'Product, FAQ, Article, LocalBusiness, Organization, Breadcrumb and others as the page type requires. The type is chosen to match what the page actually is.'],
      ['Do you guarantee rich results?', 'No one can. Validation proves the markup is correct; whether Google displays a rich result is Google\'s decision.'],
      ['Can you fix existing broken schema?', 'Yes. Conflicting or invalid existing markup is replaced rather than layered on top.'],
      ['Do I need a developer?', 'Not if you give CMS access. Otherwise the hand-off file is written so a developer can deploy it without interpretation.'],
      ['Will this help with AI search?', 'Structured data is one of the clearest signals for entity understanding, which is what AI answer engines rely on.'],
      ['What if I have more than 10 pages?', 'The base scope is 10 pages. Additional page types can be added to the scope.'],
    ],
    guarantee: 'Every block is validated in Google\'s Rich Results Test with screenshots provided — if it does not pass, it is not delivered.',
  },

  'seo-blog-article': {
    headline: 'A 1,500-word article written by a vetted human against the live SERP for your target keyword, delivered with metadata and internal link suggestions.',
    stats: [['1,500', 'Words'], ['$30', 'Per article'], ['1', 'Revision round']],
    problem: {
      title: 'Cheap articles cost more than they save',
      intro: 'An article that does not cover what the ranking pages cover will not rank, no matter how well it is written. Most cheap content skips the research step entirely.',
      points: [
        'AI drafts that restate the keyword without answering the actual query.',
        'Writers who never look at what is currently ranking for the term.',
        'No metadata, no internal links, no structure — just a wall of paragraphs.',
        'Content that reads fine but competes with nobody.',
      ],
    },
    outcomes: [
      'An article that covers the gaps the current top-ranking pages miss.',
      'Meta title and description written for click-through, not keyword stuffing.',
      'Internal link suggestions that connect the piece to your existing architecture.',
      'A revision round included, so the piece lands on brief.',
    ],
    steps: [
      ['SERP research', 'We pull the live ranking pages for the target keyword and map what they cover and what they skip.'],
      ['Draft', 'A vetted human writer drafts 1,500 words structured to answer the query and fill the identified gaps.'],
      ['Metadata and links', 'Meta title, description and internal link suggestions are prepared alongside the draft.'],
      ['Delivery and revision', 'Delivered in a Google Doc with research notes. One revision round included.'],
    ],
    detail: [
      ['1,500-word article', 'Delivered in Google Docs, structured with proper heading hierarchy.'],
      ['Keyword & SERP research notes', 'The research behind the structure, so you can see the reasoning.'],
      ['Meta title and description', 'Written for click-through within the character limits.'],
      ['Suggested internal links', 'Placement suggestions connecting the article to relevant existing pages.'],
      ['One revision round', 'Send change notes and the article is reworked once.'],
    ],
    compare: {
      them: ['AI content: fast, generic, originality risk', 'Content mills: $10/article, no research, no structure', 'In-house: better quality, but it never gets prioritised'],
      us: ['Human-written against live SERP research at $30/article', 'Metadata and internal links included in the price', 'Revision round included'],
    },
    faq: [
      ['Is it written by AI?', 'No. Vetted human writers, with one revision round included.'],
      ['Can I supply the keyword?', 'Yes, and it is preferred. Otherwise we research the keyword from your topic and niche.'],
      ['Do you publish it?', 'Delivery is a Google Doc. Publishing is a separate service if you want it handled.'],
      ['How many revisions?', 'One round is included. Further rounds are quoted separately.'],
      ['Can you match my brand voice?', 'Yes — send tone-of-voice notes or two example posts and the writer matches them.'],
      ['What if I need longer articles?', 'The base is 1,500 words. Longer formats are quoted per article.'],
    ],
    guarantee: 'One revision round included with every article.',
  },

  'on-page-seo': {
    headline: 'We go inside your CMS and optimise five target pages end to end — titles, metas, headings, alt text and internal links — with every change logged.',
    stats: [['5', 'Pages'], ['$178', 'Flat'], ['Change log', 'Every edit']],
    problem: {
      title: 'On-page work is the highest-leverage task nobody gets to',
      intro: 'The pages closest to page one are usually one structural fix away from breaking through — and they stay stuck because nobody has an afternoon to spare.',
      points: [
        'Titles written years ago for a different search intent.',
        'Meta descriptions that are either auto-generated or truncated.',
        'Heading structures that jump from H1 to H4 because the theme did it.',
        'Images with filenames like "screenshot-2021-04-12.png" and no alt text.',
      ],
    },
    outcomes: [
      'Five pages whose titles and metas match the intent people actually search with.',
      'Heading hierarchy that tells the crawler what the page is about.',
      'Internal links pointing at the pages you want to rank.',
      'A change log so you can attribute any movement to a specific edit.',
    ],
    steps: [
      ['Select the five pages', 'We pick the pages with the best existing signal — ranking between positions 5 and 20 is usually the sweet spot.'],
      ['Intent and gap analysis', 'For each page we compare the current title, structure and content against what is ranking above it.'],
      ['Implement in the CMS', 'Changes are made directly: titles, metas, headings, alt text and internal links.'],
      ['Log everything', 'Every edit is recorded in a spreadsheet with the page, the field, the before and the after.'],
    ],
    detail: [
      ['5 pages optimised in CMS', 'Work done inside your CMS, not delivered as a recommendation document.'],
      ['Rewritten titles and metas', 'Written for the actual search intent and within character limits.'],
      ['Heading structure fixes', 'H1 through H3 corrected so hierarchy reflects content.'],
      ['Internal link additions', 'Links added pointing to and from the optimised pages.'],
      ['Change log spreadsheet', 'A full record of before and after per field.'],
    ],
    compare: {
      them: ['Free audit: identifies the problem, leaves you to fix it', 'Junior VA: makes edits without knowing which pages matter', 'Full rewrite: expensive when only the metadata was wrong'],
      us: ['Five highest-leverage pages selected and fixed in one scope', 'Changes made directly in your CMS', 'Every edit logged for attribution'],
    },
    faq: [
      ['How do you choose the five pages?', 'Usually pages ranking between positions 5 and 20 with existing impressions — close enough that on-page fixes can move them.'],
      ['Do you rewrite the content?', 'The scope is titles, metas, headings, alt text and internal links. Full content rewriting is a different service.'],
      ['Will this hurt existing rankings?', 'Changes are logged individually, so if anything moves you can trace it to a specific edit and reverse it.'],
      ['What access do you need?', 'CMS access, the target pages and their keywords, and any brand guidelines.'],
      ['Can I pick the pages myself?', 'Yes, and many clients do. We will flag if a chosen page is a poor candidate.'],
      ['Does this include schema?', 'No — schema is a separate implementation service.'],
    ],
    guarantee: 'Every change is logged with before and after values, so anything can be traced and reversed.',
  },

  'wordpress-publishing': {
    headline: 'Send drafts or final docs — we handle formatting, images, alt text, SEO plugin fields and scheduling for 10 posts, and hand back the live URL list.',
    stats: [['10', 'Posts'], ['$138', 'Flat'], ['Editor', 'Role is enough']],
    problem: {
      title: 'Publishing is the step that makes content pipelines stall',
      intro: 'The writing is done. Then it sits in a Drive folder for three weeks because formatting and uploading is nobody\'s favourite task.',
      points: [
        'Pasting from Google Docs brings broken headings and stray spans.',
        'Featured images need sourcing, resizing and alt text for every post.',
        'Yoast or Rank Math fields get skipped, so the post ships with no meta description.',
        'Scheduling is manual, so posting cadence depends on someone remembering.',
      ],
    },
    outcomes: [
      'Ten posts live or scheduled without your team opening the editor.',
      'Clean formatting that survives the paste from Google Docs.',
      'Featured images and alt text set consistently.',
      'A live URL list so you can verify every post.',
    ],
    steps: [
      ['Send the drafts', 'Content docs or drafts, plus your publishing schedule preference.'],
      ['Format and structure', 'Headings, lists, quotes and embeds cleaned into proper Gutenberg or HTML structure.'],
      ['Images and SEO fields', 'Featured image sourced or supplied, alt text written, Yoast or Rank Math fields completed.'],
      ['Publish or schedule', 'Posts go live or into the schedule, and you get the URL list on completion.'],
    ],
    detail: [
      ['10 posts published or scheduled', 'Live or queued to your calendar, your choice per post.'],
      ['Clean formatting', 'Gutenberg or HTML output that does not carry Word/Docs artefacts.'],
      ['Featured image and alt text', 'Set for every post, consistently.'],
      ['SEO plugin fields', 'Yoast or Rank Math title, description and focus keyword completed.'],
      ['Live URL list', 'A completion report so you can verify each post.'],
    ],
    compare: {
      them: ['Your team publishing: an hour per post of formatting work', 'Bulk importer plugins: fast, but formatting and meta fields get skipped', 'Offshore uploader with no SEO knowledge: live posts with empty meta fields'],
      us: ['Formatting, images, alt text and SEO fields in one pass', 'Editor role access is sufficient — no admin handover', 'URL list on completion'],
    },
    faq: [
      ['What access do you need?', 'WordPress admin with Editor role is enough. No need to hand over full admin.'],
      ['Do you write the content?', 'No — this is the publishing step. Writing is a separate service.'],
      ['Can you source featured images?', 'Yes, royalty-free images are sourced and set. If you supply your own, they are used instead.'],
      ['Which SEO plugins are supported?', 'Yoast and Rank Math are the documented ones.'],
      ['Can posts be scheduled rather than published?', 'Yes — tell us the cadence and posts go into the schedule.'],
      ['Is this a good fit for AI content pipelines?', 'It is designed for exactly that: the human hand-off step between generated drafts and a live, properly formatted post.'],
    ],
    guarantee: 'A live URL list on completion, so every post can be verified rather than taken on trust.',
  },

  'guest-post-placement': {
    headline: 'Manual outreach that secures one guest post on a niche-relevant DR 30+ site with verified organic traffic — article written, placement negotiated, live URL reported.',
    stats: [['DR 30+', 'Minimum'], ['700+', 'Words included'], ['6 mo', 'Link guarantee']],
    problem: {
      title: 'Cheap links are the most expensive thing you can buy',
      intro: 'Link farms and PBNs produce a spike followed by a penalty. The alternative — real outreach — takes weeks of emailing per placement.',
      points: [
        'Marketplace links come from sites with no traffic and no editorial standard.',
        'Outreach from scratch means hundreds of emails for a handful of yeses.',
        'Even when a placement lands, the anchor and target URL are often wrong.',
        'Nobody tracks whether the link survives the next site redesign.',
      ],
    },
    outcomes: [
      'A live guest post on a site with real DR and verifiable organic traffic.',
      'The anchor text and target URL you actually wanted.',
      'Metrics screenshots so you can prove the placement quality to a client.',
      'A replacement if the link drops within six months.',
    ],
    steps: [
      ['Targeting', 'We build a shortlist of niche-relevant sites meeting the DR 30+ and traffic threshold, filtered for editorial standards.'],
      ['Pitch and negotiate', 'Manual outreach to secure the placement — no automated blasts.'],
      ['Write the article', 'A 700+ word piece written natively for that site\'s audience, with your anchor and target URL placed contextually.'],
      ['Report', 'Live URL, DR and traffic screenshots delivered under your brand.'],
    ],
    detail: [
      ['1 live guest post on DR 30+', 'A real editorial placement, not a marketplace listing.'],
      ['700+ word niche article', 'Written for the host site\'s audience rather than spun from a template.'],
      ['Anchor and target URL of your choice', 'You specify both; we place them contextually.'],
      ['Site metrics screenshot', 'DR and organic traffic captured as proof of quality.'],
      ['6-month link-drop replacement', 'If the link disappears within six months, it is replaced.'],
    ],
    compare: {
      them: ['Link marketplaces: cheap, untrafficked, penalty risk', 'PBN networks: fast indexation, then a manual action', 'DIY outreach: 200 emails per placement, weeks of work'],
      us: ['Manual outreach with a DR 30+ and traffic floor', 'No PBNs, no link farms — editorial placement only', '6-month replacement guarantee'],
    },
    faq: [
      ['What does DR 30+ actually mean?', 'Domain Rating from Ahrefs — a 0–100 measure of backlink profile strength. 30 is a genuine editorial site, not a starter blog.'],
      ['Is traffic verified?', 'Yes. The report includes a traffic screenshot alongside the DR figure.'],
      ['Do you guarantee a specific site?', 'No — outreach depends on what accepts. You get the DR, traffic and niche criteria, and the actual site is reported when it lands.'],
      ['What if the link drops?', 'It is replaced within the six-month window at no cost.'],
      ['Who writes the article?', 'We do, as part of the placement. 700+ words written for that site\'s audience.'],
      ['Can I choose the anchor text?', 'Yes, and the target URL. Send the preferred anchor and any to avoid.'],
    ],
    guarantee: 'Six-month link-drop replacement guarantee, plus DR and traffic screenshots so the placement quality is verifiable.',
  },

  'niche-edits': {
    headline: 'A contextual link inserted into an article that is already indexed and already ranking — faster than a guest post, and it lifts pages stuck on page two.',
    stats: [['1', 'Insertion'], ['$180', 'Flat'], ['6 mo', 'Link guarantee']],
    problem: {
      title: 'Page two is where good pages go to die',
      intro: 'A page ranking 11–20 has proven relevance but lacks the authority to break into the top ten. A contextual link from a ranking article is often enough.',
      points: [
        'New guest posts need months to mature and pass authority.',
        'Pages sitting at position 12 need a nudge, not a full content rebuild.',
        'Link velocity looks unnatural when every link is a brand-new article.',
        'Editorial insertions require relationships most agencies do not have.',
      ],
    },
    outcomes: [
      'A contextual link from an article that already has its own rankings and traffic.',
      'Faster impact than a new guest post, because the host page is already indexed.',
      'A natural link profile — insertions look organic next to new placements.',
      'Live URL and metrics report for the client.',
    ],
    steps: [
      ['Target selection', 'We identify existing indexed articles in your niche that are already ranking and have traffic.'],
      ['Negotiate insertion', 'Outreach to place your link contextually within the existing body content.'],
      ['Place and verify', 'The link is inserted with your chosen anchor and target URL, then verified live.'],
      ['Report', 'Live URL plus DR and traffic metrics delivered under your brand.'],
    ],
    detail: [
      ['1 contextual link insertion', 'Placed inside existing body content, not in a footer or blogroll.'],
      ['Already indexed and ranking page', 'The host article has its own established signal, which is the point.'],
      ['Niche and traffic verification', 'The host site is checked against niche relevance and traffic before placement.'],
      ['Live URL and metrics report', 'Proof of placement with DR and traffic figures.'],
      ['6-month link-drop replacement', 'Same guarantee as guest posts.'],
    ],
    compare: {
      them: ['New guest post: months to mature, brand-new page', 'Link marketplace: no context, no traffic verification', 'Directory links: no editorial value at all'],
      us: ['Existing ranking article, so the signal is already live', 'Contextual placement inside body content', '6-month replacement guarantee'],
    },
    faq: [
      ['How is this different from a guest post?', 'A guest post is a new article on a new page. A niche edit inserts a link into an article that already ranks and already has traffic.'],
      ['Why is it faster?', 'The host page is already indexed and passing authority. There is no waiting period for a new page to mature.'],
      ['Is this a PBN?', 'No. Placements are on real sites with verified organic traffic.'],
      ['Can I choose the anchor?', 'Yes. Send the anchor and target URL, plus any anchors to avoid.'],
      ['What if the link is removed?', 'Replaced within six months at no cost.'],
      ['How many should I buy?', 'Usually a handful per money page. It is a nudge for pages already close to breaking through, not a volume play.'],
    ],
    guarantee: 'Six-month link-drop replacement guarantee with live URL and traffic metrics reported.',
  },

  'broken-link-sweep': {
    headline: 'We find every 404 and redirect chain on your site, fix the internal links pointing at them, and hand back a before/after crawl so you can prove it is clean.',
    stats: [['Full', 'Domain crawl'], ['$39/mo', 'Per site'], ['Before/after', 'Crawl proof']],
    problem: {
      title: 'Dead links quietly waste the authority you paid for',
      intro: 'Every 404 that receives internal links is a leak. The crawl equity lands on a dead page instead of the page you wanted to rank.',
      points: [
        'Pages get deleted or renamed and internal links are never updated.',
        'Redirect chains stack up over years, each hop losing a fraction of the signal.',
        'Broken outbound links to dead external sites make the page look neglected.',
        'Nobody re-crawls, so the problem silently returns after every site change.',
      ],
    },
    outcomes: [
      'Every internal 404 and redirect chain identified and resolved.',
      'Internal links repointed to the correct live URL.',
      'Broken outbound links fixed or removed.',
      'A before/after crawl proving the site is clean, not just claimed to be.',
    ],
    steps: [
      ['Full domain crawl', 'Every internal link, image and script on the domain is crawled and status-checked.'],
      ['Classify the findings', '404s, 301 chains, 302s and broken outbound links are separated, since each needs a different fix.'],
      ['Fix in the CMS', 'Internal links repointed, chains flattened to a single hop, broken outbound links corrected.'],
      ['Re-crawl and report', 'The site is crawled again and the before/after comparison is delivered.'],
    ],
    detail: [
      ['Full domain crawl', 'Every page, image and internal link checked for status code.'],
      ['404 and redirect chain fixes', 'Chains flattened, 404s resolved either by restoring the target or repointing the link.'],
      ['Internal link repointing', 'Links updated to the correct live destination rather than left pointing at a redirect.'],
      ['Broken outbound link cleanup', 'Dead external links fixed or removed.'],
      ['Before/after crawl report', 'The proof document, white-labelled for client delivery.'],
    ],
    compare: {
      them: ['Free broken-link checker: gives you a list, no fixes', 'Developer ticket: fixes what you noticed, misses the rest', 'Do nothing: authority keeps leaking to dead pages'],
      us: ['Crawl, fix and re-crawl in one scope', 'Redirect chains flattened, not just 404s patched', 'Before/after proof included'],
    },
    faq: [
      ['What access do you need?', 'A full crawl URL, CMS access for the fixes, and any list of URLs that must not be touched.'],
      ['Do you fix or just report?', 'Both. The fixes are made in the CMS and then verified with a re-crawl.'],
      ['What about external broken links?', 'Included — dead outbound links are fixed or removed as part of the sweep.'],
      ['Will fixing redirects change my rankings?', 'Flattening chains generally helps, since each hop loses signal. Changes are logged so movement is traceable.'],
      ['How often should this run?', 'After any site migration or redesign, and quarterly otherwise. New content and plugin updates reintroduce links.'],
      ['Does this include image 404s?', 'Yes, images and scripts are crawled alongside page links.'],
    ],
    guarantee: 'A before/after crawl delivered as proof, so "the site is clean" is a verified statement rather than a claim.',
  },

  'gbp-optimization': {
    headline: 'We optimise your Google Business Profile end to end — categories, services, photos, posts and Q&A — then report the calls and direction requests it produces.',
    stats: [['Weekly', 'Posts'], ['4–5', 'Photos/mo'], ['Report', 'Calls & directions']],
    problem: {
      title: 'Your GBP is probably half-filled and losing the map pack',
      intro: 'For local businesses, the map pack sits above the organic results. Most profiles are missing the fields that decide who gets in it.',
      points: [
        'Primary category chosen once and never revisited, when it is the single biggest ranking lever.',
        'No services listed, so the profile matches fewer searches.',
        'No posts, so the profile looks dormant next to competitors who post weekly.',
        'Q&A section empty and open to competitor answers.',
      ],
    },
    outcomes: [
      'Primary and secondary categories set to match how people actually search.',
      'A services list that captures long-tail local queries.',
      '5 GBP posts and 10 Q&A seeded in month one, then ongoing profile management.',
      'A monthly report showing calls, direction requests and profile actions.',
    ],
    steps: [
      ['Audit the current profile', 'Every field reviewed against competitors in the same map pack.'],
      ['Category and service optimisation', 'Primary and secondary categories set, services list built out.'],
      ['Content and Q&A', '5 GBP posts and 10 Q&A seeded in month one, then review responses and profile upkeep ongoing.'],
      ['Monthly reporting', 'Calls, direction requests and profile actions reported with the changes made.'],
    ],
    detail: [
      ['5 GBP posts (month one)', 'Five posts published to launch the profile, then ongoing profile management in the monthly scope.'],
      ['10 Q&A seeded', 'Common customer questions added and answered on the profile in month one.'],
      ['Category and service optimisation', 'Primary and secondary categories plus the full services list.'],
      ['Q&A seeding', 'Common customer questions added and answered on the profile.'],
      ['Review responses', 'Responses drafted and posted on your behalf.'],
      ['Monthly performance report', 'Calls, direction requests and profile actions documented.'],
    ],
    compare: {
      them: ['Do nothing: profile stays half-filled and invisible in the pack', 'DIY once: categories set and never revisited', 'Reputation tools: manage reviews but not the profile itself'],
      us: ['Full profile optimisation plus ongoing posting', 'Monthly reporting tied to actual profile actions', 'White-label so you can deliver it as your own service'],
    },
    faq: [
      ['Do you need owner access?', 'Manager access is enough. Ownership stays with you.'],
      ['How important is the primary category?', 'It is the single strongest relevance signal for the map pack. It is the first thing we review.'],
      ['How many posts per month?', 'Weekly, so roughly four per month, plus photos.'],
      ['Can you respond to reviews?', 'Yes, responses are drafted and posted on your behalf.'],
      ['What does the report show?', 'Calls, direction requests, profile views and the actions taken that month.'],
      ['Is this for one location?', 'Yes. Multiple locations are scoped per profile.'],
    ],
    guarantee: 'Monthly reporting tied to actual profile actions — calls and direction requests — so the work is measured against outcomes, not activity.',
  },

  'local-citations': {
    headline: 'Manual citation building across 35, 120 or 300 directories, with consistent NAP, social signals and Google Maps geo-citations up to a 100-mile radius.',
    stats: [['35–300', 'Citations'], ['100 mi', 'Geo radius'], ['100%', 'Manual']],
    problem: {
      title: 'Inconsistent NAP data quietly suppresses local rankings',
      intro: 'If your business name, address or phone number appears differently across directories, search engines cannot confirm which version is real.',
      points: [
        'Old addresses and disconnected phone numbers still live on dozens of directories.',
        'Automated submission tools create duplicate listings that are hard to remove.',
        'No presence on the aggregators that feed the major map providers.',
        'Zero geo-citations outside the immediate city, so surrounding-area searches miss you.',
      ],
    },
    outcomes: [
      'Consistent NAP across every submitted directory.',
      'Presence on the aggregators that feed Google, Apple and Bing maps.',
      'Geo-citations covering up to a 100-mile radius, not just the home city.',
      'A submission report with live URLs per directory.',
    ],
    steps: [
      ['NAP audit', 'Existing listings are checked for name, address and phone consistency before anything new is submitted.'],
      ['Directory selection', '35, 120 or 300 directories chosen by niche relevance and indexation, not volume.'],
      ['Manual submission', 'Every listing submitted by hand — no automated blasts that create duplicates.'],
      ['Geo-citation layer', 'Google Maps geo-citations built out to a 100-mile radius depending on tier.'],
      ['Report', 'Live URLs and status per submission, delivered white-label.'],
    ],
    detail: [
      ['50 hand-built directory listings', '50 manual submissions at $158, mixing general, niche and geo directories.'],
      ['NAP consistency cleanup', 'Existing inconsistent listings corrected, not just new ones added.'],
      ['Social signals', 'Brand profiles and social foundations built alongside the citations.'],
      ['Google Maps geo-citations', 'Coverage extended up to a 100-mile radius around the business location.'],
      ['Tier-2 blasts', 'Secondary citation blasts at the higher tiers.'],
      ['Submission report', 'Live URL list per directory with status.'],
    ],
    compare: {
      them: ['Automated submission tools: duplicates, no cleanup, no verification', 'Cheap citation packs: 500 directories nobody has heard of', 'DIY: a week of forms for 30 listings'],
      us: ['100% manual submission with NAP cleanup first', 'Niche-relevant directories with geo-citation coverage', 'Live URL report per listing'],
    },
    faq: [
      ['What is a geo-citation?', 'A citation placed for a surrounding area rather than just the business\'s home city, which is how you appear in nearby searches.'],
      ['Why manual instead of automated?', 'Automated tools create duplicates and often submit to deindexed directories. Manual submission keeps the profile clean.'],
      ['What is NAP?', 'Name, Address, Phone. Consistency across directories is a core local ranking signal.'],
      ['Which tier should I pick?', '35 for a single-location local business, 120 for competitive local markets, 300 for multi-area coverage.'],
      ['Do you fix existing bad listings?', 'Yes — the NAP audit happens before new submissions specifically to catch and correct them.'],
      ['How long until rankings move?', 'Citations are a foundation signal. They support map pack performance rather than producing an immediate jump.'],
    ],
    guarantee: 'A live URL submission report per directory, so every citation can be checked rather than counted.',
  },

  'data-entry-enrichment': {
    headline: 'Messy spreadsheets and CRM exports cleaned, deduplicated, validated and enriched — delivered back in the exact format your system imports.',
    stats: [['100%', 'Manual check'], ['Validation', 'Per field'], ['Same', 'Format back']],
    problem: {
      title: 'Bad data makes every downstream decision wrong',
      intro: 'A CRM with duplicate records and missing fields produces forecasts nobody trusts and outreach that emails the same person three times.',
      points: [
        'Duplicate records from multiple import batches, each with a different spelling.',
        'Empty company, title and phone fields that make segmentation impossible.',
        'Inconsistent formats — dates, phone numbers, country codes — that break imports.',
        'Nobody wants to spend a week on cleanup, so it never happens.',
      ],
    },
    outcomes: [
      'One clean record per real entity, with duplicates merged rather than deleted blindly.',
      'Required fields filled and validated against a source.',
      'Consistent formatting so the file imports without errors.',
      'The cleaned file returned in the exact schema your system expects.',
    ],
    steps: [
      ['Receive and profile the file', 'The export is profiled for duplicate patterns, missing fields and format inconsistencies.'],
      ['Deduplicate', 'Records merged on matched keys, with a merge log so nothing disappears silently.'],
      ['Validate and enrich', 'Missing fields filled from source lookups and validated per field rather than guessed.'],
      ['Format and return', 'Output rebuilt in your original schema so it imports cleanly.'],
    ],
    detail: [
      ['Deduplication with merge log', 'Duplicates merged on matched keys, with a record of what was combined.'],
      ['Field validation', 'Each enriched field checked against a source rather than pattern-guessed.'],
      ['Format standardisation', 'Dates, phones, country codes and currency normalised to one convention.'],
      ['Schema-preserving output', 'The file comes back in the exact column structure you sent.'],
      ['Tiered volume', 'Priced at $298 per 200 rows.'],
    ],
    compare: {
      them: ['Dedupe plugins: match on exact strings, miss variants', 'Intern: a week of work and inconsistent decisions', 'Ignore it: bad data keeps poisoning reports'],
      us: ['Manual review with a documented merge log', 'Field-level validation, not pattern guessing', 'Returned in your exact schema'],
    },
    faq: [
      ['What file formats do you accept?', 'CSV, XLSX and direct CRM exports. The output is returned in the same schema.'],
      ['How do you decide which duplicate to keep?', 'The most complete and most recently updated record is kept, and the merge log shows what was combined from the others.'],
      ['Do you enrich or only clean?', 'Both. Cleaning is deduplication and formatting; enrichment fills missing fields from source lookups.'],
      ['What counts as a record?', 'One row in the source file. The pack is priced at $298 per 200 rows.'],
      ['Is any of this automated?', 'Tools assist with matching, but every merge decision and enriched field is reviewed manually.'],
      ['Will it import cleanly?', 'That is the point of returning your original schema — no remapping needed on your side.'],
    ],
    guarantee: 'A merge log accompanies every deduplicated file, so no record is removed without a trace.',
  },

  'human-verification': {
    headline: 'A human opens every link, confirms it is live, contextually relevant and indexable, then signs off with a screenshot — instead of trusting a status code.',
    stats: [['1,500', 'Links checked'], ['Screenshot', 'Per link'], ['Human', 'Judgement']],
    problem: {
      title: 'A 200 status code does not mean the link is worth anything',
      intro: 'Automated checkers confirm a URL loads. They cannot tell you the page is a sponsored post farm, noindexed, or irrelevant to the anchor.',
      points: [
        'Links that resolve but sit on pages with noindex tags.',
        'Placements on sites that pivoted topic and no longer match your niche.',
        'Anchor text that appears in a footer or author bio rather than body content.',
        'Reports that say "checked" without showing what was actually seen.',
      ],
    },
    outcomes: [
      'Every link verified by a person, with a screenshot as evidence.',
      'Noindex, canonical and relevance issues flagged before you bill the client.',
      'A clean pass/fail list you can hand over as a QA document.',
      'Bad placements identified so you can request replacement while the window is open.',
    ],
    steps: [
      ['Receive the link list', 'You send the URLs, anchors and target pages from a campaign or vendor.'],
      ['Human review per link', 'Each link is opened, checked for live status, indexability, contextual placement and topical relevance.'],
      ['Screenshot evidence', 'A screenshot is captured per link showing the placement in context.'],
      ['Pass/fail report', 'A verdict per link with the reason, delivered as a QA document.'],
    ],
    detail: [
      ['50 links per pack', 'Each pack covers 50 human verification checks.'],
      ['Live status verification', 'Opened by a human, not just status-checked.'],
      ['Indexability check', 'Noindex tags and canonical conflicts flagged.'],
      ['Relevance and placement check', 'Whether the link sits in body content and whether the host site still matches the niche.'],
      ['Screenshot per link', 'Visual evidence attached to each verdict.'],
      ['Pass/fail report', 'A QA document with the reason for each failure.'],
    ],
    compare: {
      them: ['Automated checkers: status code only, no judgement', 'Vendor self-reporting: they say it is live, you take their word', 'Spot checks: you find the bad ones months later'],
      us: ['Every link opened by a human with screenshot evidence', 'Indexability and relevance checked, not just status', 'Pass/fail QA document you can forward'],
    },
    faq: [
      ['How many links can you check?', 'Each pack covers 50 checks at $238. Larger campaigns are split across packs.'],
      ['What exactly do you verify?', 'Live status, indexability, contextual placement, topical relevance and anchor match.'],
      ['Do I get screenshots?', 'Yes, one per link showing the placement in context.'],
      ['What happens with a failed link?', 'It is flagged with the reason so you can request a replacement while the vendor window is still open.'],
      ['Is this only for link building?', 'It is built for link QA, but the same process works for any placement or mention audit.'],
      ['Why not just use a tool?', 'Tools check status codes. They cannot judge whether a page is a sponsored farm or whether the site still fits the niche.'],
    ],
    guarantee: 'Screenshot evidence per link, so every verdict in the report can be independently checked.',
  },

  'video-repurposing': {
    headline: 'Send one long video — we cut it into short-form clips with animated captions, hook pacing, colour and sound, ready to post to Reels, Shorts and TikTok.',
    stats: [['1 → 5', 'Reels'], ['$118', 'Per pack'], ['9:16', 'Native']],
    problem: {
      title: 'One long video is one asset; it should be fifteen',
      intro: 'A 40-minute podcast or webinar contains a month of short-form content. Almost none of it gets cut, because editing is the bottleneck.',
      points: [
        'The long-form video publishes and then sits there earning nothing further.',
        'Cutting clips means scrubbing timelines manually for the good moments.',
        'Captions, hooks and colour treatment get skipped when time is short.',
        'Every platform wants a different aspect ratio and pacing.',
      ],
    },
    outcomes: [
      'A batch of vertical clips from footage you already paid to produce.',
      'Animated captions and hook pacing applied as standard.',
      'Each clip sized and paced natively for Reels, Shorts and TikTok.',
      'Thumbnail frame suggestions so the grid looks deliberate.',
    ],
    steps: [
      ['Send the source video', 'A Drive, Dropbox or YouTube link, plus any timestamp suggestions.'],
      ['Moment selection', 'The strongest moments are identified — the ones with a hook in the first two seconds.'],
      ['Cut, caption, grade', 'Clips are cut vertically, captioned with animated styling, colour corrected and audio balanced.'],
      ['Deliver the batch', 'Finished MP4s plus a suggested cover frame per clip.'],
    ],
    detail: [
      ['Short-form clip extraction', 'Multiple vertical clips from one long source video.'],
      ['Animated captions', 'Caption styling applied consistently across the batch.'],
      ['Hook pacing', 'The first two seconds cut to hold attention, which is what decides reach.'],
      ['Colour correction and audio balancing', 'Applied per clip rather than left raw.'],
      ['Thumbnail frame suggestion', 'A recommended cover frame per clip.'],
    ],
    compare: {
      them: ['Per-clip freelancers: quotes per batch, inconsistent styling', 'In-house: an afternoon per clip', 'Auto-clip tools: fast, but captions and pacing look templated'],
      us: ['One flat fee of $118 for the 5-reel pack', 'Consistent caption and colour treatment across clips', 'Human selection of the moments worth cutting'],
    },
    faq: [
      ['What source material works best?', 'Long-form video with clear audio — podcasts, webinars, interviews, YouTube videos.'],
      ['Do you pick the clips or do I?', 'Either. Timestamp suggestions help, but the editor can select the strongest moments if you prefer.'],
      ['What is the output format?', 'MP4, 1080x1920 vertical, ready for Reels, Shorts and TikTok.'],
      ['How many clips do I get?', 'It depends on the source length and the tier. The base is a batch from one long video.'],
      ['Can you match my brand style?', 'Yes — send brand fonts, colours or reference posts.'],
      ['Do you write captions/hooks?', 'The editor cuts for hook pacing and adds captions. Script writing is a separate scope.'],
    ],
    guarantee: 'Revision rounds included — if a clip misses the brief, it is re-cut.',
  },

  'agent-task-pack': {
    headline: 'Pre-scoped task packs for agencies that need a defined volume of work — no hourly guesswork, no scope creep, a fixed price per pack.',
    stats: [['Fixed', 'Price per pack'], ['Scoped', 'In writing'], ['White-label', 'Delivery']],
    problem: {
      title: 'Hourly billing makes agencies nervous, and rightly so',
      intro: 'Clients want a number before they commit. Hourly rates produce estimates that either scare the client or leave you eating overruns.',
      points: [
        'Every project quote turns into a negotiation about how many hours it will take.',
        'Scope creep arrives silently because nobody defined what "done" meant.',
        'Small recurring tasks are too minor for a project quote but too frequent to do free.',
        'Managing several freelancers per task type means several invoices and several quality standards.',
      ],
    },
    outcomes: [
      'A fixed price agreed before work starts, so there are no hourly surprises.',
      'A written scope per pack, so "done" is defined rather than debated.',
      'One supplier and one invoice across the task types in the pack.',
      'Delivery under your brand, ready to pass to the client.',
    ],
    steps: [
      ['Pick the task types', 'You choose which task categories the pack covers and at what volume.'],
      ['Scope in writing', 'Each pack is documented: what is included, what the output looks like, what the boundary is.'],
      ['Execution by the pod', 'The work runs through a VA with a PM checking output before delivery.'],
      ['Delivery and review', 'Files delivered white-label, with a revision window if something misses the brief.'],
    ],
    detail: [
      ['Fixed-price task packs', 'Priced per pack rather than per hour, so the number is known upfront.'],
      ['Written scope per pack', 'Each pack documented so both sides agree on the boundary before work starts.'],
      ['PM-managed execution', 'An English PM owns the queue and reviews output before it reaches you.'],
      ['White-label delivery', 'Everything arrives under your brand, ready to forward to the client.'],
      ['Revision window', 'Anything that misses the written scope is redone.'],
    ],
    compare: {
      them: ['Hourly billing: estimates that satisfy nobody', 'Project quotes: a negotiation per task', 'Multiple freelancers: multiple invoices, inconsistent quality'],
      us: ['Fixed price per pack, agreed upfront', 'Written scope so overruns are not your problem', 'One PM and one invoice across task types'],
    },
    faq: [
      ['What is in a task pack?', 'A defined set of task types at a defined volume, scoped in writing and priced as a fixed pack.'],
      ['Can I customise the mix?', 'Yes. The pack is built around the task types you actually need rather than a fixed catalogue.'],
      ['How is this different from hourly VA work?', 'Hourly work bills for time. A task pack bills for a defined output, which is easier to quote to a client.'],
      ['What if the scope changes?', 'The written scope is the boundary. Changes are re-scoped rather than absorbed silently.'],
      ['Is there a minimum?', 'Packs are priced as a unit, so the minimum is one pack.'],
      ['Who checks the quality?', 'An English PM reviews output against the written scope before delivery.'],
    ],
    guarantee: 'The scope is documented in writing before work starts, and anything outside it is re-scoped rather than billed as a surprise.',
  },

  'bookkeeping': {
    headline: 'Monthly bookkeeping handled by a dedicated bookkeeper — categorised transactions, reconciled accounts and a clean monthly report, delivered white-label.',
    stats: [['Monthly', 'Cadence'], ['$79/mo', 'Per business'], ['White-label', 'Reports']],
    problem: {
      title: 'Bookkeeping is the task that gets deferred until it is a crisis',
      intro: 'Nobody starts an agency because they enjoy reconciling accounts. So it slips, and by tax season the backlog is measured in months.',
      points: [
        'Transactions categorised in a rush at year-end, with guesses that need unpicking.',
        'Accounts that never get reconciled, so the balance never matches reality.',
        'No monthly visibility, so cash-flow surprises arrive without warning.',
        'An accountant charging professional rates to do data entry before they can advise.',
      ],
    },
    outcomes: [
      'Transactions categorised monthly rather than in a year-end panic.',
      'Reconciled accounts so the reported balance is actually true.',
      'A monthly report you can read without an accounting qualification.',
      'Your accountant spends their time on advice instead of cleanup.',
    ],
    steps: [
      ['Connect the accounts', 'Bank and card feeds connected, or statements supplied for manual import.'],
      ['Categorise and reconcile', 'Every transaction categorised against your chart of accounts, then reconciled to the statement.'],
      ['Monthly report', 'A clean summary delivered each month: income, expenses, category breakdown and anything flagged.'],
      ['Handover to your accountant', 'At year-end, a tidy file goes to your accountant instead of a shoebox.'],
    ],
    detail: [
      ['Monthly transaction categorisation', 'Every transaction assigned to the right account, consistently month to month.'],
      ['Account reconciliation', 'Bank and card accounts reconciled to statement, so the balance is verifiable.'],
      ['Monthly financial report', 'Income, expenses, category breakdown and flagged anomalies.'],
      ['Year-end handover pack', 'A clean file for your accountant, prepared rather than dumped.'],
      ['Tiered volume', 'Priced at $79/month per business.'],
    ],
    compare: {
      them: ['DIY at year-end: months of backlog and guessed categories', 'Accountant doing data entry: professional rates for clerical work', 'Cheap bookkeeper: categorised inconsistently, no reconciliation'],
      us: ['Monthly cadence so the backlog never forms', 'Reconciled accounts, not just categorised transactions', 'White-label reports you can pass to a client'],
    },
    faq: [
      ['Which accounting software do you support?', 'The common platforms are supported. Tell us what you run during onboarding and the work happens inside your existing file.'],
      ['Do you need bank access?', 'Read-only bank or accounting feeds are ideal. Statements work if feeds are not possible.'],
      ['How is pricing determined?', 'A flat $79/month per business.'],
      ['Will this replace my accountant?', 'No. It prepares clean books so your accountant can do advisory work instead of cleanup.'],
      ['What does the monthly report contain?', 'Income, expenses, category breakdown and anything that looks anomalous.'],
      ['Is my financial data safe?', 'Access is read-only where possible, and an NDA is available on request.'],
    ],
    guarantee: 'Accounts are reconciled monthly, so the reported balance is verifiable against the statement rather than an estimate.',
  },

  'foundations-citations': {
    headline: 'The foundation layer local and AI search both depend on: manual citations, social signals, brand foundations and Google Maps geo-citations out to a 100-mile radius.',
    stats: [['35–300', 'Citation packs'], ['100 mi', 'Geo radius'], ['100%', 'Manual']],
    problem: {
      title: 'Local rankings are built on a foundation nobody wants to do',
      intro: 'Citations, directory listings and brand profiles are tedious, unglamorous and completely load-bearing. Skip them and everything built on top is unstable.',
      points: [
        'Inconsistent NAP data across directories undermines every local signal.',
        'No presence on the aggregators that feed Google, Apple and Bing maps.',
        'Brand profiles missing on the platforms AI engines use to confirm a business exists.',
        'Geo-citations stop at the city boundary, so surrounding-area searches never surface you.',
      ],
    },
    outcomes: [
      'Consistent NAP across every directory submitted.',
      'Brand foundation profiles that confirm the entity exists across the web.',
      'Geo-citation coverage out to a 100-mile radius depending on tier.',
      'A submission report with live URLs, so every listing is verifiable.',
    ],
    steps: [
      ['NAP audit', 'Existing listings checked for consistency before anything new is added.'],
      ['Directory and aggregator submission', 'Manual submission to niche-relevant directories and the aggregators that feed the maps.'],
      ['Brand foundation profiles', 'Social and brand profiles built to corroborate the entity across platforms.'],
      ['Geo-citation layer', 'Google Maps geo-citations extended out to the target radius.'],
      ['Report', 'Live URL list per submission, delivered white-label.'],
    ],
    detail: [
      ['35 / 120 / 300 citation packs', 'Tiered by coverage, with niche relevance prioritised over raw volume.'],
      ['NAP consistency cleanup', 'Inconsistent existing listings corrected as part of the build.'],
      ['Directory submissions', 'Manual submission — no automated blasts that create duplicates.'],
      ['Social signals and brand foundations', 'Profile and brand presence built to corroborate the entity.'],
      ['Google Maps geo-citations', 'Coverage extended up to a 100-mile radius.'],
      ['Tier-2 backlink blast', 'A separate add-on pack: 150 dofollow backlinks pointing at your existing links, $78.00.'],
    ],
    compare: {
      them: ['Automated submission tools: duplicates and deindexed directories', 'Cheap citation packs: 500 listings nobody visits', 'Skip the foundation: everything built on top stays unstable'],
      us: ['100% manual submission with NAP cleanup first', 'Aggregator coverage that actually feeds the map providers', 'Live URL report per listing'],
    },
    faq: [
      ['What does "foundations" mean here?', 'The baseline presence layer — citations, directories, brand profiles and geo-citations — that local and AI search both draw on.'],
      ['Why is manual submission better?', 'Automated tools create duplicates and submit to deindexed directories. Manual submission keeps the profile clean and verifiable.'],
      ['What is the 100-mile geo radius?', 'Citations placed for surrounding areas rather than only the home city, which is how you appear in nearby searches.'],
      ['How long does it take?', 'Submission volume drives the timeline. The report arrives as each tier completes.'],
      ['Do you fix existing bad listings?', 'Yes — the NAP audit happens first specifically to catch and correct them.'],
      ['Can I combine this with GBP optimisation?', 'Yes, and it is the usual pairing: foundations build the base, GBP optimisation works the profile itself.'],
    ],
    guarantee: 'A live URL submission report per directory, so every citation can be checked rather than counted.',
  },
};
