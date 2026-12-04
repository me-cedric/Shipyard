import { screen } from "@testing-library/react";
import { commands, unwrap } from "@/lib/ipc";
import { DEMO_FOLDER } from "@/lib/ipc/mock";
import { renderApp } from "@/ui/test-utils";
import { RunChanges } from "./run-changes";

describe("RunChanges", () => {
	it("shows the first line of a failed gate as the finding and keeps the lines of its log", async () => {
		await unwrap(commands.projectsOpen(DEMO_FOLDER, false));
		const run = (await unwrap(commands.runsList()))[0];
		if (!run) throw new Error("the demo has a run");
		const log = Array.from({ length: 12 }, (_, i) => `error line ${i + 1}`);
		const text = ["the gate `cargo test` failed: error: could not compile", ...log].join("\n");
		const findings = [{ severity: "P1", path: "", line: 0, text }];
		renderApp(<RunChanges run={{ ...run, findings }} diff={[]} />);
		expect(
			screen.getByText("the gate `cargo test` failed: error: could not compile"),
		).toBeVisible();
		const block = document.querySelector("pre");
		expect(block?.textContent).toContain("error line 1\nerror line 2\n");
		expect(block?.textContent).toContain("error line 8\n… 4 more lines");
		expect(block?.textContent).not.toContain("error line 9");
	});
});
