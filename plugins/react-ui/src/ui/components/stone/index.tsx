/** The mark of the accent. It says that something waits for the person. */
export function Stone({
	hollow,
}: {
	/** The person has answered, and the answer is on its way. */
	hollow?: boolean;
}) {
	return (
		<span
			aria-hidden
			className={`block h-2 w-3 shrink-0 rounded-[2.5px] ${hollow ? "breathe bg-ink-3" : "bg-stone"}`}
		/>
	);
}
