import { useQuery, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { commands, unwrap } from "@/lib/ipc";
import { Button } from "@/ui/atoms/button";
import { ChevronDownIcon } from "@/ui/icons";
import { AttentionCard } from "@/ui/molecules/attention-card";
import { ErrorNotice } from "@/ui/molecules/error-notice";

/** Names what the click writes. The chevron shows that the line opens. */
function Writes(): ReactNode {
	const { t } = useI18n();
	return (
		<details className="group text-13 text-n-11">
			<summary className="flex min-h-control cursor-pointer items-center gap-1.5 font-semibold">
				{t.assistant.codexTrust.writes}
				<span
					aria-hidden
					className="transition-transform duration-(--duration-fast) group-open:rotate-180"
				>
					<ChevronDownIcon size={14} />
				</span>
			</summary>
			<p>{t.assistant.codexTrust.body}</p>
		</details>
	);
}

/**
 * The Codex trust step. Codex treats a folder that is not in its
 * trusted list more strictly. One notice names the exact effect, and one click adds the folder.
 * Nothing is written before the click.
 */
export function CodexTrust({ card }: { card?: boolean } = {}): ReactNode {
	const { t } = useI18n();
	const qc = useQueryClient();
	const [error, setError] = useState<unknown>(null);
	// Not now hides the card for this visit; the side panel keeps its notice.
	const [later, setLater] = useState(false);
	const q = useQuery({
		queryKey: ["codex", "trust"],
		queryFn: () => unwrap(commands.codexTrustState()),
		retry: false,
	});
	if (q.data !== false || (card && later)) return null;
	const trust = async () => {
		setError(null);
		try {
			await unwrap(commands.codexTrust(true));
			await qc.invalidateQueries({ queryKey: ["codex", "trust"] });
		} catch (e) {
			setError(e);
		}
	};
	const failure = <ErrorNotice error={error} />;
	if (card)
		return (
			<AttentionCard title={t.assistant.codexTrust.title}>
				{/* The card names what the click writes, behind a disclosure: nothing is written before it. */}
				<Writes />
				<div className="flex flex-wrap gap-2.5">
					<Button className="flex-[1_1_auto] px-5" onClick={() => setLater(true)}>
						{t.assistant.codexTrust.notNow}
					</Button>
					<Button variant="primary" className="flex-[1_1_auto] px-5" onClick={() => void trust()}>
						{t.assistant.codexTrust.button}
					</Button>
				</div>
				{failure}
			</AttentionCard>
		);
	return (
		<div className="flex flex-col gap-1 rounded-md border border-warning bg-warning-subtle p-2 text-ui text-n-12">
			<p>{t.assistant.codexTrust.title}</p>
			<Writes />
			<Button className="self-start" onClick={() => void trust()}>
				{t.assistant.codexTrust.button}
			</Button>
			{failure}
		</div>
	);
}
