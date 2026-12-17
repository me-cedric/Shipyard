import { useQuery, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { format, useI18n } from "@/lib/i18n";
import { commands, type Runner, unwrap } from "@/lib/ipc";
import { useShellIfAny } from "@/lib/shell";
import { Button } from "@/ui/atoms/button";
import { ArrowDownTrayIcon, ArrowPathIcon } from "@/ui/icons";
import { ConfirmButton } from "@/ui/molecules/confirm-button";
import { ErrorNotice } from "@/ui/molecules/error-notice";

// The cache key of Settings / Connections, so a detect there shows here.
const key = ["runners", "list"] as const;

/**
 * The runners on this machine. `none` is true once the list is read and no CLI can answer:
 * none is installed, or each installed one is signed out. A tool that is not checked never blocks.
 */
export function useRunnersMissing() {
	const q = useQuery({ queryKey: key, queryFn: () => unwrap(commands.runnersList()) });
	return {
		runners: q.data ?? [],
		none:
			q.data !== undefined && !q.data.some((r) => r.state === "detected" && r.auth !== "signedOut"),
	};
}

/**
 * The panel when no agent CLI can answer.
 * It names each missing CLI with its install command and installs one on a click.
 * It lists each signed-out CLI with a sign-in. Then it detects again.
 */
export function NoCli({
	runners,
}: {
	runners: Pick<Runner, "id" | "label" | "install" | "state" | "auth">[];
}): ReactNode {
	const { t } = useI18n();
	const shell = useShellIfAny();
	const signedOut = runners.filter((r) => r.state === "detected" && r.auth === "signedOut");
	const missing = runners.filter((r) => r.state !== "detected");
	const qc = useQueryClient();
	const [busy, setBusy] = useState<string | null>(null);
	const [error, setError] = useState<unknown>(null);
	const detect = () => qc.invalidateQueries({ queryKey: key });
	const install = async (id: string) => {
		setBusy(id);
		setError(null);
		try {
			await unwrap(commands.runnerInstall(id, true));
			await detect();
		} catch (e) {
			setError(e);
		} finally {
			setBusy(null);
		}
	};
	const signIn = async (id: string) => {
		setBusy(id);
		setError(null);
		try {
			const command = await unwrap(commands.runnerSignIn(id, false, true));
			shell?.runInTerminal(command);
			await detect();
		} catch (e) {
			setError(e);
		} finally {
			setBusy(null);
		}
	};
	return (
		<section
			aria-labelledby="no-cli"
			className="m-2 mt-0 flex flex-col gap-2 rounded-xl border bg-surface-2 p-3 shadow-1"
		>
			<h2 id="no-cli" className="text-14 font-medium text-n-12">
				{signedOut.length > 0 ? t.assistant.noCli.signedOutTitle : t.assistant.noCli.title}
			</h2>
			<ul className="flex flex-col gap-1">
				{signedOut.map((r) => (
					<li key={r.id} className="flex items-center gap-2">
						<span className="block min-w-0 flex-1 truncate text-ui text-n-12">{r.label}</span>
						<Button
							disabled={busy !== null}
							aria-label={format(t.assistant.noCli.signInName, { name: r.label })}
							onClick={() => void signIn(r.id)}
						>
							{t.assistant.noCli.signIn}
						</Button>
					</li>
				))}
				{missing.map((r) => (
					<li key={r.id} className="flex items-center gap-2">
						<span className="min-w-0 flex-1">
							<span className="block truncate text-ui text-n-12">{r.label}</span>
							<code className="block truncate font-mono text-12 text-n-11">{r.install}</code>
						</span>
						<ConfirmButton
							disabled={busy !== null}
							aria-label={format(t.assistant.noCli.installName, { name: r.label })}
							confirm={format(t.onboarding.setup.action.installConfirm, {
								name: r.label,
								command: r.install,
							})}
							onConfirm={() => void install(r.id)}
						>
							<ArrowDownTrayIcon size={14} />
							{busy === r.id ? t.assistant.noCli.installing : t.assistant.noCli.install}
						</ConfirmButton>
					</li>
				))}
			</ul>
			<ErrorNotice error={error} />
			<Button variant="ghost" onClick={() => void detect()}>
				<ArrowPathIcon size={14} />
				{t.assistant.noCli.detect}
			</Button>
		</section>
	);
}
