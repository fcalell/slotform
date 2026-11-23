import assert from "node:assert/strict";
import { test } from "node:test";
import { SCROLL_EDGE } from "@slotform/ui-core/drag";
import type { Box } from "./geometry.ts";
import {
	autoPan,
	type Clearance,
	clearOfStack,
	fitTransform,
	inside,
	keyStep,
	OPEN_UNDER,
	overviewTransform,
	solveScale,
	standIn,
	standsIn,
	wheelPan,
	whole,
} from "./view.ts";

const inset = 16;
// A phone's pane: the zoom stack at the bottom left reaches 70 px in and 150 up.
const phone = { width: 320, height: 600 };
const stack: Clearance = { left: 70, bottom: 0, stack: 150 };
const icon = { start: 12, end: 44 };

// The start node over a column, and a branch that runs far to its left.
const start: Box = { x: 0, y: 0, width: 240, height: 64 };
const low: Box = { x: 0, y: 520, width: 240, height: 64 };
const branch: Box = { x: -400, y: 260, width: 240, height: 64 };
const bounds: Box = { x: -400, y: 0, width: 640, height: 584 };

test("the opening view keeps the start node whole while it clears the zoom stack", () => {
	const view = fitTransform(bounds, phone, inset, stack, start, {
		nodes: [start, low, branch],
		icon,
	});
	assert.equal(view.k, 1);
	assert.ok(inside(start, view, phone, inset), "the start node stands whole");
	// No offset clears the low node whole and keeps the start whole, so its icon
	// stands clear of the stack.
	assert.ok(low.x + icon.start + view.x >= stack.left, "the icon is clear");
});

test("the opening view clears whole nodes where the start node allows it", () => {
	const wide = { width: 800, height: 600 };
	const view = fitTransform(bounds, wide, inset, stack, start, {
		nodes: [start, low, branch],
		icon,
	});
	assert.ok(inside(start, view, wide, inset));
	assert.ok(low.x + view.x >= stack.left, "the low node stands past the stack");
});

test("a framed view stands its start node on the room's middle", () => {
	const pane = { width: 422, height: 900 };
	// A graph that runs past the room on both sides of its start node.
	const across: Box = { x: -400, y: 0, width: 1040, height: 584 };
	const view = fitTransform(
		across,
		pane,
		inset,
		{ ...stack, stack: 0 },
		start,
		{ nodes: [start, low, branch], icon },
	);
	assert.ok(inside(start, view, pane, inset));
	const space = { x: stack.left, width: pane.width - inset - stack.left };
	const centre = view.x + start.x + start.width / 2;
	assert.ok(Math.abs(centre - (space.x + space.width / 2)) < 1);
});

test("Fit, under the text floor, frames the whole graph", () => {
	const pane = { width: 422, height: 900 };
	const view = fitTransform(
		bounds,
		pane,
		inset,
		{ ...stack, stack: 0 },
		start,
		{ nodes: [start, low, branch], icon },
		0.1,
	);
	assert.ok(view.k < 1);
	assert.ok(inside(bounds, view, pane, inset - 1e-6));
});

test("a graph that fits at its own size opens centred at scale 1", () => {
	const pane = { width: 1200, height: 900 };
	const view = fitTransform(bounds, pane, inset, NO_STACK, start, {
		nodes: [start, low, branch],
	});
	assert.equal(view.k, 1);
	assert.ok(inside(bounds, view, pane, inset));
	// Centred: the margins on either side of the graph are equal on both axes.
	const left = view.x + bounds.x;
	const right = pane.width - (view.x + bounds.x + bounds.width);
	const top = view.y + bounds.y;
	const bottom = pane.height - (view.y + bounds.y + bounds.height);
	assert.ok(Math.abs(left - right) < 1e-6, `left ${left}, right ${right}`);
	assert.ok(Math.abs(top - bottom) < 1e-6, `top ${top}, bottom ${bottom}`);
});

const NO_STACK: Clearance = { left: 0, bottom: 0, stack: 0 };

test("a node zoomed to under the zoom stack moves past it, or over it where the pane is too narrow", () => {
	const wide = { width: 800, height: 600 };
	// The node's left edge at 40, its foot at 560: in the stack's corner.
	const under = { x: 40, y: 496, k: 1 };
	assert.deepEqual(clearOfStack(start, under, wide, inset, stack), {
		x: 70,
		y: 496,
		k: 1,
	});
	// A phone holds the node past the stack only to 310: it moves up over it.
	assert.deepEqual(clearOfStack(start, under, phone, inset, stack), {
		x: 40,
		y: 496 + 450 - 560,
		k: 1,
	});
	// A node clear of the stack's rows stays.
	const high = { x: 40, y: 0, k: 1 };
	assert.equal(clearOfStack(start, high, wide, inset, stack), high);
});

test("an overview opens at the highest scale its drawing holds across the room, each step measured again", () => {
	// Glyphs, a frame's padding and a name keep their size on screen: the drawing
	// takes a constant of 40 px and the centres' 300 flow units at the scale.
	const taken = (k: number) => 40 + 300 * k;
	const space = phone.width - inset - stack.left;
	const k = solveScale(taken, 300, space, 0.5);
	assert.ok(k >= 0.5 && k < OPEN_UNDER);
	assert.ok(taken(k) <= space + 1e-6, "it holds in the room");
	assert.ok(taken(k + 0.02) > space, "and nothing higher does");
	// A drawing the room holds at the cap opens at the cap, just under the text floor.
	assert.equal(
		solveScale(() => 40, 300, space, 0.5),
		OPEN_UNDER,
	);
	// One it holds only under `lowest` opens at `lowest`.
	assert.equal(
		solveScale((at) => 400 + 300 * at, 300, space, 0.5),
		0.5,
	);
	// Frames that grow in steps as the zoom moves are measured at the scale asked.
	const stepped = (at: number) => 40 + 300 * at + (at > 0.7 ? 30 : 0);
	assert.ok(stepped(solveScale(stepped, 300, space, 0.5)) <= space + 1e-6);
});

test("an overview stands clear of the zoom stack, whole where it holds and against the room's start where it does not", () => {
	const space = phone.width - inset - stack.left;
	// What it draws at 0.5: 400 px of glyphs, frames and names is wider than the
	// room, 150 is not. The first node stands at the top of the drawing.
	const first: Box = { x: 100, y: 0, width: 44, height: 44 };
	const held = overviewTransform(
		{ x: 0, y: 0, width: 300, height: 400 },
		0.5,
		phone,
		inset,
		stack,
		first,
		[],
	);
	// 150 px across: centred in the room past the stack.
	assert.equal(held.x, stack.left + (space - 150) / 2);
	const cut = overviewTransform(
		{ x: 0, y: 0, width: 800, height: 400 },
		0.5,
		phone,
		inset,
		stack,
		first,
		[],
	);
	// 400 px across: its start at the room's start, so the leftmost node is whole
	// and past the stack, and the first node is in the pane.
	assert.equal(cut.x, stack.left);
	assert.ok(inside(first, cut, phone, inset));
});

test("an overview moves back only as far as its anchor needs, and its anchor stands clear of the stack", () => {
	// The anchor is far along, a running node near the far end of the drawing.
	const far: Box = { x: 700, y: 0, width: 44, height: 44 };
	const view = overviewTransform(
		{ x: 0, y: 0, width: 800, height: 400 },
		0.5,
		phone,
		inset,
		stack,
		far,
		[],
	);
	assert.ok(inside(far, view, phone, inset), "the anchor stands whole");
	// And one deep in the pane's foot is lifted past the stack's rows.
	const deep: Box = { x: 0, y: 900, width: 44, height: 44 };
	const lowered = overviewTransform(
		{ x: 0, y: 0, width: 800, height: 1000 },
		0.5,
		phone,
		inset,
		stack,
		deep,
		[],
	);
	assert.ok(inside(deep, lowered, phone, inset));
	assert.ok(
		deep.x * lowered.k + lowered.x >= stack.left ||
			(deep.y + deep.height) * lowered.k + lowered.y <=
				phone.height - stack.stack,
		"the anchor is not under the stack",
	);
});

test("a framed view lifts its anchor into the room when it stands below the pane's foot", () => {
	const tall: Box = { x: -400, y: 0, width: 1040, height: 2000 };
	const running: Box = { x: 0, y: 1500, width: 240, height: 64 };
	const view = fitTransform(
		tall,
		phone,
		inset,
		{ ...stack, stack: 0 },
		running,
		{
			nodes: [start, running],
			icon,
		},
	);
	assert.ok(view.k === 1);
	const bottom = (running.y + running.height) * view.k + view.y;
	assert.ok(bottom <= phone.height - inset, "the running node is in the room");
	assert.ok(running.y * view.k + view.y >= inset);
});

// A view the boxes below stand out of.
const AWAY = { x: -5000, y: -5000, k: 1 };

test("a node brought into view stands centred in the room the stack leaves, and never under it", () => {
	const wide = { width: 800, height: 600 };
	const space = { x: stack.left, width: wide.width - inset - stack.left };
	const { view } = standIn(low, AWAY, wide, inset, stack, [low]);
	assert.ok(standsIn(low, view, wide, inset, stack));
	assert.ok(
		Math.abs(view.x + low.x + low.width / 2 - (space.x + space.width / 2)) < 1,
		"centred across the room past the stack's column",
	);
	// A phone's room is narrower than the node, which would stand over the stack's
	// column: it moves up out of the stack's rows instead.
	const narrow = standIn(low, AWAY, phone, inset, stack, [low]).view;
	assert.ok(
		(low.y + low.height) * narrow.k + narrow.y <= phone.height - stack.stack,
		"above the stack's rows",
	);
	// In view, but under the stack: not a place to stay.
	const under = { x: 40, y: 496, k: 1 };
	assert.equal(standsIn(low, under, wide, inset, stack), false);
	assert.equal(
		standsIn(start, { x: 100, y: 100, k: 1 }, wide, inset, stack),
		true,
	);
});

test("a node brought into view cuts no other card at the pane's start and stands none under the stack", () => {
	const wide = { width: 800, height: 600 };
	const card = (x: number, y = 0): Box => ({ x, y, width: 240, height: 64 });
	const chosen = card(1040);
	const row = [card(0), card(260), card(520), card(780), chosen];
	// Centred, the card at 520 would end 27 px into the pane: the view moves
	// across just enough to take it out.
	const { view, placeWins } = standIn(chosen, AWAY, wide, inset, stack, row);
	assert.equal(view.x, -760);
	assert.equal(placeWins, false);
	assert.ok(standsIn(chosen, view, wide, inset, stack));
	// A card low in the stack's column there: the view moves on until none is.
	const low = [...row, card(780, 252)];
	const clear = standIn(chosen, AWAY, wide, inset, stack, low).view;
	assert.equal(clear.x, -504);
	assert.ok(standsIn(chosen, clear, wide, inset, stack));
	// Already in view, as a resized pane left it, with a card cut at the start:
	// the view pans only as far as that card needs.
	const kept = standIn(
		chosen,
		{ x: -750, y: 268, k: 1 },
		wide,
		inset,
		stack,
		row,
	).view;
	assert.equal(kept.x, -760);
	// Nothing to move: the view it was given.
	assert.equal(standIn(chosen, view, wide, inset, stack, row).view, view);
});

test("where no pan holds the chosen node with every other card whole at the start and clear of the stack, its place wins", () => {
	// A 371 px pane beside a record, the overview at half scale: clearing the
	// card low in the stack's column cuts the one beside it at the start, and
	// clearing both leaves the chosen card past the pane's end.
	const pane = { width: 371, height: 755 };
	const corner = { left: 64, bottom: 0, stack: 128 };
	const card = (x: number, y: number): Box => ({
		x,
		y,
		width: 240,
		height: 70,
	});
	const chosen = card(457, 351.75);
	const cards = [
		card(24, 24),
		card(905, 363.75),
		card(24, 1154),
		card(426, 987.75),
		card(457, 140),
		chosen,
		card(426, 640),
		card(98, 987.75),
		card(1056, 987.75),
		card(954, 640),
		card(678, 640),
	];
	const from = { x: -169, y: 258, k: 0.5 };
	const stood = standIn(chosen, from, pane, inset, corner, cards);
	assert.equal(stood.placeWins, true);
	assert.equal(stood.view, from, "the chosen card's place, unmoved");
});

test("an overview stands the boxes the canvas draws past the zoom stack, not only its glyphs", () => {
	// A glyph is narrower than the card box round it, which reaches back past the
	// room's start: the box of a node low in the pane would stand in the stack.
	const glyph: Box = { x: 98, y: 0, width: 44, height: 44 };
	const low: Box = { x: 0, y: 900, width: 240, height: 86 };
	const drawn: Box = { x: 0, y: 0, width: 240, height: 86 };
	const view = overviewTransform(
		{ x: 98, y: 0, width: 800, height: 1000 },
		0.5,
		phone,
		inset,
		stack,
		glyph,
		[drawn, low],
	);
	assert.ok(
		low.x * view.k + view.x >= stack.left,
		"the low box is past the stack",
	);
	assert.ok(inside(glyph, view, phone, inset), "the anchor stands whole");
});

test("a drop at zoom 1.2 reports whole pixels, so the stored node draws its border on one column", () => {
	// A drag of 7 px at zoom 1.2 from x 100 lands at 105.8333.
	assert.deepEqual(whole({ x: 100 + 7 / 1.2, y: 40 - 3 / 1.2 }), {
		x: 106,
		y: 38,
	});
	// A transform keeps its scale.
	assert.deepEqual(whole({ x: 10.4, y: -2.6, k: 1.2 }), {
		x: 10,
		y: -3,
		k: 1.2,
	});
});

test("an arrow moves a quarter pitch, Shift a whole pitch; another key nothing", () => {
	assert.deepEqual(keyStep("ArrowRight", false), { x: 4, y: 0 });
	assert.deepEqual(keyStep("ArrowUp", true), { x: 0, y: -16 });
	assert.equal(keyStep("Enter", false), undefined);
});

test("Shift and a vertical wheel pan sideways; a sideways delta stays as it is", () => {
	assert.deepEqual(wheelPan({ deltaX: 0, deltaY: 30, shiftKey: true }), {
		x: 30,
		y: 0,
	});
	assert.deepEqual(wheelPan({ deltaX: 0, deltaY: 30, shiftKey: false }), {
		x: 0,
		y: 30,
	});
	// A Mac turns a Shift wheel itself: its sideways delta is kept.
	assert.deepEqual(wheelPan({ deltaX: 30, deltaY: 0, shiftKey: true }), {
		x: 30,
		y: 0,
	});
});

test("a drag pans toward the edge it nears, deeper the nearer, and not in the middle", () => {
	const pane = { width: 320, height: 600 };
	assert.deepEqual(autoPan({ x: 160, y: 300 }, pane), { x: 0, y: 0 });
	// At the left edge the view moves right, bringing what lies left in.
	assert.deepEqual(autoPan({ x: 0, y: 300 }, pane), { x: 1, y: 0 });
	// Half way into the bottom band, half as deep, upward.
	assert.deepEqual(autoPan({ x: 160, y: 600 - SCROLL_EDGE / 2 }, pane), {
		x: 0,
		y: -0.5,
	});
	// Past the edge (a pointer captured outside the pane) holds the edge's depth.
	assert.deepEqual(autoPan({ x: 400, y: -50 }, pane), { x: -1, y: 1 });
});
