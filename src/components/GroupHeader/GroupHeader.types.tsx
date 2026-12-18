import { GroupHeader } from './GroupHeader';

// Each @ts-expect-error line is an impossible state. tsc fails the lint if one of them ever compiles.
export const heads = [
  <GroupHeader key="a" name="Runs" expanded controls="rows" />,
  <GroupHeader
    key="b"
    name="Runs"
    collapsible
    expanded={false}
    controls="rows"
    onExpandedChange={() => {}}
  />,
  <GroupHeader key="c" name="Runs" collapsible={false} />,
  <GroupHeader
    key="d"
    name="Runs"
    collapsible={false}
    note="2 need review"
    surface="plain"
    count={3}
  />,
  // @ts-expect-error a collapsible head needs its state and the rows it controls
  <GroupHeader key="e" name="Runs" />,
  // @ts-expect-error a collapsible head needs the rows it controls
  <GroupHeader key="f" name="Runs" expanded />,
  // @ts-expect-error a collapsible head needs its state
  <GroupHeader key="g" name="Runs" controls="rows" />,
  // @ts-expect-error a head with no toggle has nothing to call onExpandedChange
  <GroupHeader key="h" name="Runs" collapsible={false} onExpandedChange={() => {}} />,
  // @ts-expect-error a head with no toggle has no state to show
  <GroupHeader key="i" name="Runs" collapsible={false} expanded />,
  // @ts-expect-error a head with no toggle controls no rows
  <GroupHeader key="j" name="Runs" collapsible={false} controls="rows" />,
  // @ts-expect-error a head with no toggle has no toggle to give props to
  <GroupHeader key="k" name="Runs" collapsible={false} toggleProps={{ id: 'x' }} />,
];
