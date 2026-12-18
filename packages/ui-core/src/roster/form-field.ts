import { SUBGRID } from "./shared.ts";

export const FIELD_ERROR_LINE =
	"text-meta leading-meta font-normal text-ink-error";

export const FIELD_OPTIONAL = "block text-ink-meta";

export const FIELD_OPTIONAL_BOX =
	"items-start definitions-stacked:items-stretch";

export const FIELD_OPTIONAL_LINE = "min-h-control";

export const FIELD_OPTIONAL_NAME =
	"items-start pt-gap definitions-stacked:pt-0";

export const FIELD_OPTIONAL_LABEL = "row-span-2";

export const DEFINITION_ASIDE =
	"definitions-stacked:flex-row definitions-stacked:items-center";
export const DEFINITION_ASIDE_LABEL = "min-w-min shrink-3";
export const DEFINITION_ASIDE_LINE = "definitions-stacked:grow";
export const DEFINITION_BOX = `min-h-control ${SUBGRID} gap-x-stack items-center definitions-stacked:flex definitions-stacked:flex-col definitions-stacked:items-stretch`;

export const DEFINITION_LINE = "gap-gap";

export const DEFINITION_LABEL = "flex";

export const DEFINITION_UNDER = "col-start-2";

export const DEFINITION_NAME =
	"text-ink-meta flex items-center min-h-line-body tabular-nums";

export const DEFINITION_BOX_AREA = "items-start";

export const DEFINITION_NAME_AREA =
	"mt-[calc(var(--spacing-gap)+var(--spacing-hairline))] definitions-stacked:mt-0";

export const DEFINITION_VALUE = "min-w-0 grow";

export const FIELD_SPLIT =
	"flex items-center justify-between gap-x-stack min-h-control definitions-stacked:flex-col definitions-stacked:items-stretch";

export const FIELD_SPLIT_TEXT = "flex flex-col min-w-0 grow";

export const FIELD_SPLIT_VALUE =
	"flex min-w-0 shrink-0 items-center w-measure-short definitions-stacked:w-auto *:min-w-0 *:grow";

export const FIELD_SPLIT_FREE =
	"flex min-w-0 max-w-1/2 shrink-0 items-center justify-end definitions-stacked:max-w-full";

export const FIELD_ALONE = "flex flex-col gap-gap min-w-0";

export const FIELD_ALONE_LINE = "flex items-center gap-gap min-w-0";

export const FIELD_ALONE_ROW =
	"[.rows-host>&]:grid [.rows-host>&]:grid-cols-subgrid [.rows-host>&]:gap-x-stack [.rows-host>&]:items-center [.rows-host>&]:definitions-stacked:flex [.rows-host>&]:definitions-stacked:flex-col [.rows-host>&]:definitions-stacked:items-stretch";

export const FIELD_ALONE_ROW_AREA =
	"[.rows-host>&]:items-start [.rows-host>&]:definitions-stacked:items-stretch";

export const FIELD_ALONE_LINE_AREA =
	"[.rows-host>*>&]:mt-[calc(var(--spacing-gap)+var(--spacing-hairline))] [.rows-host>*>&]:definitions-stacked:mt-0";

export const FIELD_ALONE_UNDER =
	"[.rows-host>*>&]:col-start-2 [.rows-host>*>&]:definitions-stacked:col-start-1";
