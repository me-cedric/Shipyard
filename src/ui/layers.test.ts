// Atomic design (`spec:design-system#REQ-005`): a layer imports only the layers under it, and no
// shared part imports a feature. The order: tokens, atoms, molecules, organisms, templates.
const LAYERS = ["tokens", "atoms", "molecules", "organisms", "templates"];

const sources = import.meta.glob(
	"/src/ui/{tokens,atoms,molecules,organisms,templates}/**/*.{ts,tsx}",
	{
		query: "?raw",
		import: "default",
		eager: true,
	},
) as Record<string, string>;

describe("atomic layers", () => {
	it("imports no higher layer and no feature", () => {
		const faults: string[] = [];
		let files = 0;
		for (const [path, text] of Object.entries(sources)) {
			if (path.includes(".test.")) continue;
			files += 1;
			const own = LAYERS.indexOf(path.split("/")[3] ?? "");
			for (const [, target] of text.matchAll(/from "([^"]+)"/g)) {
				if (!target) continue;
				if (target.startsWith("@/features")) faults.push(`${path} imports ${target}`);
				const layer = /^(?:@\/ui|\.\.)\/(\w+)\//.exec(target)?.[1];
				if (layer && LAYERS.indexOf(layer) > own) faults.push(`${path} imports ${target}`);
			}
		}
		expect(files).toBeGreaterThan(100);
		expect(faults).toEqual([]);
	});
});

// A component that three or more other features use belongs in `src/ui`. One that stays in its
// feature is a page or a container: it needs the router, the backend or the parts of a feature,
// and a shared part imports no feature. Each one is listed here with that reason.
const SHARED_IN_FEATURE: Record<string, string> = {
	"shell/no-project.tsx":
		"A page: it navigates, opens a project and shows the clone dialog of the projects feature.",
	"reports/page-export.tsx":
		"The export list of each page: each item calls a backend command of the reports feature.",
	"factory/runs/run-live.tsx":
		"The words and rows of a run event: they read the event sentences of the home feature.",
	"factory/runs/run-summary.tsx":
		"The name of the agent and the main action of a run: they build on the words of run-live.",
	"onboarding/checklist.tsx":
		"The Get started list: it reads the state of the other features and links to their pages.",
};

const features = import.meta.glob("/src/features/**/*.{ts,tsx}", {
	query: "?raw",
	import: "default",
	eager: true,
}) as Record<string, string>;

describe("shared components", () => {
	it("keeps a component that three features share in a feature only with a reason", () => {
		const users = new Map<string, Set<string>>();
		for (const [path, text] of Object.entries(features)) {
			if (path.includes(".test.")) continue;
			const own = path.split("/")[3] ?? "";
			for (const [, feature, rest] of text.matchAll(/from "@\/features\/([\w-]+)\/([^"]+)"/g)) {
				if (!feature || feature === own) continue;
				const file = `${feature}/${rest}.tsx`;
				if (!(`/src/features/${file}` in features)) continue; // a `.ts` file holds no component
				users.set(file, (users.get(file) ?? new Set()).add(own));
			}
		}
		const shared = [...users].filter(([, by]) => by.size >= 3).map(([file]) => file);
		expect(shared.sort()).toEqual(Object.keys(SHARED_IN_FEATURE).sort());
	});
});
