/** A page at an offset and the total matching rows. */
export interface WindowResult<T> {
	data: T[];
	/** Every row the filter matches: the scroller's length. */
	total: number;
	offset: number;
}
