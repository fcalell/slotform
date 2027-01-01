import { readFileSync } from "node:fs";
import { relative, sep } from "node:path";
import { type Node, parseSync, Visitor } from "oxc-parser";

const LABELS = new Set([
	"label",
	"placeholder",
	"tooltip",
	"aria-label",
	"errorMessage",
]);
const DISPLAY_PROPS = new Set([
	...LABELS,
	"alt",
	"aria-description",
	"aria-placeholder",
	"aria-roledescription",
	"aria-valuetext",
	"accessibilityLabel",
	"accessibilityHint",
	"title",
	"description",
	"children",
	"hint",
	"helpText",
	"message",
	"error",
	"emptyText",
	"blocked",
	"question",
	"note",
]);
const DIALOGS = new Set(["alert", "confirm", "prompt"]);
const NOTICES = new Set(["toast", "notify", "showError", "showToast"]);
const NOTICE_FIELDS = new Set([
	"title",
	"message",
	"description",
	"subject",
	"body",
	"sentence",
]);
const NOTICE_METHODS = new Set([
	"error",
	"success",
	"info",
	"warning",
	"warn",
	"loading",
]);
const TRANSLATIONS = new Set(["Trans", "Plural", "Select", "SelectOrdinal"]);

export function checkDisplayText(paths: Set<string>) {
	const diagnostics: string[] = [];
	for (const path of paths) {
		if (!/\.[cm]?[jt]sx?$/.test(path) || /\.d\.[cm]?ts$/.test(path)) continue;
		const file = relative(process.cwd(), path);
		const app = file.startsWith(`src${sep}app${sep}`);
		const source = readFileSync(path, "utf8");
		const { program, errors } = parseSync(file, source, {
			preserveParens: false,
		});
		if (errors.length)
			throw new Error(
				errors.map((error) => `${file}: ${error.message}`).join("\n"),
			);
		const translations = new Set<string>();
		const notices = new Set(NOTICES);
		for (const item of program.body) {
			if (item.type !== "ImportDeclaration") continue;
			for (const binding of item.specifiers) {
				if (
					binding.type !== "ImportSpecifier" ||
					binding.imported.type !== "Identifier"
				)
					continue;
				const name = binding.imported.name;
				if (
					(item.source.value === "@lingui/react/macro" ||
						item.source.value === "@lingui/react") &&
					TRANSLATIONS.has(name)
				)
					translations.add(binding.local.name);
				if (
					item.source.value.startsWith("@slotform/react-ui/") &&
					name === "toast"
				)
					notices.add(binding.local.name);
			}
		}
		function report(start: number, value: string) {
			const text = value.trim();
			if (
				!/\p{L}/u.test(text) ||
				(URL.canParse(text) && /^(?:https?:\/\/|mailto:|tel:)\S+$/i.test(text))
			)
				return;
			const offset = start + value.length - value.trimStart().length;
			const line = source.slice(0, offset).split("\n").length;
			const column = offset - source.lastIndexOf("\n", offset - 1);
			diagnostics.push(
				`${file}:${line}:${column}  Untranslated text: ${JSON.stringify(text.slice(0, 100))}`,
			);
		}
		function display(node: Node | null | undefined): void {
			if (!node) return;
			switch (node.type) {
				case "JSXText":
					report(node.start, node.value);
					break;
				case "Literal":
					if (typeof node.value === "string") report(node.start, node.value);
					break;
				case "TemplateLiteral":
					for (const part of node.quasis)
						report(part.start, part.value.cooked ?? part.value.raw);
					node.expressions.forEach(display);
					break;
				case "JSXExpressionContainer":
				case "TSAsExpression":
				case "TSNonNullExpression":
				case "TSSatisfiesExpression":
				case "TSTypeAssertion":
					display(node.expression);
					break;
				case "ConditionalExpression":
					display(node.consequent);
					display(node.alternate);
					break;
				case "LogicalExpression":
					if (node.operator !== "&&") display(node.left);
					display(node.right);
					break;
				case "BinaryExpression":
					if (node.operator === "+") {
						display(node.left);
						display(node.right);
					}
					break;
				case "ArrayExpression":
					node.elements.forEach(display);
					break;
			}
		}
		function fields(node: Node, names: Set<string>) {
			if (node.type !== "ObjectExpression") return;
			for (const prop of node.properties) {
				if (prop.type !== "Property" || prop.computed) continue;
				const key = prop.key;
				if (key.type === "Identifier" && names.has(key.name))
					display(prop.value);
				if (
					key.type === "Literal" &&
					typeof key.value === "string" &&
					names.has(key.value)
				)
					display(prop.value);
			}
		}
		let translatedUntil = 0;
		new Visitor({
			JSXElement(node) {
				const { name, attributes } = node.openingElement;
				if (name.type === "JSXIdentifier" && translations.has(name.name)) {
					translatedUntil = Math.max(translatedUntil, node.end);
					return;
				}
				for (const attr of attributes) {
					if (
						attr.type === "JSXAttribute" &&
						attr.name.type === "JSXIdentifier" &&
						DISPLAY_PROPS.has(attr.name.name)
					)
						display(attr.value);
				}
				if (node.start >= translatedUntil) node.children.forEach(display);
			},
			JSXFragment(node) {
				if (node.start >= translatedUntil) node.children.forEach(display);
			},
			ObjectExpression(node) {
				if (app) fields(node, LABELS);
			},
			CallExpression(node) {
				const {
					callee,
					arguments: [first, options],
				} = node;
				if (!first) return;
				if (callee.type === "Identifier") {
					if (!notices.has(callee.name) && !(app && DIALOGS.has(callee.name)))
						return;
				} else if (
					callee.type === "MemberExpression" &&
					!callee.computed &&
					callee.object.type === "Identifier" &&
					callee.property.type === "Identifier"
				) {
					const owner = callee.object.name;
					const method = callee.property.name;
					const dialog =
						(owner === "window" || owner === "globalThis") &&
						DIALOGS.has(method);
					if (!dialog && !(notices.has(owner) && NOTICE_METHODS.has(method)))
						return;
				} else return;
				display(first);
				fields(first, NOTICE_FIELDS);
				if (options) fields(options, NOTICE_FIELDS);
			},
		}).visit(program);
	}
	if (diagnostics.length)
		throw new Error(
			[
				"Translate display text with Lingui before building:",
				...diagnostics,
			].join("\n"),
		);
}
