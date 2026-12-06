import { cn } from "@/lib/utils";

/** The app mark of a bare page: the ship of the app icon on the accent square. Decoration only. */
export function AppMark({ className }: { className?: string }) {
	return (
		<span
			aria-hidden="true"
			data-app-mark
			className={cn(
				"flex size-14 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-fg",
				className,
			)}
		>
			<svg viewBox="0 0 24 24" className="size-9" fill="currentColor">
				<title>Shipyard</title>
				{/* The cabin, the deck, the hull and the wave, as on the app icon. */}
				<path d="M10.5 3h3v3h-3z" />
				<path d="M7 7h10v3H7z" />
				<path d="M4 11h16l-2.2 6H6.2z" />
				<path
					d="M3 20c1.5 0 1.5-1.2 3-1.2s1.5 1.2 3 1.2 1.5-1.2 3-1.2 1.5 1.2 3 1.2 1.5-1.2 3-1.2 1.5 1.2 3 1.2"
					fill="none"
					stroke="currentColor"
					strokeWidth="1.6"
					strokeLinecap="round"
				/>
			</svg>
		</span>
	);
}
