import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import { I18nProvider } from "@/lib/i18n";
import { commands, unwrap } from "@/lib/ipc";
import { mockState } from "@/lib/ipc/mock";
import { NotificationsProvider, useNotifications } from "@/lib/notifications";
import { usePanelSize } from "./panel-size";
import { PrefsProvider, usePrefs, useSaveFailureNotice } from "./prefs";

function Probe() {
	const { setPrefs, theme, overridden, loaded } = usePrefs();
	return (
		<>
			<output>{loaded ? `${theme}:${overridden.join(",")}` : "loading"}</output>
			<button type="button" onClick={() => setPrefs({ theme: "dark", density: "compact" })}>
				set
			</button>
		</>
	);
}

function Toasts() {
	useSaveFailureNotice();
	return (
		<ul>
			{useNotifications().toasts.map((n) => (
				<li key={n.id}>{`${n.title}: ${n.body}`}</li>
			))}
		</ul>
	);
}

function Early() {
	return <output>{usePrefs().theme}</output>;
}

function Size() {
	const { size, set, reset } = usePanelSize("terminal", 288);
	return (
		<>
			<output>{size}</output>
			<button type="button" onClick={() => set(400, false)}>
				drag
			</button>
			<button type="button" onClick={() => set(400, true)}>
				drop
			</button>
			<button type="button" onClick={reset}>
				reset
			</button>
		</>
	);
}

const mount = () =>
	render(
		<QueryClientProvider
			client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
		>
			<PrefsProvider>
				<Probe />
			</PrefsProvider>
		</QueryClientProvider>,
	);

describe("prefs", () => {
	// app-redesign REQ-025: light is the theme of a person with no stored theme.
	it("starts in light until the stored prefs load", () => {
		render(
			<QueryClientProvider client={new QueryClient()}>
				<PrefsProvider>
					<Early />
				</PrefsProvider>
			</QueryClientProvider>,
		);
		expect(screen.getByRole("status")).toHaveTextContent("light");
		expect(document.documentElement.dataset.theme).toBe("light");
	});

	// app-redesign REQ-025: a chosen theme stays.
	it("shows the stored theme after the load", async () => {
		mockState().prefs.theme = "dark";
		mount();
		await waitFor(() => expect(document.documentElement.dataset.theme).toBe("dark"));
	});

	it("loads from the app data folder, writes data attributes and saves through the command", async () => {
		mockState().prefs.density = "compact";
		mount();
		await screen.findByText("light:");
		expect(document.documentElement.dataset.density).toBe("compact");
		act(() => screen.getByRole("button").click());
		expect(document.documentElement.dataset.theme).toBe("dark");
		await waitFor(() => expect(mockState().prefs.theme).toBe("dark"));
		expect(localStorage.getItem("shipyard.prefs")).toBeNull();
	});

	it("applies the overrides of the active project and marks them", async () => {
		await unwrap(commands.projectsOpen("/mock/alpha", false));
		await unwrap(commands.projectOverridesSave({ theme: "light", accent: "violet" }));
		mount();
		await screen.findByText("light:theme");
		expect(document.documentElement.dataset.accent).toBe("violet");
		expect(document.documentElement.dataset.theme).toBe("light");
	});

	it("keeps a panel size per person, shows a drag at once and resets it", async () => {
		render(
			<QueryClientProvider client={new QueryClient()}>
				<PrefsProvider>
					<Size />
				</PrefsProvider>
			</QueryClientProvider>,
		);
		await screen.findByText("288");
		act(() => screen.getByRole("button", { name: "drag" }).click());
		expect(screen.getByText("400")).toBeInTheDocument();
		expect(mockState().prefs.panelSizes).toEqual({});
		act(() => screen.getByRole("button", { name: "drop" }).click());
		await waitFor(() => expect(mockState().prefs.panelSizes).toEqual({ terminal: 400 }));
		act(() => screen.getByRole("button", { name: "reset" }).click());
		await screen.findByText("288");
		await waitFor(() => expect(mockState().prefs.panelSizes).toEqual({}));
	});

	it("puts the old value back and shows a plain notice when the write fails", async () => {
		vi.spyOn(commands, "prefsSet").mockResolvedValue({
			status: "error",
			error: { code: "unknown", details: "disk is full", action: null },
		} as never);
		render(
			<QueryClientProvider client={new QueryClient()}>
				<I18nProvider>
					<PrefsProvider>
						<NotificationsProvider>
							<Probe />
							<Toasts />
						</NotificationsProvider>
					</PrefsProvider>
				</I18nProvider>
			</QueryClientProvider>,
		);
		await screen.findByText("light:");
		act(() => screen.getByRole("button", { name: "set" }).click());
		expect(document.documentElement.dataset.theme).toBe("dark");
		await waitFor(() => expect(document.documentElement.dataset.theme).toBe("light"));
		expect(document.documentElement.dataset.density).toBe("default");
		expect(
			await screen.findByText("Setting not saved: Something went wrong. Try again."),
		).toBeInTheDocument();
		expect(screen.queryByText(/disk is full/)).toBeNull();
		vi.restoreAllMocks();
	});
});
