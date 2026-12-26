/** The first script of a page in a `Sandbox`, as text for a `<script>` of its own that stands before every other. It opens the line to the app, and tells it of each press and key of the person, which no later script can pretend. */
export const SEALED_OPENING = `(() => {
	const { apply } = Reflect;
	const send = MessagePort.prototype.postMessage;
	const secret = crypto.getRandomValues(new Uint32Array(4)).join("-");
	let port;
	window.sealed = new Promise((resolve) => {
		addEventListener("message", function opened({ source, ports }) {
			if (source !== parent || !ports[0]) return;
			removeEventListener("message", opened);
			port = ports[0];
			resolve(port);
		});
	});
	const pressed = ({ isTrusted, key }) => {
		if (isTrusted && port && key !== "Escape") apply(send, port, [secret]);
	};
	addEventListener("click", pressed, true);
	addEventListener("keydown", pressed, true);
	parent.postMessage("sealed:" + secret, "*");
})();`;
