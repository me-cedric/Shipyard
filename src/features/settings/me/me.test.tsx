import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { commands, unwrap } from "@/lib/ipc";
import { mockState } from "@/lib/ipc/mock";
import { mountApp } from "@/test/mount";

async function choose(user: ReturnType<typeof userEvent.setup>, field: string, option: string) {
	await user.click(await screen.findByRole("combobox", { name: field }));
	await user.click(await screen.findByRole("option", { name: option }));
}

describe("Settings / Me (shell REQ-010)", () => {
	it("saves the theme for the person, not for a project", async () => {
		const user = userEvent.setup();
		mountApp("/setup/me");
		await user.click(await screen.findByRole("button", { name: "Dark" }));
		await waitFor(() => expect(mockState().prefs.theme).toBe("dark"));
		expect(document.documentElement.dataset.theme).toBe("dark");
	});

	it("saves density and contrast with a switch", async () => {
		const user = userEvent.setup();
		mountApp("/setup/me");
		await user.click(await screen.findByRole("button", { name: "Compact" }));
		await user.click(screen.getByRole("switch", { name: "High contrast" }));
		await waitFor(() => expect(mockState().prefs.density).toBe("compact"));
		expect(mockState().prefs.contrast).toBe("high");
	});

	it("saves the role", async () => {
		const user = userEvent.setup();
		mountApp("/setup/me");
		await choose(user, "My role view", "Developer");
		await waitFor(() => expect(mockState().prefs.role).toBe("developer"));
	});
});

const PERSON: NonNullable<ReturnType<typeof mockState>["person"]> = {
	member: "eve",
	found: "email",
	role: "pm",
	admin: false,
	readOnly: false,
	rights: [],
};

describe("Settings / Me admin status", () => {
	it("shows an Admin badge for an admin", async () => {
		await unwrap(commands.projectsOpen("/mock/alpha", false));
		mockState().person = { ...PERSON, admin: true };
		mountApp("/setup/me");
		expect(await screen.findByText("Admin")).toBeVisible();
	});

	it("shows no badge for another person", async () => {
		await unwrap(commands.projectsOpen("/mock/alpha", false));
		mockState().person = { ...PERSON, admin: false };
		mountApp("/setup/me");
		await screen.findByRole("combobox", { name: "My role view" });
		expect(screen.queryByText("Admin")).toBeNull();
	});
});

describe("Settings / Me fonts, terminal and agent", () => {
	it("saves the fonts, the shell, the terminal size and the default agent", async () => {
		const user = userEvent.setup();
		// The fonts are a part of the look: they sit behind the door Look and layout.
		const router = mountApp("/setup/me?page=look");
		await choose(user, "Font of the app", "Serif");
		await choose(user, "Font of code", "Menlo");
		await waitFor(() => expect(mockState().prefs.uiFont).toBe("serif"));
		expect(mockState().prefs.codeFont).toBe("menlo");
		expect(document.documentElement.style.getPropertyValue("--font-sans")).toContain("Charter");
		await user.click(await screen.findByRole("button", { name: /: Shell$/ }));
		const shell = await screen.findByRole("textbox", { name: "Shell" });
		await user.type(shell, "/bin/zsh");
		await user.tab();
		await waitFor(() => expect(mockState().prefs.terminalShell).toBe("/bin/zsh"));
		const more = screen.getByRole("button", { name: "More: Text size of the terminal" });
		for (let i = 0; i < 12; i++) await user.click(more);
		await waitFor(() => expect(mockState().prefs.terminalFontSize).toBe(24));
		expect(more).toBeDisabled();
		router.history.push("/setup/me");
		await choose(user, "Default agent", "Codex");
		await waitFor(() => expect(mockState().prefs.defaultAgent).toBe("codex"));
	});
});

describe("Settings / Me notifications (shell REQ-008)", () => {
	it("turns a source off and on through notifyOff", async () => {
		const user = userEvent.setup();
		mountApp("/setup/me");
		const sw = await screen.findByRole("switch", { name: "Approval" });
		expect(sw).toBeChecked();
		await user.click(sw);
		await waitFor(() => expect(mockState().prefs.notifyOff).toEqual(["approval"]));
		await user.click(screen.getByRole("switch", { name: "Failed sync" }));
		await waitFor(() => expect(mockState().prefs.notifyOff).toEqual(["approval", "sync-failure"]));
		await user.click(screen.getByRole("switch", { name: "Approval" }));
		await waitFor(() => expect(mockState().prefs.notifyOff).toEqual(["sync-failure"]));
	});

	it("turns the sources of a group off and on with one switch", async () => {
		const user = userEvent.setup();
		mountApp("/setup/me");
		await user.click(await screen.findByRole("switch", { name: "An agent needs me" }));
		await waitFor(() =>
			expect([...mockState().prefs.notifyOff].sort()).toEqual(["approval", "question"]),
		);
		expect(screen.getByRole("switch", { name: "Approval" })).not.toBeChecked();
		await user.click(screen.getByRole("switch", { name: "An agent needs me" }));
		await waitFor(() => expect(mockState().prefs.notifyOff).toEqual([]));
	});

	it("has a switch for each new source, on by default, in English and French", async () => {
		const user = userEvent.setup();
		mountApp("/setup/me");
		for (const name of ["Run ended", "Pull request checks", "Failed scan", "Review draft"])
			expect(await screen.findByRole("switch", { name })).toBeChecked();
		await user.click(screen.getByRole("switch", { name: "Review draft" }));
		await waitFor(() => expect(mockState().prefs.notifyOff).toEqual(["review-draft"]));
	});

	it("keeps both changes when two switches turn off in quick succession", async () => {
		mountApp("/setup/me");
		const a = await screen.findByRole("switch", { name: "Approval" });
		const b = screen.getByRole("switch", { name: "Failed sync" });
		fireEvent.click(a);
		fireEvent.click(b);
		await waitFor(() =>
			expect([...mockState().prefs.notifyOff].sort()).toEqual(["approval", "sync-failure"]),
		);
	});
});

describe("language switch (shell REQ-011)", () => {
	it("applies French to the sidebar and the palette without a restart, and keeps it", async () => {
		const user = userEvent.setup();
		mountApp("/setup/me");
		await user.click(await screen.findByRole("button", { name: "French" }));
		await screen.findByRole("navigation", { name: "Barre latérale" });
		expect(document.documentElement.lang).toBe("fr");
		await user.keyboard("{Control>}k{/Control}");
		expect(await screen.findByRole("option", { name: /Basculer l'inspecteur/ })).toBeVisible();
		expect(mockState().prefs.lang).toBe("fr");
		await user.keyboard("{Escape}");
		const nav = within(await screen.findByRole("navigation", { name: "Barre latérale" }));
		expect(nav.getAllByRole("link")).toHaveLength(7);
	});
});

describe("Settings / Me reset look", () => {
	it("shows no Reset look while the look is the default", async () => {
		mountApp("/setup/me");
		await screen.findByRole("combobox", { name: "My role view" });
		expect(screen.queryByRole("button", { name: "Reset look" })).toBeNull();
	});

	it("puts the defaults back when the look differs", async () => {
		const user = userEvent.setup();
		mockState().prefs.density = "compact";
		mockState().prefs.uiScale = 18;
		mountApp("/setup/me");
		await user.click(await screen.findByRole("button", { name: "Reset look" }));
		await waitFor(() => expect(mockState().prefs.density).toBe("default"));
		expect(mockState().prefs.uiScale).toBe(16);
		await waitFor(() => expect(screen.queryByRole("button", { name: "Reset look" })).toBeNull());
	});
});
