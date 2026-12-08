/** Document-level listeners one component needs. Each key is an event type on document. */
export type Behaviour = { [K in keyof DocumentEventMap]?: (event: DocumentEventMap[K]) => void };
