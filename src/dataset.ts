/** Data attributes a caller may set on an inner part, such as a hook for a script or a test. */
export type Dataset = { [K in `data-${string}`]?: string };
