import type { ChangeKind } from "./descriptors.ts";
import { BANNER, BANNER_GLYPH, banner, bannerGlyph } from "./roster/banner.ts";
import {
	CHART_BAND,
	CHART_FILL,
	chartBand,
	chartFill,
} from "./roster/bar-chart.ts";
import { BUTTON, ICON_BUTTON } from "./roster/button.ts";
import {
	CANVAS_GROUP,
	CANVAS_NODE,
	CANVAS_NODE_GLYPH,
	CANVAS_NODE_INK,
	CANVAS_NODE_MARK,
	CANVAS_NODE_NAME,
	CANVAS_NODE_TEXT,
	canvasGroup,
	canvasNode,
	canvasNodeGlyph,
	canvasNodeInk,
	canvasNodeMark,
	canvasNodeName,
	canvasNodeText,
} from "./roster/canvas.ts";
import { CODE_TEXT, codeText } from "./roster/code.ts";
import { COLUMNS, columns } from "./roster/columns.ts";
import {
	DIFF_LINE,
	diffLine,
	PROSE_DIFF_RUN,
	proseDiffRun,
} from "./roster/diff.ts";
import { STEP_COUNT_SEGMENT, stepCountSegment } from "./roster/gate.ts";
import {
	FIELD_VALUE,
	OTP_BOX,
	otpBox,
	TEXT_AREA,
	TEXT_AREA_BUDGET,
	textArea,
	textAreaBudget,
} from "./roster/input.ts";
import {
	OPTION_RADIO,
	optionRadio,
	PICKER,
	picker,
	SEGMENT,
	SEGMENT_LABEL,
	segment,
	segmentLabel,
} from "./roster/picker.ts";
import { PROSE_MARKER, proseMarker } from "./roster/prose.ts";
import { RULE_ARROW, ruleArrow } from "./roster/rules.ts";
import {
	FILE_COUNT,
	FILE_PATH_PART,
	fileCount,
	filePathPart,
} from "./roster/section.ts";
import type { Axes, ContentTone, Matrix, Variant } from "./roster/shared.ts";
import {
	ANSWER,
	BUTTON_LABEL,
	build,
	GIVE,
	SUBGRID,
	TEXT,
	text,
	toneOf,
} from "./roster/shared.ts";
import {
	PLACE_ROW,
	PLACE_ROW_GLYPH,
	PLACE_TAB,
	PLACE_TAB_LABEL,
	placeRow,
	placeRowGlyph,
	placeTab,
	placeTabLabel,
} from "./roster/shell.ts";
import {
	STAGE,
	STAGE_MARK,
	STAGE_RAIL,
	stage,
	stageMark,
	stageRail,
} from "./roster/stages.ts";
import {
	SWITCH,
	SWITCH_THUMB,
	switchThumb,
	switchTrack,
} from "./roster/switch.ts";
import {
	TABLE_CHANGE_VALUE,
	TABLE_FROZEN_CELL,
	TABLE_HEAD,
	TABLE_HEAD_LABEL,
	TABLE_ROW,
	tableChangeValue,
	tableFrozenCell,
	tableHead,
	tableHeadLabel,
	tableRow,
} from "./roster/table.ts";
import { MESSAGE, message } from "./roster/thread.ts";
import { TOAST_STATE, toastState } from "./roster/toast.ts";
import { AVATAR_STEPS, type AvatarStep, type Tone } from "./tokens.ts";
import {
	AVATAR,
	AVATAR_LABEL,
	CHANGE_MARK,
	CHECK_MARK,
	CHECKBOX,
	CHIP,
	CHIP_DOT,
	FIELD,
	ICON,
	IMAGE,
	IMAGE_PICTURE,
	LINE_BOX,
	LINK,
	MENU,
	MENU_GROUP,
	MENU_LABEL,
	METER_FILL,
	PAINT,
	ROW,
	ROW_MARK,
	ROW_STEP,
	ROW_TITLE,
	STATE_CHIP,
	STATUS_DOT,
	TEXT_STRONG,
} from "./variant-tables.ts";

export {
	ACTION_BAR_ALL,
	ACTION_BAR_CHOSEN,
	ACTION_BAR_CHOSEN_COLUMN,
	type ActionBarFit,
} from "./roster/action-bar.ts";
export {
	BANNER_MAIN,
	BANNER_ROW,
	banner,
	bannerContentTone,
	bannerGlyph,
	PENDING_FILL,
	PENDING_LEFT,
	PENDING_ROW,
	PENDING_TRACK,
} from "./roster/banner.ts";
export {
	CHART,
	CHART_BAR,
	CHART_BODY,
	CHART_CONTROLS,
	CHART_DOT,
	CHART_GRID,
	CHART_HEAD,
	CHART_KEY,
	CHART_KEY_DOT,
	CHART_KEYS,
	CHART_LEVEL,
	CHART_MAIN,
	CHART_PARTIAL,
	CHART_SELECTED,
	CHART_TICK_LANE,
	CHART_TOTAL,
	chartBand,
	chartFill,
} from "./roster/bar-chart.ts";
export {
	type ButtonAct,
	type ButtonFit,
	buttonContentTone,
	type IconButtonFit,
	LAYER_TOOLTIP,
	TOOLTIP,
	TOOLTIP_CUT,
} from "./roster/button.ts";
export {
	CANVAS_GROUND,
	CANVAS_GROUP_HEAD,
	CANVAS_PORT,
	CANVAS_PORT_HIT,
	CANVAS_ZOOM,
	canvasGroup,
	canvasNode,
	canvasNodeGlyph,
	canvasNodeInk,
	canvasNodeMark,
	canvasNodeName,
	canvasNodeText,
	LIFT,
	PATH_TONE,
} from "./roster/canvas.ts";
export { CARD_BODY } from "./roster/card.ts";
export {
	CODE_ACT,
	CODE_FOLD,
	CODE_HEAD,
	CODE_UNDER_HEAD,
	codeText,
} from "./roster/code.ts";
export { type ColumnsFit, columns } from "./roster/columns.ts";
export {
	DIFF_CODE,
	DIFF_GUTTER,
	DIFF_HANG,
	DIFF_HUNK,
	DIFF_MARK,
	DIFF_MARKS,
	diffLine,
	PROSE_DIFF_BODY,
	PROSE_DIFF_TEXT,
	proseDiffRun,
} from "./roster/diff.ts";
export {
	DOCK,
	DOCK_BAR,
	DOCK_PROGRESS,
	DOCK_TEXT,
	DOCK_TIME,
	DOCK_VOLUME,
} from "./roster/dock.ts";
export {
	FORM_FOOT,
	FORM_FOOT_STUCK,
	FORM_GROUP,
} from "./roster/form.ts";
export { GALLERY, GALLERY_TILE } from "./roster/gallery.ts";
export {
	GATE,
	GATE_COLUMN,
	GATE_LOCKUP_ROW,
	GATE_LOGO,
	STEP_COUNT,
	STEP_COUNT_SEGMENTS,
	stepCountSegment,
} from "./roster/gate.ts";
export { IMAGE_CAP_LINES, imageContentTone } from "./roster/image.ts";
export {
	FIELD_UNIT,
	type FieldKind,
	OTP,
	OTP_DIGIT,
	otpBox,
	TEXT_AREA_VALUE,
	textArea,
	textAreaBudget,
} from "./roster/input.ts";
export {
	ITEM_FACT,
	ITEM_HEADER,
	ITEM_HEADER_PICTURE,
	ITEM_OVERLINE,
	PAGE_BODY,
	PAGE_BODY_OVER_FOOT,
	PAGE_BODY_TOAST_SPACE,
	PAGE_BODY_UNDER_TOAST,
	PAGE_CONTEXT,
	PAGE_HEAD,
	PAGE_HEAD_SPACE,
	PAGE_TOP_BAR,
	PAGE_TOP_BAR_END,
	PAGE_TOP_BAR_START,
	PAGE_WITHIN,
	PAGE_WITHIN_SEP,
	ROWS_MEASURED,
	TITLE_CODE,
} from "./roster/pane.ts";
export {
	CHIPS_RUN,
	CHIPS_TRIGGER,
	FIELD_QUIET,
	ITEM_PILL_HEAD,
	ITEM_PILL_HIT,
	ITEM_PILL_STATE_ACT,
	OPTION_CHILDREN,
	OPTION_GROUP_LABEL,
	OPTION_INDENT,
	OPTION_LINE,
	OPTION_LIST,
	OPTION_RADIO_DOT,
	optionRadio,
	PICKER_EMPTY,
	PICKER_PILL,
	PICKER_POPOVER,
	PICKER_VALUE,
	PILL_WIDTH,
	type PickerFit,
	picker,
	SEGMENT_CHOSEN,
	SEGMENT_GROUND,
	SEGMENT_IDLE,
	SEGMENT_TRACK,
	SEGMENTED_CONTROL,
	segment,
	segmentLabel,
} from "./roster/picker.ts";
export {
	PROSE,
	PROSE_BLOCKS,
	PROSE_EMPHASIS,
	PROSE_ITEM,
	PROSE_LIST,
	PROSE_PART,
	PROSE_QUOTE,
	PROSE_RULE,
	PROSE_STRIKE,
	proseMarker,
} from "./roster/prose.ts";
export {
	QR_CODE,
	QR_CODE_FAILED,
	QR_CODE_FAILED_GLYPH,
	QR_CODE_INK,
} from "./roster/qr-code.ts";
export {
	RULE_CARD,
	RULE_ROW,
	RULES,
	ruleArrow,
	ruleArrowContentTone,
} from "./roster/rules.ts";
export {
	FILE_COUNT_YIELD,
	FILE_COUNTS,
	FILE_PATH,
	fileCount,
	filePathPart,
	GROUP,
	SECTION,
	SECTION_ACTS,
	SECTION_BODY,
	SECTION_HEAD,
	SECTION_HEAD_ROW,
	SECTION_LABEL,
	SECTION_TITLE,
	SECTION_TOGGLE,
} from "./roster/section.ts";
export type {
	ContentTone,
	Variant,
	VariantProps,
} from "./roster/shared.ts";
export {
	ANSWER,
	CARD,
	CARD_PART,
	FIGURES,
	FILL_X,
	GIVE,
	IMAGE_FAILED_INK,
	ROWS,
	ROWS_HOST,
	SUBGRID,
	text,
	toneOf,
} from "./roster/shared.ts";
export {
	DOCKED_FLOOR_ROWS,
	DOCKED_LOG_FLOOR_ROWS,
	LAYER_SHEET_BOTTOM,
	SHEET,
	SHEET_CENTERED,
	SHEET_DESKTOP,
	SHEET_DOCKED_BODY,
	SHEET_DOCKED_FLOOR,
	SHEET_DOCKED_FOOT,
	SHEET_DOCKED_HEAD,
	SHEET_FOOT,
	SHEET_HEAD,
	SHEET_HEAD_ROW,
	SHEET_PARTS,
	SHEET_PARTS_END,
} from "./roster/sheet.ts";
export {
	DRAG_GHOST,
	PLACE_NEST,
	type PlaceTabState,
	placeRow,
	placeRowGlyph,
	placeTab,
	placeTabContentTone,
	placeTabLabel,
	SHELL_BANNER,
	SHELL_COLUMN,
	SHELL_COLUMN_AT,
	SHELL_COLUMN_FLOAT,
	SHELL_COLUMN_MOTION,
	SHELL_CONTAINER,
	SHELL_FOOT,
	SHELL_GROUP_LABEL,
	SHELL_INSET,
	SHELL_LAYER,
	SHELL_LOCKUP,
	SHELL_PAGE_SLIDE,
	SHELL_PLACES,
	SHELL_RAIL,
	SHELL_RAIL_ENTRY,
	SHELL_RAIL_GLYPH,
	SHELL_RAIL_MOTION,
	SHELL_RAIL_PANEL,
	SHELL_RAIL_REGION,
	SHELL_SIDEBAR,
	SHELL_SIDEBAR_REGION,
	SHELL_TAB_BAR,
	SWITCHER,
	SWITCHER_REGION,
	SWITCHER_ROOM,
	TOASTS,
} from "./roster/shell.ts";
export {
	SLIDER,
	SLIDER_HEAD,
	SLIDER_LABEL,
	SLIDER_VALUE,
} from "./roster/slider.ts";
export {
	STAGE_CHECK,
	STAGE_CROSS,
	STAGE_ROW,
	STAGE_WORDS,
	stage,
	stageContentTone,
	stageMark,
	stageRail,
} from "./roster/stages.ts";
export {
	COUNT_LINKS,
	METER,
	METER_MARK,
	STATS,
	STATS_CELL,
	STATS_EDGE,
	STATS_FIGURE,
	STATS_OPENS,
	TRAVEL_X,
} from "./roster/stats.ts";
export { switchThumb, switchTrack } from "./roster/switch.ts";
export {
	TABLE,
	TABLE_CELL,
	TABLE_CHANGE,
	TABLE_FROZEN,
	TABLE_NAME,
	type TableRowState,
	tableChangeValue,
	tableFrozenCell,
	tableHead,
	tableHeadLabel,
	tableRow,
} from "./roster/table.ts";
export type { TextRole } from "./roster/text.ts";
export {
	IMAGE_REMOVE,
	IMAGE_REMOVE_DISC,
	MESSAGE_ATTACH_REGION,
	MESSAGE_ATTACHMENTS,
	MESSAGE_BUBBLE,
	MESSAGE_CODE,
	MESSAGE_ENTRY,
	MESSAGE_FOLD,
	MESSAGE_HEAD,
	MESSAGE_INPUT,
	MESSAGE_INPUT_BOX,
	MESSAGE_INPUT_CHIPS,
	MESSAGE_INPUT_FIELD_CHIPS,
	MESSAGE_INPUT_FIELD_VALUE,
	MESSAGE_INPUT_FOOT,
	MESSAGE_INPUT_ROW,
	MESSAGE_INPUT_TEXT,
	MESSAGE_INPUT_VALUE,
	MESSAGE_LINE,
	MESSAGE_NOTICE,
	MESSAGE_NOTICE_TEXT,
	MESSAGE_OPEN,
	message,
	STREAM_IN,
	STREAM_LATEST,
	THREAD,
	THREAD_LATEST,
} from "./roster/thread.ts";
export {
	LAYER_TOAST,
	TOAST,
	toastContentTone,
	toastState,
} from "./roster/toast.ts";
export {
	TOOLBAR,
	TOOLBAR_CHIPS,
	TOOLBAR_FILTERS,
	TOOLBAR_FILTERS_POPOVER,
	TOOLBAR_LINE,
	TOOLBAR_ROW,
	TOOLBAR_SEARCH,
	TOOLBAR_TABS,
} from "./roster/toolbar.ts";
export { WAVEFORM_RECORD } from "./roster/waveform.ts";
export { CHECK_MARK, CHEVRON, SWAP_IN, SWAP_OUT } from "./variant-tables.ts";

export const textStrong = build(TEXT_STRONG);
export const icon = build(ICON);
export const button = build(BUTTON);
export const buttonLabel = build(BUTTON_LABEL);
export const iconButton = build(ICON_BUTTON);
export const link = build(LINK);
export const avatar = build(AVATAR);
export const avatarLabel = build(AVATAR_LABEL);
export const statusDot = build(STATUS_DOT);
export const stateChip = build(STATE_CHIP);
export const changeMark = build(CHANGE_MARK);
export const chip = build(CHIP);
export const chipDot = build(CHIP_DOT);
export const field = build(FIELD);
export const fieldValue = build(FIELD_VALUE);
export const checkbox = build(CHECKBOX);
export const row = build(ROW);
export const rowTitle = build(ROW_TITLE);
export const rowStep = build(ROW_STEP);
export const rowMark = build(ROW_MARK);
export const lineBox = build(LINE_BOX);
export const menu = build(MENU);
export const menuGroup = build(MENU_GROUP);
export const menuLabel = build(MENU_LABEL);
export const meterFill = build(METER_FILL);
export const image = build(IMAGE);
export const imagePicture = build(IMAGE_PICTURE);
export const paint = build(PAINT);

export type AnyCva = (props: Record<string, string>) => string;

export interface MatrixGroup {
	name: string;
	cva: AnyCva;
	axes: Record<string, readonly string[]>;
}

function matrixGroup<T extends Axes>(
	name: string,
	table: Matrix<T>,
	variant: Variant<T>,
): MatrixGroup {
	return {
		name,
		cva: variant as unknown as AnyCva,
		axes: Object.fromEntries(
			Object.entries(table.variants).map(([axis, classSets]) => [
				axis,
				Object.keys(classSets),
			]),
		),
	};
}

export const MATRIX_GROUPS: readonly MatrixGroup[] = [
	matrixGroup("TEXT", TEXT, text),
	matrixGroup("TEXT_STRONG", TEXT_STRONG, textStrong),
	matrixGroup("ICON", ICON, icon),
	matrixGroup("BUTTON", BUTTON, button),
	matrixGroup("BUTTON_LABEL", BUTTON_LABEL, buttonLabel),
	matrixGroup("ICON_BUTTON", ICON_BUTTON, iconButton),
	matrixGroup("LINK", LINK, link),
	matrixGroup("AVATAR", AVATAR, avatar),
	matrixGroup("AVATAR_LABEL", AVATAR_LABEL, avatarLabel),
	matrixGroup("STATUS_DOT", STATUS_DOT, statusDot),
	matrixGroup("STATE_CHIP", STATE_CHIP, stateChip),
	matrixGroup("CHANGE_MARK", CHANGE_MARK, changeMark),
	matrixGroup("CHIP", CHIP, chip),
	matrixGroup("CHIP_DOT", CHIP_DOT, chipDot),
	matrixGroup("FIELD", FIELD, field),
	matrixGroup("FIELD_VALUE", FIELD_VALUE, fieldValue),
	matrixGroup("TEXT_AREA", TEXT_AREA, textArea),
	matrixGroup("TEXT_AREA_BUDGET", TEXT_AREA_BUDGET, textAreaBudget),
	matrixGroup("OTP_BOX", OTP_BOX, otpBox),
	matrixGroup("SWITCH", SWITCH, switchTrack),
	matrixGroup("SWITCH_THUMB", SWITCH_THUMB, switchThumb),
	matrixGroup("CHECKBOX", CHECKBOX, checkbox),
	matrixGroup("OPTION_RADIO", OPTION_RADIO, optionRadio),
	matrixGroup("ROW", ROW, row),
	matrixGroup("ROW_TITLE", ROW_TITLE, rowTitle),
	matrixGroup("ROW_STEP", ROW_STEP, rowStep),
	matrixGroup("ROW_MARK", ROW_MARK, rowMark),
	matrixGroup("LINE_BOX", LINE_BOX, lineBox),
	matrixGroup("TABLE_ROW", TABLE_ROW, tableRow),
	matrixGroup("TABLE_HEAD", TABLE_HEAD, tableHead),
	matrixGroup("TABLE_HEAD_LABEL", TABLE_HEAD_LABEL, tableHeadLabel),
	matrixGroup("TABLE_FROZEN_CELL", TABLE_FROZEN_CELL, tableFrozenCell),
	matrixGroup("TABLE_CHANGE_VALUE", TABLE_CHANGE_VALUE, tableChangeValue),
	matrixGroup("SEGMENT", SEGMENT, segment),
	matrixGroup("SEGMENT_LABEL", SEGMENT_LABEL, segmentLabel),
	matrixGroup("PICKER", PICKER, picker),
	matrixGroup("RULE_ARROW", RULE_ARROW, ruleArrow),
	matrixGroup("BANNER", BANNER, banner),
	matrixGroup("BANNER_GLYPH", BANNER_GLYPH, bannerGlyph),
	matrixGroup("TOAST_STATE", TOAST_STATE, toastState),
	matrixGroup("MENU", MENU, menu),
	matrixGroup("MENU_GROUP", MENU_GROUP, menuGroup),
	matrixGroup("MENU_LABEL", MENU_LABEL, menuLabel),
	matrixGroup("PROSE_MARKER", PROSE_MARKER, proseMarker),
	matrixGroup("PROSE_DIFF_RUN", PROSE_DIFF_RUN, proseDiffRun),
	matrixGroup("CODE_TEXT", CODE_TEXT, codeText),
	matrixGroup("DIFF_LINE", DIFF_LINE, diffLine),
	matrixGroup("FILE_PATH_PART", FILE_PATH_PART, filePathPart),
	matrixGroup("FILE_COUNT", FILE_COUNT, fileCount),
	matrixGroup("MESSAGE", MESSAGE, message),
	matrixGroup("METER_FILL", METER_FILL, meterFill),
	matrixGroup("CHART_BAND", CHART_BAND, chartBand),
	matrixGroup("CHART_FILL", CHART_FILL, chartFill),
	matrixGroup("IMAGE", IMAGE, image),
	matrixGroup("IMAGE_PICTURE", IMAGE_PICTURE, imagePicture),
	matrixGroup("CANVAS_GROUP", CANVAS_GROUP, canvasGroup),
	matrixGroup("CANVAS_NODE", CANVAS_NODE, canvasNode),
	matrixGroup("CANVAS_NODE_TEXT", CANVAS_NODE_TEXT, canvasNodeText),
	matrixGroup("CANVAS_NODE_GLYPH", CANVAS_NODE_GLYPH, canvasNodeGlyph),
	matrixGroup("CANVAS_NODE_MARK", CANVAS_NODE_MARK, canvasNodeMark),
	matrixGroup("CANVAS_NODE_INK", CANVAS_NODE_INK, canvasNodeInk),
	matrixGroup("CANVAS_NODE_NAME", CANVAS_NODE_NAME, canvasNodeName),
	matrixGroup("STAGE", STAGE, stage),
	matrixGroup("STAGE_MARK", STAGE_MARK, stageMark),
	matrixGroup("STAGE_RAIL", STAGE_RAIL, stageRail),
	matrixGroup("PLACE_ROW", PLACE_ROW, placeRow),
	matrixGroup("PLACE_ROW_GLYPH", PLACE_ROW_GLYPH, placeRowGlyph),
	matrixGroup("PLACE_TAB", PLACE_TAB, placeTab),
	matrixGroup("PLACE_TAB_LABEL", PLACE_TAB_LABEL, placeTabLabel),
	matrixGroup("STEP_COUNT_SEGMENT", STEP_COUNT_SEGMENT, stepCountSegment),
	matrixGroup("COLUMNS", COLUMNS, columns),
	matrixGroup("PAINT", PAINT, paint),
];

export function classes(value: string): string[] {
	return value.split(/\s+/).filter(Boolean);
}

export function matrixClasses(): Map<string, Set<string>> {
	const out = new Map<string, Set<string>>();
	for (const group of MATRIX_GROUPS) {
		for (const [axis, values] of Object.entries(group.axes)) {
			const sets = values.map(
				(value) => new Set(classes(group.cva({ [axis]: value }))),
			);
			const first = sets[0];
			if (!first) continue;
			const shared = new Set(
				[...first].filter((name) => sets.every((set) => set.has(name))),
			);
			values.forEach((value, index) => {
				const set = sets[index];
				if (!set) return;
				const added = new Set([...set].filter((name) => !shared.has(name)));
				if (added.size > 0) out.set(`${group.name}.${axis}.${value}`, added);
			});
		}
	}
	return out;
}

export const COUNT = "text-ink-meta";
export const COUNT_LABEL =
	"text-caption leading-caption tracking-caption font-normal tabular-nums";
export const SPINNER = "size-icon";
export const SPINNER_TRACK = "rounded-full border-2 opacity-30";
export const SPINNER_ARC = "rounded-full border-2 border-t-transparent";
export const BUSY_GLYPHS =
	"h-icon font-mono text-code leading-code font-normal";
export const STATUS = "gap-gap";
export const STATUS_SPINNER = "text-accent-ink";
export const STATUS_LABEL = "text-meta leading-meta font-normal text-ink-meta";
export const WORD_ACT = `rounded-control px-gap min-h-target ${ANSWER}`;
export const REMOVE_HIT = `inline-flex items-center justify-center rounded-full ${ANSWER} ${GIVE}`;
export const FIELD_ERROR_LINE =
	"text-meta leading-meta font-normal text-ink-error";
export const FIELD_PLACEHOLDER = "text-ink-meta";
export const FIELD_OPTIONAL = "block text-ink-meta";
export const FIELD_OPTIONAL_BOX = "items-start touch:items-stretch";
export const FIELD_OPTIONAL_LINE = "min-h-control";
export const FIELD_OPTIONAL_NAME = "items-start pt-gap touch:pt-0";
export const FIELD_OPTIONAL_LABEL = "row-span-2";

export const FIELD_GLYPH = "text-ink-meta";

export const CHIP_LABEL =
	"max-w-measure-short text-caption leading-caption tracking-caption font-normal text-ink-body";
export const STATE_CHIP_LABEL =
	"max-w-measure-short text-caption leading-caption tracking-caption font-normal";

export const OPTION_ROW = "px-pad min-h-row";

export const SLIDER_TRACK = "w-full min-h-line-body";
export const SLIDER_FILL = `h-[calc(2*var(--spacing-hairline))] rounded-full bg-toggle-on ${ANSWER}`;
export const SLIDER_REST =
	"h-[calc(2*var(--spacing-hairline))] rounded-full bg-edge-strong";
export const SLIDER_THUMB = `size-icon-meta rounded-full border border-edge-strong bg-surface ${ANSWER}`;
export const WAVEFORM_BAR = "h-control rounded-control";

export const POPOVER =
	"gap-gap p-gap bg-raised border border-edge-raised rounded-popover shadow-float";

export const DROP_LINE =
	"h-[calc(2*var(--spacing-hairline))] rounded-full bg-accent";
export const DROP_ON =
	"bg-wash-selected outline-2 -outline-offset-2 outline-ring";
export const HAIRLINE = "border-edge";
export const CHECKBOX_MARK = `size-icon-meta text-on-accent ${CHECK_MARK}`;
export const ROW_LEADING =
	"shrink-0 me-[calc(var(--spacing-pad)-var(--spacing-gap))]";
export const ROW_LEADING_STATUS = "shrink-0";
export const ROW_TITLE_LINE = "gap-gap";
export const ROW_INLINE = "gap-gap";
export const ROW_TRAILING =
	"tabular-nums text-meta leading-meta font-normal text-ink-meta";
export const ROW_META_LINE = "gap-x-gap";
export const ROW_CURRENT_BAR =
	"shadow-[inset_calc(3*var(--spacing-hairline))_0_0_var(--color-accent)] rounded-s-none";
export const ROW_PROGRESS = "w-full pt-badge";
export const ROW_TEXT = "min-w-0 shrink";
export const YIELDS_FIRST = "shrink-10000000";
export const YIELDS_LAST = "shrink-[0.0001]";
export const YIELDS_LAST_EACH = "*:shrink-[0.0001]";
export const ROW_END = "gap-gap";
export const ROW_TEXT_FLOOR = "basis-2/5 shrink";
export const PRESS_WASH = "hover:bg-wash-hover active:bg-wash-press";
export const ROW_MARKS = "gap-gap";
export const ROW_WARNING = "text-warn";
export const ROW_RING = "size-dot shrink-0 rounded-full border border-ink-meta";
export const ROW_RING_FILLED = "bg-ink-meta";
export const ROW_FLAG = "text-ink-meta";
export const ROW_ACTS = "gap-gap";
export const BADGE =
	"min-w-0 max-w-full gap-gap rounded-badge bg-fill-badge px-gap";
export const BADGE_WORDS = "min-w-0 truncate text-ink-meta";
export const BADGE_LINE = "min-w-0 flex-wrap gap-badge";
export const BADGE_RING =
	"size-[calc(2*var(--spacing-badge))] shrink-0 items-center justify-center rounded-full border border-ink-meta";
export const BADGE_RING_CENTRE = "size-badge rounded-full bg-ink-meta";
export const ROW_STEPS = "gap-gap";
export const ROW_ENTRY = "gap-gap";

export const DEFINITION_BOX = `min-h-control ${SUBGRID} gap-x-stack items-center touch:flex touch:flex-col touch:items-stretch`;
export const DEFINITION_LINE = "gap-gap";
export const DEFINITION_LABEL = "flex";
export const DEFINITION_UNDER = "col-start-2";
export const DEFINITION_NAME =
	"text-ink-meta flex items-center min-h-line-body tabular-nums";
export const DEFINITION_BOX_AREA = "items-start";
export const DEFINITION_NAME_AREA =
	"mt-[calc(var(--spacing-gap)+var(--spacing-hairline))] touch:mt-0";
export const DEFINITION_VALUE = "min-w-0 grow";
export const FIELD_SPLIT =
	"flex items-center justify-between gap-x-stack min-h-control touch:flex-col touch:items-stretch";
export const FIELD_SPLIT_TEXT = "flex flex-col min-w-0 grow";
export const FIELD_SPLIT_VALUE =
	"flex min-w-0 shrink-0 items-center w-measure-short touch:w-auto *:min-w-0 *:grow";
export const FIELD_SPLIT_FREE =
	"flex min-w-0 max-w-1/2 shrink-0 items-center justify-end touch:max-w-full";
export const DEFINITION_ABSENT = "text-ink-meta";
export const FIELD_ALONE = "flex flex-col gap-gap min-w-0";
export const FIELD_ALONE_LINE = "flex items-center gap-gap min-w-0";
export const FIELD_ALONE_ROW =
	"[.rows-host>&]:grid [.rows-host>&]:grid-cols-subgrid [.rows-host>&]:gap-x-stack [.rows-host>&]:items-center [.rows-host>&]:touch:flex [.rows-host>&]:touch:flex-col [.rows-host>&]:touch:items-stretch";
export const FIELD_ALONE_ROW_AREA =
	"[.rows-host>&]:items-start [.rows-host>&]:touch:items-stretch";
export const FIELD_ALONE_LINE_AREA =
	"[.rows-host>*>&]:mt-[calc(var(--spacing-gap)+var(--spacing-hairline))] [.rows-host>*>&]:touch:mt-0";
export const FIELD_ALONE_UNDER =
	"[.rows-host>*>&]:col-start-2 [.rows-host>*>&]:touch:col-start-1";
export const ROW_RETRY = "size-control";
export const LOCK_GLYPH = "shrink-0 text-ink-meta";

export const ITEM_PILL =
	"rounded-chip border border-edge bg-surface px-gap gap-gap text-ink-body";
export const ITEM_PILL_GLYPH = "shrink-0 text-ink-meta";
export const ITEM_FACT_HIT = `group min-h-target min-w-target -my-[calc((var(--spacing-target)-1lh)/2)] focus-visible:outline-none ${text({ role: "caption" })}`;

export const ITEM_PILL_ACT = `group-hover:bg-wash-hover group-active:bg-wash-press in-data-[modality=keyboard]:group-focus-visible:outline-2 group-focus-visible:outline-ring ${ANSWER}`;

export const FORM_FIELD_SUMMARY_GLYPH = "text-ok";

export const SCRIM = "bg-scrim";

export const EMPTY_COLUMN = "gap-stack w-full max-w-empty";
export const EMPTY_TEXT = "gap-gap";
export const EMPTY_MARK = "size-control rounded-full bg-fill-neutral";
export const EMPTY_LINE = "flex flex-col items-center text-center gap-gap";
export const EMPTY_PART = "p-pad";
export const EMPTY_SENTENCE = "text-ink-meta max-w-measure";
export const PENDING_BAR = "gap-gap";

export const PROSE_CODESPAN =
	"rounded-chip bg-fill-neutral px-gap text-code leading-code font-normal font-mono";
export const CODE_NAME = "text-code leading-code font-normal font-mono";

export const METER_TRACK = "h-gap rounded-chip bg-fill-neutral";

export const LINK_TARGET = "min-h-target";

export const THREAD_COLUMN = "w-full max-w-measure";

export const IMAGE_FULL = "p-page";
export const IMAGE_CLOSE = "rounded-control bg-raised shadow-float";

export const IMAGE_TILE_NARROWEST = 3 / 4;

export const GATE_STEP = "gap-stack";
export const GATE_LOCKUP =
	"size-[calc(var(--spacing-line-body)+var(--spacing-badge))]";

export const PAGE_TITLE_FLOOR = "min-w-2/5 basis-0";

export const FOOT_DOCKED =
	"border-t border-edge-raised bg-raised px-page py-gap max-h-full min-h-0";

export const ICON_BUTTON_DESTRUCTIVE = "text-danger";
export const ICON_BUTTON_PRIMARY = "bg-act-accent text-on-act-accent";

export const LIST_BAND = "py-gap px-pad gap-gap bg-band border-b border-edge";
export const TREE_RAIL = "w-stack border-r border-edge";
export const TREE_BLEED = "-my-gap";

export const ACTION_BAR = "gap-gap";
export const ACTION_BAR_ACTS = "gap-gap";

export type IconFit = keyof (typeof ICON)["variants"]["fit"];

export type ImageFit = keyof (typeof IMAGE)["variants"]["fit"];
export type ImageState = keyof (typeof IMAGE)["variants"]["state"];

export function rowTitleLines(
	dim: boolean,
): keyof (typeof ROW_TITLE)["variants"]["lines"] {
	return dim ? "dim" : "name";
}

export function statusContentTone(tone: Tone): ContentTone {
	if (tone === "running") return toneOf(STATUS_SPINNER);
	return toneOf(STATUS_DOT.variants.tone[tone]);
}

export function changeContentTone(kind: ChangeKind): ContentTone {
	return toneOf(CHANGE_MARK.variants.kind[kind]);
}

export function imageAspect(
	fit: ImageFit,
	aspect: number | undefined,
): number | undefined {
	if (fit === "thumb" || fit === "mini") return undefined;
	if (fit === "tile") return Math.max(aspect ?? 1, IMAGE_TILE_NARROWEST);
	return aspect;
}

export function avatarStep(name: string): `${AvatarStep}` {
	let hash = 0;
	for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
	return String((hash % AVATAR_STEPS.length) + 1) as `${AvatarStep}`;
}

export const PULSE =
	"animate-[paint-in_var(--transition-duration-base)_var(--ease-out)_var(--wait-delay)_both,var(--pulse-name,pulse-fill)_var(--pulse)_var(--ease-in-out)_infinite]";

export const SCRAMBLE =
	"relative rounded-chip motion-safe:bg-transparent animate-[paint-in_var(--transition-duration-base)_var(--ease-out)_var(--wait-delay)_both]";

export const LAYER_POPOVER =
	"transition-[opacity,translate] duration-base ease-out data-starting-style:-translate-y-gap data-[side=top]:data-starting-style:translate-y-gap data-starting-style:opacity-0 data-ending-style:-translate-y-gap data-[side=top]:data-ending-style:translate-y-gap data-ending-style:opacity-0 data-ending-style:ease-in";

export const LAYER_CARD =
	"transition-[opacity,translate] duration-base ease-out data-starting-style:translate-y-gap data-starting-style:opacity-0 data-ending-style:translate-y-gap data-ending-style:opacity-0 data-ending-style:ease-in";

export const LAYER_SCRIM =
	"transition-opacity duration-base ease-out data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:ease-in";

export const FLOW_IN =
	"animate-[paint-in_var(--transition-duration-fast)_var(--ease-out)_both]";
export const BLOCK_IN =
	"animate-[paint-in_var(--transition-duration-base)_var(--ease-out)_both]";
