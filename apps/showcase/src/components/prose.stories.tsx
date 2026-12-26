import { Prose } from "@slotform/react-ui/components/prose";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Prose",
	parameters: { layout: "fullscreen" },
};

const TEXT = `Copy the folder every night with \`rsync\`, and keep the last 30 days. **It takes about ten minutes to set up**, and it is _quiet_. The old way ~~by hand~~ is not needed.

## Set it up

1. Make a user for the backup, with write access to one folder only.
2. Add this computer’s key to that user.
   - Your key is in \`~/.ssh/id_ed25519.pub\`.
   - Never copy the file without “.pub”.
3. Save this script, then start it once by hand.

\`\`\`backup-photos.sh
#!/bin/sh
set -eu
rsync --archive --delete --exclude-from=/home/ana/.backup-exclude ~/Pictures/ backup@nas.local:/photos/
\`\`\`

### A smaller title

- One point
- Another, which is longer than the others and takes a second line where the page is as narrow as it is on a phone

---

## What it costs

| Keep | Space | Goes back |
| --- | --- | --- |
| Last copy only | 212 GB | One day |
| 30 days | 231 GB | One month |

> A backup that was never restored is a guess.

- [x] The storage has enough space
- [ ] Restore one album

The maker describes it in [its handbook](https://example.org), and your notes are [here](/home).`;

export const Usual = () => (
	<Sheet>
		<Prose text={TEXT} />
	</Sheet>
);

export const OneLine = () => (
	<Sheet>
		<Prose text="Get the Nordvik 6. It fits the space, and it is the quietest of the three." />
	</Sheet>
);
