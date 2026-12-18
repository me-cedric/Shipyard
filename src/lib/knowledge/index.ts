import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useOnFileChange } from "@/lib/files";
import {
	type AppFailure,
	commands,
	type Dashboard_Serialize,
	type DocList,
	type KGraph_Serialize,
	type Learn,
	type TileData_Serialize,
	type TileProposal,
	toFailure,
	unwrap,
} from "@/lib/ipc";
import { useActiveProject } from "@/lib/projects";

export type KGraph = KGraph_Serialize;
export type Dashboard = Dashboard_Serialize;
export type TileData = TileData_Serialize;
export type { DocList, Learn, TileProposal };

export const knowledgeKeys = {
	all: ["knowledge"] as const,
	docs: ["knowledge", "docs"] as const,
};
const key = (...k: string[]) => ["knowledge", ...k] as const;

/** The folders of the handbook, the documents and the decks, as the Rust store names them. */
export const DOC_DIR = {
	handbook: "docs/handbook",
	documents: "docs/documents",
	slides: "docs/slides",
} as const;

/** The tile catalogue of the Rust store. */
export const TILE_KINDS = [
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
] as const;

export const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
export const slug = (name: string) =>
	name
		.toLowerCase()
		.normalize("NFD")
		.replace(/[̀-ͯ]/g, "")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");

function useProjectQuery<T>(k: readonly string[], fn: () => Promise<T>) {
	const active = useActiveProject().data;
	return useQuery({ queryKey: k, queryFn: fn, enabled: !!active });
}

export const useGraph = () => useProjectQuery(key("graph"), () => unwrap(commands.graphGet()));
export const useCodeGraph = () =>
	useProjectQuery(key("code-graph"), () => unwrap(commands.graphCode()));
/** The symbols of one file and their callers and callees, for the focus view of the code graph. */
export function useCodeFocus(file: string | null) {
	const active = useActiveProject().data;
	return useQuery({
		queryKey: key("code-focus", file ?? ""),
		queryFn: () => unwrap(commands.graphCodeFocus(file ?? "")),
		enabled: !!active && file !== null,
	});
}
export const useLearn = () => useProjectQuery(key("learn"), () => unwrap(commands.learnGet()));
export const useDocList = () =>
	useProjectQuery(knowledgeKeys.docs, () => unwrap(commands.docListGet()));
/** The decks of the slides folder: HTML decks and older Markdown decks (ADR 0016). */
export const useDeckList = () => useProjectQuery(key("decks"), () => unwrap(commands.deckList()));
export const useSlideTheme = () =>
	useProjectQuery(key("theme"), () => unwrap(commands.slideThemeGet()));
export const useDashboards = () =>
	useProjectQuery(key("dashboards"), () => unwrap(commands.dashboardListGet()));
/** The Index action of the code graph. The app starts a server that is off for this run only. */
export function useIndexCode() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: () => unwrap(commands.graphCodeIndex()),
		onSuccess: () => qc.invalidateQueries({ queryKey: key("code-graph") }),
	});
}

/** The numbers behind one tile. A tile whose source is off comes back with `off` set. */
export function useTile(kind: string, enabled = true) {
	const active = useActiveProject().data;
	return useQuery({
		queryKey: key("tile", kind),
		queryFn: () => unwrap(commands.dashboardTile(kind)),
		enabled: !!active && enabled,
	});
}

/**
 * One page, document or deck with its stamp. A write sends the stamp of the read, so a change on
 * disk gives a conflict and the person chooses (REQ-011). The Markdown files live in the repository.
 */
export function useDocFile(path: string) {
	const qc = useQueryClient();
	const q = useQuery({
		queryKey: key("file", path),
		queryFn: () => unwrap(commands.docReadOne(path)),
		refetchOnWindowFocus: false,
		refetchOnMount: "always",
		gcTime: 0,
	});
	const [draft, setDraft] = useState<string | null>(null);
	const [conflict, setConflict] = useState<string | null>(null);
	const [failure, setFailure] = useState<unknown>(null);
	// A draft keeps its text; the stamp conflict shows at the save.
	useOnFileChange(path, () => {
		if (draft === null) void q.refetch();
	});
	const saved = q.data?.text ?? "";

	const write = async (stamp: string | null) => {
		if (draft === null) return false;
		setFailure(null);
		try {
			const w = await unwrap(commands.docWriteOne(path, draft, stamp, false));
			if (w.conflict) {
				setConflict(w.stamp ?? "");
				return false;
			}
			await q.refetch();
			setDraft(null);
			setConflict(null);
			await Promise.all([
				qc.invalidateQueries({ queryKey: knowledgeKeys.all }),
				qc.invalidateQueries({ queryKey: ["refs"] }),
			]);
			return true;
		} catch (e) {
			setFailure(e);
			return false;
		}
	};

	return {
		ready: q.isSuccess,
		text: draft ?? saved,
		dirty: draft !== null && draft !== saved,
		conflict: conflict !== null,
		error: failure ? message(failure) : q.isError ? message(q.error) : null,
		/** The thrown value, for `ErrorNotice`. */
		failure: failure ?? (q.isError ? q.error : null),
		setText: setDraft,
		save: () => write(q.data?.stamp ?? null),
		/** Keep my text: write over the file that changed on disk. */
		keepMine: () => write(conflict),
		/** Take the text on disk. */
		reload: async () => {
			setDraft(null);
			setConflict(null);
			await q.refetch();
		},
	};
}

/** Create a file: the write refuses to replace one that exists. */
export function useCreateDoc() {
	const qc = useQueryClient();
	return useCallback(
		async (path: string, text: string) => {
			const w = await unwrap(commands.docWriteOne(path, text, null, true));
			if (w.conflict) throw new Error(path);
			await Promise.all([
				qc.invalidateQueries({ queryKey: knowledgeKeys.all }),
				qc.invalidateQueries({ queryKey: ["refs"] }),
			]);
		},
		[qc],
	);
}

/** One dashboard file. A save never makes a commit. A newer file is read-only (REQ-022). */
export function useDashboard(slugName: string) {
	const qc = useQueryClient();
	const q = useQuery({
		queryKey: key("dashboard", slugName),
		queryFn: () => unwrap(commands.dashboardGetOne(slugName)),
		refetchOnWindowFocus: false,
	});
	const save = async (dashboard: Dashboard) => {
		const w = await unwrap(commands.dashboardSaveOne(slugName, dashboard, q.data?.stamp ?? null));
		await qc.invalidateQueries({ queryKey: key("dashboard", slugName) });
		return !w.conflict;
	};
	/** Delete the file. A file that changed since it was read stays, and this gives false. */
	const remove = async () => {
		const w = await unwrap(commands.dashboardDeleteOne(slugName, q.data?.stamp ?? ""));
		if (w.conflict) {
			await qc.invalidateQueries({ queryKey: key("dashboard", slugName) });
			return false;
		}
		qc.removeQueries({ queryKey: key("dashboard", slugName) });
		await qc.invalidateQueries({ queryKey: key("dashboards") });
		return true;
	};
	return {
		view: q.data,
		error: q.isError ? message(q.error) : null,
		failure: q.isError ? q.error : null,
		save,
		remove,
	};
}

/**
 * "Build a tile for me": one agent turn proposes a tile from the words of the person
 * (spec:app-redesign#REQ-032). The turn has a budget, is a session of Crew while it runs, and
 * stops as a session does (spec:app-redesign#REQ-033). Nothing is saved: the page saves the tile
 * when the person accepts it. One build runs at a time, and it stops when the page goes away.
 */
export function useTileBuild(slugName: string) {
	const qc = useQueryClient();
	const [working, setWorking] = useState(false);
	const [proposal, setProposal] = useState<TileProposal | null>(null);
	const [failure, setFailure] = useState<AppFailure | null>(null);
	const busy = useRef(false);
	// Crew reads the sessions again when the turn starts and when it ends.
	const crew = () => void qc.invalidateQueries({ queryKey: ["factory"] });
	const start = async (text: string, budgetUsd: number) => {
		if (busy.current) return;
		busy.current = true;
		setWorking(true);
		setFailure(null);
		setProposal(null);
		try {
			const turn = unwrap(commands.dashboardTileBuild(slugName, text, budgetUsd));
			crew();
			setProposal(await turn);
		} catch (e) {
			const f = toFailure(e);
			// The person stopped it: no error line.
			if (f.code !== "stopped") setFailure(f);
		} finally {
			busy.current = false;
			setWorking(false);
			crew();
		}
	};
	/** The stop of each build session of this dashboard: the page runs one build for a dashboard. */
	const stop = useCallback(async () => {
		const rows = await unwrap(commands.sessionsList());
		for (const r of rows)
			if (r.step === "tile" && r.key === slugName && r.pull != null)
				await unwrap(commands.prReviewStop(r.pull));
	}, [slugName]);
	// A build that nobody waits for must not spend: it stops with the page.
	useEffect(
		() => () => {
			if (busy.current) void stop().catch(() => {});
		},
		[stop],
	);
	return { working, proposal, failure, start, stop, discard: () => setProposal(null) };
}

// ---------------------------------------------------------------- pins

/** `person` is the team handle that a tracker tile follows. */
export type Pin = { slug: string; id: string; kind: string; person?: string };
// shortcut: the pins live in the webview storage of this machine; upgrade when the preferences hold a list (Q-070).
const PINS = "shipyard.pins";
const listeners = new Set<() => void>();
const read = (): string => localStorage.getItem(PINS) ?? "[]";

/** The tiles that the person pinned to Home. A per-person setting, not a project file. */
export function usePins() {
	const raw = useSyncExternalStore((l) => {
		listeners.add(l);
		return () => listeners.delete(l);
	}, read);
	const pins = JSON.parse(raw) as Pin[];
	const same = (a: Pin, b: Pin) => a.slug === b.slug && a.id === b.id;
	return {
		pins,
		pinned: (p: Pin) => pins.some((x) => same(x, p)),
		toggle: (p: Pin) => {
			const next = pins.some((x) => same(x, p)) ? pins.filter((x) => !same(x, p)) : [...pins, p];
			localStorage.setItem(PINS, JSON.stringify(next));
			for (const l of listeners) l();
		},
	};
}

// ---------------------------------------------------------------- graph focus

let focused: string | null = null;
const focusListeners = new Set<() => void>();

/** The entity that the graph centres on, with its neighbours. Open in graph sets it (REQ-004). */
export function useGraphFocus() {
	const focus = useSyncExternalStore(
		(l) => {
			focusListeners.add(l);
			return () => focusListeners.delete(l);
		},
		() => focused,
	);
	return [
		focus,
		(ref: string | null) => {
			focused = ref;
			for (const l of focusListeners) l();
		},
	] as const;
}
