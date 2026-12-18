import { mockIPC } from "@tauri-apps/api/mocks";
import { classify } from "@/lib/i18n/errors";
import { seedNotices } from "@/lib/notifications/seed";
import { writeView } from "@/lib/shell/view-state";
import type {
	Access,
	AuditLine_Serialize,
	BacklinkGroup_Serialize,
	Capabilities,
	Connection_Serialize,
	ConnectionDraft_Deserialize,
	ConnectionKind,
	commands,
	Finding_Serialize,
	LanguagePack,
	Level,
	OsPermission,
	Overrides_Serialize,
	Prefs_Serialize,
	ProjectEntry_Serialize,
	ProjectFile_Serialize,
	ProjectOutcome_Serialize,
	Resolved_Serialize,
	Right,
	RightsPerson_Serialize,
	SearchHit_Serialize,
	TeamRole,
	TestOutcome,
	ThemeFile_Serialize,
} from "./bindings";
import * as ap from "./mock-agent-pr";
import {
	catalog,
	type MockAgents,
	mcpAddCustom,
	mcpCustomPaste,
	mcpServer,
	mcpStart,
	mcpState,
	provider,
	providerAdd,
	providerEdit,
	providerTest,
	seedAgents,
	seedAgentsDemo,
} from "./mock-agents";
import * as ai from "./mock-assistant";
import * as bs from "./mock-bootstrap";
import {
	codeBlame,
	codeBlob,
	codeBranchCreate,
	codeBranchDelete,
	codeBranches,
	codeBranchMerge,
	codeBranchRebase,
	codeBranchSwitch,
	codeCommit,
	codeCommitDetail,
	codeCommitDiff,
	codeDiff,
	codeDiscard,
	codeFileList,
	codeFileRead,
	codeLastChange,
	codeLog,
	codeMergeAbort,
	codePull,
	codePush,
	codeRebaseAbort,
	codeRebaseContinue,
	codeResolve,
	codeStage,
	codeStashApply,
	codeStashDrop,
	codeStashList,
	codeStashPush,
	codeStatus,
	codeUnstage,
	codeWatchIntervalSet,
	conflictToFactory,
	DEMO_REVIEW_FINDING,
	filesAction,
	type MockCode,
	seedCode,
	seedDemoCode,
} from "./mock-code";
import * as ch from "./mock-code-host";
import * as cp from "./mock-code-prs";
import * as cs from "./mock-compass-setup";
import * as cr from "./mock-creator";
import * as dv from "./mock-delivery";
import * as deliveryActions from "./mock-delivery-actions";
import * as design from "./mock-design";
import * as dr from "./mock-doctor";
import * as ea from "./mock-estimate-agent";
import * as ex from "./mock-extensions";
import * as xt from "./mock-extras";
import * as fx from "./mock-factory";
import { features } from "./mock-features";
import * as fl from "./mock-feedback-log";
import * as kw from "./mock-knowledge";
import * as lg from "./mock-languages";
import * as lrn from "./mock-learning";
import * as mc from "./mock-machine";
import * as mt from "./mock-mcp-tools";
import { cards, chainGate, seedLinks, seedNotes } from "./mock-overview";
import { keySave, localAdd, openrouterSignIn } from "./mock-providers";
import { parseRef } from "./mock-refs";
import { linkChanges, rewriteLinks } from "./mock-rename";
import * as rp from "./mock-reports";
import * as rv from "./mock-review";
import { SUGGESTION, scopesOf, tokenPage } from "./mock-setup";
import * as specs from "./mock-specs";
import {
	allowRecipePr,
	automationGet,
	automationSave,
	importConfirm,
	importPlan,
	type MockSync,
	seedSync,
	adopt as syncAdopt,
	syncItems,
	link as syncLink,
	syncNow,
	syncState,
	unlink as syncUnlink,
} from "./mock-sync";
import * as th from "./mock-themes";
import * as tb from "./mock-tile-build";
import * as work from "./mock-work";

/** The files that the demo project has not pushed yet. */
const DEMO_UNPUSHED = ["docs/openspec/changes/add-auth/spec.md"];

type Bindings = typeof commands;
// A command with a Result returns its data in the mock. The generated wrapper adds the Result.
type Out<F> = F extends (...a: never[]) => Promise<infer P>
	? [Extract<P, { status: "ok" }>] extends [never]
		? P
		: P extends { status: "ok"; data: infer D }
			? D
			: never
	: never;
type Handlers = {
	[K in keyof Bindings]: (
		...args: Parameters<Bindings[K]>
	) => Out<Bindings[K]> | Promise<Out<Bindings[K]>>;
};

const NO_OVERRIDES: Overrides_Serialize = {
	theme: null,
	density: null,
	contrast: null,
	accent: null,
	remoteWatch: null,
	notifications: null,
	profileRole: null,
	profileTabs: null,
	hiddenTabs: null,
	readOnly: null,
	pageModes: null,
	assignments: null,
};

type State = {
	prefs: Prefs_Serialize;
	/** The theme library, and the theme files that an export wrote, by path. */
	themes: ThemeFile_Serialize[];
	exportedThemes: Record<string, ThemeFile_Serialize>;
	/** The language library, and the language files that an export wrote, by path. */
	languages: LanguagePack[];
	exportedLanguages: Record<string, LanguagePack>;
	/** The git e-mail of the person, for the profile assignment. */
	email?: string | null;
	/**
	 * The person of `rightsGet`. Without it the team file decides: no admin gives each right.
	 * Without `access`, each area is `read` and the rights give `write`.
	 */
	person?: MockPerson;
	/** The lines of `rightsAuditTail`. */
	audit?: AuditLine_Serialize[];
	projects: ProjectEntry_Serialize[];
	files: Record<string, ProjectFile_Serialize>;
	fixed: string[];
	/** The folder that the next picker returns. Without it the picker walks `FOLDERS`. */
	nextFolder?: string;
	/** The path of the next file dialog (a workbook). */
	nextFile?: string;
	/** The system that `app_info` reports. A test sets "macos" to turn the PDF choice on. */
	platform?: string;
	cursor: number;
	confirm: boolean;
	/** The questions that the app asked with `confirmDialog`, oldest first. */
	asked: string[];
	connections: Connection_Serialize[];
	/** The pages that the app opened in the browser: the token pages. */
	openedPages: string[];
	/** The logins of the gh and glab tools on this machine, and the hosts that refuse their token. */
	logins: { tool: string; host: string; user: string }[];
	refusedLogins: string[];
	/** The keychain. No command returns a value from it: the tests read it to prove a write. */
	secrets: Record<string, string>;
	/** The working copy of the active project. Seeded on first use. */
	code?: MockCode;
	/** The demo pull requests, reports and fake terminal of Code. Seeded on first use. */
	prs?: cp.MockPrs;
	agentPr?: ap.MockAgentPr;
	estimateAgent?: ea.MockEstimateAgent;
	agents: MockAgents;
	/** The mirror of the fake tracker, the automation file and the ticks. */
	sync: MockSync;
	/** The team, the sheets, the plan, the time entries and the worklogs of the Work space. */
	work: work.MockWork;
	/** The files of the Design space: diagrams, models, contracts, ADRs, flows and screens. */
	design: design.MockDesign;
	/** The files of the Specs space: changes, specs, questions and test plans. */
	specs: specs.MockSpecs;
	/** The runs, questions, approvals, workflows, roles and tiers of the factory. */
	factory: fx.MockFactory;
	/** The assistant threads, their worktrees and the project defaults. */
	assistant: ai.MockAssistant;
	/** The handbook, documents, decks, dashboards and the code index of the Knowledge space. */
	knowledge: kw.MockKnowledge;
	/** The feeds, learning paths and progress of Knowledge / Learn. */
	learning: lrn.MockLearning;
	/** The compass entries, roles, catalog, plugin and child projects of the Extensions views. */
	extensions: ex.MockExtensions;
	/** The personas, the work split by profile and the tickets config. */
	delivery: dv.MockDelivery;
	/** The origin, the editor launches and the browser sign-ins. */
	deliveryActions: deliveryActions.MockDeliveryActions;
	/** The system notifications that the app asked for. */
	os: { title: string; body: string }[];
	/** The OS permissions, as on a Mac that never asked. */
	permissions: OsPermission[];
	/** The labels of the last native menu. */
	menu: Record<string, string>;
	/** The Orca terminals that a click brought forward. */
	orcaOpened: string[];
	/** The client exports that were written, the change requests and the outside terminal starts. */
	reports: rp.MockReports;
	/** The AI sessions and spend of this computer. */
	machine: mc.MockMachine;
	/** The Doctor tools and ledger, and the MCP server for outside agents. */
	doctor: dr.MockDoctor;
	bootstrap: bs.MockBootstrap;
	log: fl.MockLog;
	/** The auto-commit option of the active project, the work in flight and the close answer. */
	autoCommit: boolean;
	inFlight: { runs: number; turns: number; drafts: number };
	closed: boolean;
	/** Whether Codex trusts the project folder. */
	codexTrusted: boolean;
	/** Pictures, Figma, git extras and the live trace of the assistant. */
	extras: xt.MockExtras;
	/** The chain acknowledgements and the Word files. Seeded on first use. */
	review?: rv.MockReview;
};

const RELEASE_URL = "https://api.github.com/repos/me-cedric/Shipyard/releases/latest";

const FOLDERS = ["/mock/alpha", "/mock/beta", "/mock/gamma"];

/**
 * The project that the browser build opens first. It has a Linear tracker, an imported mirror and
 * the seeded team, sheets and time, so a reviewer reaches every space with one click. Tests and
 * the e2e build run without it (`installMockIpc`).
 */
export const DEMO_FOLDER = "/mock/demo";
let demo = false;

const DEFAULT_PATHS = {
	decisions: "docs/decisions",
	questions: "docs/delivery/questions",
	specs: "docs/openspec",
};

const fresh = (): State => ({
	prefs: {
		theme: "light",
		density: "default",
		contrast: "default",
		role: "none",
		sidebarOpen: true,
		lang: null,
		releaseUrl: RELEASE_URL,
		assistantWidth: 400,
		assistantSide: "right",
		notifyOff: [],
		seenVersion: null,
		shortcuts: {},
		uiFont: "",
		codeFont: "",
		terminalShell: "",
		terminalFont: "",
		terminalApp: "",
		terminalFontSize: 13,
		defaultAgent: "",
		defaultModel: "",
		autoUpdateCheck: true,
		releaseChannel: "stable",
		sound: true,
		promptLang: "",
		diagramFormat: "",
		accent: null,
		navSide: "left",
		drawerSide: "left",
		showAllPages: false,
		dateFormat: "",
		closePush: false,
		terminalDock: "bottom",
		panelSizes: {},
		todaySeen: 0,
		startSkipped: [],
		uiScale: 16,
		tray: true,
		motion: "system",
		focusRing: "keyboard",
		focusWidth: 2,
		// The tour opens by itself on a fresh install; the mock starts after it so other tests see the app.
		tourSeen: true,
		permissionsAsked: [],
		customTheme: "",
		langPack: "",
	},
	projects: [],
	files: {},
	fixed: [],
	cursor: 0,
	confirm: true,
	asked: [],
	connections: [],
	openedPages: [],
	logins: [],
	refusedLogins: [],
	secrets: {},
	agents: seedAgents(),
	sync: seedSync(),
	work: work.seedWork(),
	design: design.seedDesign(),
	specs: specs.seedSpecs(),
	factory: fx.seedFactory(),
	assistant: ai.seedAssistant(),
	knowledge: kw.seedKnowledge(),
	learning: lrn.seedLearning(),
	extensions: ex.seedExtensions(),
	themes: [],
	exportedThemes: {},
	languages: [],
	exportedLanguages: {},
	delivery: dv.seedDelivery(),
	deliveryActions: deliveryActions.seedDeliveryActions(),
	os: [],
	permissions: [
		{ kind: "notifications", state: "notAsked", settings: true },
		{ kind: "files", state: "notAsked", settings: true },
	],
	orcaOpened: [],
	reports: rp.seedReports(),
	menu: {},
	machine: mc.seedMachine(),
	doctor: dr.seedDoctor(),
	bootstrap: bs.seedBootstrap(),
	log: fl.seedLog(),
	autoCommit: false,
	inFlight: { runs: 0, turns: 0, drafts: 0 },
	closed: false,
	codexTrusted: false,
	extras: xt.seedExtras(),
});

let state = fresh();

/** Resets the mock state. Tests call it before each case. */
export function resetMock(patch: Partial<State> = {}) {
	state = { ...fresh(), ...patch };
}

export const mockState = () => state;

export function pickMock(): string | null {
	// The demo comes once, first. The next pick walks the folders as before.
	const first = demo && !state.projects.some((p) => p.path === DEMO_FOLDER) ? DEMO_FOLDER : null;
	const f = state.nextFolder ?? first ?? FOLDERS[state.cursor++ % FOLDERS.length] ?? null;
	state.nextFolder = undefined;
	return f;
}

/** The file picker of the mock: the path that a test names, or a workbook. Each name is used once. */
export function pickFileMock(): string | null {
	// The demo workbook has one row that Shipyard refuses.
	const f = state.nextFile ?? (demo ? "/mock/costing-bad.xlsx" : "/mock/costing.xlsx");
	state.nextFile = undefined;
	return f;
}

/** The app picker of the mock: a fixed fake app. */
export function pickAppMock(): string | null {
	return "/Applications/Fake Term.app";
}

/** The save dialog of the mock: the path that a test names, `""` for Cancel, or `fallback`. */
export function saveMock(fallback: string): string | null {
	const f = state.nextFile ?? fallback;
	state.nextFile = undefined;
	return f || null;
}

export const confirmMock = (message?: string) => {
	if (message !== undefined) state.asked.push(message);
	return state.confirm;
};

// The refs of the app come from the repository files. The mock reads its seeded files.
const entities = () => [
	...design.designEntities(state.design),
	...specs.specsEntities(state.specs),
	...kw.knowledgeEntities(state.knowledge),
];
const citations = (): [string, string][] => [
	...design.designCitations(state.design),
	...specs.specsCitations(state.specs),
	...kw.knowledgeCitations(state.knowledge),
];
const COVERED = ["adr", "q", "change", "spec", "wf", "doc"];

const active = () => state.projects.find((p) => p.active);

/** The working copy of the active project. Without a project the Code commands fail as the real ones do. */
/** A file action of the drawer: the read-only lock and the click, then the mock working copy. */
function fileWrite(
	kind: "file" | "folder" | "rename" | "delete",
	path: string,
	click: boolean,
	to?: string,
) {
	if (active()?.overrides.readOnly === true) throw "the profile of this project is read only";
	if (
		(kind === "rename" || kind === "delete") &&
		rv.moveFile(
			[state.specs.files, state.knowledge.files, state.design.files, review().docx],
			kind,
			path,
			to,
			click,
		)
	)
		return null;
	filesAction(code(), click, kind, path, to);
	return null;
}

const fileMaps = () => [
	state.specs.files,
	state.knowledge.files,
	state.design.files,
	review().docx,
];

/** A rename with links: the file moves, then the other mock files name the new path. */
function renameLinks(from: string, to: string, click: boolean) {
	fileWrite("rename", from, click, to);
	rewriteLinks(fileMaps(), from, to);
	return `doc:${to}`;
}

function review(): rv.MockReview {
	state.review ??= rv.seedReview();
	return state.review;
}

function code(): MockCode {
	if (!active()) throw "no active project";
	state.code ??= active()?.path === DEMO_FOLDER ? seedDemoCode() : seedCode();
	return state.code;
}

function agentPr(): ap.MockAgentPr {
	if (!state.agentPr) {
		state.agentPr = ap.seedAgentPr();
		// The demo shows one waiting review comment on an open pull request.
		const open =
			active()?.path === DEMO_FOLDER ? prs().pulls.find((x) => x.number === 144) : undefined;
		if (open)
			state.agentPr.reviews[`${open.number}-${open.headSha}`] = {
				number: open.number,
				title: open.title,
				headSha: open.headSha,
				summary: "One line needs a second look.",
				verdict: "comment",
				findings: [{ ...DEMO_REVIEW_FINDING }],
				dropped: 0,
				posted: false,
				auto: false,
			};
	}
	state.agentPr.stopped = fx.killSwitchGet(state.factory);
	return state.agentPr;
}

/**
 * The mock of `reveal_path` and `open_default`: the same refusals as the Rust check, no folder test.
 * A path is allowed in the project, or when an export wrote it.
 */
const localPath = (path: string) => {
	const wrote = [...state.reports.exported, ...state.knowledge.exported].some(
		(e) => e.path === path,
	);
	const project = active()?.path;
	const inside =
		!path.startsWith("/") ||
		(project !== undefined && path.startsWith(`${project}/`)) ||
		path.startsWith(`${xt.DATA_PATH}/`);
	if (!path || path.startsWith("-") || path.split("/").includes("..") || !(wrote || inside))
		throw `path not allowed: ${path}`;
	return null;
};

const estimateAgent = () => (state.estimateAgent ??= ea.seedEstimateAgent());

const readOnly = () => active()?.overrides.readOnly === true;

function prs(): cp.MockPrs {
	if (!active()) throw "no active project";
	state.prs ??= cp.seedPrs();
	return state.prs;
}

/** The connection ids that the engine of the active project polls: the tracker, then the forge. */
function syncSources(): string[] {
	const p = active();
	const c = p ? state.files[p.id]?.connections : undefined;
	if (!c?.tracker || !state.connections.some((x) => x.id === c.tracker)) return [];
	return [
		c.tracker,
		...(c.forge && state.connections.some((x) => x.id === c.forge) ? [c.forge] : []),
	];
}

/** The mirror with the team handle of each assignee, as `sync_items` gives it. */
const memberRows = () =>
	state.sync.mirror.map((t) => ({ ...t, member: work.handleOf(state.work, t.assignee) }));

function resolve(text: string): Resolved_Serialize | null {
	const parsed = parseRef(text);
	if (!parsed) return null;
	const base = { ref: text, kind: parsed.kind, title: null, status: null, location: null };
	const project = state.projects.find((p) => `project:${p.id}` === text);
	if (project)
		return {
			...base,
			state: "resolved",
			title: project.name,
			status: project.state,
			location: project.path,
		};
	const conn = state.connections.find((c) => `conn:${c.id}` === text);
	if (conn)
		return {
			...base,
			state: "resolved",
			title: conn.name,
			status: `${conn.kind}: ${conn.state}`,
			location: null,
		};
	// The mirror gives `wi:` entities (`add-sync` REQ-016).
	const wi = text.startsWith("wi:") ? state.sync.mirror.find((t) => `wi:${t.key}` === text) : null;
	if (wi)
		return { ...base, state: "resolved", title: wi.title, status: wi.status, location: wi.url };
	const owned = active() ? work.workEntities(state.work).find((e) => e.ref === text) : undefined;
	if (owned)
		return { ...base, state: "resolved", title: owned.title, status: owned.status, location: null };
	const hit = active() ? entities().find((e) => e.ref === text) : undefined;
	if (hit)
		return { ...base, state: "resolved", title: hit.title, status: hit.status, location: null };
	return { ...base, state: active() && COVERED.includes(parsed.kind) ? "broken" : "unresolved" };
}

/** What the Knowledge commands read from the other mocks: the whole graph and the tile sources. */
function knowledgeEnv(): kw.Env {
	need(state.knowledge);
	const owned = work.workEntities(state.work);
	const mirror = state.sync.mirror;
	const statuses = (kind: string, all = false) =>
		[...entities(), ...owned]
			.filter((e) => e.ref.startsWith(`${kind}:`) && (all || !e.ref.includes("#")))
			.map((e) => e.status ?? "-");
	const project = active()?.id ?? null;
	return {
		entities: [
			...entities(),
			...owned,
			...mirror.map((t) => ({ ref: `wi:${t.key}`, title: t.title, status: t.status })),
		],
		citations: [...citations(), ...work.workCitations(state.work, memberRows())],
		resolve,
		specs: Object.entries(state.specs.files)
			.map(([p, f]) => [/\/specs\/([^/]+)\/spec\.md$/.exec(p)?.[1], f.text] as const)
			.filter((x): x is readonly [string, string] => !!x[0])
			.map(([cap, text]) => [`spec:${cap}`, text] as [string, string])
			.concat(
				state.knowledge?.files[kw.GLOSSARY]
					? [[`doc:${kw.GLOSSARY}`, state.knowledge.files[kw.GLOSSARY]?.text ?? ""]]
					: [],
			),
		tiles: {
			work: mirror.map((t) => t.status),
			runs: fx.runsList(state.factory, project).map((r) => r.state),
			questions: statuses("q"),
			specs: statuses("spec"),
			estimates: owned
				.filter((e) => /^est:[^#]+#/.test(e.ref))
				.map((e) => e.ref.slice(4).split("#")[0] ?? ""),
			quality: null,
			impact: null,
		},
	};
}

function backlinks(text: string): BacklinkGroup_Serialize[] {
	if (!active()) return [];
	const groups = new Map<string, { source: string; title: string | null }[]>();
	const owned = [...entities(), ...work.workEntities(state.work)];
	const cites = [...citations(), ...work.workCitations(state.work, memberRows())];
	for (const [source, target] of cites) {
		if (target !== text) continue;
		const kind = source.slice(0, source.indexOf(":"));
		const title =
			owned.find((e) => e.ref === source)?.title ??
			state.sync.mirror.find((t) => `wi:${t.key}` === source)?.title ??
			null;
		const items = groups.get(kind) ?? [];
		if (!items.some((i) => i.source === source)) groups.set(kind, [...items, { source, title }]);
	}
	return [...groups]
		.sort(([a], [b]) => a.localeCompare(b))
		.map(([kind, items]) => ({ kind, count: items.length, items }));
}

/** The text with the first match between the marks of the index (control characters). */
function mark(text: string, q: string): string {
	const i = text.toLowerCase().indexOf(q);
	return `${text.slice(0, i)}\u0002${text.slice(i, i + q.length)}\u0003${text.slice(i + q.length)}`;
}

function search(query: string, limit: number): SearchHit_Serialize[] {
	const q = query.trim().toLowerCase();
	if (!q || !active()) return [];
	const all = [
		...entities().map((e) => [e.ref, e] as const),
		...work.workEntities(state.work).map((e) => [e.ref, e] as const),
		...state.sync.mirror.map((t) => [`wi:${t.key}`, t] as const),
	];
	const hits = all.flatMap(([ref, e]) => {
		const byRef = ref.toLowerCase().includes(q);
		return byRef || e.title.toLowerCase().includes(q)
			? [
					{
						rank: byRef ? 0 : 1,
						hit: {
							ref,
							kind: ref.slice(0, ref.indexOf(":")),
							title: e.title,
							// The marks of the index: control characters around the matched text.
							snippet: byRef ? null : mark(e.title, q),
						},
					},
				]
			: [];
	});
	return hits
		.sort((a, b) => a.rank - b.rank || a.hit.ref.localeCompare(b.hit.ref))
		.slice(0, limit)
		.map((h) => h.hit);
}

const deriveKey = (name: string) => {
	const key = name
		.replace(/[^a-z0-9]/gi, "")
		.toUpperCase()
		.slice(0, 6);
	return /^[A-Z]/.test(key) ? key : `P${key}`.slice(0, 6);
};

/** A tracker connection, a project file that names it, and the backlog in the mirror. */
function seedDemo(p: ProjectEntry_Serialize) {
	const id = "demo-tracker";
	state.connections.push({
		id,
		name: "Demo issue tracker",
		group: "tracker",
		kind: "linear",
		url: "",
		user: null,
		secret: true,
		state: "untested",
		scopes: [],
		capabilities: FLAGS.linear,
	});
	state.secrets[id] = "demo";
	// The menu bar panel shows the sync chip once a tick ran.
	state.sync.lastOk[id] = Math.floor(Date.now() / 1000);
	// In the demo build the recipe of a feature has a budget, so that "Fix all with an agent" can start.
	const feature = state.factory.workflows.feature;
	if (demo && feature && !feature.includes("budget_usd"))
		state.factory.workflows.feature = feature.replace("limits:\n", "limits:\n  budget_usd: 3\n");
	state.files[p.id] = {
		name: p.name,
		key: p.key,
		paths: DEFAULT_PATHS,
		defaultWorkflow: null,
		gates: [],
		connections: { tracker: id, trackerScope: "ACME" },
	};
	importPlan(state.sync);
	importConfirm(state.sync);
	ai.seedDemoThread(state.assistant, p.id);
	// A join request and two changes of rights, for the team page.
	const at = 1_794_000_000;
	state.audit = [
		{
			time: at,
			member: "ada",
			found: "email",
			right: "project.settings",
			what: "rights_roles_save",
			target: "",
			result: "allowed",
		},
		{
			time: at + 86_400,
			member: "ada",
			found: "email",
			right: "work.edit",
			what: "work_transition",
			target: "ACME-2",
			result: "allowed",
		},
		{
			time: at + 172_800,
			member: null,
			found: "unknown",
			right: "project.settings",
			what: "work_team_join",
			target: "shipyard/join-zed",
			result: "requested",
		},
	];
	// The Pinned and Opened last cards of Library show only with data.
	writeView(p.id, "library/pins", ["constitution"]);
	writeView(p.id, "library/recent", ["capabilities", "architecture"]);
	seedAgentsDemo(state.agents);
	specs.seedDemoSpecs(state.specs);
	// Two colour tokens, so that Design of a feature shows its token rows.
	if (state.design)
		state.design.files["src/tokens.css"] = {
			text: ":root { --accent: #2557e6; --text: #12141a; }",
			stamp: "1",
		};
}

const outcome = (
	status: ProjectOutcome_Serialize["status"],
	message: string | null,
	project: ProjectEntry_Serialize | null = null,
): ProjectOutcome_Serialize => ({ status, project, message });

function activate(path: string, name: string, key: string): ProjectOutcome_Serialize {
	let entry = state.projects.find((p) => p.path === path);
	if (!entry) {
		let id = key.toLowerCase();
		for (let n = 2; state.projects.some((p) => p.id === id); n++) id = `${key.toLowerCase()}-${n}`;
		entry = {
			id,
			name,
			key,
			path,
			state: "clean",
			active: false,
			lastUsed: 0,
			lastView: null,
			overrides: { ...NO_OVERRIDES },
		};
		state.projects.push(entry);
	}
	for (const p of state.projects) p.active = p === entry;
	entry.lastUsed = Math.floor(Date.now() / 1000);
	return outcome("opened", null, entry);
}

/** The project file of the active project, with the defaults when nothing was saved. */
function fileOf(p: ProjectEntry_Serialize): ProjectFile_Serialize {
	return (
		state.files[p.id] ?? {
			name: p.name,
			key: p.key,
			paths: DEFAULT_PATHS,
			defaultWorkflow: null,
			gates: [],
		}
	);
}

/**
 * The only tracker connection becomes the tracker of the active project, and the only code host
 * its code host (the rule of `auto_link`; the mock has no origin remote to match).
 */
function autoLink() {
	const p = active();
	if (!p) return;
	const file = fileOf(p);
	const only = (group: "tracker" | "forge") => {
		const rows = state.connections.filter((c) => c.group === group);
		return rows.length === 1 ? rows[0] : undefined;
	};
	const tracker = file.connections?.tracker ? undefined : only("tracker");
	const forge = file.connections?.forge ? undefined : only("forge");
	if (!tracker && !forge) return;
	state.files[p.id] = {
		...file,
		connections: {
			...file.connections,
			...(tracker && { tracker: tracker.id }),
			...(forge && { forge: forge.id }),
		},
	};
}

const FIX_CONTENT = "# OS files\n.DS_Store\n._*\nThumbs.db\nDesktop.ini\n";
const FINDINGS: Finding_Serialize[] = [
	{
		id: "ignore-missing",
		group: "compliance",
		severity: "info",
		code: "ignore-missing",
		detail: null,
		source: null,
		fix: { kind: "write", path: ".gitignore", content: FIX_CONTENT },
	},
	{
		id: "ref-broken:adr:0009>spec:auth",
		group: "refs",
		severity: "warning",
		code: "ref-broken",
		detail: "adr:0009",
		source: "spec:auth",
		fix: { kind: "open", target: "spec:auth" },
	},
];

// The flags of each product. The real command returns them from `shipyard-core`.
const ALL_FLAGS: Capabilities = {
	hierarchy: true,
	transitions: true,
	labels: true,
	comments: true,
	timeTracking: true,
	assignee: true,
};
const FLAGS: Record<ConnectionKind, Capabilities> = {
	"jira-cloud": ALL_FLAGS,
	"jira-data-center": ALL_FLAGS,
	"azure-dev-ops": ALL_FLAGS,
	github: { ...ALL_FLAGS, hierarchy: false, timeTracking: false },
	gitlab: { ...ALL_FLAGS, hierarchy: false },
	linear: { ...ALL_FLAGS, timeTracking: false },
};
const FORGE_KINDS: ConnectionKind[] = ["github", "gitlab", "azure-dev-ops"];

const slug = (name: string, kind: string) => {
	const s = name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 40)
		.replace(/-+$/, "");
	return s || kind;
};

/** The checks of `connections_add` and `connections_edit`: the same rules as the Rust adapters. */
function checkDraft(d: ConnectionDraft_Deserialize) {
	if (!d.name.trim()) throw "the name needs 1 to 60 characters";
	if (d.group === "forge" && !FORGE_KINDS.includes(d.kind)) throw "this product is not a code host";
	if (d.kind !== "linear" || d.group === "forge") {
		if (!/^https:\/\/[^/\s@]+/.test(d.url.trim()) && !d.url.trim().startsWith("http://localhost"))
			throw "bad address: use an https address";
	}
	if (d.kind === "jira-cloud" && d.group === "tracker" && !d.user?.trim())
		throw "setting: Jira Cloud needs the account email";
}

const conn = (id: string) => {
	const c = state.connections.find((x) => x.id === id);
	if (!c) throw `unknown connection: ${id}`;
	return c;
};

function testConnection(id: string): TestOutcome {
	const c = conn(id);
	let out: TestOutcome;
	if (!c.secret) out = { kind: "failed", reason: "no secret saved" };
	else if (state.secrets[id] === "revoked")
		out = { kind: "failed", reason: "the token was rejected: wrong, expired or revoked" };
	else if (c.url.includes("noscope"))
		out = {
			kind: "missing-scope",
			scope: c.group === "forge" ? "Pull requests: read" : "Issues: read",
		};
	else out = { kind: "passed", account: "Ada Lovelace" };
	c.state = out.kind === "passed" ? "passed" : "failed";
	return out;
}

function addConnection(d: ConnectionDraft_Deserialize): Connection_Serialize {
	checkDraft(d);
	const base = slug(d.name, d.kind);
	let id = base;
	for (let n = 2; state.connections.some((c) => c.id === id); n++) id = `${base}-${n}`;
	const c: Connection_Serialize = {
		id,
		name: d.name.trim(),
		group: d.group,
		kind: d.kind,
		url: d.kind === "linear" && d.group === "tracker" ? "" : d.url.trim(),
		user: d.user?.trim() || null,
		secret: false,
		state: "untested",
		scopes: [],
		capabilities: d.group === "tracker" ? FLAGS[d.kind] : null,
	};
	state.connections.push(c);
	autoLink();
	return c;
}

const hostOf = (url: string) =>
	url
		.replace(/^https?:\/\//, "")
		.split("/")[0]
		?.toLowerCase();

/** What the backend does when a test passed (`passed`): a twin for the other role, the link, the sync. */
function afterPass(c: Connection_Serialize, fresh: boolean) {
	const group = c.group === "tracker" ? "forge" : "tracker";
	const same = (x: Connection_Serialize) =>
		x.kind === c.kind && x.group === group && hostOf(x.url) === hostOf(c.url);
	let twin: Connection_Serialize | undefined;
	if (fresh && c.secret && (c.kind === "github" || c.kind === "gitlab")) {
		if (!state.connections.some((x) => same(x) && x.secret)) {
			twin =
				state.connections.find(same) ??
				addConnection({
					name: c.name,
					group,
					kind: c.kind,
					url: c.url,
					user: c.user,
				});
			state.secrets[twin.id] = state.secrets[c.id] ?? "";
			Object.assign(twin, { secret: true, scopes: [...c.scopes] });
			testConnection(twin.id);
		}
	}
	autoLink();
	for (const id of [c.id, twin?.id]) if (id) delete state.sync.failures[id];
}

const RIGHTS: Right[] = [
	"work.edit",
	"specs.edit",
	"design.edit",
	"knowledge.edit",
	"code.write",
	"code.merge",
	"runs.start",
	"runs.approve",
	"project.settings",
	"costs.view",
	"plan.edit",
];

type Area = Exclude<keyof Access, "merge" | "approve">;
type MockPerson = Omit<RightsPerson_Serialize, "access" | "roles" | "hidden"> &
	Partial<Pick<RightsPerson_Serialize, "access" | "roles" | "hidden">>;

const AREAS: Area[] = [
	"work",
	"specs",
	"design",
	"knowledge",
	"code",
	"runs",
	"settings",
	"costs",
	"plan",
];
/** The places that a role can hide (`HIDEABLE` of `crates/shipyard-core/src/rights.rs`). */
const HIDEABLE = ["flow", "plan", "crew", "library", "code"];
/** The places that each role hides until the team says otherwise (`Role::default_hidden`). */
const DEFAULT_HIDDEN: Record<TeamRole, string[]> = {
	po: ["code"],
	pm: ["code"],
	architect: ["plan"],
	techlead: [],
	ba: ["crew", "code"],
	developer: [],
	qa: ["plan", "crew"],
	designer: ["plan", "crew", "code"],
	viewer: ["crew", "code"],
};
const RANK: Record<Level, number> = { none: 0, read: 1, write: 2 };
/** The area of each right, and the level that it needs (`Right::area`, `Right::need`). */
const RIGHT_AREA: Record<Right, Area> = {
	"work.edit": "work",
	"specs.edit": "specs",
	"design.edit": "design",
	"knowledge.edit": "knowledge",
	"code.write": "code",
	"code.merge": "code",
	"runs.start": "runs",
	"runs.approve": "runs",
	"project.settings": "settings",
	"costs.view": "costs",
	"plan.edit": "plan",
};
const needOf = (r: Right): Level => (r === "costs.view" ? "read" : "write");

const access = (l: string, merge = false, approve = false): Access => {
	const level = (c: string): Level => (c === "W" ? "write" : c === "R" ? "read" : "none");
	return {
		...(Object.fromEntries(AREAS.map((a, i) => [a, level(l[i] ?? "N")])) as Record<Area, Level>),
		// The default Plan level of a role is its Work level.
		plan: level(l[0] ?? "N"),
		merge,
		approve,
	};
};
const ADMIN = access("WWWWWWWW", true, true);

/** The rights that the levels give, as `Access::has` does. */
const rightsOf = (a: Access): Right[] =>
	RIGHTS.filter(
		(r) =>
			RANK[a[RIGHT_AREA[r]]] >= RANK[needOf(r)] &&
			(r !== "code.merge" || a.merge) &&
			(r !== "runs.approve" || a.approve),
	);

const zip = (a: Access, b: Access, high: boolean): Access => {
	const pick = (x: Level, y: Level) => (RANK[x] > RANK[y] === high ? x : y);
	const out = { ...a };
	for (const k of AREAS) out[k] = pick(a[k], b[k]);
	out.merge = high ? a.merge || b.merge : a.merge && b.merge;
	out.approve = high ? a.approve || b.approve : a.approve && b.approve;
	return out;
};

/** The default levels of each role: the table of `crates/shipyard-core/src/rights.rs`. */
const ROLE_ACCESS: [TeamRole, Access][] = [
	// work, specs, design, knowledge, code, runs, settings, costs
	["po", access("WWRWRRRR")],
	["pm", access("WRRWRRRR")],
	["architect", access("WWWWWWRR", true, true)],
	["techlead", ADMIN],
	["ba", access("WWRWRWRN")],
	["developer", access("WRWWWWRN", false, true)],
	["qa", access("WWRWWWRN")],
	["designer", access("WRWWRRRN")],
	["viewer", access("RRRRNRRN")],
];

/** The table of the team: the defaults, then the `roles:` block. An unknown cell has no effect. */
function roleTable(): [TeamRole, Access][] {
	const block = state.work.team.roles ?? {};
	return ROLE_ACCESS.map(([role, base]) => {
		const a = { ...base };
		for (const [k, v] of Object.entries(block[role] ?? {})) {
			if ((k === "merge" || k === "approve") && typeof v === "boolean") a[k] = v;
			else if (AREAS.includes(k as Area) && typeof v === "string" && v in RANK)
				a[k as Area] = v as Level;
		}
		return [role, a];
	});
}

/** The places that a role does not see: the `hide` cell of its block (empty: none), else the defaults. */
function roleHidden(role: TeamRole): string[] {
	const cell = state.work.team.roles?.[role]?.hide;
	const named =
		typeof cell === "string" ? cell.split(",").map((x) => x.trim()) : DEFAULT_HIDDEN[role];
	return HIDEABLE.filter((p) => named.includes(p));
}

/** A person set by a test with rights only: each area `read`, `write` where a right needs it. */
function withAccess(p: MockPerson): RightsPerson_Serialize {
	if (p.access)
		return { roles: p.role ? [p.role] : [], ...p, access: p.access, hidden: p.hidden ?? [] };
	const a = access("RRRRRRRN");
	for (const r of p.rights) if (needOf(r) === "write") a[RIGHT_AREA[r]] = "write";
	if (p.rights.includes("costs.view")) a.costs = "read";
	a.merge = p.rights.includes("code.merge");
	a.approve = p.rights.includes("runs.approve");
	return { roles: p.role ? [p.role] : [], ...p, access: a, hidden: p.hidden ?? [] };
}

const SOLO: RightsPerson_Serialize = {
	member: null,
	found: "solo",
	role: null,
	roles: [],
	admin: true,
	hidden: [],
	readOnly: false,
	access: ADMIN,
	rights: RIGHTS,
};

/** The person as the backend finds them: no admin in the team gives every right; else the git e-mail picks the member, or the viewer. */
function teamPerson(): RightsPerson_Serialize {
	const members = state.work.team.members;
	if (!members.some((m) => m.admin)) return SOLO;
	const table = roleTable();
	const levels = (r: TeamRole) => table.find(([x]) => x === r)?.[1] ?? access("RRRRNRRN");
	const me = state.email
		? members.find((m) => m.emails?.includes(state.email as string))
		: undefined;
	if (!me) {
		const a = levels("viewer");
		return {
			member: null,
			found: "unknown",
			role: "viewer",
			roles: ["viewer"],
			admin: false,
			hidden: [],
			readOnly: false,
			access: a,
			rights: rightsOf(a),
		};
	}
	const roles = [
		...new Set(
			[me.role, ...(me.roles ?? [])]
				.filter((r) => r.trim())
				.map((r) => (ROLE_ACCESS.some(([x]) => x === r) ? (r as TeamRole) : "viewer")),
		),
	];
	if (!roles.length) roles.push("viewer");
	let a = me.admin ? ADMIN : roles.map(levels).reduce((x, y) => zip(x, y, true));
	if (!me.admin)
		for (const c of me.rights ?? []) {
			const r = c.slice(1) as Right;
			if (!(r in RIGHT_AREA)) continue;
			const on = c.startsWith("+");
			if (r === "code.merge") a = { ...a, merge: on };
			else if (r === "runs.approve") a = { ...a, approve: on };
			else {
				const below: Level = needOf(r) === "write" ? "read" : "none";
				const cur = a[RIGHT_AREA[r]];
				const next = on
					? RANK[cur] >= RANK[needOf(r)]
						? cur
						: needOf(r)
					: RANK[cur] <= RANK[below]
						? cur
						: below;
				a = { ...a, [RIGHT_AREA[r]]: next };
			}
		}
	return {
		member: me.handle,
		found: "email",
		role: roles[0] ?? "viewer",
		roles,
		admin: me.admin === true,
		// A person sees a place when one of the roles sees it. An admin sees each place.
		hidden: me.admin ? [] : HIDEABLE.filter((p) => roles.every((r) => roleHidden(r).includes(p))),
		readOnly: false,
		access: a,
		rights: rightsOf(a),
	};
}

/** The places that the personal role of this machine hides: `personal_hidden` of `rights.rs`. An unknown role hides none. */
function personalHidden(role: string | null | undefined): string[] {
	const r = (role ?? "").trim().toLowerCase();
	const team = r === "lead" ? "po" : r === "junior" ? "developer" : r;
	return ROLE_ACCESS.some(([x]) => x === team) ? roleHidden(team as TeamRole) : [];
}

/** A human step that names a role: only a person with that role approves it (`runs-recipes` REQ-008). */
function approverOnly(run: string) {
	const role = fx.approverOf(state.factory, run);
	if (!role) return;
	const me = state.person ? withAccess(state.person) : teamPerson();
	if (me.found === "solo" || me.roles.some((r) => r === role)) return;
	throw `only the role ${role} approves this step`;
}

/** The person of `rightsGet`, for the handlers that check a right. */
const mePerson = () => (handlers.rightsGet() as { person: RightsPerson_Serialize }).person;

// A missing key fails `tsc`: each generated command needs a handler.
const handlers: Handlers = {
	appInfo: () => ({ name: "Shipyard", version: "0.1.0", os: state.platform ?? "browser" }),
	prefsGet: () => state.prefs,
	prefsSet: (patch) => {
		const { clearAccent, ...rest } = patch;
		for (const [k, v] of Object.entries(rest))
			if (v != null) Object.assign(state.prefs, { [k]: v });
		if (clearAccent) state.prefs.accent = null;
		if (!["iso", "dmy", "mdy"].includes(state.prefs.dateFormat)) state.prefs.dateFormat = "";
		// An empty release address goes back to the default.
		if (!state.prefs.releaseUrl.trim()) state.prefs.releaseUrl = RELEASE_URL;
		state.prefs.terminalFontSize = Math.min(24, Math.max(9, state.prefs.terminalFontSize));
		state.prefs.uiScale = Math.min(20, Math.max(14, state.prefs.uiScale));
		if (![2, 3].includes(state.prefs.focusWidth)) state.prefs.focusWidth = 2;
		// An app id is a-z, 0-9 and `-`; an app that a person chose is an absolute path.
		state.prefs.terminalApp = state.prefs.terminalApp.trim();
		if (!state.prefs.terminalApp.startsWith("/"))
			state.prefs.terminalApp = state.prefs.terminalApp.replace(/[^a-z0-9-]/g, "");
		if (!["en", "fr", "de", "es"].includes(state.prefs.promptLang)) state.prefs.promptLang = "";
		if (!["excalidraw", "mermaid", "drawio", "bpmn"].includes(state.prefs.diagramFormat))
			state.prefs.diagramFormat = "";
		// An empty chord resets its action.
		state.prefs.shortcuts = Object.fromEntries(
			Object.entries(state.prefs.shortcuts).filter(([, v]) => v.trim()),
		);
		return state.prefs;
	},
	refsParse: parseRef,
	refsResolve: resolve,
	refsBacklinks: backlinks,
	refsSearch: search,
	refsCheck: () => (active() ? [{ target: "adr:0009", source: "spec:auth" }] : []),
	refsReindex: () => 0,
	projectsList: () => state.projects,
	projectsActive: () => active() ?? null,
	projectsIsFolder: (path) => !path.endsWith(".txt"),
	projectsOpen: (path) => {
		if (path === "/mock/plain") return outcome("not-repository", path);
		const name = path.split("/").pop() ?? "project";
		const known = state.projects.some((p) => p.path === path);
		const opened = activate(path, name, deriveKey(name));
		if (path === DEMO_FOLDER && !known && opened.project) seedDemo(opened.project);
		// The demo question takes a free answer, so the card of Today shows "Another answer" (picture 001).
		if (demo && path === DEMO_FOLDER && !known)
			for (const x of state.factory.questions) if (x.q.id === "Q-101") x.q.free_text = true;
		// The demo person is Ada of the seeded team, so the account row shows a name and two initials (picture 001).
		if (demo && path === DEMO_FOLDER && !known) state.person = { ...SOLO, member: "ada" };
		// The demo holds two earlier projects: the Projects page shows "Opened before".
		if (demo && path === DEMO_FOLDER && !known)
			for (const [id, before] of [
				["website", "Website"],
				["mobile", "Mobile app"],
			] as const)
				state.projects.push({
					...(opened.project as ProjectEntry_Serialize),
					id,
					name: before,
					key: id.toUpperCase(),
					path: `/mock/${id}`,
					active: false,
					lastUsed: 1_790_000_000,
					lastView: null,
					overrides: { ...NO_OVERRIDES },
				});
		return opened;
	},
	projectsCreate: (path, name, key) => {
		if (!/^[A-Z][A-Z0-9]{0,9}$/.test(key)) return outcome("invalid", `key: ${key}`);
		if (path === "/mock/full") return outcome("folder-not-empty", path);
		const created = activate(path, name, key);
		autoLink();
		return created;
	},
	creatorOptions: () => cr.creatorOptions("Ada Lovelace"),
	creatorDraft: cr.creatorDraft,
	creatorPreview: cr.creatorPreview,
	creatorCreate: (plan, click) => {
		if (!click) throw "this change needs the click of a person";
		const file = cr.projectFile(plan);
		cr.creatorPreview(plan);
		const fail = (status: "folder-not-empty" | "failed", message: string) => ({
			outcome: outcome(status, message),
			remote: null,
			warning: null,
		});
		if (plan.folder === "/mock/full" || state.projects.some((p) => p.path === plan.folder))
			return fail("folder-not-empty", plan.folder);
		const made = activate(plan.folder, file.name, file.key);
		const p = made.project;
		if (p) state.files[p.id] = { ...file, paths: DEFAULT_PATHS };
		const forge = file.connections?.forge;
		const known = !forge || state.connections.some((c) => c.id === forge);
		return {
			outcome: made,
			remote:
				known && plan.remote.kind === "create"
					? `https://github.com/${plan.remote.slug}.git`
					: known && plan.remote.kind === "existing"
						? plan.remote.url.trim()
						: null,
			warning: known ? null : `unknown connection: ${forge}`,
		};
	},
	creatorBootstrap: (click) => {
		if (!click) throw "this change needs the click of a person";
		const p = active();
		if (!p) throw "no project is open";
		if (!state.files[p.id]?.connections?.forge) throw "the project names no code host connection";
		return `bootstrap:${p.id}`;
	},
	projectsInit: (path) => {
		const name = path.split("/").pop() ?? "project";
		const made = activate(path, name, deriveKey(name));
		autoLink();
		return made;
	},
	projectsClone: (url, path) =>
		url.includes("missing")
			? outcome("failed", "repository not found")
			: activate(path, path.split("/").pop() ?? "project", deriveKey(path.split("/").pop() ?? "")),
	projectsSwitch: (id) => {
		const p = state.projects.find((x) => x.id === id);
		if (!p) throw `unknown project: ${id}`;
		for (const x of state.projects) x.active = x === p;
		return p;
	},
	projectsClose: () => {
		for (const x of state.projects) x.active = false;
		return null;
	},
	projectsCloseState: () => fx.projectRuns(state.factory, active()?.id ?? null),
	projectsCloseStop: () => {
		// A person who may not stop runs keeps the project open, as `close_stopping` does.
		const me = mePerson();
		if (
			fx.projectRuns(state.factory, active()?.id ?? null).length &&
			!me.rights.includes("runs.start")
		)
			throw `missing right runs.start (${me.admin ? "admin" : (me.role ?? "admin")})`;
		fx.projectRunsStop(state.factory, active()?.id ?? null);
		return handlers.projectsClose();
	},
	projectsRemove: (id) => {
		if (!state.projects.some((x) => x.id === id)) throw `unknown project: ${id}`;
		state.projects = state.projects.filter((x) => x.id !== id);
		return null;
	},
	projectsSetView: (id, view) => {
		const p = state.projects.find((x) => x.id === id);
		if (p) p.lastView = view;
		return null;
	},
	projectSettings: () => {
		const p = active();
		if (!p) return null;
		return { file: fileOf(p), overrides: p.overrides };
	},
	projectFileSave: (file) => {
		const p = active();
		if (!p) throw "no active project";
		state.files[p.id] = {
			...file,
			paths: file.paths ?? {},
			defaultWorkflow: file.defaultWorkflow ?? null,
			gates: file.gates ?? [],
			docs: file.docs?.map(({ name, ...r }) => (name ? { ...r, name } : r)),
			languages: file.languages
				? {
						...(file.languages.docs ? { docs: file.languages.docs } : {}),
						...(file.languages.pulls ? { pulls: file.languages.pulls } : {}),
					}
				: undefined,
			// Unset ids stay out of the file, as in the Rust codec.
			connections: file.connections
				? {
						...(file.connections.tracker ? { tracker: file.connections.tracker } : {}),
						...(file.connections.forge ? { forge: file.connections.forge } : {}),
						...(file.connections.trackerScope
							? { trackerScope: file.connections.trackerScope }
							: {}),
					}
				: undefined,
		};
		p.name = file.name;
		return null;
	},
	projectOverridesSave: (o) => {
		const p = active();
		if (!p) throw "no active project";
		p.overrides = {
			theme: o.theme ?? null,
			density: o.density ?? null,
			contrast: o.contrast ?? null,
			accent: o.accent ?? null,
			remoteWatch: o.remoteWatch ?? null,
			notifications: o.notifications ?? null,
			profileRole: o.profileRole ?? null,
			profileTabs: o.profileTabs ?? null,
			hiddenTabs: o.hiddenTabs ?? null,
			readOnly: o.readOnly ?? null,
			pageModes: o.pageModes ?? null,
			assignments: o.assignments
				? Object.fromEntries(
						Object.entries(o.assignments)
							.map(([e, r]) => [e.trim().toLowerCase(), r] as const)
							.filter(([e]) => e.includes("@")),
					)
				: null,
		};
		return null;
	},
	profileEmailGet: () => state.email ?? null,
	rightsGet: () => {
		const p = active();
		if (!p) throw "no active project";
		const found = state.person ? withAccess(state.person) : teamPerson();
		// The personal role of this machine only hides more. A team admin sees each place; a solo person sees the places of the role they picked.
		const extra = found.admin && found.found !== "solo" ? [] : personalHidden(state.prefs.role);
		const person = {
			...found,
			hidden: HIDEABLE.filter((x) => found.hidden.includes(x) || extra.includes(x)),
		};
		// The read-only profile leaves `read` at most, as the backend does.
		const readOnly = person.readOnly || p.overrides.readOnly === true;
		const a = readOnly ? zip(person.access, access("RRRRRRRR"), false) : person.access;
		return {
			person: {
				...person,
				readOnly,
				access: a,
				rights: readOnly ? person.rights.filter((r) => r === "costs.view") : person.rights,
			},
			branch: null,
			fetched: null,
			warnings: [],
			roles: roleTable().map(([role, a]) => ({
				role,
				access: a,
				rights: rightsOf(a),
				hidden: roleHidden(role),
			})),
		};
	},
	rightsRolesSave: (table, members) => {
		if (!active()) throw "no active project";
		const me = state.person ? withAccess(state.person) : teamPerson();
		if (!me.rights.includes("project.settings"))
			throw `missing right project.settings (${me.admin ? "admin" : (me.role ?? "admin")})`;
		const team = state.work.team;
		const next = team.members.map((m) => ({ ...m }));
		for (const mr of members) {
			const m = next.find((x) => x.handle === mr.handle);
			if (!m) throw `no member ${mr.handle}`;
			const [first] = mr.roles;
			if (!first) throw `${mr.handle} needs one role`;
			m.role = first;
			if (mr.roles.length > 1) m.roles = [...mr.roles];
			else delete m.roles;
		}
		// The block keeps the cells that differ from the defaults (`rights::block`).
		const old = roleTable();
		const roles: NonNullable<typeof team.roles> = {};
		for (const [role, base] of ROLE_ACCESS) {
			const a =
				[...table].reverse().find((r) => r.role === role)?.access ??
				old.find(([r]) => r === role)?.[1];
			if (!a) continue;
			const cells: Record<string, string | boolean> = {};
			for (const k of AREAS) if (a[k] !== base[k]) cells[k] = a[k];
			for (const k of ["merge", "approve"] as const) if (a[k] !== base[k]) cells[k] = a[k];
			// `hidden` replaces the places of the role; no list keeps them (`roles_save`).
			const given = [...table].reverse().find((r) => r.role === role)?.hidden;
			const hide = given == null ? roleHidden(role) : given;
			if (hide.some((p) => !HIDEABLE.includes(p)))
				throw `a role hides only: ${HIDEABLE.join(", ")}`;
			const list = HIDEABLE.filter((p) => hide.includes(p));
			if (list.join(",") !== DEFAULT_HIDDEN[role].join(",")) cells.hide = list.join(",");
			if (Object.keys(cells).length) roles[role] = cells;
		}
		state.work.team = { members: next, ...(Object.keys(roles).length ? { roles } : {}) };
		return handlers.rightsGet();
	},
	rightsAuditTail: () => {
		if (!active()) throw "no active project";
		return (state.audit ?? []).slice(-100);
	},
	healthRun: () => (active() ? FINDINGS.filter((f) => !state.fixed.includes(f.id)) : []),
	healthFix: (id, expected) => {
		const f = FINDINGS.find((x) => x.id === id);
		if (f?.fix.kind !== "write") throw "this fix writes no file";
		if (expected != null && expected !== f.fix.content)
			throw "the file changed since the preview: preview the fix again";
		if (expected != null) state.fixed.push(id);
		return { path: f.fix.path, content: f.fix.content, written: expected != null };
	},
	connectionsList: () => state.connections,
	connectionsAdd: addConnection,
	connectionsEdit: (id, d) => {
		const c = conn(id);
		if (c.group !== d.group || c.kind !== d.kind) throw "the kind of a connection does not change";
		checkDraft(d);
		const url = d.kind === "linear" && d.group === "tracker" ? "" : d.url.trim();
		const user = d.user?.trim() || null;
		if (url !== c.url || user !== c.user) c.state = "untested";
		Object.assign(c, { name: d.name.trim(), url, user });
		return c;
	},
	connectionsUsers: (id) =>
		state.projects
			.filter((p) => {
				const c = state.files[p.id]?.connections;
				return c?.tracker === id || c?.forge === id;
			})
			.map((p) => ({ id: p.id, name: p.name, key: p.key })),
	accountSignOutList: () => state.connections.filter((c) => c.secret),
	accountSignOut: (click) => {
		if (!click) throw "this change needs the click of a person";
		if (active()?.overrides.readOnly === true) throw "the profile of this project is read only";
		// The AI tools and OpenRouter are no connection: their sign-in stays.
		const gone = state.connections.filter((c) => c.secret);
		for (const c of gone) {
			c.secret = false;
			c.state = "untested";
			c.scopes = [];
			delete state.secrets[c.id];
		}
		return gone.map((c) => c.name);
	},
	connectionsSignOut: (id, click) => {
		if (!click) throw "this change needs the click of a person";
		if (active()?.overrides.readOnly === true) throw "the profile of this project is read only";
		const c = conn(id);
		c.secret = false;
		c.state = "untested";
		c.scopes = [];
		delete state.secrets[c.id];
		return null;
	},
	connectionsRemove: (id) => {
		const c = conn(id);
		state.connections = state.connections.filter((x) => x !== c);
		delete state.secrets[id];
		return null;
	},
	connectionsSetSecret: (id, secret) => {
		const c = conn(id);
		if (!secret.trim()) throw "the secret needs 1 to 4096 characters";
		state.secrets[id] = secret.trim();
		c.secret = true;
		c.state = "untested";
		c.scopes = [];
		// The failure of a tick from before the secret does not hold any more.
		delete state.sync.failures[id];
		return c;
	},
	connectionsTest: (id) => {
		const before = conn(id).state;
		const out = testConnection(id);
		if (out.kind === "passed") afterPass(conn(id), before !== "passed");
		return out;
	},
	connectionsSuggest: () => (active() ? SUGGESTION : null),
	connectionsScopes: (id) => {
		const c = conn(id);
		if (c.group !== "tracker") throw `${id} is not an issue tracker`;
		if (!state.secrets[id]) throw "no secret saved";
		return scopesOf(c.kind);
	},
	connectionsOpenTokenPage: (kind, url) => {
		state.openedPages.push(tokenPage(kind, url));
		return null;
	},
	connectionsDetect: () => state.logins,
	connectionsUseLogin: (tool, host, click) => {
		if (!click) throw "this change needs the click of a person";
		const kind = tool === "gh" ? "github" : tool === "glab" ? "gitlab" : null;
		if (!kind) throw `unknown tool: ${tool}`;
		if (!state.logins.some((l) => l.tool === tool && l.host === host))
			throw `${tool} gave no token for ${host}`;
		if (state.refusedLogins.includes(host)) throw `${host} refused the token of ${tool}: 401`;
		const name = `${host} (${tool})`;
		const c: Connection_Serialize = {
			id: slug(name, kind),
			name,
			group: "forge",
			kind,
			url: `https://${host}`,
			user: null,
			secret: true,
			state: "passed",
			scopes: [],
			capabilities: null,
		};
		state.connections.push(c);
		state.secrets[c.id] = "from the tool";
		afterPass(c, true);
		return c;
	},
	connectionsCreateRepo: (id, slug, click) => {
		if (conn(id).group !== "forge") throw `${id} is not a code host`;
		if (!click) throw "this change needs the click of a person";
		if (slug.split("/").length < 2 || slug.split("/").some((p) => !p || p === "." || p === ".."))
			throw `setting: a repository name has the form owner/name`;
		return {
			slug,
			url: `https://example.com/${slug}`,
			defaultBranch: "main",
			archived: false,
			canPush: true,
			description: "",
			private: true,
		};
	},
	connectionsRepos: (id) => {
		if (conn(id).group !== "forge") throw `${id} is not a code host`;
		return {
			items: [
				{
					slug: "acme/web",
					url: "https://example.com/acme/web",
					defaultBranch: "main",
					archived: false,
					canPush: true,
					description: "The web app",
					private: true,
				},
				{
					slug: "acme/docs",
					url: "https://example.com/acme/docs",
					defaultBranch: "main",
					archived: false,
					canPush: false,
					description: "Guides and notes",
					private: false,
				},
			],
			next: null,
		};
	},
	runnersList: () => state.agents.runners,
	runnersCatalog: (runner) => catalog(runner),
	providersList: () => state.agents.providers,
	providersAdd: (d) => providerAdd(state.agents, d),
	providersEdit: (id, d) => providerEdit(state.agents, id, d),
	providersSetSecret: (id, secret) => {
		const p = provider(state.agents, id);
		if (!secret.trim()) throw "the secret needs 1 to 4096 characters";
		state.secrets[id] = secret.trim();
		p.secret = true;
		p.state = "untested";
		return p;
	},
	providersRemove: (id) => {
		const p = provider(state.agents, id);
		state.agents.providers = state.agents.providers.filter((x) => x !== p);
		delete state.secrets[id];
		return null;
	},
	providersKeySave: (kind, key, url, click) =>
		keySave(state.agents, state.secrets, kind, key, url, click),
	providersOpenrouterSignIn: (click) => openrouterSignIn(state.agents, state.secrets, click),
	providersOpenrouterCancel: () => null,
	localRuntimesList: () => state.agents.runtimes,
	localRuntimesAdd: (id, click) => localAdd(state.agents, id, click),
	providersTest: (id) => providerTest(state.agents, state.secrets, id),
	providersModels: (id) => {
		provider(state.agents, id);
		return ["llama-3", "qwen"];
	},
	mcpList: () => state.agents.mcp,
	mcpEnable: (id, on) => {
		const s = mcpServer(state.agents, id);
		s.enabled = on;
		if (!on) s.state = { state: "stopped" };
		return null;
	},
	mcpAddCustom: (d) => mcpAddCustom(state.agents, d),
	mcpRemove: (id) => {
		const s = mcpServer(state.agents, id);
		if (!s.custom) throw `unknown MCP server: ${id}`;
		state.agents.mcp = state.agents.mcp.filter((x) => x !== s);
		return null;
	},
	mcpForget: (id) => {
		const s = mcpServer(state.agents, id);
		Object.assign(s, {
			enabled: false,
			filled: [],
			state: { state: "stopped" },
			tools: { kind: "all" },
		});
		return null;
	},
	mcpSetTools: (id, filter) => {
		mcpServer(state.agents, id).tools = filter;
		return null;
	},
	mcpSetField: (id, key, value) => {
		const s = mcpServer(state.agents, id);
		if (!s.fields.some((f) => f.key === key)) throw `${id} has no field ${key}`;
		if (!value) throw "the value is empty";
		state.secrets[`${id}/${key}`] = value;
		if (!s.filled.includes(key)) s.filled.push(key);
		return null;
	},
	mcpStart: (id) => mcpStart(state.agents, id),
	mcpStop: (id) => {
		mcpServer(state.agents, id).state = { state: "stopped" };
		return null;
	},
	mcpState: (id) => mcpState(state.agents, id),
	mcpInstall: (command) => {
		for (const s of state.agents.mcp) s.missing = s.missing.filter((d) => d.command !== command);
		return `installed ${command}`;
	},
	mcpTest: (id) => mt.mcpTest(state.agents, id),
	mcpTestAll: () => mt.mcpTestAll(state.agents),
	gitlabMcpSetOn: (connection, on, click) =>
		mt.gitlabMcpSetOn(
			state.agents,
			conn(connection),
			on,
			click,
			active()?.overrides.readOnly === true,
		),
	mcpRecommended: () => mt.mcpRecommended(state.agents),
	mcpRecommendedEnable: (click) => mt.mcpRecommendedEnable(state.agents, click),
	machineSessions: () => state.machine.sessions,
	machineSessionTake: (pid, click) => mc.machineTake(state.machine, pid, click),
	machineSessionOutput: (runner, session) => mc.machineOutput(state.machine, runner, session),
	machineLoad: () => mc.machineLoad(state.machine),
	budgetStatus: () => mc.budgetStatus(state.machine, state.factory.budgets.warn_at ?? undefined),
	machineSessionStop: (pid, click) => {
		if (!click) throw "this change needs the click of a person";
		return mc.machineStop(state.machine, pid);
	},
	machineSpend: (days) => mc.machineSpend(state.machine, days),
	machineBudgetSet: (runner, usd) => mc.machineBudgetSet(state.machine, runner, usd),
	certsStatus: () => dr.certsStatus(state.doctor),
	certsImport: (path, click) => dr.certsImport(state.doctor, path, click),
	certsRemove: (click) => dr.certsRemove(state.doctor, click),
	mcpOutsideGet: () => dr.outsideStatus(state.doctor),
	mcpOutsideSet: (gates) => dr.outsideSet(state.doctor, gates),
	mcpWiringList: () => dr.wiringList(state.doctor, active()?.path ?? null),
	mcpWiringReview: (id) => dr.wiringReview(state.doctor, active()?.path ?? null, id),
	mcpWiringApply: (id, reviewed) =>
		dr.wiringApply(state.doctor, active()?.path ?? null, id, reviewed),
	mcpCustomPaste: (text) => mcpCustomPaste(state.agents, text),
	mcpOutsideToken: () => dr.outsideToken(state.doctor),
	mcpElsewhereList: () => state.doctor.elsewhere,
	mcpElsewhereImport: (source, name) => dr.elsewhereImport(state.doctor, source, name),
	doctorTools: () => state.doctor.tools,
	doctorToolInstall: (id, click) => {
		if (!click) throw "this change needs the click of a person";
		return dr.doctorInstall(state.doctor, id);
	},
	doctorLedger: () => dr.doctorLedger(state.doctor),
	doctorBootstrapPlan: (answers) => bs.bootstrapPlan(state.bootstrap, answers, state.doctor.tools),
	doctorBootstrapApply: (answers, click) =>
		bs.bootstrapApply(state.bootstrap, answers, state.doctor.tools, click),
	feedbackOpen: (kind, title, details, click) => fl.feedbackOpen(kind, title, details, click),
	feedbackAttach: (path, click) => xt.feedbackAttach(state.extras, path, click),
	debugLog: () => state.log.lines,
	assistantAttach: (id, name, bytes) => ai.attach(state.assistant, assistantEnv(), id, name, bytes),
	shellMenu: (labels) => {
		state.menu = labels;
		return null;
	},
	orcaStatus: () => ({
		installed: true,
		running: true,
		message: "",
		downloadUrl: "https://www.onorca.dev/download",
		sessions: [
			{
				id: "t1",
				title: "Claude Code",
				agent: "claude",
				worktree: "feat-login",
				project: "alpha",
				branch: "feat/login",
				activity: "Approve file edit",
				since: "",
				context: 34,
				state: "idle",
			},
		],
	}),
	orcaOpen: (terminal, click) => {
		if (!click) throw "this change needs the click of a person";
		if (!terminal.trim() || terminal.startsWith("-")) throw "not an Orca terminal handle";
		state.orcaOpened.push(terminal);
		return null;
	},
	notifyOs: (title, body) => {
		state.os.push({ title, body });
		return null;
	},
	permissionsList: () => state.permissions.map((p) => ({ ...p })),
	// The person allows the system prompt.
	permissionsRequest: (kind) => {
		const p = state.permissions.find((x) => x.kind === kind);
		if (!p) throw `unknown permission: ${kind}`;
		if (p.state === "notAsked") p.state = "on";
		return { ...p };
	},
	permissionsOpenSettings: (kind) => {
		if (!state.permissions.find((x) => x.kind === kind)?.settings)
			throw "no settings pane for this permission";
		return null;
	},
	// A release address with `newer` in it has a newer version; one with `broken` fails. One with
	// `prerelease` holds a pre-release that only the Preview channel considers.
	updateCheck: () => {
		const url = state.prefs.releaseUrl;
		if (url.includes("broken")) throw "the release answer holds no version";
		const pre = url.includes("prerelease") && state.prefs.releaseChannel === "preview";
		const newer = pre || url.includes("newer");
		return {
			current: "0.1.0",
			latest: pre ? "0.3.0-beta.1" : newer ? "0.2.0" : "0.1.0",
			newer,
			url: "https://example.com/releases/latest",
			// The sections after the last version that ran, up to the running one.
			notes:
				state.prefs.seenVersion != null && state.prefs.seenVersion < "0.1.0"
					? "## 0.1.0\n- A change."
					: "",
		};
	},
	syncState: () => syncState(state.sync, syncSources()),
	syncNow: () => syncNow(state.sync, syncSources(), state.secrets),
	syncAutomationGet: () => {
		if (!active()) throw "no active project";
		// The budgets are the factory's: the real file holds both.
		const view = automationGet(state.sync);
		return { ...view, automation: { ...view.automation, budgets: state.factory.budgets } };
	},
	syncAutomationSave: (a) => {
		if (!active()) throw "no active project";
		automationSave(state.sync, a as Parameters<typeof automationSave>[1]);
		// The budgets are the factory's: the form saves them with the rest.
		const { budgets } = a;
		if (budgets) state.factory.budgets = fx.budgetsOf(budgets);
		return null;
	},
	syncItems: (filter) =>
		syncSources().length
			? syncItems(state.sync, filter).map((t) => ({
					...t,
					member: work.handleOf(state.work, t.assignee),
				}))
			: [],
	syncImportPlan: () => needTracker(() => importPlan(state.sync)),
	syncImportConfirm: () => needTracker(() => importConfirm(state.sync)),
	syncAdopt: (key) =>
		needTracker(() => {
			const made = Object.values(state.work.written).map(({ key: k, row }) => ({
				key: k,
				title: row.title,
				description: row.description,
				kind: "task",
				status: "To Do",
				category: "todo" as const,
				assignee: null,
				member: null,
				labels: [],
				parent: null,
				url: `https://tracker.example.com/browse/${k}`,
				updated: state.work.today,
				linked: null,
				claimed: false,
				estimateMinutes: null,
				spentMinutes: null,
				release: null,
			}));
			const t = syncAdopt(state.sync, key, made);
			return { ...t, member: work.handleOf(state.work, t.assignee) };
		}),
	syncLink: (local, key) => {
		needTracker(() => syncLink(state.sync, local, key));
		return null;
	},
	syncUnlink: (local) => needTracker(() => syncUnlink(state.sync, local)),
	workContext: () => {
		const p = active();
		const scope = p ? (state.files[p.id]?.connections?.trackerScope ?? null) : null;
		return work.workContext(
			state.work,
			syncSources()[0] ?? null,
			scope,
			state.sync.automation.pickup?.label ?? null,
		);
	},
	workTeam: () => work.teamGet(need(state.work)),
	workTeamAddMe: (click) => {
		if (readOnly()) throw "the profile of this project is read only";
		return work.teamAddMe(need(state.work), click);
	},
	workTeamSave: (team) => work.teamSave(need(state.work), team),
	// The member entry goes on a branch with the role `viewer`; a forge connection opens a pull request.
	workTeamJoin: (ask, click) => {
		if (!click) throw "this change needs the click of a person";
		if (!ask.name.trim()) throw "give your name (120 characters or fewer)";
		const p = active();
		const forge = p ? state.files[p.id]?.connections?.forge : undefined;
		const handle =
			[...ask.accounts, ...ask.emails.map((e) => e.split("@")[0] ?? ""), ask.name]
				.map((x) =>
					x
						.trim()
						.toLowerCase()
						.replace(/[^a-z0-9]+/g, "-")
						.replace(/^-|-$/g, ""),
				)
				.find(Boolean) ?? "member";
		const branch = `shipyard/join-${handle}`;
		const entry = [
			"members:",
			`- name: ${JSON.stringify(ask.name.trim())}`,
			`  handle: ${handle}`,
			`  trackers: [${ask.accounts.join(", ")}]`,
			`  emails: [${ask.emails.map((e) => e.trim().toLowerCase()).join(", ")}]`,
			"  role: viewer",
			"",
		].join("\n");
		return forge
			? { branch, url: "https://github.com/acme/web/pull/91", push: null, entry }
			: { branch, url: null, push: `git push origin ${branch}`, entry };
	},
	workSuggest: (key) =>
		needTracker(() =>
			work.workSuggest(
				need(state.work),
				state.sync.mirror,
				state.sync.automation.pickup?.label ?? null,
				key,
			),
		),
	workAssign: (key, member, click) => {
		needTracker(() => work.workAssign(need(state.work), state.sync.mirror, key, member, click));
		return null;
	},
	workMark: (key, click) => {
		needTracker(() =>
			work.workMark(state.sync.mirror, state.sync.automation.pickup?.label ?? null, key, click),
		);
		return null;
	},
	workTransition: (key, to, click) => {
		needTracker(() => work.workTransition(state.sync.mirror, key, to, click));
		return null;
	},
	workTicketComments: (key) => needTracker(() => work.ticketComments(need(state.work), key)),
	workTicketCommentAdd: (key, body, click) => {
		needTracker(() => work.ticketCommentAdd(need(state.work), key, body, click));
		return null;
	},
	workTicketEdit: (key, title, _description, _days, click) =>
		needTracker(() => work.ticketEdit(state.sync.mirror, key, title, click)),
	workTicketLabelAdd: (key, label, click) => {
		needTracker(() => work.ticketLabelAdd(state.sync.mirror, key, label, click));
		return null;
	},
	workTicketLabelRemove: (key, label, click) => {
		needTracker(() => work.ticketLabelRemove(state.sync.mirror, key, label, click));
		return null;
	},
	workTicketPrioritySet: (key, priority, click) => {
		needTracker(() => work.ticketPrioritySet(state.sync.mirror, key, priority, click));
		return null;
	},
	workTicketTypeSet: (key, name, click) => {
		needTracker(() => work.ticketTypeSet(state.sync.mirror, key, name, click));
		return null;
	},
	workTicketDueSet: (key, day, click) => {
		needTracker(() => work.ticketDueSet(state.sync.mirror, key, day, click));
		return null;
	},
	workReleases: () => needTracker(() => ch.releases(state.sync.mirror)),
	workIssueTypes: () => needTracker(() => ch.ISSUE_TYPES),
	workTicketReleaseSet: (key, release, click) => {
		needTracker(() => ch.ticketReleaseSet(state.sync.mirror, key, release, click));
		return null;
	},
	workTeamJoinRequests: () => ch.joinRequests(need(state.work)),
	workTeamJoinAccept: (number, role, click) =>
		ch.joinAccept(
			need(state.work),
			number,
			role,
			click,
			(state.person ? withAccess(state.person) : teamPerson()).rights.includes("code.merge"),
		),
	workTeamJoinRefuse: (number, click) => ch.joinRefuse(need(state.work), number, click),
	workTicketEditCaps: () =>
		needTracker(() => ({
			title: true,
			description: true,
			labels: true,
			removeLabel: true,
			assignee: true,
			status: true,
			priority: true,
			issueType: true,
			dueDate: true,
			estimate: true,
			release: true,
		})),
	workSealState: () => work.sealState(need(state.work)),
	workUnlock: (passphrase) => work.sealUnlock(need(state.work), passphrase),
	workLock: () => work.sealLock(need(state.work)),
	workSeal: (passphrase) => work.sealAll(need(state.work), passphrase),
	workUnseal: (passphrase) => work.unsealAll(need(state.work), passphrase),
	estimateList: () => work.estimateList(need(state.work)),
	estimateGet: (slug) => work.estimateGet(need(state.work), state.sync.mirror, slug),
	estimateSave: (slug, sheet) =>
		work.estimateSave(need(state.work), state.sync.mirror, slug, sheet),
	estimatePortfolio: () => work.estimatePortfolio(need(state.work)),
	estimateProfiles: (slug) => work.estimateProfiles(need(state.work), slug),
	estimateDelete: (slug, click) => {
		work.estimateDelete(need(state.work), slug, click);
		return null;
	},
	planCalendarGet: () => need(state.work).calendar,
	planPngSave: (path, bytes, click) => {
		if (!click) throw "this change needs the click of a person";
		if (!path.toLowerCase().endsWith(".png")) throw "the file is not a .png file";
		if (bytes[0] !== 0x89 || bytes[1] !== 0x50) throw "the image is not a PNG file";
		reports().exported.push({ kind: "gantt", path });
		return null;
	},
	excelPreview: (path, scope) => work.excelPreview(need(state.work), path, scope),
	excelConfirm: (slug, confirmed) =>
		work.excelConfirm(need(state.work), state.sync.mirror, slug, confirmed),
	excelExport: (slug, path) => {
		work.excelExport(need(state.work), slug, path);
		return null;
	},
	planGet: (slug) => work.planGet(need(state.work), slug),
	planDecisionsSave: (decisions) => {
		work.decisionsSave(need(state.work), decisions);
		return null;
	},
	planCalendarSave: (calendar) => {
		work.calendarSave(need(state.work), calendar);
		return null;
	},
	timeList: (member, month) =>
		work.timeList(need(state.work), member, month, syncSources().length > 0),
	timeFillDay: (member, day, click) => {
		const me = mePerson();
		if (!me.rights.includes("work.edit"))
			throw `missing right work.edit (${me.admin ? "admin" : (me.role ?? "admin")})`;
		return work.timeFill(need(state.work), state.sync.mirror, member, day, click);
	},
	timeAdd: (member, day, minutes, note, ticket, offset, reduce) =>
		work.timeAdd(
			need(state.work),
			state.sync.mirror,
			member,
			day,
			minutes,
			note,
			ticket,
			offset,
			reduce,
			syncSources().length > 0,
		),
	timeUpdate: (member, _day, id, minutes, note, _offset, click) =>
		work.timeUpdate(need(state.work), member, id, minutes, note, click),
	timeRemove: (member, _day, id, click) => {
		work.timeRemove(need(state.work), member, id, click);
		return null;
	},
	timePullMonth: (member, month) =>
		needTracker(() => work.timePullMonth(need(state.work), member, month)),
	timeFetch: (member, ticket) =>
		needTracker(() => work.timeFetch(need(state.work), member, ticket)),
	timeSend: (member, day, id, offset, reduce, click) =>
		needTracker(() =>
			work.timeSend(need(state.work), member, day, id, offset, reduce, click, true),
		),
	applyPreview: (slugs) => needTracker(() => work.applyPreview(need(state.work), slugs)),
	applyRun: (slugs, click) => needTracker(() => work.applyRun(need(state.work), slugs, click)),
	workItemPreview: (row) => needTracker(() => work.itemPreview(need(state.work), row)),
	workItemCreate: (row, click) => needTracker(() => work.itemCreate(need(state.work), row, click)),
	codeStatus: () => codeStatus(code()),
	codeBlob: (path, source) => codeBlob(code(), path, source),
	codeDiff: (path, side) => codeDiff(code(), path, side),
	codeStage: (paths) => {
		codeStage(code(), paths);
		return null;
	},
	codeUnstage: (paths) => {
		codeUnstage(code(), paths);
		return null;
	},
	codeDiscard: (paths, untracked) => {
		codeDiscard(code(), paths, untracked);
		return null;
	},
	codeCommit: (summary, description) => codeCommit(code(), summary, description),
	codeLog: (skip, limit) => codeLog(code(), skip, Math.min(Math.max(limit, 1), 200)),
	codeCommitDetail: (sha) => codeCommitDetail(code(), sha),
	codeCommitDiff: (sha, path) => codeCommitDiff(code(), sha, path),
	codeBranches: () => xt.withBehind(state.extras, codeBranches(code())),
	codeBranchCreate: (name) => {
		codeBranchCreate(code(), name);
		return null;
	},
	codeBranchSwitch: (name) => {
		codeBranchSwitch(code(), name);
		return null;
	},
	codeBranchMerge: (name) => codeBranchMerge(code(), name),
	codeMergeAbort: () => {
		codeMergeAbort(code());
		return null;
	},
	codeBranchRebase: (onto) => codeBranchRebase(code(), onto),
	codeRebaseContinue: () => codeRebaseContinue(code()),
	codeRebaseAbort: () => {
		codeRebaseAbort(code());
		return null;
	},
	codeBlame: (path) => codeBlame(code(), path),
	codePushForce: () => {
		codePush(code());
		return null;
	},
	codeBranchDelete: (name, force) => {
		codeBranchDelete(code(), name, force);
		return null;
	},
	codeStashPush: (message) => codeStashPush(code(), message),
	codeStashList: () => codeStashList(code()),
	codeStashApply: (index) => {
		codeStashApply(code(), index);
		return null;
	},
	codeStashDrop: (id) => {
		codeStashDrop(code(), id);
		return null;
	},
	codeConflicts: () => code().conflicts,
	codeResolve: (path, how) => {
		codeResolve(code(), path, how);
		return null;
	},
	codeFetch: () => {
		code();
		return null;
	},
	codePull: () => codePull(code()),
	codePush: () => {
		codePush(code());
		return null;
	},
	codeWatchTick: () => {
		const n = code().notice;
		return n ? [n] : [];
	},
	codeRemoteUrl: () => (need(code()).branch ? "https://example.com/acme/project.git" : null),
	codeWatchInterval: () => code().watchMinutes,
	codeWatchIntervalSet: (minutes) => codeWatchIntervalSet(code(), minutes),
	codeFileRead: (path, rev) =>
		// The delivery note of the demo has its text, for the Copy button of the impact report.
		seedNotes().some((n) => n.path === path)
			? {
					path,
					size: 41,
					binary: false,
					truncated: false,
					text: "Sync now keeps the local edits. No action.",
				}
			: codeFileRead(code(), path, rev),
	codeFileList: () => codeFileList(code()),
	filesCreateFile: (path, click) => fileWrite("file", path, click),
	filesCreateFolder: (path, click) => fileWrite("folder", path, click),
	filesRename: (from, to, click) => fileWrite("rename", from, click, to),
	filesRenameReview: (from, to) => linkChanges(fileMaps(), from, to),
	filesRenameLinks: (from, to, click) => renameLinks(from, to, click),
	filesDelete: (path, click) => fileWrite("delete", path, click),
	codeWatchNotice: () => (active() ? (code().notice ?? null) : null),
	codePullDetail: (number) =>
		cp.pullDetail(
			prs(),
			number,
			fx.pullsList(state.factory, active()?.id ?? null).find((r) => r.number === number),
		),
	codeMyChecks: () => cp.myChecks(prs()),
	codePullLabels: () => cp.pullLabels(),
	codePullOpen: (input, click) => cp.pullOpen(prs(), code(), input, click),
	codePullRerun: (number, click) => cp.pullRerun(prs(), number, click),
	codePullReviewers: () => cp.pullReviewers(),
	codeImpactPlanSave: (path, lines, click) => ch.impactPlanSave(prs(), path, lines, click),
	prReviewStart: (number, click) => ap.reviewStart(agentPr(), prs(), number, click, readOnly()),
	prReviewGet: (number, headSha) => ap.reviewGet(agentPr(), number, headSha),
	prReviewPost: (post, click) => ap.reviewPost(agentPr(), prs(), post, click, readOnly()),
	prReviewStop: (number) => ap.reviewStop(agentPr(), number),
	prReviewWaiting: () => ap.reviewWaiting(agentPr(), prs()),
	prWriteText: (base, click) => ap.prWrite(click, readOnly(), base),
	estimateAgentStart: (slug, taskIds, click) =>
		ea.estimateStart(estimateAgent(), need(state.work), slug, taskIds, click, {
			readOnly: readOnly(),
			stopped: fx.killSwitchGet(state.factory),
		}),
	estimateAgentStop: (slug) => ea.estimateStop(estimateAgent(), slug),
	codePullComment: (number, body, click) => cp.pullComment(prs(), number, body, click),
	codePullReply: (reference, threadId, body, click) =>
		cp.pullReply(prs(), reference, threadId, body, click),
	codePullResolve: (reference, threadId, resolved, click) =>
		cp.pullResolve(prs(), reference, threadId, resolved, click),
	codePullVerdict: (number, verdict, body, click) =>
		cp.pullVerdict(prs(), number, verdict, body, click),
	codePullReviewSubmit: (reference, verdict, body, notes, headSha, click) =>
		cp.pullReviewSubmit(prs(), reference, verdict, body, notes, headSha, click),
	codePullLineComment: (reference, path, line, body, headSha, click) =>
		cp.pullLineComment(prs(), reference, path, line, body, headSha, click),
	codePullMerge: (number, method, click) => cp.pullMerge(prs(), number, method, click),
	codePullReady: (number, click) => cp.pullReady(prs(), number, click),
	codeQuality: () => cp.qualityView(prs()),
	codeCheckRun: (command, click) => cp.checkRun(prs(), command, click),
	codeScanRun: (name, click) => cp.scanRun(prs(), name, click),
	codeGatesPropose: () => cp.gatesPropose(),
	codeGatesSave: (gates, click) => cp.gatesSave(prs(), gates, click),
	codeScannerInstall: (name, click) => cp.scannerInstall(prs(), name, click),
	codeSbomExport: (click) => cp.sbomExport(click),
	codeImpactRefs: () => cp.impactRefs(code()),
	codeImpactList: () => cp.impactList(prs()),
	codeImpactRead: (path) => cp.impactRead(prs(), path),
	codeImpactAnalyze: (base, click) => cp.impactAnalyze(prs(), code(), base, click),
	terminalOpen: (id, folder) => cp.terminalOpen(prs(), id, folder),
	terminalWrite: (id, data) => cp.terminalWrite(prs(), id, data),
	terminalResize: (id) => cp.terminalResize(prs(), id),
	terminalClose: (id) => cp.terminalClose(prs(), id),
	terminalCloseAll: () => cp.terminalCloseAll(prs()),
	designList: () => design.designList(need(state.design)),
	designRead: (path) => design.designRead(need(state.design), path),
	designWrite: (path, text, stamp, create) =>
		design.designWrite(need(state.design), path, text, stamp, create),
	designAdrCreate: (title) => design.adrCreate(need(state.design), title, state.work.today),
	designAdrDecide: (path, decision, comment, stamp) =>
		design.adrDecide(need(state.design), path, decision, comment, stamp, state.work.today),
	designFlowsSave: (path, rows, stamp) => design.flowsSave(need(state.design), path, rows, stamp),
	designFlowsCheck: (path) => design.flowsCheck(need(state.design), path),
	designFlowsChecked: (path) => design.flowsChecked(need(state.design), path),
	designTry: (request, click) => design.designTry(need(state.design), request, click),
	designOpen: (target) => {
		design.designOpen(need(state.design), target);
		return null;
	},
	designTokens: () => design.designTokens(need(state.design)),
	designBytes: (path) => design.designBytes(need(state.design), path),
	specsChanges: () => specs.changes(need(state.specs)),
	specsChangeCreate: (id) => specs.changeCreate(need(state.specs), id, state.work.today),
	specsChangeInputAdd: (id, name, bytes) =>
		specs.changeInputAdd(need(state.specs), id, name, bytes),
	specsChangeFromTicket: (key, click) => {
		if (readOnly()) throw "the profile of this project is read only";
		return specs.changeFromTicket(
			need(state.specs),
			state.sync.mirror,
			key,
			click,
			state.work.today,
		);
	},
	specsChangeDelegate: (key, workflow, click) => {
		if (!click) throw "this change needs the click of a person";
		if (readOnly()) throw "the profile of this project is read only";
		if (!/^[a-z0-9][a-z0-9_.-]*$/.test(workflow)) throw `\`${workflow}\` is not a recipe id`;
		if (!state.sync.mirror.some((t) => t.key === key))
			throw `${key} is not in the mirror: sync first`;
		return `wf:${workflow}`;
	},
	specsRead: (path) => specs.specsRead(need(state.specs), path),
	specsWrite: (path, text, stamp, create) =>
		specs.specsWrite(need(state.specs), path, text, stamp, create),
	specsValidate: (id) => specs.validate(need(state.specs), id),
	specsCapabilities: () => specs.capabilities(need(state.specs)),
	specsSpec: (path) => specs.specView(need(state.specs), path),
	specsQuestions: () => specs.questions(need(state.specs)),
	specsQuestionSave: (path, question, stamp) =>
		specs.questionSave(need(state.specs), path, question, stamp),
	specsQuestionCreate: (question) => specs.questionCreate(need(state.specs), question),
	specsTestplans: () => specs.testplans(need(state.specs)),
	specsBdd: () => specs.bdd(need(state.specs)),
	specsCoverage: (capability) => specs.coverage(need(state.specs), capability),
	specsFold: (specPath, questionId, answer, stamp, click) =>
		specs.foldAnswer(need(state.specs), specPath, questionId, answer, stamp, click),
	specsSplitDraft: (change) => specs.splitDraft(need(state.specs), change),
	specsSplitSave: (draft) => {
		specs.splitSave(need(state.specs), draft);
		return null;
	},
	specsSplitPreview: (change) =>
		needTracker(() => specs.splitPreview(need(state.specs), state.work, change)),
	specsSplitApply: (change, click) =>
		needTracker(() =>
			specs.splitApply(
				need(state.specs),
				state.work,
				state.sync.mirror,
				change,
				click,
				new Date().toISOString(),
			),
		),
	// No tracker means no mirrored items.
	specsArchive: (id, confirmed) =>
		specs.archive(
			need(state.specs),
			syncSources().length ? state.sync.mirror : [],
			id,
			confirmed,
			state.work.today,
		),
	compassGet: () => ex.compassGet(need(state.extensions)),
	compassPreview: (kind, id) => ex.compassPreview(need(state.extensions), kind, id),
	compassApply: (entries) => ex.compassApply(need(state.extensions), entries),
	compassUpgrade: (selection) => ex.compassUpgrade(need(state.extensions), selection),
	rolesSkillsGet: () => ex.rolesSkillsGet(need(state.extensions)),
	catalogGet: () => need(state.extensions).catalog,
	catalogPreview: (id) => ex.catalogPreview(need(state.extensions), id),
	catalogDeploy: (id) => ex.catalogDeploy(need(state.extensions), id),
	pluginReview: (path) => ex.pluginReview(need(state.extensions), path),
	pluginApply: (path, accepted) => {
		const done = ex.pluginApply(need(state.extensions), path, accepted);
		for (const id of accepted.filter((a) => a.startsWith("theme:")))
			state.themes = th.themeAdd(state.themes, { ...th.SAMPLE_THEME, id: id.slice(6) });
		for (const id of accepted.filter((a) => a.startsWith("language:")))
			state.languages = lg.languageAdd(state.languages, { ...lg.SAMPLE_PACK, code: id.slice(9) });
		return done;
	},
	themeList: () => state.themes,
	themeRead: (path) => th.themeRead(path),
	themeAdd: (theme) => {
		state.themes = th.themeAdd(state.themes, theme);
		return state.themes;
	},
	themeRemove: (id) => {
		state.themes = state.themes.filter((t) => t.id !== id);
		return state.themes;
	},
	themeExport: (path, theme) => th.themeExport(state.exportedThemes, path, theme),
	languageList: () => state.languages,
	languageRead: (path) => lg.languageRead(path),
	languageAdd: (pack) => {
		state.languages = lg.languageAdd(state.languages, pack);
		return state.languages;
	},
	languageRemove: (code) => {
		state.languages = state.languages.filter((p) => p.code !== code);
		return state.languages;
	},
	languageExport: (path, pack) => lg.languageExport(state.exportedLanguages, path, pack),
	pluginNew: (parent, click) => ex.pluginNew(parent, click),
	pluginPackage: (dir, dest, click) => ex.pluginPackage(need(state.extensions), dir, dest, click),
	pluginOpenLine: (dir, line) => ex.pluginOpenLine(need(state.extensions), dir, line),
	compassPolicies: () => ex.compassPolicies(need(state.extensions)),
	compassPolicyApply: (id, click) => ex.compassPolicyApply(need(state.extensions), id, click),
	compassImport: (path, click) => ex.compassImport(need(state.extensions), path, click),
	compassRemove: (kind, id, click) => ex.compassRemove(need(state.extensions), kind, id, click),
	catalogUndeploy: (id, click) => ex.catalogUndeploy(need(state.extensions), id, click),
	pluginList: () => ex.pluginList(need(state.extensions)),
	pluginSetEnabled: (name, on, click) =>
		ex.pluginSetEnabled(need(state.extensions), name, on, click),
	pluginRemove: (name, click) => ex.pluginRemove(need(state.extensions), name, click),
	pluginSettingsGet: (name) => ex.pluginSettingsGet(need(state.extensions), name),
	pluginSettingsSave: (name, values, click) =>
		ex.pluginSettingsSave(need(state.extensions), name, values, click),
	compassExternal: () => cs.compassExternal(need(state.extensions).setup),
	compassExternalRefresh: (click) => cs.compassExternalRefresh(need(state.extensions).setup, click),
	compassExternalReinstall: (id, click) =>
		cs.compassExternalReinstall(need(state.extensions).setup, id, click),
	compassContractInstall: (click) => cs.compassContractInstall(need(state.extensions).setup, click),
	compassObjectives: () => cs.compassObjectives(need(state.extensions).setup),
	compassObjectiveApply: (id, click) =>
		cs.compassObjectiveApply(need(state.extensions).setup, id, click),
	autoCommitGet: () => state.autoCommit,
	autoCommitSet: (on) => {
		state.autoCommit = on;
		return on;
	},
	// The commit of the sync action: nothing when the option is off.
	autoCommitRun: () => (state.autoCommit ? "a1b2c3d" : null),
	closeGuardState: () => state.inFlight,
	closeGuardDrafts: (count) => {
		state.inFlight.drafts = count;
		return null;
	},
	trayClose: () => null,
	trayOpen: () => null,
	closeAnyway: () => {
		state.closed = true;
		return null;
	},
	codexTrustState: () => state.codexTrusted,
	codexTrust: (click) => {
		if (!click) throw "this change needs the click of a person";
		state.codexTrusted = true;
		return null;
	},
	runnerInstall: (id, click) => {
		if (!click) throw "this change needs the click of a person";
		const r = state.agents.runners.find((x) => x.id === id);
		if (!r) throw `\`${id}\` is not a runner`;
		Object.assign(r, { state: "detected", path: `/usr/local/bin/${id}`, version: "1.0.0" });
		return null;
	},
	runnerSignIn: (id, device, click) => {
		if (!click) throw "this change needs the click of a person";
		const r = state.agents.runners.find((x) => x.id === id);
		if (r?.state !== "detected") throw `\`${id}\` is not installed`;
		// The login ends: a tool with a status command now answers "signed in".
		if (r.auth === "signedOut") r.auth = "signedIn";
		return id === "codex" ? (device ? "codex login --device-auth" : "codex login") : `${id} login`;
	},
	runnerCodexApiKey: (key, click) => {
		if (!click) throw "this change needs the click of a person";
		if (!key.trim()) throw "paste a key first";
		return null;
	},
	childList: () => ex.childList(need(state.extensions)),
	childAdd: (name, url) => ex.childAdd(need(state.extensions), name, url),
	childRemove: (id) => ex.childRemove(need(state.extensions), id),
	childClone: (id) => ex.childClone(need(state.extensions), id),
	childDeploy: (ids, keys) => ex.childDeploy(need(state.extensions), ids, keys),
	graphGet: () => kw.graphGet(need(state.knowledge), knowledgeEnv()),
	graphCode: () => kw.graphCode(need(state.knowledge)),
	graphCodeFocus: (file) => kw.graphCodeFocus(need(state.knowledge), file),
	graphCodeIndex: () => kw.graphCodeIndex(need(state.knowledge)),
	avatarGet: () => null,
	explainContextGet: (entity) => kw.explainContext(knowledgeEnv(), entity),
	docListGet: () => kw.docListGet(need(state.knowledge)),
	docReadOne: (path) => kw.docReadOne(need(state.knowledge), path),
	docWriteOne: (path, text, stamp, create) =>
		kw.docWriteOne(need(state.knowledge), path, text, stamp, create),
	slideThemeGet: () => kw.themeGet(need(state.knowledge)),
	slideThemeSet: (theme, stamp) => kw.themeSet(need(state.knowledge), theme, stamp),
	slideParse: (text) => kw.slideParse(text),
	deckList: () => kw.deckList(need(state.knowledge)),
	deckPdf: (path, dest) => kw.deckPdf(need(state.knowledge), path, dest),
	dashboardListGet: () => kw.dashboardList(need(state.knowledge)),
	dashboardGetOne: (slug) => kw.dashboardGet(need(state.knowledge), slug),
	dashboardSaveOne: (slug, dashboard, stamp) =>
		kw.dashboardSave(need(state.knowledge), slug, dashboard, stamp),
	dashboardDeleteOne: (slug, stamp) => kw.dashboardDelete(need(state.knowledge), slug, stamp),
	dashboardTile: (kind) => kw.dashboardTile(knowledgeEnv(), kind),
	dashboardTileBuild: (slug, text, budgetUsd) =>
		tb.tileBuild(
			agentPr(),
			kw.dashboardGet(need(state.knowledge), slug).readOnly,
			slug,
			text,
			budgetUsd,
		),
	learnGet: () => kw.learnGet(knowledgeEnv()),
	glossaryAddWord: (term, meaning, click) =>
		kw.glossaryAdd(
			need(state.knowledge),
			kw.learnGet(knowledgeEnv()).glossary,
			term,
			meaning,
			click,
		),
	learningGet: () => lrn.learningGet(need(state.learning)),
	learningFeedsRead: () => lrn.feedsRead(need(state.learning)),
	learningFeedAdd: (url, click) => lrn.feedAdd(need(state.learning), url, click),
	learningFeedRemove: (url, click) => lrn.feedRemove(need(state.learning), url, click),
	learningPathSave: (path, click) => lrn.pathSave(need(state.learning), path, click),
	learningPathDelete: (id, click) => lrn.pathDelete(need(state.learning), id, click),
	learningProgressSet: (person, step, done, click) =>
		lrn.progressSet(need(state.learning), person, step, done, click),
	exportDiagramsGet: () => kw.exportDiagrams(),
	exportDossierFile: (text, views, path) =>
		kw.exportDossier(need(state.knowledge), text, views, path),
	exportFunctionalFile: (text, path) => kw.exportFunctional(need(state.knowledge), text, path),
	exportSheetFile: (text, sheets, path) =>
		kw.exportSheet(need(state.knowledge), text, sheets, path),
	exportDossierCompleteFile: (text, _views, path, click) =>
		rp.exportDossierComplete(reports(), reportEnv(), text, path, click),
	exportCostingFile: (_text, path, click) =>
		rp.exportPage(reports(), reportEnv(), "costing", path, click),
	exportFlowsFile: (_text, path, click) =>
		rp.exportPage(reports(), reportEnv(), "flows", path, click),
	exportRaidFile: (_text, path, click) =>
		rp.exportPage(reports(), reportEnv(), "raid", path, click),
	exportSecurityFile: (_text, path, click) =>
		rp.exportPage(reports(), reportEnv(), "security", path, click),
	exportScheduleFile: (_text, slug, path, click) =>
		rp.exportPlan(
			reports(),
			reportEnv(),
			"schedule",
			() => work.planGet(need(state.work), slug),
			path,
			click,
		),
	exportGanttFile: (_text, slug, path, click) =>
		rp.exportPlan(
			reports(),
			reportEnv(),
			"gantt",
			() => work.planGet(need(state.work), slug),
			path,
			click,
		),
	exportWorkDoneFile: (_text, base, head, from, to, path, click) =>
		rp.exportWorkDone(reports(), reportEnv(), base, head, from, to, path, click),
	exportChangeRequestFiles: (title, base, head, _approvers, click) =>
		rp.exportChangeRequest(reports(), reportEnv(), title, base, head, click),
	exportChangeRequestPdfFiles: (title, base, head, _approvers, click) =>
		rp.exportChangeRequestPdf(reports(), reportEnv(), title, base, head, click),
	reportsWrittenGet: () => rp.writtenGet(reports()),
	reportsWrittenAdd: (report, click) =>
		rp.writtenAdd(reports(), "Ada Lovelace", new Date().toISOString().slice(0, 10), report, click),
	docDownload: (path, dest, click) =>
		kw.docDownload(need(state.knowledge), review().docx, path, dest, click),
	terminalApps: () => rp.terminalApps(state.reports, state.prefs.terminalApp),
	terminalLaunch: (folder, click) =>
		rp.terminalLaunch(state.reports, reportEnv(), state.prefs.terminalApp, folder, click),
	tiersGet: () => fx.tiersGet(state.factory),
	tiersSet: (row) => fx.tiersSet(state.factory, row),
	runsList: () => fx.runsList(state.factory, active()?.id ?? null),
	featuresList: async () =>
		active()
			? features(
					await handlers.syncItems({}),
					await handlers.specsChanges(),
					await handlers.runsList(),
					await handlers.pullsList(),
					(c) => state.specs.files[`${c.path}/proposal.md`]?.text ?? "",
				)
			: [],
	runGetOne: (run) => fx.runGetOne(state.factory, active()?.id ?? null, run),
	runLogPage: (run, after, limit) => fx.runLogPage(state.factory, run, after, limit),
	sessionsList: () => [
		...tb.sessions(ap.reviewSessions(agentPr())),
		...ea.estimateSessions(estimateAgent()),
		...fx.sessionsList(state.factory, active()?.id ?? null),
	],
	usageGet: () => fx.usageGet(state.factory, active()?.id ?? null),
	usageTreeGet: (run) => fx.usageTreeGet(state.factory, active()?.id ?? null, run),
	budgetSet: (scope, key, usd) => fx.budgetSet(state.factory, scope, key, usd),
	runDiff: (run) => fx.runDiff(state.factory, active()?.id ?? null, run),
	runStart: (key) => {
		const p = active();
		if (!p) throw "no project is open";
		return needTracker(() => fx.runStart(state.factory, p.id, state.sync.mirror, key));
	},
	runCancel: (run) => fx.runCancel(state.factory, run),
	runResume: (run, addUsd, addTokens, note) =>
		fx.runResume(state.factory, run, addUsd, addTokens, note),
	runUnblock: (run, note) => fx.runUnblock(state.factory, run, note),
	recipeAllowPrWrite: (recipe, click) => {
		if (!click) throw "this change needs the click of a person";
		if (!active()) throw "no active project";
		if (!fx.workflowsList(need(state.factory)).some((w) => w.id === recipe))
			throw `no recipe \`${recipe}\` in this project`;
		allowRecipePr(state.sync, recipe);
		return null;
	},
	runPause: (run) => fx.runPause(state.factory, run),
	runAttach: (run, name, bytes) => fx.runAttach(state.factory, run, name, bytes),
	runTakeOver: (run) => {
		// The person of this machine: the member that signed in, else the account name.
		const w = state.work;
		const who = w.team.members.find((m) => m.handle === w.me)?.name ?? w.account?.name ?? "Ada";
		const dir = fx.runTakeOver(state.factory, run, who);
		const key = state.factory.runs.find((r) => r.id === run)?.key;
		// A ticket that cannot be assigned does not undo the take over.
		if (key && w.me) {
			try {
				work.workAssign(w, state.sync.mirror, key, w.me, true);
			} catch {}
		}
		return dir;
	},
	runCloseDone: (run) => fx.runCloseDone(state.factory, run),
	runPlanApprove: (run) => {
		approverOnly(run);
		return fx.runPlanApprove(state.factory, run);
	},
	runPlanReject: (run, note) => {
		approverOnly(run);
		return fx.runPlanReject(state.factory, run, note);
	},
	killSwitchGet: () => fx.killSwitchGet(state.factory),
	runLogDegraded: () => fx.runLogDegraded(),
	killSwitchSet: (on) => {
		// "Stop all agents" stops a running estimate, as `factory::set_kill_switch` does.
		if (on) for (const stop of Object.values(estimateAgent().running)) stop();
		return fx.killSwitchSet(state.factory, on);
	},
	agentsStopAll: (click) => {
		if (!click) throw "this change needs the click of a person";
		const me = state.person ? withAccess(state.person) : teamPerson();
		if (!me.rights.includes("runs.start")) throw "this needs the right runs.start";
		for (const stop of Object.values(estimateAgent().running)) stop();
		return fx.agentsStopAll(state.factory, click);
	},
	workflowsList: () => fx.workflowsList(need(state.factory)),
	workflowGet: (id) => fx.workflowGet(need(state.factory), id),
	workflowCheck: (id, text) => fx.workflowCheck(need(state.factory), id, text),
	workflowRender: (id, workflow, text) =>
		fx.workflowRender(need(state.factory), id, workflow, text),
	workflowOptions: () => fx.workflowOptions(need(state.factory)),
	workflowCreate: (id, from) => fx.workflowCreate(need(state.factory), id, from),
	workflowRename: (id, to) => fx.workflowRename(need(state.factory), id, to),
	workflowDelete: (id) => fx.workflowDelete(need(state.factory), id),
	workflowProposals: () => fx.workflowProposals(need(state.factory)),
	workflowProposalApply: (id) => fx.workflowProposalApply(need(state.factory), id),
	workflowProposalDiscard: (id) => fx.workflowProposalDiscard(need(state.factory), id),
	workflowWrite: (id, text) => fx.workflowWrite(need(state.factory), id, text),
	rolesList: () => fx.rolesList(need(state.factory)),
	roleGet: (id) => fx.roleGet(need(state.factory), id),
	roleWrite: (id, text) => fx.roleWrite(need(state.factory), id, text),
	roleModelSet: (id, tier) => {
		const me = mePerson();
		if (!me.rights.includes("project.settings"))
			throw `missing right project.settings (${me.admin ? "admin" : (me.role ?? "admin")})`;
		return fx.roleModelSet(need(state.factory), id, tier);
	},
	questionsList: () => fx.questionsList(state.factory, active()?.id ?? null),
	questionAnswer: (run, id, choice) => fx.questionAnswer(state.factory, run, id, choice),
	messagesList: () => fx.messagesList(state.factory, active()?.id ?? null),
	messageReadMark: (run, n) => fx.messageReadMark(state.factory, run, n),
	approvalsList: () => fx.approvalsList(state.factory, active()?.id ?? null),
	approvalApprove: (id) => fx.approvalApprove(state.factory, id),
	approvalReject: (id) => fx.approvalReject(state.factory, id),
	approvalsAllowRecipe: (ids) => {
		if (!active()) throw "no active project";
		const me = state.person ? withAccess(state.person) : teamPerson();
		if (state.sync.file === "invalid") throw "the automation file is not valid: fix it first";
		// A refusal leaves the file as it was.
		const recipes = { ...state.sync.automation.recipe_writes };
		const save = () => {
			state.sync.automation.recipe_writes = recipes;
			state.sync.file = "valid";
		};
		try {
			fx.approvalsAllowRecipe(state.factory, active()?.id ?? null, ids, me.rights, recipes);
		} catch (e) {
			// The file is saved before the named writes go out (`allow_recipe`).
			if (String(e).startsWith("the permission is saved")) save();
			throw e;
		}
		save();
		return null;
	},
	pullsStatusGet: () => {
		const p = active();
		const forge = p ? state.files[p.id]?.connections?.forge : undefined;
		const c = forge ? state.connections.find((x) => x.id === forge) : undefined;
		return {
			connected: !!c,
			error: c ? (state.sync.failures[c.id] ?? (c.secret ? null : "no secret saved")) : null,
		};
	},
	pullsList: () => {
		const rows = fx.pullsList(state.factory, active()?.id ?? null);
		// The mock forge mirror belongs to the project that owns the factory demo, as its rows do.
		// A row that a detail copied into the forge mock shows once, in its place, with its state.
		const own = cp.prRows(prs());
		const mirror = rows.map((r) => own.find((o) => o.reference === r.reference) ?? r);
		return rows.length
			? [...mirror, ...own.filter((o) => !rows.some((r) => r.reference === o.reference))]
			: [];
	},
	assistantThreads: () => ai.threads(state.assistant, assistantEnv()),
	assistantCreate: (title) => ai.create(state.assistant, assistantEnv(), title),
	assistantGet: (id) => ai.get(state.assistant, assistantEnv(), id),
	assistantRename: (id, title) => ai.rename(state.assistant, assistantEnv(), id, title),
	assistantDelete: (id) => ai.remove(state.assistant, assistantEnv(), id),
	assistantWorktreeDiscard: (id, force) =>
		ai.worktreeDiscard(state.assistant, assistantEnv(), id, force),
	assistantDiff: (id) => ai.diff(state.assistant, assistantEnv(), id),
	assistantFileKeep: (id, path) => ai.fileKeep(state.assistant, assistantEnv(), id, path),
	assistantFileUndo: (id, path) => ai.fileUndo(state.assistant, assistantEnv(), id, path),
	assistantSaveDraft: (id, draft, context) =>
		ai.saveDraft(state.assistant, assistantEnv(), id, draft, context),
	assistantSettingsSet: (id, settings) => {
		if (settings.permission === "bypass" && fx.killSwitchGet(state.factory))
			throw "Bypass permissions is refused while the agents switch is off.";
		return ai.settingsSet(state.assistant, assistantEnv(), id, settings);
	},
	assistantRefAdd: (id, text) => ai.refAdd(state.assistant, assistantEnv(), id, text),
	assistantRefRemove: (id, text) => ai.refRemove(state.assistant, assistantEnv(), id, text),
	assistantSend: (id, text, quotes, context) =>
		ai.send(state.assistant, assistantEnv(), id, text, quotes, context),
	assistantStop: () => null,
	assistantLive: (thread) => xt.live(state.extras, thread),
	appDataFolder: () => xt.dataFolder(state.extras),
	appPortableSet: (on, click) => xt.portableSet(state.extras, on, click),
	appDataFolderMove: (to, click) => xt.dataFolderMove(state.extras, to, click),
	pictureGet: (which) => xt.pictureGet(state.extras, which),
	pictureSet: (which, path, click) => {
		if (which === "logo") need(true);
		return xt.pictureSet(state.extras, which, path, click);
	},
	feedbackMail: (title, details, click) => xt.feedbackMail(state.extras, title, details, click),
	figmaTokenState: () => state.extras.figmaToken,
	figmaTokenSet: (token, click) => xt.figmaTokenSet(state.extras, token, click),
	figmaFiles: (project) => xt.figmaFiles(state.extras, project),
	figmaPreview: (file) => xt.figmaPreview(state.extras, file),
	figmaTokens: (file) => xt.figmaTokens(state.extras, file),
	designFigView: (path) => xt.figView(path),
	gitLastChange: (path) => codeLastChange(code(), path),
	gitStashPop: (id, click) => xt.stashPop(code(), id, click),
	gitStashDiff: (id) => xt.stashDiff(code(), id),
	gitBranchFastForward: (branch, click) => xt.fastForward(state.extras, branch, click),
	gitLinkedInspect: (child) => xt.linkedInspect(ex.childList(need(state.extensions)), child),
	codeOrigin: () => (active() ? state.deliveryActions.origin : null),
	codeRemoteSet: (url, click) => deliveryActions.remoteSet(state.deliveryActions, url, click),
	codePublish: (connection, slug, click) =>
		deliveryActions.publish(state.deliveryActions, state.connections, connection, slug, click),
	codePullClose: (number, reason, click) => {
		const p = prs();
		if (!click) throw "this change needs the click of a person";
		if (cp.pullDetail(p, number).state !== "open") throw "the pull request is not open";
		if (reason.trim()) cp.pullComment(p, number, reason, true);
		cp.pullClose(p, number);
		return null;
	},
	codePullSendBack: (number, text, click) =>
		cp.pullVerdict(prs(), number, "request-changes", text, click),
	codePullArchiveSpec: (number, change, confirmed, click) => {
		const p = prs();
		if (!click) throw "this change needs the click of a person";
		if (cp.pullDetail(p, number).state !== "open") throw "the pull request is not open";
		specs.archive(
			need(state.specs),
			syncSources().length ? state.sync.mirror : [],
			change,
			confirmed,
			state.work.today,
		);
		return `${change}0000000`;
	},
	deviceLoginStart: (id, click) =>
		deliveryActions.deviceStart(state.deliveryActions, state.connections, id, click),
	deviceLoginPoll: (id, deviceCode) => {
		const done = deliveryActions.devicePoll(state.deliveryActions, deviceCode);
		const c = conn(id);
		state.secrets[id] = "device-token";
		c.secret = true;
		c.state = "untested";
		c.scopes = c.kind === "gitlab" ? ["api", "mcp"] : [];
		delete state.sync.failures[id];
		return done;
	},
	editorsList: () => deliveryActions.editors(),
	editorOpen: (editor, path, line) =>
		deliveryActions.editorOpen(state.deliveryActions, editor, path, line),
	openLink: (url) => deliveryActions.link(state.openedPages, url),
	revealPath: localPath,
	openDefault: localPath,
	assistantGrant: (id) => ai.grant(state.assistant, assistantEnv(), id),
	assistantRetry: (id) => ai.retry(state.assistant, assistantEnv(), id),
	assistantExplain: (id, entity) => ai.explain(state.assistant, assistantEnv(), id, entity),
	assistantToFactoryPreview: (id) => ai.toFactoryPreview(state.assistant, assistantEnv(), id),
	assistantToFactory: (id, workflow, click) =>
		ai.toFactory(state.assistant, assistantEnv(), id, workflow, click),
	conflictToFactory: (workflow, click) => conflictToFactory(code(), workflow, click),
	assistantDefaultsGet: () => ai.defaultsGet(state.assistant),
	assistantDefaultsSet: (d) => ai.defaultsSet(state.assistant, d),
	assistantOptions: () => ai.options(),
	assistantSlashCommands: (runner) => ai.slashCommands(runner),
	personasList: () => need(state.delivery.personas),
	personasSave: (list) => {
		need(null);
		dv.personasSave(state.delivery, list);
		return null;
	},
	assignmentsRead: () => need(state.delivery.assignments),
	ticketsConfigGet: () => need(state.delivery.tickets),
	ticketsConfigSave: (c) => {
		need(null);
		ch.checkKinds(state.delivery.tickets, c);
		dv.ticketsConfigSave(state.delivery, c);
		return null;
	},
	ticketsLinks: () => need(seedLinks()),
	deliveryNotes: () => need(seedNotes()),
	projectsOverview: () => cards(state.projects),
	projectOpenRemote: (id) => {
		if (!cards(state.projects).find((c) => c.id === id)?.webUrl) throw "the project has no remote";
		return null;
	},
	codePushTarget: () => {
		const branch = need(code()).branch;
		return { remote: "origin", branch, canPush: true, onDefault: branch === "main" };
	},
	codeChainWatch: () => {
		const c = codeStatus(code());
		return {
			base: "main",
			warnings: rv.withAcks(
				review(),
				chainGate([...c.staged, ...c.unstaged, ...c.untracked].map((f) => f.path)),
			),
		};
	},
	codeChainGate: (push) =>
		rv
			// Demo case: a push of the demo project leaves one spec without its test plan (screen 74).
			.withAcks(
				review(),
				chainGate(push ? DEMO_UNPUSHED : codeStatus(code()).staged.map((f) => f.path)),
			)
			.filter((w) => !w.ack),
	codeDocsUpdateStart: (_doc, _range, click) => {
		if (!click) throw "this change needs the click of a person";
		return "run-docs-1";
	},
	codeDocsUpdateCheck: () => [],
	codeChainAck: (_base, from, to, reason, click) => {
		const c = codeStatus(code());
		const changed = [...c.staged, ...c.unstaged, ...c.untracked].map((f) => f.path);
		return rv.chainAck(review(), chainGate(changed), from, to, reason, click);
	},
	codeChainAckWithdraw: (from, to, click) => rv.chainAckWithdraw(review(), from, to, click),
	codeCoverage: () => rv.coverage(),
	docSearch: (query) => rv.docSearch(need(state.knowledge).files, query),
	pageHistory: (path) => kw.pageHistory(need(state.knowledge), path),
	pageVersion: (path, sha) => kw.pageVersion(need(state.knowledge), path, sha),
	pageRestore: (path, sha, click) =>
		kw.pageRestore(
			need(state.knowledge),
			path.startsWith("docs/openspec/") ? need(state.specs).files : need(state.knowledge).files,
			path,
			sha,
			click,
		),
	docDocxList: () =>
		[...rv.docxList(review()), ...kw.docOthers(need(state.knowledge))].sort((a, b) =>
			a.path.localeCompare(b.path),
		),
	docAddFile: (source, click) => kw.docAddFile(need(state.knowledge), review().docx, source, click),
	docDocxRead: (path) => rv.docxRead(review(), path),
	specsRequirements: () => specs.requirementRows(need(state.specs)),
	specsTestplanGenerate: (capability, click) =>
		specs.testplanGenerate(need(state.specs), capability, click),
	applyRunRows: (slugs, rows, click) =>
		needTracker(() => work.applyRunRows(need(state.work), slugs, rows, click)),
	projectImport: () => ({ copied: [], skipped: [], conflicts: [] }),
};

/** The active project and the ref index, for the assistant commands. */
function assistantEnv(): ai.Env {
	const p = active();
	if (!p) throw "no active project";
	return { project: p.id, resolves: (ref) => resolve(ref)?.state === "resolved" };
}

/** The exports need an open project. */
function reports(): rp.MockReports {
	return need(state.reports);
}

function reportEnv(): rp.Env {
	const p = active();
	return { root: p?.path ?? "", readOnly: p?.overrides.readOnly === true };
}

/** The Work data of the active project. Without a project the commands fail as the real ones do. */
function need<T>(data: T): T {
	if (!active()) throw "no active project";
	return data;
}

function needTracker<T>(f: () => T): T {
	if (syncSources().length === 0) throw "the project has no issue tracker connection";
	return f();
}

const camel = (s: string) => s.replace(/_(\w)/g, (_, c: string) => c.toUpperCase());

/** The output of the fake terminal. The real app sends the event `terminal-output`, payload `TerminalOutput` (`{ id, data }`). */
export function onMockTerminalOutput(listener: (id: string, data: string) => void) {
	return cp.onTerminalOutput(prs(), listener);
}

/** `demo`: the first folder that the picker returns is the demo project (`DEMO_FOLDER`). */
export function installMockIpc(options: { demo?: boolean } = {}) {
	demo = options.demo === true;
	// The menu bar panel has no first run: the demo build opens the demo project for it.
	if (demo && window.location.pathname === "/tray") handlers.projectsOpen(DEMO_FOLDER, false);
	// Today / News of the demo build starts with four notices, three of today and one of the day before.
	if (demo) {
		const at = Date.now();
		seedNotices([
			{
				id: "demo:finished",
				kind: "info",
				title: "Reviewer finished",
				body: "Add the health dot",
				target: { route: "/flow/flow" },
				time: at,
				read: false,
			},
			{
				id: "demo:review",
				kind: "needs-you",
				title: "Grace asks for your review",
				body: "Rework the settings page",
				target: { route: "/code/now" },
				time: at - 60_000,
				read: false,
			},
			{
				id: "demo:budget",
				kind: "info",
				title: "Builder is at 80 % of its limit",
				body: "Add the health dot",
				target: { route: "/crew/spend" },
				time: at - 120_000,
				read: false,
			},
			{
				id: "demo:sync",
				kind: "error",
				title: "The sync with the issue tracker failed one time",
				target: { route: "/setup/project" },
				time: at - 24 * 3600 * 1000,
				read: true,
			},
		]);
	}
	if (demo) ex.seedWaitingPlugin();
	mockIPC((cmd, args) => {
		const handler = (handlers as Record<string, ((...a: unknown[]) => unknown) | undefined>)[
			camel(cmd)
		];
		if (!handler) throw new Error(`No mock handler for command: ${cmd}`);
		// The generated code sends `{ a, b }` in the order of the parameters.
		// A real command fails with a typed error: the raw text of a handler gets its code here, as Rust does.
		const fail = (e: unknown): never => {
			throw typeof e === "string" ? { ...classify(e), details: e } : e;
		};
		// A real command sends a copy. A shared object would hide a change from the query cache.
		// A handler can be async (an MCP start): wait for it, then copy.
		const copy = (v: unknown) => (v === undefined ? v : structuredClone(v));
		try {
			const out = handler(...Object.values((args ?? {}) as Record<string, unknown>));
			return out instanceof Promise ? out.then(copy, fail) : copy(out);
		} catch (e) {
			return fail(e);
		}
	});
}
