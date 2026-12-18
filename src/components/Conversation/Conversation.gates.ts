import type { ComponentGates } from '../../../gates/density.ts';

const SUMMARY = '.os-conversation-activity-summary';
const LINES = 'ul.os-conversation-activity-lines';

export default {
  density: [
    {
      name: 'Conversation column',
      selector: '.os-conversation',
      padding: { top: 12, bottom: 12 },
    },
    {
      name: "Conversation person's message: a tinted box at body size",
      selector: '.os-conversation-message[data-from="person"]',
      fontSize: 13,
      lineHeight: 20,
      padding: { top: 8, bottom: 8, left: 12, right: 12 },
      color: 'ink',
      coarse: { fontSize: 15 },
    },
    {
      name: "Conversation agent's text: unboxed in the text colour",
      selector: '.os-conversation-message[data-from="agent"]',
      fontSize: 13,
      lineHeight: 20,
      padding: 0,
      color: 'text',
      coarse: { fontSize: 15 },
    },
    {
      name: 'Conversation inline code',
      selector: '.os-conversation-message code',
      fontSize: 12,
      coarse: { fontSize: 13 },
    },
    {
      name: 'Conversation code block: mono small text in a well',
      selector: '.os-conversation-message pre',
      fontSize: 12,
      lineHeight: 18,
      padding: { top: 8, bottom: 8, left: 10, right: 10 },
      radius: 'mark',
      background: 'well',
      coarse: { fontSize: 13 },
    },
    {
      name: 'Conversation link in a message',
      selector: '.os-conversation-message a',
      color: 'accent',
    },
    {
      name: 'Conversation activity summary',
      selector: SUMMARY,
      fontSize: 12,
      lineHeight: 18,
      coarse: { fontSize: 13 },
    },
    {
      name: 'Conversation author name: small muted text',
      selector: '.os-conversation-author',
      fontSize: 12,
      lineHeight: 18,
      color: 'muted',
      coarse: { fontSize: 13 },
    },
    {
      name: 'Conversation activity summary is muted',
      selector: `.os-conversation-activity:not([data-status="failed"]) > ${SUMMARY}`,
      color: 'muted',
    },
    {
      name: 'Conversation failed activity summary is in the text colour',
      selector: `.os-conversation-activity[data-status="failed"] > ${SUMMARY}`,
      color: 'text',
    },
    {
      name: 'Conversation activity glyph',
      selector: `${SUMMARY} > svg`,
      height: 13,
      width: 13,
    },
    {
      name: 'Conversation activity detail lines: mono, muted, indented',
      selector: LINES,
      fontSize: 12,
      lineHeight: 18,
      padding: { left: 19 },
      color: 'muted',
      coarse: { fontSize: 13 },
    },
    {
      name: 'Conversation nested activity body: items in the text colour behind a start border',
      selector: '.os-conversation-activity[data-nested] > .os-conversation-activity-lines',
      fontSize: 13,
      lineHeight: 20,
      padding: { left: 12 },
      border: { left: 1 },
      color: 'text',
      coarse: { fontSize: 15 },
    },
    {
      name: 'Conversation step',
      selector: '.os-conversation-step',
      height: 22,
      fontSize: 12,
      lineHeight: 18,
      coarse: { fontSize: 13 },
    },
    {
      name: 'Conversation step now is in the text colour',
      selector: '.os-conversation-step[data-state="now"]',
      color: 'text',
    },
    {
      name: 'Conversation steps done and next are muted',
      selector: '.os-conversation-step:not([data-state="now"])',
      color: 'muted',
    },
    {
      name: 'Conversation step glyph',
      selector: '.os-conversation-step > svg',
      height: 13,
      width: 13,
    },
    {
      name: 'Conversation status line',
      selector: '.os-conversation-status',
      height: 32,
      fontSize: 13,
      lineHeight: 18,
      color: 'muted',
    },
  ],
  align: [
    {
      name: 'Conversation activity glyph sits on the label',
      check: 'on-text',
      row: SUMMARY,
      mark: 'svg:first-child',
      label: 'span',
    },
    {
      name: 'Conversation step glyph sits on its text',
      check: 'on-text',
      row: '.os-conversation-step',
      mark: 'svg',
      label: 'span',
    },
  ],
  hitAreaExceptions: [
    { selector: '.os-conversation-message a', reason: 'A link inside a sentence of a message.' },
  ],
  slots: [
    '.os-conversation',
    // A prose message styles its blocks, so they are package-owned. A plain message stays a slot.
    '.os-conversation-message:not([data-prose])',
    '.os-conversation-status > span',
    '.os-conversation-status-lead',
  ],
} satisfies ComponentGates;
