import {
	cssString,
	cssTokenValue as cssTokenValueBase,
	cssUrl as cssUrlBase,
} from "@slotform/cli/css";

const LABEL = "react-ui";

export { cssString };

export const cssUrl = (value: string): string => cssUrlBase(value, LABEL);
export const cssTokenValue = (value: string): string =>
	cssTokenValueBase(value, LABEL);
