import { cleanup, createEvent, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { commands, unwrap } from "@/lib/ipc";
import { mockState } from "@/lib/ipc/mock";
import { mountApp } from "@/test/mount";
import { importAll, withTracker } from "@/test/tracker";
import { mountKnowledge } from "./harness";

const FILE = "docs/dashboards/team.yaml";
const tile = async (name: string) => within(await screen.findByRole("region", { name }));
/** The edit page of the dashboard of the mock project. */
const mountEdit = () => mountKnowledge("dashboards", "/library/dashboards/team/edit");
/** Opens the menu of a tile and picks one of its items. */
const pick = async (user: ReturnType<typeof userEvent.setup>, name: string, item: string) => {
	await user.click(await screen.findByRole("button", { name: `More ${name}` }));
	const role = item === "Show as table" ? "menuitemcheckbox" : "menuitem";
	await user.click(await screen.findByRole(role, { name: item }));
};

describe("Knowledge / Dashboards", () => {
	it("shows a dashboard as a grid of tiles with a count, each drawn from the data of the project", async () => {
		await mountKnowledge("dashboards");
		expect(await screen.findByRole("list", { name: "Tiles (4)" })).toBeInTheDocument();
		const work = await unwrap(commands.dashboardTile("questions"));
		const bars = (await tile("Questions")).getByRole("list", { name: /chart/ });
		await waitFor(() =>
			expect(within(bars).getAllByRole("listitem")).toHaveLength(work.rows.length),
		);
	});

	it("names the failure when the dashboards cannot be read, not the empty state", async () => {
		vi.spyOn(commands, "dashboardListGet").mockResolvedValue({
			status: "error",
			error: { code: "unknown", details: "the store is locked", action: null },
		} as never);
		await mountKnowledge("dashboards");
		expect(await within(await screen.findByRole("main")).findByRole("alert")).toBeVisible();
		expect(screen.queryByText("No dashboards")).toBeNull();
		vi.restoreAllMocks();
	});

	it("names the failure in the body of a tile that cannot be read, not an empty table", async () => {
		vi.spyOn(commands, "dashboardTile").mockResolvedValue({
			status: "error",
			error: { code: "unknown", details: "the store is locked", action: null },
		} as never);
		await mountKnowledge("dashboards");
		const questions = await tile("Questions");
		expect(await questions.findByRole("alert")).toBeVisible();
		expect(questions.queryByRole("table")).toBeNull();
		vi.restoreAllMocks();
	});

	it("gives the numbers behind a chart with Show as table", async () => {
		const user = userEvent.setup();
		await mountKnowledge("dashboards");
		const work = await unwrap(commands.dashboardTile("questions"));
		const t = await tile("Questions");
		await pick(user, "Questions", "Show as table");
		const rows = within(await t.findByRole("table")).getAllByRole("row");
		expect(rows).toHaveLength(work.rows.length + 1);
	});

	it("keeps only the top rows of a chart when the tile has a limit, and says that rows are cut", async () => {
		await unwrap(commands.projectsOpen("/mock/alpha", false));
		const all = await unwrap(commands.dashboardTile("questions"));
		expect(all.rows.length).toBeGreaterThan(1);
		const d = await unwrap(commands.dashboardGetOne("team"));
		const tiles = d.value.tiles.map((x) => (x.kind === "questions" ? { ...x, limit: 1 } : x));
		await unwrap(commands.dashboardSaveOne("team", { ...d.value, tiles }, d.stamp));
		await mountKnowledge("dashboards");
		const t = await tile("Questions");
		const bars = await t.findByRole("list", { name: /chart/ });
		expect(within(bars).getAllByRole("listitem")).toHaveLength(1);
		expect(t.getByText("Cut")).toBeInTheDocument();
	});

	it("sets the rows shown of a tile in its settings and keeps no limit for All", async () => {
		const user = userEvent.setup();
		await mountEdit();
		const saved = async () => (await unwrap(commands.dashboardGetOne("team"))).value.tiles;
		await user.click(await screen.findByRole("button", { name: "Tile settings Questions" }));
		const panel = within(await screen.findByRole("complementary", { name: "Tile settings" }));
		await user.click(panel.getByRole("combobox", { name: "Rows shown" }));
		await user.click(await screen.findByRole("option", { name: "5" }));
		await user.click(panel.getByRole("button", { name: "Save" }));
		await waitFor(async () =>
			expect((await saved()).find((x) => x.kind === "questions")?.limit).toBe(5),
		);
		await user.click(panel.getByRole("combobox", { name: "Rows shown" }));
		await user.click(await screen.findByRole("option", { name: "All" }));
		await user.click(panel.getByRole("button", { name: "Save" }));
		await waitFor(async () =>
			expect((await saved()).find((x) => x.kind === "questions")?.limit ?? 0).toBe(0),
		);
	});

	it("keeps a tile whose source is off visible, greyed, with the name of its source", async () => {
		await mountKnowledge("dashboards");
		const quality = await screen.findByRole("region", { name: "Quality" });
		await waitFor(() => expect(quality).toHaveAttribute("aria-disabled", "true"));
		expect(quality).toHaveTextContent("Quality is not available");
	});

	it("names the issue tracker on a tile whose issue tracker is not linked", async () => {
		await unwrap(commands.projectsOpen("/mock/alpha", false));
		await unwrap(
			commands.dashboardSaveOne(
				"team",
				{ title: "Team", tiles: [{ id: "a", kind: "tracker-assignee", x: 0, y: 0, w: 4, h: 3 }] },
				null,
			),
		);
		mountApp("/knowledge/dashboards");
		const items = await screen.findByRole("region", { name: "Items by owner" });
		await waitFor(() => expect(items).toHaveTextContent("Issue tracker is not available"));
	});

	it("saves a moved tile to the file", async () => {
		const user = userEvent.setup();
		await mountEdit();
		await user.click(await screen.findByRole("button", { name: "Tile settings Tickets" }));
		const panel = within(await screen.findByRole("complementary", { name: "Tile settings" }));
		await user.click(panel.getByRole("button", { name: "Move right" }));
		await waitFor(async () =>
			expect((await unwrap(commands.dashboardGetOne("team"))).value.tiles[0]?.x).toBe(1),
		);
		expect(mockState().knowledge.files[FILE]?.text).toContain("x: 1");
	});

	it("moves a tile down and up with buttons, and turns them off at the ends", async () => {
		const user = userEvent.setup();
		await mountEdit();
		await user.click(await screen.findByRole("button", { name: "Tile settings Tickets" }));
		const panel = within(await screen.findByRole("complementary", { name: "Tile settings" }));
		expect(panel.getByRole("button", { name: "Move up Tickets" })).toBeDisabled();
		const y = async (id: string) =>
			(await unwrap(commands.dashboardGetOne("team"))).value.tiles.find((x) => x.id === id)?.y;
		// The tile below takes the row, and Tickets goes below it.
		await user.click(panel.getByRole("button", { name: "Move down Tickets" }));
		await waitFor(async () => expect(await y("work")).toBe(3));
		expect(await y("quality")).toBe(0);
		expect(await y("runs")).toBe(0);
		await waitFor(() =>
			expect(panel.getByRole("button", { name: "Move down Tickets" })).toBeDisabled(),
		);
		await user.click(panel.getByRole("button", { name: "Move up Tickets" }));
		await waitFor(async () => expect(await y("work")).toBe(0));
		expect(await y("quality")).toBe(3);
	});

	it("shows a plain empty state, not a blank grid, for a dashboard with no tile", async () => {
		mockState().knowledge.files[FILE] = {
			text: "version: 1\ntitle: Team\ntiles: []\n",
			stamp: "9",
		};
		await mountKnowledge("dashboards");
		expect(await screen.findByText("No tiles")).toBeInTheDocument();
		cleanup();
		await mountEdit();
		expect(await screen.findByText("No tiles")).toBeInTheDocument();
	});

	it("moves a tile when it is dragged to another column", async () => {
		await mountEdit();
		const item = (await screen.findByRole("region", { name: "Tickets" })).closest("li");
		const grid = item?.parentElement;
		if (!(item && grid)) throw new Error("grid");
		// 12 columns of 100 px.
		grid.getBoundingClientRect = () => ({ left: 0, width: 1200 }) as DOMRect;
		const dataTransfer = { setData() {}, getData: () => "", effectAllowed: "" };
		// jsdom has no DragEvent, so the pointer column goes on the event by hand.
		const at = (target: Element, event: Event, clientX: number) => {
			Object.defineProperty(event, "clientX", { value: clientX });
			fireEvent(target, event);
		};
		at(item, createEvent.dragStart(item, { dataTransfer }), 50);
		at(grid, createEvent.drop(grid, { dataTransfer }), 250);
		await waitFor(async () =>
			expect((await unwrap(commands.dashboardGetOne("team"))).value.tiles[0]?.x).toBe(2),
		);
	});

	it("shows a dashboard that a newer version wrote and offers no move", async () => {
		const files = () => mockState().knowledge.files;
		await unwrap(commands.projectsOpen("/mock/alpha", false));
		const old = files()[FILE]?.text ?? "";
		files()[FILE] = { text: old.replace("version: 1", "version: 2"), stamp: "7" };
		await mountKnowledge("dashboards");
		expect(await screen.findByText("Read only")).toBeInTheDocument();
		expect(screen.queryByRole("link", { name: "Edit" })).toBeNull();
		cleanup();
		await mountEdit();
		expect(await screen.findByText("Read only")).toBeInTheDocument();
		expect(screen.queryByRole("button", { name: /^Tile settings/ })).toBeNull();
		expect(screen.queryByRole("button", { name: /^Remove tile/ })).toBeNull();
	});

	it("shows no edit control on a tile in read mode, and Edit opens the edit page", async () => {
		const user = userEvent.setup();
		await mountKnowledge("dashboards");
		await tile("Runs");
		expect(screen.queryByRole("button", { name: /^(Tile settings|Remove tile)/ })).toBeNull();
		expect(screen.queryByRole("group", { name: "Add a tile" })).toBeNull();
		await user.click(await screen.findByRole("link", { name: "Edit" }));
		expect(await screen.findByRole("heading", { level: 1, name: "Team" })).toBeInTheDocument();
		expect(screen.getByRole("link", { name: "Dashboards" })).toHaveAttribute(
			"href",
			"/library/dashboards",
		);
		await user.click(screen.getByRole("link", { name: "Done" }));
		expect(
			await screen.findByRole("heading", { level: 1, name: "Dashboards" }),
		).toBeInTheDocument();
	});

	it("renames a dashboard on its edit page", async () => {
		const user = userEvent.setup();
		await mountEdit();
		// The shell has a "Rename" of its own: take the one of the page.
		const page = within(await screen.findByRole("main"));
		await user.click(await page.findByRole("button", { name: "Rename" }));
		const name = screen.getByRole("textbox", { name: "Dashboard name" });
		await user.clear(name);
		await user.type(name, "Delivery");
		await user.click(screen.getByRole("button", { name: "Save" }));
		expect(await screen.findByRole("heading", { level: 1, name: "Delivery" })).toBeInTheDocument();
		expect((await unwrap(commands.dashboardGetOne("team"))).value.title).toBe("Delivery");
	});

	it("deletes a dashboard after one question, and goes back to the list", async () => {
		const user = userEvent.setup();
		await mountEdit();
		const page = within(await screen.findByRole("main"));
		await user.click(await page.findByRole("button", { name: "Delete dashboard" }));
		// The first click only asks: the file is still there.
		expect(await unwrap(commands.dashboardListGet())).toHaveLength(4);
		await user.click(await screen.findByRole("button", { name: /^Delete .* and its file$/ }));
		await waitFor(async () =>
			expect((await unwrap(commands.dashboardListGet())).map((d) => d.slug)).not.toContain("team"),
		);
		await waitFor(() => expect(screen.queryByRole("button", { name: "Done" })).toBeNull());
	});

	it("keeps a dashboard that changed on disk after it was read, and says so", async () => {
		const user = userEvent.setup();
		await mountEdit();
		const page = within(await screen.findByRole("main"));
		await page.findByRole("button", { name: "Delete dashboard" });
		// Another writer saves the file after the page read it.
		const d = await unwrap(commands.dashboardGetOne("team"));
		await unwrap(commands.dashboardSaveOne("team", d.value, d.stamp));
		await user.click(await page.findByRole("button", { name: "Delete dashboard" }));
		await user.click(await screen.findByRole("button", { name: /^Delete .* and its file$/ }));
		expect(await screen.findByText(/changed on disk|changed since/i)).toBeInTheDocument();
		expect((await unwrap(commands.dashboardListGet())).map((d) => d.slug)).toContain("team");
	});

	it("turns Delete dashboard off for a person without the right knowledge.edit", async () => {
		await unwrap(commands.projectsOpen("/mock/alpha", false));
		mockState().person = {
			member: "bo",
			found: "email",
			role: "viewer",
			admin: false,
			readOnly: false,
			rights: [],
		};
		mountApp("/library/dashboards/team/edit");
		expect(await screen.findByRole("button", { name: "Delete dashboard" })).toBeDisabled();
	});

	it("links to the pages that hold more numbers", async () => {
		await mountKnowledge("dashboards");
		const more = within(await screen.findByRole("region", { name: "More numbers" }));
		expect(more.getByRole("link", { name: "Spend of the agents" })).toHaveAttribute(
			"href",
			"/crew/spend",
		);
		expect(more.getByRole("link", { name: "Quality gates" })).toHaveAttribute(
			"href",
			"/flow/health",
		);
		expect(more.getByRole("link", { name: "Plan and load of people" })).toHaveAttribute(
			"href",
			"/plan/timeline",
		);
	});

	it("shows the states of the Runs tile as plain words, not as codes", async () => {
		await mountKnowledge("dashboards");
		const runs = await tile("Runs");
		expect(await runs.findByText("Pull request open")).toBeInTheDocument();
		expect(runs.queryByText("PROpen")).toBeNull();
	});

	it("pins a tile, and the pinned tile shows at the top of Dashboards and not on Home", async () => {
		const user = userEvent.setup();
		const router = await mountKnowledge("dashboards");
		await pick(user, "Runs", "Pin to Today");
		expect(await screen.findByRole("heading", { name: "Pinned (1)" })).toBeInTheDocument();
		await router.navigate({ to: "/home/today" });
		await screen.findByRole("heading", { level: 1, name: /^(Today|\d+ things? needs? you)$/ });
		expect(screen.queryByRole("heading", { name: /^Pinned/ })).toBeNull();
		await router.navigate({ to: "/knowledge/dashboards" });
		const pinned = within(await screen.findByRole("region", { name: "Pinned" }));
		await user.click(await pinned.findByRole("button", { name: "More Runs" }));
		await user.click(await screen.findByRole("menuitem", { name: "Unpin from Today" }));
		await waitFor(() => expect(screen.queryByRole("heading", { name: /^Pinned/ })).toBeNull());
	});

	it("adds a tile, renames and widens it in its settings, and removes it", async () => {
		const user = userEvent.setup();
		await mountEdit();
		const kinds = within(await screen.findByRole("group", { name: "Add a tile" }));
		await user.click(kinds.getByRole("button", { name: "Specs" }));
		const saved = async () => (await unwrap(commands.dashboardGetOne("team"))).value.tiles;
		await waitFor(async () => expect((await saved()).map((x) => x.id)).toContain("specs"));
		await user.click(await screen.findByRole("button", { name: "Tile settings Specs" }));
		const panel = within(await screen.findByRole("complementary", { name: "Tile settings" }));
		await user.type(panel.getByRole("textbox", { name: "Name" }), "Spec health");
		await user.click(panel.getByRole("combobox", { name: "Width" }));
		await user.click(await screen.findByRole("option", { name: "6" }));
		await user.click(panel.getByRole("button", { name: "Save" }));
		await waitFor(async () =>
			expect((await saved()).find((x) => x.id === "specs")).toMatchObject({
				title: "Spec health",
				w: 6,
			}),
		);
		await user.click(await screen.findByRole("button", { name: "Remove tile Spec health" }));
		await waitFor(async () => expect((await saved()).some((x) => x.id === "specs")).toBe(false));
		await user.click(await screen.findByRole("button", { name: "Undo" }));
		await waitFor(async () => expect((await saved()).some((x) => x.id === "specs")).toBe(true));
	});

	it("creates a dashboard from a template", async () => {
		const user = userEvent.setup();
		await mountKnowledge("dashboards");
		await user.click(await screen.findByRole("button", { name: "More" }));
		await user.click(
			await screen.findByRole("menuitem", { name: "New dashboard: Project manager" }),
		);
		await waitFor(async () =>
			expect((await unwrap(commands.dashboardGetOne("pm"))).value.tiles.map((x) => x.kind)).toEqual(
				["tracker-open", "tracker-status", "tracker-assignee", "estimates", "questions", "work"],
			),
		);
		expect(await screen.findByRole("list", { name: "Tiles (6)" })).toBeInTheDocument();
	});

	it("counts the tracker items by assignee and follows the person filter", async () => {
		const user = userEvent.setup();
		await withTracker();
		await importAll();
		await unwrap(
			commands.dashboardSaveOne(
				"team",
				{ title: "Team", tiles: [{ id: "a", kind: "tracker-assignee", x: 0, y: 0, w: 4, h: 3 }] },
				null,
			),
		);
		mountApp("/knowledge/dashboards");
		const items = await unwrap(commands.syncItems({}));
		const open = items.filter((i) => i.category !== "done");
		const t = await tile("Items by owner");
		await pick(user, "Items by owner", "Show as table");
		const total = async () =>
			within(await t.findByRole("table"))
				.getAllByRole("row")
				.slice(1)
				.reduce((n, r) => n + Number(r.lastElementChild?.textContent), 0);
		await waitFor(async () => expect(await total()).toBe(open.length));
		const member = open.find((i) => i.member)?.member as string;
		const team = await unwrap(commands.workTeam());
		const name = team.team.members.find((m) => m.handle === member)?.name as string;
		await user.click(screen.getByRole("combobox", { name: "Person" }));
		await user.click(await screen.findByRole("option", { name }));
		await waitFor(async () =>
			expect(await total()).toBe(open.filter((i) => i.member === member).length),
		);
	});

	it("starts a project that has no dashboard with one primary action", async () => {
		const user = userEvent.setup();
		const files = mockState().knowledge.files;
		for (const f of Object.keys(files)) if (f.startsWith("docs/dashboards/")) delete files[f];
		await mountKnowledge("dashboards");
		await user.click(await screen.findByRole("button", { name: "Dashboards" }));
		expect(await screen.findByRole("list", { name: "Tiles (10)" })).toBeInTheDocument();
		expect(mockState().knowledge.files[FILE]).toBeDefined();
	});
});

describe("Dashboards / Build a tile for me (spec:app-redesign#REQ-032, #REQ-033)", () => {
	const saved = async () => (await unwrap(commands.dashboardGetOne("team"))).value.tiles;
	/** Opens the form, says what the tile must show and starts the build. */
	const build = async (user: ReturnType<typeof userEvent.setup>, words: string) => {
		await user.click(await screen.findByRole("button", { name: "Build a tile for me" }));
		await user.type(screen.getByRole("textbox", { name: "What the tile must show" }), words);
		await user.click(screen.getByRole("button", { name: "Build" }));
	};
	const proposed = async () =>
		within(await screen.findByRole("region", { name: "Proposed tile" }, { timeout: 4000 }));

	it("shows a proposed tile with Accept and Discard, and the dashboard does not change", async () => {
		const user = userEvent.setup();
		await mountEdit();
		const before = mockState().knowledge.files[FILE]?.text;
		await build(user, "Runs by state");
		const p = await proposed();
		expect(p.getByRole("region", { name: "Runs by state" })).toBeInTheDocument();
		expect(p.getByRole("button", { name: "Accept" })).toBeInTheDocument();
		expect(p.getByRole("button", { name: "Discard" })).toBeInTheDocument();
		expect(mockState().knowledge.files[FILE]?.text).toBe(before);
		expect(screen.getByRole("list", { name: "Tiles (4)" })).toBeInTheDocument();
	});

	it("puts the tile on the dashboard when the person accepts it", async () => {
		const user = userEvent.setup();
		await mountEdit();
		await build(user, "Specs health");
		await user.click((await proposed()).getByRole("button", { name: "Accept" }));
		await waitFor(async () =>
			expect((await saved()).at(-1)).toMatchObject({ kind: "specs", title: "Specs health", w: 4 }),
		);
		expect(await screen.findByRole("list", { name: "Tiles (5)" })).toBeInTheDocument();
		expect(screen.queryByRole("region", { name: "Proposed tile" })).toBeNull();
	});

	it("drops the proposed tile on Discard", async () => {
		const user = userEvent.setup();
		await mountEdit();
		await build(user, "Specs health");
		await user.click((await proposed()).getByRole("button", { name: "Discard" }));
		expect(screen.queryByRole("region", { name: "Proposed tile" })).toBeNull();
		expect(await saved()).toHaveLength(4);
		expect(screen.getByRole("textbox", { name: "What the tile must show" })).toBeInTheDocument();
	});

	it("is a session while it runs, and Stop ends it with no tile and no error", async () => {
		const user = userEvent.setup();
		await mountEdit();
		await build(user, "Runs by state");
		expect(await screen.findByText("The agent builds the tile")).toHaveRole("status");
		const rows = await unwrap(commands.sessionsList());
		expect(rows[0]).toMatchObject({ key: "team", step: "tile", state: "running" });
		await user.click(screen.getByRole("button", { name: "Stop" }));
		expect(
			await screen.findByRole("textbox", { name: "What the tile must show" }),
		).toBeInTheDocument();
		expect(screen.queryByRole("region", { name: "Proposed tile" })).toBeNull();
		expect(screen.queryByRole("alert")).toBeNull();
		expect(await unwrap(commands.sessionsList())).toEqual(
			expect.not.arrayContaining([expect.objectContaining({ step: "tile" })]),
		);
		expect(await saved()).toHaveLength(4);
	});

	it("sends the budget that the person set, and says when the budget is spent", async () => {
		const user = userEvent.setup();
		await mountEdit();
		await user.click(await screen.findByRole("button", { name: "Build a tile for me" }));
		const budget = within(screen.getByRole("group", { name: "Budget (USD)" }));
		expect(budget.getByRole("status")).toHaveTextContent("$2");
		await user.click(budget.getByRole("button", { name: "More budget" }));
		expect(budget.getByRole("status")).toHaveTextContent("$3");
		const sent = vi.spyOn(commands, "dashboardTileBuild");
		await user.type(screen.getByRole("textbox", { name: "What the tile must show" }), "spent");
		await user.click(screen.getByRole("button", { name: "Build" }));
		// The shared budget is spent: more budget for the tile changes nothing, so the page does not say it.
		expect(await screen.findByRole("alert")).toHaveTextContent(
			"The budget is spent. The review waits for the next budget.",
		);
		expect(sent).toHaveBeenCalledWith("team", "spent", 3);
		// The budget of the tile is spent: the page says to add budget.
		sent.mockResolvedValueOnce({
			status: "error",
			error: "the budget of $3.00 is spent: the tile waits for a larger budget",
		} as never);
		await user.click(screen.getByRole("button", { name: "Build" }));
		await waitFor(() =>
			expect(screen.getByRole("alert")).toHaveTextContent(
				"The budget is spent. Add budget, then build again.",
			),
		);
		sent.mockRestore();
	});

	it("keeps the proposed tile when the file changed on disk, and accepts it on the next click", async () => {
		const user = userEvent.setup();
		await mountEdit();
		await build(user, "Specs health");
		const p = await proposed();
		// The file changes behind the page while the proposal waits.
		const d = await unwrap(commands.dashboardGetOne("team"));
		await unwrap(commands.dashboardSaveOne("team", d.value, d.stamp));
		await user.click(p.getByRole("button", { name: "Accept" }));
		expect(await screen.findByRole("alert")).toHaveTextContent("The file changed on disk");
		expect(await saved()).toHaveLength(4);
		await user.click((await proposed()).getByRole("button", { name: "Accept" }));
		expect(await screen.findByRole("list", { name: "Tiles (5)" })).toBeInTheDocument();
		expect(screen.queryByRole("region", { name: "Proposed tile" })).toBeNull();
		expect(screen.queryByRole("alert")).toBeNull();
	});

	it("keeps the form open while a build runs, and stops each build of the dashboard", async () => {
		const user = userEvent.setup();
		await mountEdit();
		// A build of the same dashboard that this page did not start.
		const other = unwrap(commands.dashboardTileBuild("team", "Runs", 1)).catch((e) => e);
		await build(user, "Runs by state");
		expect(await screen.findByText("The agent builds the tile")).toHaveRole("status");
		expect(screen.getByRole("button", { name: "Build a tile for me" })).toBeDisabled();
		await user.click(screen.getByRole("button", { name: "Stop" }));
		expect(await other).toMatchObject({ code: "stopped" });
		expect(await unwrap(commands.sessionsList())).toEqual(
			expect.not.arrayContaining([expect.objectContaining({ step: "tile" })]),
		);
	});

	it("stops the build when the person leaves the page", async () => {
		const user = userEvent.setup();
		await mountEdit();
		await build(user, "Runs by state");
		expect(await screen.findByText("The agent builds the tile")).toHaveRole("status");
		const stop = vi.spyOn(commands, "prReviewStop");
		cleanup();
		await waitFor(() => expect(stop).toHaveBeenCalledTimes(1));
		stop.mockRestore();
	});

	it("has no build button on a read-only dashboard", async () => {
		const files = () => mockState().knowledge.files;
		await unwrap(commands.projectsOpen("/mock/alpha", false));
		const old = files()[FILE]?.text ?? "";
		files()[FILE] = { text: old.replace("version: 1", "version: 2"), stamp: "7" };
		await mountEdit();
		expect(await screen.findByText("Read only")).toBeInTheDocument();
		expect(screen.queryByRole("button", { name: "Build a tile for me" })).toBeNull();
	});

	it("turns the build button off for a person without the right knowledge.edit", async () => {
		await unwrap(commands.projectsOpen("/mock/alpha", false));
		mockState().person = {
			member: "bo",
			found: "email",
			role: "viewer",
			admin: false,
			readOnly: false,
			rights: [],
		};
		mountApp("/library/dashboards/team/edit");
		const button = await screen.findByRole("button", { name: "Build a tile for me" });
		expect(button).toBeDisabled();
		expect(button).toHaveAccessibleDescription("Your role, Viewer, cannot change the library.");
	});
});
