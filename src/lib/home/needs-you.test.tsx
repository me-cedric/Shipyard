import { screen, waitFor } from "@testing-library/react";
import { commands, unwrap } from "@/lib/ipc";
import { mockState } from "@/lib/ipc/mock";
import { renderApp } from "@/ui/test-utils";
import { useNeedsYou } from "./index";

function Probe({ everyone = false }: { everyone?: boolean }) {
	const { items, loading, timesheet } = useNeedsYou(everyone);
	return (
		<>
			<span data-testid="loading">{String(loading)}</span>
			<span data-testid="timesheet">{String(timesheet)}</span>
			<span data-testid="items">{items.map((i) => `${i.kind}:${i.id}:${i.who}`).join("|")}</span>
			<span data-testid="by">{items.map((i) => `${i.id}=${i.by}`).join("|")}</span>
		</>
	);
}
const ids = async () => {
	await waitFor(() => expect(screen.getByTestId("loading")).toHaveTextContent("false"));
	await waitFor(() => expect(screen.getByTestId("items").textContent).not.toBe(""));
	return (screen.getByTestId("items").textContent ?? "").split("|").map((x) => x.split(":"));
};

describe("useNeedsYou (spec:app-redesign#REQ-007, REQ-008)", () => {
	beforeEach(async () => {
		await unwrap(commands.projectsOpen("/mock/alpha", false));
	});

	it("lists questions, approvals, plan reviews, agent reviews, messages, then stopped runs, each with a stable id", async () => {
		await unwrap(commands.prReviewStart(141, true));
		renderApp(<Probe />);
		const list = await ids();
		const kinds = list.map((x) => x[0]);
		const order = ["question", "approval", "plan", "review", "message", "stop"];
		expect(kinds).toEqual(
			[...kinds].sort((a, b) => order.indexOf(a ?? "") - order.indexOf(b ?? "")),
		);
		expect(new Set(kinds)).toEqual(new Set(order));
		expect(new Set(list.map((x) => x.slice(0, -1).join(":"))).size).toBe(list.length);
		expect(list.every((x) => x.at(-1) === "agent")).toBe(true);
	});

	it("keeps a blocked run in the list until it goes on, once (spec:factory#REQ-053)", async () => {
		const blocked = (await unwrap(commands.runsList())).find((r) => r.key === "ACME-9");
		if (!blocked) throw new Error("no blocked run");
		expect(blocked.state).toBe("Blocked");
		const stop = (list: (string | undefined)[][]) =>
			list.filter((x) => x[0] === "stop" && x[2] === blocked.id);
		// The message of the agent asks already: the run shows once, as that message.
		const first = renderApp(<Probe />);
		expect(stop(await ids())).toHaveLength(0);
		first.unmount();
		// The person read the message: the run still waits, so it stays in the list.
		const mine = (await unwrap(commands.messagesList())).filter((m) => m.run === blocked.id);
		for (const m of mine) if (!m.read) await unwrap(commands.messageReadMark(m.run, m.n));
		renderApp(<Probe />);
		expect(stop(await ids())).toHaveLength(1);
		// The card names the agent of the step, as the page of the run does.
		expect(screen.getByTestId("by").textContent).toContain(`stop:${blocked.id}=Fixer`);
	});

	it("gives one item for the approvals of one run (spec:app-redesign#REQ-013)", async () => {
		const approvals = await unwrap(commands.approvalsList());
		const runs = new Set(approvals.map((a) => a.run));
		expect(approvals.length).toBeGreaterThan(runs.size);
		renderApp(<Probe />);
		const list = await ids();
		expect(list.filter((x) => x[0] === "approval")).toHaveLength(runs.size);
	});

	it("keeps the time reminder out of the list", async () => {
		renderApp(<Probe />);
		await ids();
		expect(screen.getByTestId("items").textContent).not.toMatch(/timesheet/);
	});

	it("applies the routing of the role: a PM loses the approvals, Everyone brings them back", async () => {
		mockState().person = {
			member: "eve",
			found: "email",
			role: "pm",
			admin: false,
			readOnly: false,
			rights: ["costs.view"],
		};
		const mine = renderApp(<Probe />);
		await waitFor(() => expect(screen.getByTestId("items").textContent).not.toMatch(/approval:/));
		mine.unmount();
		renderApp(<Probe everyone />);
		await waitFor(() => expect(screen.getByTestId("items").textContent).toMatch(/approval:/));
	});
});
