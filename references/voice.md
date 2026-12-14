# Voice and copy

Read this whenever you write words for Bluethroat Labs: headlines, sections, slides, findings, posts or captions.

**Contents**
1. How it sounds
2. Approved lines to reuse, and the tools
3. Facts you can use
4. Accuracy: what never to invent
5. Names, spelling and case
6. Rules by format
7. Disclosure rules (findings)
8. What not to write
9. Before / after

---

## 1. How it sounds

A senior researcher explaining what they found: plain, exact, a little dry. Confident because it's specific, never because it's loud.

- **Short declaratives, often in pairs or threes.**
  - "Real findings. Real protocols."
  - "Different base layer. Same failure modes."
  - "Each handoff is an integration boundary. Each boundary is a failure surface."
- **Aphoristic closers.** "Assumptions kill systems." "False confidence is worse than no monitoring." "The tool that watches the watchers."
- **Name things precisely.** RISC Zero guest code, STARK→Groth16, BitVM2, SGXConstraints.enclaves, the dcap-qvl verifier. Name the real component, never "the system".
- **Quantify.** "46 confirmed vulnerabilities across TEE, consensus and wallet code." Inside a finding: "a 360× wider replay window", "~2 hours vs ~30 days". The last two show the style only: each belongs to one finding, so they are not facts to reuse (§3 lists the ones you may reuse).
- **Measured where it should be.** In findings: "If this separation is intentional, it should be documented." "Whether this is exploitable depends on the intended trust boundary." No hype, no fear-selling.
- **"We"** for company material. A named founder speaks as "I" only in a personal note or a founder slide that's clearly theirs.
- **Describe, don't legislate.** Public copy describes the thing: "a bluethroat in flight, cut from five sharp shards". Rule lists ("Use them as drawn: no other colours, effects or rotation…") read as bad copy; keep rules in internal docs.

Typography in copy:
- arrows `→` and `↔` for flows, **in Geist Mono text only** (body, rows, labels, captions, code). Instrument Serif has no arrow glyphs, so an arrow in a serif title, slide title or pull line falls back to a system font: rephrase the display line instead;
- em dashes with spaces ( — );
- middle dots ( · ) as list separators in a line;
- colon-ended labels in reports ("Authorization impact:").

## 2. Approved lines to reuse, and the tools

These are live on bluethroatlabs.com, so reuse them before writing new ones.

| Use | Line |
|---|---|
| Hero display | **Assumptions Kill Systems** |
| One-line description | Bluethroat Labs is a research-led security firm for blockchain protocols. |
| Hero sub (second sentence) | Our researchers use in-house, domain-specific AI security agents to run focused adversarial reviews of high-risk systems. |
| Meta / OG / boilerplate | We build domain-specific AI security agents for complex protocol architectures. One agent per domain. All of them sharing intelligence to stop cascading failures. |
| Mission | Bluethroat Labs exists to accelerate the security maturity of Web3. Security cannot be solved with generic tools. Every domain has its own assumptions, attack surfaces, and failure modes that must be understood from first principles. |
| Mission close | Success means closing the gap between how fast Web3 ships and how slowly it learns from its mistakes. |
| Our work | We operate across three fronts. We find real vulnerabilities in production systems. We build internal AI security systems tailored to your protocol. And we turn what we learn into public knowledge that raises the bar for the industry. |
| Proof of work | Real vulnerabilities in production TEE, consensus, wallets, and distributed-systems code. |
| Severity note | Severity reflects Bluethroat Labs' technical assessment. |
| Approach | Our agents reason about systems they have never seen before. · Two domains tested. The methodology holds. · Not a tool. An ecosystem of domain experts custom-built for your protocol. · Security that compounds with time. |
| Team | A small team of domain experts obsessed with understanding how systems actually break. |
| Closing CTA | **Ready to secure your protocol?** Book a 30-minute consultation with our security team. We'll walk through your architecture, surface where the real risk lives, and tell you straight whether an audit makes sense for where you are right now. |

**CTA labels in use** (Title Case):
- Talk to Us · Book a Security Consultation · Contact us
- Check out the Handbook · Read the analysis · View all · Request Access
- Per tool: Open BlueSkills (Open BlueMask, Open BluePaper, Open BlueExif) · Try BlueMask · Explore project

The booking link is https://calendar.app.google/iLP5Cz6PxcPaao9Q8, and Telegram is https://t.me/saxenism.

**Tools.** Real names only. Taglines, URLs and features as they were public on 13 December 2026, on the tools hub (bluethroatlabs.com/tools-and-research) and each tool's own site. Describe a tool only with what is here or what its owner gives you. Each "Limit" is the tool's own published caveat: never claim past it.

| Tool | What it is | Tagline (hub card) | URL | Confirmed and public |
|---|---|---|---|---|
| TEE Security Handbook | Free public handbook | Understand how trusted execution environments fail. | **bluethroatlabs.com/docs** | "A free, public security handbook for teams building with trusted execution environments." The old Docusaurus handbook at tee-security-handbook.bluethroatlabs.com is superseded and off-brand (the live footer and hub still point there): link `/docs`. |
| BlueSkills | Agent-skill scanner | Inspect an agent skill before granting access. | **blueskills.bluethroatlabs.com** | Checks a skill for suspicious instructions and risky behaviour before you install it, and says what remains uncertain. Each scan ends in a verdict (the tool styles three states: clean, suspicious, malicious; copy the exact wording from the tool). Also runs from a **Telegram bot** (linked in the tool's header) and the `bluethroat` **CLI**. Limit: "An assessment does not guarantee that a skill is safe in every environment." |
| BlueMask | Local image redaction | Redact sensitive image content before sharing. | **bluemask.bluethroatlabs.com** | Local-first. Secure masking replaces the covered pixels in the exported image; a cosmetic blur exists for looks only. PNG, JPEG or WebP; paste with ⌘V / Ctrl+V. An offline workflow lets you disconnect before importing a sensitive image, and the tool has a **Paranoia Mode** toggle (confirm what it does before describing it beyond that). Limit: "Cosmetic blur is not secure redaction. Uncovered content and mask geometry remain visible." |
| BluePaper | Document sanitiser, a **Dangerzone fork** | View untrusted PDFs through isolated rendering. | **bluepaper.bluethroatlabs.com** | Its own site says "Turn untrusted documents into safe PDFs" (older copy: "Untrusted document in, safe PDF out."). Isolated rendering for documents from unfamiliar senders; AGPL-3.0. Limit: "Rendering isolation does not establish that a document's content, links, or sender can be trusted." |
| BlueExif | Local metadata viewer and editor | View and edit metadata locally in supported files. | **blueexif.bluethroatlabs.com** | **Local**: inspect, edit or remove metadata in supported photos, audio, video and documents without uploading them. Limit: "Metadata viewing, editing, and removal vary by file format. Camera RAW files are read-only." |
| BlueGate | Repository assessment, **coming soon** | Assess unfamiliar code before running it. | none yet | "Assess an unfamiliar GitHub repository before running its code." Limit: "An assessment is not a guarantee that code is safe." Its verdict names exist only in design files: don't print them. |
| `bluethroat` CLI | Runs the tools from a terminal | — | the public `bluethroat-cli` repository in the BluethroatLabs GitHub organisation (check the exact URL before printing it) | — |
| BlueTriager | Triage-as-a-Service, early access | Vulnerability triage that never sees your exploit. | none yet: use the placeholder (§4) | "Triage-as-a-Service. Reports are reproduced and checked inside a trusted execution environment. Only the verdict leaves." Its final name and mark are still open. |

**Blog:** *Reveries* (the write-ups), bluethroatlabs.com/reveries. **Contact:** saxenism@bluethroatlabs.com · x.com/bluethroat_labs · linkedin.com/company/bluethroat-labs · t.me/saxenism.

## 3. Facts you can use

Numbers, claims and people that may appear in material, and where each comes from.
- **Public**: on bluethroatlabs.com or a tool's own site on 13 December 2026. Reuse it, but re-check anything that counts up.
- **Verify before use**: from the designer's or founder's own files, not public. Confirm it with the founder before it appears anywhere new.

Templates flag these with `<!-- FACT: … -->` comments next to the sample.

| Fact | Source | Status |
|---|---|---|
| "46 confirmed vulnerabilities across TEE, consensus and wallet code." | Live site: top strip, Proof of Work ("46 findings") | **Public.** The count grows: check the site the day you use it |
| 46 = 9 Critical, 18 High, 14 Medium, 5 Low | Live site: Proof of Work legend | **Public**, changes |
| "Ranked #4 in the 90 days leaderboard at Immunefi (as of 6th November 2026)" | Live site: top strip | **Public**, dated. Keep the date, and keep it apart from any single finding |
| Write-ups published: Phala Network 6, Oasis Protocol 2, Secret Network 2 | Live site: Writeups shelf | **Public**, changes |
| Public findings: GHSA-367m-g444-9mg3 (non-atomic StateDB commit), CVE-2026-22696 (collateral fetched, never enforced), "One malformed byte halts a chain" | Live site: Proof of Work, each with its Reveries analysis | **Public.** Use the titles as shown there |
| Domains tested: TEE, then consensus ("Two domains tested. The methodology holds.") | Live site | **Public** |
| "Bluethroat Labs helped us identify several critical issues in Secret Network and handled the entire disclosure process with a high level of professionalism. Their communication was consistent and efficient throughout…", Alex Zaidelson, CEO, shown with the SCRT Labs logo | Live site: Attestations | **Public.** Quote verbatim; trim only at a sentence end |
| Three more testimonials: Rishabh Gupta, Founder (Encifher logo); Alessandro T, Co-founder; Paul, Co-founder | Live site: Attestations | **Public.** Verbatim, name and role exactly as shown |
| Rahul Saxena, Founder, "ex-ZKSync" | Live site: team card | **Public** |
| "ex-zkSync Security Team (2 years)" and "Circuit security · Bridge monitoring · Incident response" | The founder's own client deck | **Verify before use** |
| TEE study: 3 ecosystems analysed (Phala / dStack, Oasis ROFL, Secret Network), 5 recurring failure classes, 0 required breaking TEE crypto, and its three case-study outcomes | The designer's TEE poster for an event | **Verify before use** (not on the live site) |
| "Phala / dStack: TEE attestation bypass, 47+ protocols affected" (Critical) | A private client deck | **Verify before use**, and apply the disclosure rules (§7) before naming the protocol |
| "5+ confirmed bugs across live production codebases", "Responsible disclosures in progress (OSS, ROFL, Malachite)" | The same client deck | **Verify before use**; likely superseded by the live 46 |
| "360× wider replay window", "~2 hours vs ~30 days", "600 blocks, about one hour" | Sample findings and decks | **Not reusable.** Each belongs to one finding |
| Handles and links in §2 (site, email, X, LinkedIn, Telegram, booking link, tool URLs) | Live site and tool sites | **Public** |

Nothing else counts as a fact. If a brief needs a number, customer, quote or feature that isn't here or in the brief itself, ask for it. Leaving a number out is fine; making one up is not.

## 4. Accuracy: what never to invent

Never invent **client code, line numbers, commit hashes, test results, dates or URLs**, nor tool features, customers, quotes or numbers. A plausible-looking excerpt or date in a client deliverable is worse than a gap, because someone will act on it.

When something isn't supplied:
1. **Ask** for it: the code excerpt, the file and lines, the commit, the date, the link.
2. If the work has to go on meanwhile, write around the gap:
   - describe the behaviour in **prose**, naming only the functions and files you were given;
   - show the gap in a **before / after check table** (the report's comparison table);
   - write a suggested change as **pseudocode in a `text` block**, captioned "as pseudocode (not <client>'s code)";
   - write the true state of things ("not yet re-tested", "not published") instead of guessing one.
3. Mark whatever is still missing with the **placeholder pattern**. A file that contains one never ships:
   - in visible text: `[TO CONFIRM: BlueTriager page URL]`;
   - in a link or meta attribute: `href="#TO-CONFIRM-bluetriager-url"` (a dead in-page anchor, harmless if clicked);
   - before sending: `grep -n "TO.CONFIRM" file.html` returns nothing.

## 5. Names, spelling and case

- **Bluethroat Labs**: capital B, one word "Bluethroat", plus "Labs". Never "BlueThroat", "Blue Throat" or "BTL" in public copy.
- Tool names are **Blue + Noun**, camel-cased: BlueSkills, BlueMask, BluePaper, BlueExif, BlueGate, BlueTriager.
  - The BlueTriager name and logo are still open with the team (the designer's mark reads "BlueTriage"). Check before printing it big.
- **Triage-as-a-Service**, **TEE**, **ZK**, **PoC**, **CVE-2026-22696** (as written in advisories).
- Write **sentence case** in the source. Hero and slide titles are capitalised by CSS (`text-transform: capitalize`). Section labels are UPPERCASE by CSS. CTAs are Title Case.
- **No tool numbers** ("No. 05", "01–06") and **no version strings** for Bluethroat's own tools ("v1.0") anywhere public.

## 6. Rules by format

| Format | Length and shape |
|---|---|
| Home hero | One display line of 2–4 words ("Assumptions Kill Systems"), plus two sentences of sub. |
| Product or tool hero | The product's own one-sentence tagline from §2 as the display line: it may run to two lines (about 60 characters), as "Vulnerability triage that never sees your exploit." does. Then one or two sentences of sub. Don't write a new slogan. |
| Section intro | One to three sentences, under about 280 characters. |
| Card | Title of 2–5 words; body of one or two sentences. |
| Announcement strip | One line, ≤72 characters (≤41 on phones), logbook-style tag (SHIPPED · THE TALLY · FIELD NOTES · OPEN BOOK · IN THE LAB) and a two-word action (Read Analysis, Try BlueMask). |
| Slide | Title ≤6 words; a sentence-case subtitle; ≤5 bullets of ≤12 words; one idea per slide; numbers over adjectives. A user's own title phrase may run longer: keep their words. |
| Report finding | Colon-labelled sections (Summary, Severity justification, Finding description, Impact, Likelihood, Recommendations); conditional, evidence-first; quote code and line numbers **only when the client supplied them** (§4); state the severity in words. |
| Social post | One claim, one number, one link. No emoji, no hashtag walls. |
| FAQ | One or two plain sentences per answer. |

## 7. Disclosure rules (findings)

These come from the Proof of Work brief and apply on every page, deck, report and post:
- **Never map a named private protocol to a confidential finding.**
- Keep platform counts (Immunefi, HackenProof, HackerOne) **separate** from individual findings.
- A confidential finding shows only: severity, status, short title, one-line impact, tags, and a locked "Details confidential" state. Suggested line: "Validated through responsible disclosure. Affected project and technical reproduction details remain confidential."
- **Never show** bounty amounts, raw dashboard screenshots, or reports that are pending, disputed, duplicate, rejected or under review.
- When a program rates a finding differently: "Bluethroat-assessed High".
- Templates use **"Example Protocol" / "EX-01"** sample content. Replace it with real, cleared content, or remove it, before anything ships: `grep -nE "Example Protocol|EX-0[0-9]" file.html` returns nothing. Grep for the phrase, not the word "Example": a real client may be called that.

## 8. What not to write

- **Eyebrow kickers:** mono ALL-CAPS "X • Y" strips above headlines. The section bar is the only label.
- A line or rule straight after a label.
- **Hype:** revolutionary, cutting-edge, next-gen, seamless, unleash, supercharge, best-in-class, world-class, military-grade.
- **Fear-selling:** "hackers are coming for you", countdowns.
- **Invented anything:** tools, features, programs, place names, customers, stats, testimonials, code, dates, links (§4).
- Version numbers and tool numbers of **Bluethroat's own tools** ("BlueMask v1.2", "No. 03"). A client's affected version ("relayer v2") is part of the finding and stays.
- **Religious references** of any kind (an internal rule, not something to explain publicly).
- Western-fantasy metaphors: dragons, castles, knights, wizards. The world is South Indian heritage: forts, gopurams, stepwells, elephants, river trade, kolam.
- Arrows on buttons (the strip's ↗ is the exception), and arrows in serif display lines (§1).
- Emoji in brand material.

## 9. Before / after

- ✗ "Unlock next-gen, AI-powered security for your protocol." → ✓ "We find the bugs your audit missed. Then we build the agent that keeps finding them."
- ✗ "TOOLS • RESEARCH • LIVE" (eyebrow) above "Our Tools" → ✓ a section bar labelled **TOOLS & RESEARCH**, and nothing above the heading.
- ✗ "BlueMask v1.2 — No. 03" → ✓ "BlueMask. Redact sensitive image content before sharing."
- ✗ "Critical vulnerability in Example Protocol!!!" → ✓ "Missing attestation freshness check in the registration path. Assessed High."
- ✗ A made-up excerpt: "`process_withdrawal()` at withdraw.rs:142 skips the nonce check" when no code was supplied → ✓ "The withdrawal handler accepts a proof it has already processed. Suggested check, as pseudocode (not the client's code): …"
- ✗ Logo copy: "Use the logo as drawn. No other colours, effects or rotation." → ✓ "A bluethroat in flight, cut from five sharp shards with clean gaps between them, beside a wordmark in Instrument Serif. It lives white on black; black on white is only for light grounds. Where space is tight, the bird stands alone."
