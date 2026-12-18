// The mock of the Knowledge commands. It mirrors `crates/shipyard-app/src/knowledge.rs` and the
// rules of `crates/shipyard-core/src/knowledge.rs`: the graph comes from the entities and the
// citations of the other mocks, the pages are repository files and a dashboard of a newer version
// stays read-only.
import { parse, stringify } from "yaml";
import type {
	CodeGraph_Serialize,
	CommitInfo,
	Dashboard_Deserialize,
	Dashboard_Serialize,
	DashEntry,
	DashView_Serialize,
	Deck,
	DeckTheme_Deserialize,
	DiagramSource,
	DocList,
	ExplainContext_Serialize,
	ExportText,
	KGraph_Serialize,
	Learn,
	PageEntry,
	Paragraph,
	Resolved_Serialize,
	SheetIn,
	Text,
	ThemeView_Serialize,
	TileData_Serialize,
	ViewImage,
	Written_Serialize,
} from "./bindings";
import {
	type Entity,
	type Files,
	fileCitations,
	putText,
	readText,
	resolvePath,
	slug as slugOf,
} from "./mock-design";

const YAML = { indentSeq: false };
const VERSION = 1;
const FOLDERS = { handbook: "docs/handbook", documents: "docs/documents", slides: "docs/slides" };
const DASH = "docs/dashboards";
export const GLOSSARY = "docs/glossary.md";
const THEME = `${FOLDERS.slides}/theme.yaml`;
const TILES = [
	"work",
	"runs",
	"questions",
	"specs",
	"estimates",
	"quality",
	"impact",
	"tracker-open",
	"tracker-status",
	"tracker-assignee",
];
const TILE_ROWS = 50;
const CHARTS = ["number", "bars", "line", "list", "stages", "spend", "health"];

export type MockKnowledge = {
	files: Files;
	/** The time of the last change of an entity, by ref. `0` or absent means unknown. */
	changed: Record<string, number>;
	/** The codebase-memory server is active. */
	server: boolean;
	/** The code index exists. The Index action sets it. */
	indexed: boolean;
	/** The files that the export commands "wrote": kind and path. */
	exported: {
		kind: "dossier" | "functional" | "sheet" | "pdf" | "document";
		path: string;
		views?: ViewImage[];
	}[];
	/** The earlier versions of a page by path, newest first: the commit and the text at that commit. */
	history: Record<string, { info: CommitInfo; text: string }[]>;
	/** The files of the documents folder that are neither Markdown nor Word, by path. */
	others: string[];
};

/** What the Knowledge commands read from the other mocks. */
export type Env = {
	entities: Entity[];
	citations: [string, string][];
	resolve: (ref: string) => Resolved_Serialize | null;
	/** The ref and the text of each capability spec, for the glossary. */
	specs: [string, string][];
	/** The statuses behind a tile. `null` when the source is not available. */
	tiles: Record<string, string[] | null>;
};

const file = (text: string): Files[string] => ({ text, stamp: "1" });

// ---------------------------------------------------------------- seed

const DECK = `# Kickoff\n\nShipyard, one place for the work\n\n---\n\n## Goals\n\n- One map of refs\n- One crew\n- One handbook\n\n---\n\n## Decisions\n\n- adr:0001 Use Tauri\n- adr:0004 Polling sync\n\n---\n\n## Plan\n\n1. Specs first\n2. Waves\n\nNote: Name the three waves.\n\n---\n\n## Questions\n\nAsk now.\n`;

const DASHBOARD: Dashboard_Serialize = {
	version: VERSION,
	title: "Team",
	tiles: [
		{ id: "work", kind: "work", x: 0, y: 0, w: 4, h: 3 },
		{ id: "runs", kind: "runs", x: 4, y: 0, w: 4, h: 3 },
		{ id: "questions", kind: "questions", x: 8, y: 0, w: 4, h: 3 },
		{ id: "quality", kind: "quality", x: 0, y: 3, w: 4, h: 3 },
	],
};

/** Three more dashboards for the demo, so that the header switch shows. */
const extra = (title: string, kinds: string[]): Dashboard_Serialize => ({
	version: VERSION,
	title,
	tiles: kinds.map((kind, i) => ({
		id: kind,
		kind,
		x: (i % 3) * 4,
		y: Math.floor(i / 3) * 3,
		w: 4,
		h: 3,
	})),
});

/** A small HTML deck (ADR 0016): two slides, the arrow keys and the messages of the frame host. */
const HTML_DECK = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Roadmap</title>
<style>.slide{display:none}.slide.active{display:block}@media print{.slide{display:block}}</style></head>
<body><section class="slide active"><h1>Roadmap</h1></section><section class="slide"><h2>Next</h2></section>
<script>const s=[...document.querySelectorAll(".slide")];let i=0;const go=(k)=>{i=Math.max(0,Math.min(s.length-1,i+(k==="ArrowRight"?1:k==="ArrowLeft"?-1:0)));s.forEach((x,j)=>x.classList.toggle("active",j===i))};
addEventListener("keydown",(e)=>go(e.key));addEventListener("message",(e)=>e.source===parent&&e.data&&go(e.data.deckKey));</script></body></html>`;

const THEME_DEFAULT = {
	version: VERSION,
	background: "#ffffff",
	text: "#1a1a1a",
	accent: "#2563eb",
	logo: null,
	font: "system-ui",
};

export function seedKnowledge(): MockKnowledge {
	const h = FOLDERS.handbook;
	return {
		files: {
			[`${h}/getting-started.md`]: file(
				"# Getting started\n\nRead adr:0001 first, then the architecture overview. The first issue tracker is q:Q-012.\n",
			),
			[`${h}/architecture/overview.md`]: file(
				"# Architecture overview\n\nThe model is model:system. The domain stays in Rust (adr:0002) and sync polls (adr:0004).\n",
			),
			[`${h}/operations/release.md`]: file(
				"# Release\n\n1. Run the checks\n2. Tag the release\n\nSee spec:auth.\n",
			),
			[`${FOLDERS.documents}/client-brief.md`]: file(
				"# Client brief\n\nThe scope follows spec:billing and adr:0004.\n",
			),
			[`${FOLDERS.slides}/kickoff.md`]: file(DECK),
			[`${FOLDERS.slides}/roadmap.html`]: file(HTML_DECK),
			[THEME]: file(stringify(THEME_DEFAULT, YAML)),
			[`${DASH}/team.yaml`]: file(stringify(DASHBOARD, YAML)),
			[`${DASH}/team-delivery.yaml`]: file(
				stringify(extra("Delivery", ["work", "runs", "questions"]), YAML),
			),
			[`${DASH}/team-quality.yaml`]: file(
				stringify(extra("Quality", ["quality", "specs", "impact"]), YAML),
			),
			[`${DASH}/team-agents.yaml`]: file(
				stringify(extra("Agents", ["runs", "estimates", "tracker-assignee"]), YAML),
			),
		},
		// The spec changed after the ADR that it cites, so the graph marks it stale.
		// The spec of the home page changed after its code, so the map of the code marks the file stale.
		changed: {
			"spec:auth": 100,
			"adr:0004": 200,
			"adr:0001": 50,
			"spec:home": 300,
			"src/features/home/home.tsx": 250,
		},
		server: true,
		indexed: true,
		exported: [],
		others: [],
		history: {
			[`${h}/getting-started.md`]: [
				version(
					3,
					"Grace Hopper",
					"# Getting started\n\nRead adr:0001 first, then the architecture overview. The first issue tracker is q:Q-012.\n",
				),
				version(2, "Ada Lovelace", "# Getting started\n\nRead the architecture overview.\n"),
			],
			"docs/openspec/constitution.md": [
				version(
					5,
					"Grace Hopper",
					"# Constitution\n\n## Principles\n\n- The spec comes first.\n- A change that cannot be undone needs a click.\n",
				),
				version(
					4,
					"Ada Lovelace",
					"# Constitution\n\n## Principles\n\n- The spec comes first.\n- Nothing ships with no test.\n",
				),
			],
		},
	};
}

/** One earlier version of a page, for the demo history. */
const version = (n: number, author: string, text: string) => ({
	info: {
		sha: `${String(n).padStart(7, "0")}${"b".repeat(33)}`,
		short: String(n).padStart(7, "0"),
		summary: `docs: change ${n}`,
		description: "",
		author_name: author,
		author_email: `${author.split(" ")[0]?.toLowerCase()}@example.com`,
		time: 1_760_000_000 + n * 86_400,
		parents: [],
		labels: [],
	},
	text,
});

// ---------------------------------------------------------------- pages

const mdFiles = (k: MockKnowledge, dir: string): PageEntry[] =>
	Object.entries(k.files)
		.filter(([p]) => p.startsWith(`${dir}/`) && p.endsWith(".md"))
		.map(([path, f]) => ({
			path,
			title:
				f.text
					.split("\n")
					.find((l) => l.startsWith("# "))
					?.slice(2)
					.trim() || (path.split("/").pop() ?? path).replace(/\.md$/, ""),
		}))
		.sort((a, b) => a.path.localeCompare(b.path));

export const docListGet = (k: MockKnowledge): DocList => ({
	handbook: mdFiles(k, FOLDERS.handbook),
	documents: mdFiles(k, FOLDERS.documents),
	slides: mdFiles(k, FOLDERS.slides),
});

const FOLDER_LIST = Object.values(FOLDERS);

/** `deck_list`: the HTML decks and the older Markdown decks of the slides folder, by path. */
export const deckList = (k: MockKnowledge): PageEntry[] =>
	[
		...mdFiles(k, FOLDERS.slides),
		...Object.entries(k.files)
			.filter(([p]) => p.startsWith(`${FOLDERS.slides}/`) && p.endsWith(".html"))
			.map(([path, f]) => ({
				path,
				title:
					/<title>([^<]*)<\/title>/.exec(f.text)?.[1]?.trim() ||
					(path.split("/").pop() ?? path).replace(/\.html$/, ""),
			})),
	].sort((a, b) => a.path.localeCompare(b.path));

/** `deck_pdf`: the mock keeps the path of the PDF. */
export function deckPdf(k: MockKnowledge, path: string, dest: string): null {
	if (!(path.endsWith(".html") || path.endsWith(".md")) || !k.files[path])
		throw `path not allowed: ${path}`;
	checkExport(dest, "pdf");
	k.exported.push({ kind: "pdf", path: dest });
	return null;
}

export function docReadOne(k: MockKnowledge, path: string): Text {
	resolvePath(path, FOLDER_LIST);
	return readText(k.files, path);
}

export function docWriteOne(
	k: MockKnowledge,
	path: string,
	text: string,
	stamp: string | null,
	create: boolean,
): Written_Serialize {
	const html = path.endsWith(".html");
	if (!html && !path.endsWith(".md")) throw "a page is a .md file";
	resolvePath(path, html ? [FOLDERS.slides] : FOLDER_LIST);
	return putText(k.files, path, text, stamp, create);
}

/** `page_history`: the earlier versions of a page, newest first. */
export const pageHistory = (k: MockKnowledge, path: string): CommitInfo[] =>
	(k.history[path] ?? []).map((v) => v.info);

const versionOf = (k: MockKnowledge, path: string, sha: string) => {
	const v = k.history[path]?.find((x) => x.info.sha === sha);
	if (!v) throw `${path} is not in that version`;
	return v.text;
};

/** `page_version`: the text of a page at a commit. */
export const pageVersion = (k: MockKnowledge, path: string, sha: string): string =>
	versionOf(k, path, sha);

/** `page_restore`: writes the old text into the file `files` holds. Nothing is committed. */
export function pageRestore(
	k: MockKnowledge,
	files: Files,
	path: string,
	sha: string,
	click: boolean,
): null {
	if (!click) throw "this change needs the click of a person";
	const text = versionOf(k, path, sha);
	if (!files[path]) throw `${path} does not exist`;
	if (files[path].text !== k.history[path]?.[0]?.text)
		throw `${path} has changes that are not saved in a commit. Commit or undo them first.`;
	putText(files, path, text, null, false);
	return null;
}

/**
 * `doc_download`: one document as Word or PDF. A Markdown document goes to either; a Word file is
 * copied and has no PDF form.
 */
export function docDownload(
	k: MockKnowledge,
	docx: Record<string, unknown>,
	path: string,
	dest: string,
	click: boolean,
): null {
	if (!click) throw "this change needs the click of a person";
	const word = path.endsWith(".docx") && path in docx;
	if (!word && !(path.endsWith(".md") && path in k.files)) throw `path not allowed: ${path}`;
	checkTextPath(dest);
	if (word && dest.toLowerCase().endsWith(".pdf")) throw `${path} is not a Markdown document`;
	k.exported.push({ kind: "document", path: dest });
	return null;
}

/**
 * `doc_add_file`: a copy of the chosen file in the documents folder. A taken name gets a number.
 * A Word file stays Word (`review.docx` holds it); a Markdown page goes to the files; any other
 * file is only listed (`others`).
 */
export function docAddFile(
	k: MockKnowledge,
	docx: Record<string, Paragraph[]>,
	source: string,
	click: boolean,
): PageEntry {
	if (!click) throw "this change needs the click of a person";
	const name = source.split(/[\\/]/).pop() ?? "";
	if (!name || name.startsWith(".")) throw `${source} is not a file`;
	const dot = name.lastIndexOf(".");
	const [stem, ext] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ""];
	const taken = (p: string) => p in k.files || p in docx || k.others.includes(p);
	let path = `${FOLDERS.documents}/${name}`;
	for (let n = 2; taken(path); n++) path = `${FOLDERS.documents}/${stem}-${n}${ext}`;
	if (ext === ".docx") docx[path] = [{ heading: 0, text: stem }];
	else if (ext === ".md") k.files[path] = file(`# ${stem}\n`);
	else k.others.push(path);
	const file_ = path.slice(FOLDERS.documents.length + 1);
	return { path, title: ext === ".docx" ? file_.slice(0, -5) : file_ };
}

/**
 * `glossary_add_word`: a line `- word: meaning` under `### Glossary` in `docs/glossary.md`.
 * `known` is the glossary that the specs and the file give now: a word in it is refused.
 */
export function glossaryAdd(
	k: MockKnowledge,
	known: { term: string }[],
	term: string,
	meaning: string,
	click: boolean,
): null {
	if (!click) throw "this change needs the click of a person";
	const [w, m] = [term.trim(), meaning.trim()];
	const plain = (x: string) => x !== "" && x.length <= 500 && !/[\r\n]/.test(x);
	if (!plain(w) || !plain(m) || w.includes(":") || w.length > 80)
		throw "a word has a name with no colon and a meaning, each on one line";
	if (known.some((g) => g.term.toLowerCase() === w.toLowerCase()))
		throw `${w} is already in the glossary`;
	const line = `- ${w}: ${m}\n`;
	const old = k.files[GLOSSARY]?.text;
	let text = `# Glossary\n\n### Glossary\n\n${line}`;
	if (old !== undefined) {
		// The line goes at the end of the `### Glossary` section: the reader stops at the next heading.
		const lines = old.split("\n");
		if (lines.at(-1) === "") lines.pop();
		const i = lines.findIndex((l) => l.trimEnd() === "### Glossary");
		if (i < 0) text = `${lines.join("\n")}\n\n### Glossary\n\n${line}`;
		else {
			const next = lines.findIndex((l, n) => n > i && l.startsWith("#"));
			const end = next < 0 ? lines.length : next;
			let at = i + 1;
			for (let n = i + 1; n < end; n++) if (lines[n]?.trim()) at = n + 1;
			lines.splice(at, 0, line.trimEnd());
			text = `${lines.join("\n")}\n`;
		}
	}
	putText(k.files, GLOSSARY, text, null, old === undefined);
	return null;
}

/** The `doc:` entities and citations of the pages. */
export function knowledgeEntities(k: MockKnowledge): Entity[] {
	return [FOLDERS.handbook, FOLDERS.documents, FOLDERS.slides].flatMap((d) =>
		mdFiles(k, d).map((p) => ({ ref: `doc:${p.path}`, title: p.title, status: null })),
	);
}

export const knowledgeCitations = (k: MockKnowledge): [string, string][] =>
	fileCitations(k.files, (p) => (p.endsWith(".md") ? `doc:${p}` : null));

// ---------------------------------------------------------------- graph

/** `marks` of `shipyard_core::knowledge`. */
function marks(env: Env, changed: Record<string, number>) {
	const cited = new Set(env.citations.filter(([s, t]) => s !== t).map(([, t]) => t));
	const stale = new Set(
		env.citations
			.filter(([s, t]) => (changed[s] ?? 0) > 0 && (changed[t] ?? 0) > (changed[s] ?? 0))
			.map(([s]) => s),
	);
	return (ref: string) => ({ orphan: !cited.has(ref), stale: stale.has(ref) });
}

const kindOf = (ref: string) => ref.slice(0, ref.indexOf(":"));

export function graphGet(k: MockKnowledge, env: Env): KGraph_Serialize {
	const seen = new Set<string>();
	const entities = env.entities.filter((e) => !seen.has(e.ref) && !!seen.add(e.ref));
	const mark = marks(env, k.changed);
	const edges = [...new Set(env.citations.map(([s, t]) => `${s}\n${t}`))]
		.map((e) => e.split("\n") as [string, string])
		.filter(([s, t]) => s !== t && seen.has(s) && seen.has(t))
		.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]))
		.map(([source, target]) => ({ source, target }));
	return {
		nodes: entities
			.map((e) => ({
				ref: e.ref,
				kind: kindOf(e.ref),
				title: e.title,
				status: e.status,
				location: null,
				...mark(e.ref),
			}))
			.sort((a, b) => a.ref.localeCompare(b.ref)),
		edges,
	};
}

const SYMBOLS: [file: string, name: string][] = [
	["src/lib/ipc/mock.ts", "installMockIpc"],
	["src/lib/ipc/mock.ts", "resolve"],
	["src/features/home/home.tsx", "Home"],
	["src/features/home/today.tsx", "Today"],
	["src/lib/query.ts", "useCommand"],
];
const CALLS: [number, number][] = [
	[2, 3],
	[3, 4],
	[2, 4],
	[0, 1],
];

/** The spec that names a file of the mock code. */
const CODE_SPEC: Record<string, string> = { "src/features/home/home.tsx": "spec:home" };

const fileOf = (i: number) => SYMBOLS[i]?.[0] ?? "";
const symbolId = (i: number) => `${fileOf(i)}::${SYMBOLS[i]?.[1]}`;

/** The overview: the files, and the calls between two files counted. */
export function graphCode(k: MockKnowledge): CodeGraph_Serialize {
	if (!k.server) return { state: "off", nodes: [], edges: [], stale: [] };
	if (!k.indexed) return { state: "unindexed", nodes: [], edges: [], stale: [] };
	const files = [...new Set(SYMBOLS.map(([f]) => f))];
	const weight = new Map<string, number>();
	for (const [a, b] of CALLS) {
		if (fileOf(a) === fileOf(b)) continue;
		const key = `${fileOf(a)}\n${fileOf(b)}`;
		weight.set(key, (weight.get(key) ?? 0) + 1);
	}
	// The spec of a file changed after the last change of the file (`stale_code` of the core).
	const stale = files.filter((f) => {
		const at = k.changed[f] ?? 0;
		return at > 0 && (k.changed[CODE_SPEC[f] ?? ""] ?? 0) > at;
	});
	return {
		state: "ready",
		stale,
		nodes: files.map((f) => ({ ref: f, kind: "file", title: f, status: null, location: f })),
		edges: [...weight].map(([key, w]) => {
			const [source = "", target = ""] = key.split("\n");
			return { source, target, weight: w };
		}),
	};
}

/** One file with its symbols and the symbols that call them or that they call. */
export function graphCodeFocus(k: MockKnowledge, file: string): CodeGraph_Serialize {
	if (!k.server) return { state: "off", nodes: [], edges: [], stale: [] };
	const calls = CALLS.filter(([a, b]) => fileOf(a) === file || fileOf(b) === file);
	const used = [...new Set(calls.flat())];
	const files = [...new Set(used.map(fileOf))];
	return {
		state: used.length ? "ready" : "unindexed",
		stale: [],
		nodes: [
			...files.map((f) => ({ ref: f, kind: "file", title: f, status: null, location: f })),
			...used.map((i) => ({
				ref: symbolId(i),
				kind: "symbol",
				title: SYMBOLS[i]?.[1] ?? "",
				status: null,
				location: fileOf(i),
			})),
		],
		edges: [
			...used.map((i) => ({ source: fileOf(i), target: symbolId(i), weight: 1 })),
			...calls.map(([a, b]) => ({ source: symbolId(a), target: symbolId(b), weight: 1 })),
		],
	};
}

export function graphCodeIndex(k: MockKnowledge): null {
	// The app adds and starts a server that is missing or off, for this one call.
	k.indexed = true;
	k.server = true;
	return null;
}

export function explainContext(env: Env, entity: string): ExplainContext_Serialize {
	const ref = entity.trim().replace(/^@/, "");
	const known = env.resolve(ref);
	const found = known?.state === "resolved";
	const near = found
		? [
				...new Set(env.citations.flatMap(([s, t]) => (s === ref ? [t] : t === ref ? [s] : []))),
			].sort()
		: [];
	const refs = [known, ...near.map((r) => env.resolve(r))].filter(
		(r): r is Resolved_Serialize => r != null,
	);
	return { entity: ref, found, refs };
}

// ---------------------------------------------------------------- slides

export function themeGet(k: MockKnowledge): ThemeView_Serialize {
	const f = k.files[THEME];
	if (!f) return { value: { ...THEME_DEFAULT }, readOnly: false, stamp: null };
	const raw = parse(f.text) ?? {};
	const readOnly = Number(raw.version ?? 1) > VERSION;
	return { value: { ...THEME_DEFAULT, ...raw }, readOnly, stamp: f.stamp };
}

export function themeSet(
	k: MockKnowledge,
	theme: DeckTheme_Deserialize,
	stamp: string | null,
): Written_Serialize {
	if (themeGet(k).readOnly) throw "the file was written by a newer version";
	for (const c of [theme.background, theme.text, theme.accent])
		if (c !== undefined && !/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c)) throw `not a colour: ${c}`;
	const text = stringify({ ...THEME_DEFAULT, ...theme, version: VERSION }, YAML);
	return putText(k.files, THEME, text, stamp, !k.files[THEME]);
}

/** `parse_deck`: a line of `---` outside a code fence starts a slide. */
export function slideParse(text: string): Deck {
	const slides: string[] = [""];
	let fenced = false;
	for (const line of text.split("\n")) {
		if (line.trimStart().startsWith("```")) fenced = !fenced;
		if (!fenced && line.trimEnd() === "---") slides.push("");
		else slides[slides.length - 1] += `${line}\n`;
	}
	const kept = slides.map((s) => s.trim()).filter(Boolean);
	const title =
		kept
			.flatMap((s) => s.split("\n"))
			.find((l) => l.startsWith("# "))
			?.slice(2)
			.trim() || "deck";
	return { title, slides: kept };
}

// ---------------------------------------------------------------- dashboards

const dashPath = (name: string) => {
	if (!name || slugOf(name) !== name) throw `not a dashboard name: ${name}`;
	return `${DASH}/${name}.yaml`;
};

const loadDash = (text: string) => {
	const raw = parse(text) ?? {};
	return {
		value: { version: VERSION, title: "", tiles: [], ...raw } as Dashboard_Serialize,
		readOnly: Number(raw.version ?? 1) > VERSION,
	};
};

export function dashboardList(k: MockKnowledge): DashEntry[] {
	return Object.entries(k.files)
		.filter(([p]) => p.startsWith(`${DASH}/`) && p.endsWith(".yaml"))
		.map(([p, f]) => {
			const slug = p.slice(DASH.length + 1, -".yaml".length);
			const l = loadDash(f.text);
			return { slug, title: l.value.title || slug, readOnly: l.readOnly };
		})
		.sort((a, b) => a.slug.localeCompare(b.slug));
}

export function dashboardGet(k: MockKnowledge, name: string): DashView_Serialize {
	const t = readText(k.files, dashPath(name));
	return { ...loadDash(t.text), stamp: t.stamp };
}

export function dashboardSave(
	k: MockKnowledge,
	name: string,
	dashboard: Dashboard_Deserialize,
	stamp: string | null,
): Written_Serialize {
	const path = dashPath(name);
	const old = k.files[path];
	if (old && loadDash(old.text).readOnly) throw "the file was written by a newer version";
	const tiles = dashboard.tiles ?? [];
	const ids = new Set<string>();
	for (const t of tiles) {
		if (!TILES.includes(t.kind)) throw `unknown tile: ${t.kind}`;
		if (t.chart && !CHARTS.includes(t.chart)) throw `unknown chart: ${t.chart}`;
		if ((t.limit ?? 0) > 50) throw "a tile shows at most 50 rows";
		if (ids.has(t.id)) throw `tile id used twice: ${t.id}`;
		ids.add(t.id);
	}
	const text = stringify({ version: VERSION, title: dashboard.title ?? "", tiles }, YAML);
	return putText(k.files, path, text, stamp, !old);
}

export function dashboardDelete(k: MockKnowledge, name: string, stamp: string): Written_Serialize {
	const path = dashPath(name);
	const t = readText(k.files, path);
	if (loadDash(t.text).readOnly) throw "the file was written by a newer version";
	if (t.stamp !== stamp) return { conflict: true, stamp: t.stamp };
	delete k.files[path];
	return { conflict: false, stamp: null };
}

export function dashboardTile(env: Env, kind: string): TileData_Serialize {
	if (!TILES.includes(kind)) throw `unknown tile: ${kind}`;
	const statuses = env.tiles[kind];
	if (!statuses) return { kind, columns: [], rows: [], cut: false, off: kind };
	const counts = new Map<string, number>();
	for (const s of statuses) counts.set(s, (counts.get(s) ?? 0) + 1);
	const rows = [...counts]
		.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
		.map(([l, n]) => [l, String(n)]);
	return {
		kind,
		columns: [kind === "estimates" ? "sheet" : "status", "count"],
		rows: rows.slice(0, TILE_ROWS),
		cut: rows.length > TILE_ROWS,
		off: null,
	};
}

// ---------------------------------------------------------------- learn

const RANK: Record<string, number> = { model: 0, adr: 1, spec: 2 };

/** `path_order` and `glossary` of `shipyard_core::knowledge`. */
export function learnGet(env: Env): Learn {
	const step = (e: Entity) => ({ ref: e.ref, kind: kindOf(e.ref), title: e.title });
	const path = env.entities
		.filter((e) => kindOf(e.ref) in RANK && !e.ref.includes("#"))
		.map(step)
		.sort(
			(a, b) =>
				(RANK[a.kind] ?? 9) - (RANK[b.kind] ?? 9) ||
				a.ref.slice(a.kind.length + 1).localeCompare(b.ref.slice(b.kind.length + 1)),
		)
		.filter((s, i, all) => all.findIndex((o) => o.ref === s.ref) === i);
	const seen = new Set<string>();
	const glossary: Learn["glossary"] = [];
	for (const [spec, text] of env.specs) {
		let inside = false;
		for (const line of text.split("\n")) {
			if (line.startsWith("#")) {
				inside = line.trimEnd() === "### Glossary";
				continue;
			}
			const item = line.trim().replace(/^[-*]\s*/, "");
			const at = item.indexOf(":");
			if (!inside || at < 0) continue;
			const term = item.slice(0, at).trim().replace(/`/g, "");
			const meaning = item.slice(at + 1).trim();
			if (term && meaning && !seen.has(term.toLowerCase())) {
				seen.add(term.toLowerCase());
				glossary.push({ term, meaning, spec });
			}
		}
	}
	glossary.sort((a, b) => a.term.toLowerCase().localeCompare(b.term.toLowerCase()));
	return { path, glossary };
}

// ---------------------------------------------------------------- exports

export function checkExport(path: string, ext: string) {
	if (!path.startsWith("/") || path.endsWith("/")) throw "the path is not an absolute file path";
	if (!path.toLowerCase().endsWith(`.${ext}`)) throw `the file is not a .${ext} file`;
}

export const checkTitles = (text: ExportText, n: number) => {
	if (text.sections.length !== n) throw `expected ${n} section titles`;
};

/** A text report is a Word file, a Markdown file or a PDF: the extension of the path picks it. */
export function checkTextPath(path: string) {
	const ext = path.split(".").pop()?.toLowerCase() ?? "";
	if (!["docx", "md", "pdf"].includes(ext)) throw "the file is not a .docx or .md or .pdf file";
	checkExport(path, ext);
}

export function exportDossier(
	k: MockKnowledge,
	text: ExportText,
	views: ViewImage[],
	path: string,
): null {
	checkTitles(text, 5);
	checkTextPath(path);
	k.exported.push({ kind: "dossier", path, views });
	return null;
}

/** The Mermaid diagrams that the dossier renders: one is enough to run the render path. */
export const exportDiagrams = (): DiagramSource[] => [
	{ title: "Run states", source: "graph TD\n  A --> B" },
];

export function exportFunctional(k: MockKnowledge, text: ExportText, path: string): null {
	checkTitles(text, 4);
	checkTextPath(path);
	k.exported.push({ kind: "functional", path });
	return null;
}

export function exportSheet(
	k: MockKnowledge,
	_text: ExportText,
	_sheets: SheetIn[],
	path: string,
): null {
	checkExport(path, "xlsx");
	k.exported.push({ kind: "sheet", path });
	return null;
}

/** `doc_docx_list`: the Word files and the other files of the documents folder. */
export const docOthers = (k: MockKnowledge): PageEntry[] =>
	k.others.map((path) => ({ path, title: path.slice(FOLDERS.documents.length + 1) }));
