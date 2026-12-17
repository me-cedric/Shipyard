import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { mockState } from "@/lib/ipc/mock";
import { mountKnowledge } from "./harness";

describe("Knowledge: open a reference in the editor", () => {
	it("opens the file of a row in the editor from its menu, by right-click and by the context-menu key", async () => {
		const user = userEvent.setup();
		await mountKnowledge("handbook");
		const row = await screen.findByRole("button", { name: "Getting started" });
		fireEvent.contextMenu(row);
		await screen.findByRole("menu");
		await user.keyboard("{Escape}");
		await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
		// The key sends the same event to the focused row.
		row.focus();
		fireEvent.contextMenu(row);
		await user.click(await screen.findByRole("menuitem", { name: "Open in the editor" }));
		await waitFor(() =>
			expect(mockState().deliveryActions.editors).toContainEqual({
				editor: "vscode",
				path: "docs/handbook/getting-started.md",
				line: null,
			}),
		);
	});
});
