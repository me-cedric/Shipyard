import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { en } from "@/lib/i18n/en";
import { commands, unwrap } from "@/lib/ipc";
import { mockState } from "@/lib/ipc/mock";
import { mountApp } from "@/test/mount";

const o = en.onboarding;
const titles = Object.values(o.steps).map((s) => s.title);
const openProject = () => unwrap(commands.projectsOpen("/mock/alpha", false));

describe("Onboarding tour", () => {
	it("does not open at the first launch, before a project", async () => {
		mockState().prefs.tourSeen = false;
		mountApp("/home/today");
		await screen.findByRole("heading", { level: 1, name: en.projects.job });
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(mockState().prefs.tourSeen).toBe(false);
	});

	it("opens once when the first project is open, turns with Next and the arrows, and Escape ends it for good", async () => {
		const user = userEvent.setup();
		mockState().prefs.tourSeen = false;
		await openProject();
		mountApp("/home/today");
		const dialog = await screen.findByRole("dialog", { name: titles[0] });
		// The glossary words of the sentence are marked (REQ-008).
		const body = within(dialog).getByText(
			// The sentence names the six places and Setup, not the spaces of before (adr:0023).
			(_, el) => el?.tagName === "P" && !!el.textContent?.startsWith("Today, Flow, Plan, Crew"),
		);
		expect(body).toHaveTextContent("Setup");
		expect(within(body).getByRole("button", { name: "pull request" })).toBeInTheDocument();
		expect(within(dialog).getByText("Step 1 of 6")).toBeInTheDocument();
		await user.click(within(dialog).getByRole("button", { name: o.next }));
		expect(await screen.findByRole("dialog", { name: titles[1] })).toBeInTheDocument();
		await user.keyboard("{ArrowRight}");
		expect(await screen.findByRole("dialog", { name: titles[2] })).toBeInTheDocument();
		await user.keyboard("{ArrowLeft}");
		expect(await screen.findByRole("dialog", { name: titles[1] })).toBeInTheDocument();
		await user.keyboard("{Escape}");
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await waitFor(() => expect(mockState().prefs.tourSeen).toBe(true));
	});

	it("skips the tour with Skip the tour and marks it as seen", async () => {
		const user = userEvent.setup();
		mockState().prefs.tourSeen = false;
		await openProject();
		mountApp("/home/today");
		const dialog = await screen.findByRole("dialog", { name: titles[0] });
		expect(within(dialog).queryByRole("button", { name: en.common.close })).toBeNull();
		await user.click(within(dialog).getByRole("button", { name: o.skip }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await waitFor(() => expect(mockState().prefs.tourSeen).toBe(true));
	});

	it("stays closed once seen, replays from the palette at step 1 and ends on the manual", async () => {
		const user = userEvent.setup();
		// The first run shows without the shell: the Ask bar needs an open project.
		await openProject();
		const router = mountApp("/home/today");
		await screen.findByRole("navigation", { name: "Sidebar" });
		expect(screen.queryByRole("dialog")).toBeNull();
		await user.keyboard("{Control>}k{/Control}");
		await user.type(
			await screen.findByRole("combobox", { name: "Ask or tell Shipyard" }),
			o.replay,
		);
		await user.keyboard("{ArrowDown}{Enter}");
		const first = await screen.findByRole("dialog", { name: titles[0] });
		expect(within(first).queryByRole("button", { name: o.back })).toBeNull();
		// Each step shows a picture (REQ-002).
		expect(first.querySelector("[data-tour-picture]")).toHaveAttribute("aria-hidden", "true");
		for (const title of titles.slice(1)) {
			await user.click(screen.getByRole("button", { name: o.next }));
			const step = await screen.findByRole("dialog", { name: title });
			expect(step.querySelector("[data-tour-picture]")).not.toBeNull();
		}
		// The picture of the last step is the list of the stages: a screen reader reads it.
		expect(document.querySelector("ul[data-tour-picture]")).not.toHaveAttribute("aria-hidden");
		expect(screen.queryByRole("button", { name: o.next })).toBeNull();
		await user.click(screen.getByRole("button", { name: o.manual }));
		await waitFor(() => expect(router.state.location.pathname).toBe("/library/manual"));
		expect(screen.queryByRole("dialog")).toBeNull();
	});

	it("opens with focus on Next and no glossary popover; Tab walks term, Manual link; Escape closes the popover first", async () => {
		const user = userEvent.setup();
		mockState().prefs.tourSeen = false;
		await openProject();
		mountApp("/home/today");
		const dialog = await screen.findByRole("dialog", { name: titles[0] });
		await waitFor(() => expect(screen.getByRole("button", { name: o.next })).toHaveFocus());
		expect(screen.queryByRole("link", { name: en.glossary.manual })).toBeNull();
		await user.tab();
		// Tab from the last control lands on the focus guard first; the dialog then wraps the focus
		// to its first tabbable element. A slow runner shows the guard for a moment, so wait for it.
		await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
		const term = document.activeElement as HTMLElement;
		expect(term).toHaveAttribute("aria-describedby");
		const link = await screen.findByRole("link", { name: en.glossary.manual });
		await user.tab();
		expect(link).toHaveFocus();
		await user.keyboard("{Escape}");
		await waitFor(() =>
			expect(screen.queryByRole("link", { name: en.glossary.manual })).toBeNull(),
		);
		expect(screen.getByRole("dialog", { name: titles[0] })).toBeInTheDocument();
	});

	it("closes when the Manual link of a term goes to the manual", async () => {
		const user = userEvent.setup();
		mockState().prefs.tourSeen = false;
		await openProject();
		const router = mountApp("/home/today");
		await screen.findByRole("dialog", { name: titles[0] });
		await waitFor(() => expect(screen.getByRole("button", { name: o.next })).toHaveFocus());
		await user.tab();
		await screen.findByRole("link", { name: en.glossary.manual });
		await user.tab();
		await user.keyboard("{ArrowDown}{Enter}");
		await waitFor(() => expect(router.state.location.pathname).toBe("/library/manual"));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
	});

	it("marks the tour as seen when a setup action leaves it", async () => {
		const user = userEvent.setup();
		mockState().prefs.tourSeen = false;
		mockState().prefs.defaultAgent = "";
		await openProject();
		mountApp("/home/today");
		await screen.findByRole("dialog", { name: titles[0] });
		for (let i = 0; i < 2; i++) await user.keyboard("{ArrowRight}");
		const dialog = await screen.findByRole("dialog", { name: o.steps.connect.title });
		const [connect] = await within(dialog).findAllByRole("button", {
			name: o.setup.action.connect,
		});
		await user.click(connect as HTMLElement);
		await waitFor(() => expect(screen.queryByRole("dialog", { name: titles[2] })).toBeNull());
		await waitFor(() => expect(mockState().prefs.tourSeen).toBe(true));
	});

	it("shows the loading pattern while the permissions load", async () => {
		const user = userEvent.setup();
		mockState().prefs.tourSeen = false;
		await openProject();
		let release = () => {};
		const gate = new Promise<void>((done) => {
			release = done;
		});
		const list = commands.permissionsList;
		vi.spyOn(commands, "permissionsList").mockImplementation(async () => {
			await gate;
			return list();
		});
		mountApp("/home/today");
		await screen.findByRole("dialog", { name: titles[0] });
		for (let i = 0; i < 4; i++) await user.keyboard("{ArrowRight}");
		const dialog = await screen.findByRole("dialog", { name: o.steps.permissions.title });
		expect(within(dialog).getByRole("status", { name: en.common.loading })).toBeInTheDocument();
		release();
		expect(await within(dialog).findByRole("list", { name: o.permissions.title })).toBeVisible();
	});

	it("asks for a permission after a click and sends a test notification", async () => {
		const user = userEvent.setup();
		mockState().prefs.tourSeen = false;
		await openProject();
		mountApp("/home/today");
		await screen.findByRole("dialog", { name: titles[0] });
		for (let i = 0; i < 4; i++) await user.keyboard("{ArrowRight}");
		const dialog = await screen.findByRole("dialog", { name: o.steps.permissions.title });
		const row = await within(dialog).findByRole("group", {
			name: o.permissions.kind.notifications,
		});
		expect(within(row).getByText(o.permissions.state.notAsked)).toBeInTheDocument();
		await user.click(within(row).getByRole("button", { name: o.permissions.allow }));
		expect(await within(row).findByText(o.permissions.state.on)).toBeInTheDocument();
		await user.click(within(row).getByRole("button", { name: o.permissions.test }));
		await waitFor(() =>
			expect(mockState().os).toContainEqual({ title: "Shipyard", body: o.permissions.testBody }),
		);
		const files = within(dialog).getByRole("group", { name: o.permissions.kind.files });
		expect(within(files).getByRole("button", { name: o.permissions.allow })).toBeInTheDocument();
	});

	it("asks for each permission that was not asked after one click on Allow all", async () => {
		const user = userEvent.setup();
		mockState().prefs.tourSeen = false;
		await openProject();
		mountApp("/home/today");
		await screen.findByRole("dialog", { name: titles[0] });
		for (let i = 0; i < 4; i++) await user.keyboard("{ArrowRight}");
		const dialog = await screen.findByRole("dialog", { name: o.steps.permissions.title });
		await user.click(await within(dialog).findByRole("button", { name: o.permissions.allowAll }));
		await waitFor(() =>
			expect(mockState().permissions.every((p) => p.state !== "notAsked")).toBe(true),
		);
		await waitFor(() =>
			expect(within(dialog).queryByRole("button", { name: o.permissions.allowAll })).toBeNull(),
		);
	});

	it("shows the permissions and Replay the tour in Setup / This computer", async () => {
		const user = userEvent.setup();
		mockState().permissions[1] = { kind: "files", state: "off", settings: true };
		// The old address of the permissions opens This computer.
		const router = mountApp("/settings/me#section-permissions");
		await waitFor(() => expect(router.state.location.pathname).toBe("/setup/computer"));
		const files = await screen.findByRole("group", { name: o.permissions.kind.files });
		expect(within(files).getByText(o.permissions.state.off)).toBeInTheDocument();
		expect(within(files).getByRole("button", { name: o.permissions.settings })).toBeInTheDocument();
		await user.click(screen.getByRole("button", { name: o.replay }));
		expect(await screen.findByRole("dialog", { name: titles[0] })).toBeInTheDocument();
	});

	it("speaks French", async () => {
		mockState().prefs.tourSeen = false;
		mockState().prefs.lang = "fr";
		await openProject();
		mountApp("/home/today");
		expect(
			await screen.findByRole("dialog", { name: "Une boucle, de l'idée au code fusionné" }),
		).toBeInTheDocument();
	});
});
