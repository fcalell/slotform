import { preload } from "@slotform/query/preload";
import type { StreamRead } from "@slotform/query/read";
import { useMutation } from "@slotform/query/tanstack-query";
import { Pane } from "@slotform/react-ui/components/old/pane";
import { Thread } from "@slotform/react-ui/components/old/thread";
import { navigate } from "@slotform/react-ui/lib/navigate";
import { toast } from "@slotform/react-ui/lib/toast";
import type { Attachment, Notice } from "@slotform/ui-core/descriptors";
import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import type { AppRouter } from "../../../../.slotform/worker";
import { api } from "../../lib/api.ts";
import { NAME } from "../../lib/assistant.ts";

export const Route = createFileRoute("/_app/assistant")({
	loader: ({ context }) =>
		preload(context.queryClient, api.assistant.history.query()),
	component: Assistant,
});

type Turn = AppRouter["assistant"]["history"]["__output"][number];

interface Asked {
	id: string;
	at: string;
}

interface Answer extends Asked {
	words: StreamRead<string[]>;
}

const turnOf = ({ id, at }: Asked, words: readonly string[]): Turn => ({
	id,
	author: "other",
	body: words.join(""),
	at,
});

const ATTACHED: Attachment[] = [{ id: "log", name: "build-0c5e4aa.log" }];

const NOTICE: Notice = {
	sentence: "12 of 50 answers left this month.",
	act: { label: "See usage", href: "/usage" },
};

const QUEUED: Notice = {
	sentence: "A message sent now is read once this answer ends.",
};

function Assistant() {
	const history = api.assistant.history.query();
	const say = useMutation(api.assistant.say.mutation());
	const [value, setValue] = useState("");
	const [attachments, setAttachments] = useState<Attachment[]>(ATTACHED);
	const [working, setWorking] = useState(false);
	const [answer, setAnswer] = useState<Answer>();
	const queued = useRef(0);
	const record = ({ author, body, deploy }: Turn) =>
		say({ author, body, deploy });
	const reply = () => {
		setWorking(true);
		const asked: Asked = {
			id: crypto.randomUUID(),
			at: new Date().toISOString(),
		};
		const words = api.assistant.answer.query(
			{ id: asked.id },
			{
				onDone: async () => {
					record(turnOf(asked, (await words.stop()) ?? []));
					if (queued.current === 0) setWorking(false);
					else {
						queued.current -= 1;
						reply();
					}
				},
			},
		);
		setAnswer({ ...asked, words });
	};
	return (
		<Pane fill>
			<Thread
				items={history}
				empty={{
					sentence:
						"Ask about your deploys: why one failed, what changed between two, or how much of the plan is used.",
				}}
				reply={answer?.words.select((words) => turnOf(answer, words))}
				message={{
					key: (turn) => turn.id,
					author: (turn) => turn.author,
					name: (turn) =>
						turn.author === "system" ? undefined : NAME[turn.author],
					body: (turn) => turn.body,
					at: (turn) => turn.at,
					onOpen: (turn) => {
						const { deploy } = turn;
						if (deploy === undefined) return undefined;
						return () => navigate(`/deploys/${deploy}`);
					},
				}}
				composer={{
					value,
					onChange: setValue,
					attachments,
					onAttach: (files) =>
						setAttachments((all) => [
							...all,
							...files.map((file) => ({
								id: crypto.randomUUID(),
								name: file.name,
								src: file.src,
							})),
						]),
					onDetach: (id) => {
						const gone = attachments.find((each) => each.id === id)?.src;
						if (gone?.startsWith("blob:")) URL.revokeObjectURL(gone);
						setAttachments((all) => all.filter((each) => each.id !== id));
					},
					placeholder: "Ask about your deploys",
					notice: working ? QUEUED : NOTICE,
					working,
					onSend: () => {
						say({ author: "you", body: value });
						setValue("");
						setAttachments([]);
						if (working) queued.current += 1;
						else reply();
					},
					onStop: async () => {
						const partial = answer && (await answer.words.stop());
						if (answer && partial?.length) record(turnOf(answer, partial));
						setAnswer(undefined);
						queued.current = 0;
						setWorking(false);
						say({ author: "system", body: "Answer stopped" });
						toast("Answer stopped");
					},
				}}
			/>
		</Pane>
	);
}
