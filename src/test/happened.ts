import { screen, waitFor, within } from "@testing-library/react";
import type userEvent from "@testing-library/user-event";

/** Opens "What happened" from the More menu of a run page, next to the title, until `shown` is true. */
export const openHappened = async (
	user: ReturnType<typeof userEvent.setup>,
	shown: () => boolean,
) => {
	const title = await waitFor(() => {
		const h = document.querySelector("[data-run-title]");
		if (!h) throw new Error("no page title");
		return h;
	});
	const row = title.parentElement as HTMLElement;
	// The menu takes no click for a moment after it opens: a click then closes it and selects
	// nothing. Open it when it is closed, and click the item again until the card shows its lines.
	await waitFor(
		async () => {
			if (shown()) return;
			if (!screen.queryByRole("menuitem", { name: "What happened" }))
				await user.click(within(row).getByRole("button", { name: "More" }));
			await user.click(screen.getByRole("menuitem", { name: "What happened" }));
			if (!shown()) throw new Error("What happened took no click");
		},
		{ timeout: 4000 },
	);
};
