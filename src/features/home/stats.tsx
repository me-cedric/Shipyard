import { useWorkItems } from "@/lib/sync";
import { useWorkContext } from "@/lib/work";

/** The mirrored items assigned to the person, and the read that failed: a failed read is not an empty list. */
export function useMyItemsState() {
	const context = useWorkContext();
	const work = useWorkItems({});
	const me = context.data?.me ?? null;
	return {
		items: (work.data ?? []).filter((i) => me !== null && i.member === me),
		error: work.error ?? context.error,
		refetch: () => void Promise.all([work, context].map((q) => q.isError && q.refetch())),
	};
}

/** The mirrored items assigned to the person. */
export function useMyItems() {
	return useMyItemsState().items;
}
