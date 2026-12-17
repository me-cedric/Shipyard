import { act, renderHook, screen, waitFor } from "@testing-library/react";
import { commands } from "@/lib/ipc";
import { renderApp } from "@/ui/test-utils";
import {
	COPIED_MS,
	copyText,
	type Handlers,
	MENU,
	useCopy,
	useEditorOpen,
	useMenus,
} from "./index";

function Items({ handlers }: { handlers: Handlers }) {
	const menu = useMenus();
	return (
		<p>
			{menu("connection", handlers)
				.map((i) => i.id)
				.join(",")}
		</p>
	);
}

function Probe() {
	const run = useEditorOpen()("docs/a.md");
	return run ? (
		<button type="button" onClick={run}>
			go
		</button>
	) : null;
}

describe("context menu table", () => {
	it("lists the actions of a kind in the order of the table and leaves out an action with no handler", () => {
		const run = () => {};
		renderApp(<Items handlers={{ "copy-ref": run, test: run, remove: run }} />);
		expect(screen.getByText("test,remove,copy-ref")).toBeInTheDocument();
	});

	it("has one entry for each kind of row", () => {
		expect(Object.keys(MENU).sort()).toEqual([
			"adr",
			"branch",
			"commit",
			"connection",
			"file",
			"project",
			"pull",
			"ref",
			"run",
			"spec",
			"ticket",
		]);
	});
});

describe("item actions", () => {
	it("offers Open in browser on a ticket and a pull request, and Show in folder on a file", () => {
		expect(MENU.ticket).toContain("open-browser");
		expect(MENU.pull).toContain("open-browser");
		expect(MENU.file).toEqual(expect.arrayContaining(["reveal", "open-default"]));
	});

	it("offers Open in the editor on each kind of entity that has a path, and no other", () => {
		const kinds = Object.entries(MENU)
			.filter(([, actions]) => actions.includes("open-editor"))
			.map(([kind]) => kind);
		expect(kinds.sort()).toEqual(["adr", "file", "project", "ref", "spec"]);
	});

	it("gives the editor handler once an editor is found, and it opens the path in that editor", async () => {
		const open = vi.spyOn(commands, "editorOpen");
		renderApp(<Probe />);
		(await screen.findByRole("button", { name: "go" })).click();
		await waitFor(() => expect(open).toHaveBeenCalledWith("vscode", "docs/a.md", null));
		open.mockRestore();
	});

	it("shows Copied for 1.5 s after a copy that worked, and not after a failed one", async () => {
		vi.useFakeTimers();
		const writeText = vi.fn().mockResolvedValue(undefined);
		Object.assign(navigator, { clipboard: { writeText } });
		const { result } = renderHook(() => useCopy());
		await act(() => result.current.copy("wi:A-1"));
		expect(writeText).toHaveBeenCalledWith("wi:A-1");
		expect(result.current.copied).toBe(true);
		act(() => vi.advanceTimersByTime(COPIED_MS));
		expect(result.current.copied).toBe(false);
		writeText.mockRejectedValue(new Error("denied"));
		expect(await copyText("x")).toBe(false);
		await act(() => result.current.copy("x"));
		expect(result.current.copied).toBe(false);
		vi.useRealTimers();
	});
});
