import { Banner } from '../../components/Banner';
import { Breadcrumb } from '../../components/Breadcrumb';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { Meter, type MeterTone } from '../../components/Meter';
import { PageHead } from '../../components/PageHead';
import { Panel } from '../../components/Panel';
import { Select } from '../../components/Select';
import { Table, TableCell, TableRow } from '../../components/Table';
import { AppShell } from './Shell';

const STATS = [
  ['Runs started', '1,284', 'runs, +12%'],
  ['People who started one', '22', 'people'],
  ['Failure rate', '14', '% of runs failed'],
  ['Comments written', '231', 'comments, 48 still open'],
] as const;

const SLOWEST = [
  ['Nightly regression', 41, '38m 41s', 22],
  ['Search index rebuild', 12, '24m 09s', 0],
  ['Dependency sweep', 13, '17m 26s', 8],
  ['Deploy preview', 96, '12m 40s', 6],
  ['Accessibility audit', 9, '9m 50s', 11],
  ['Proof for a pull request', 203, '2m 55s', 4],
  ['Staging certificate rotation', 18, '1m 47s', 3],
  ['Wishlist merge check', 37, '8m 31s', 2],
] as const;

const COVERAGE: [string, number][] = [
  ['shop-web', 92],
  ['shop-api', 88],
  ['ferry-web', 79],
  ['ferry-api', 74],
  ['docs-site', 66],
  ['mobile-shell', 58],
  ['legacy-admin', 41],
];

const toneOf = (value: number): MeterTone => (value < 60 ? 'bad' : value < 80 ? 'warn' : 'default');

function Stat({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <Panel variant="well" title={label}>
      <PageHead title={value} subtitle={unit} />
    </Panel>
  );
}

/** Usage figures for the last 90 days: four numbers, a short table and a list of meters. */
export function Dashboard() {
  return (
    <AppShell current="Dashboard">
      <div className="scr-page">
        <Breadcrumb
          items={[{ label: 'Dashboards', href: '#dashboards' }]}
          current="Guided reviews"
        />
        <PageHead
          title="Guided reviews"
          subtitle="Updated just now · last 90 days"
          actions={
            <>
              <Select aria-label="Period" defaultValue="90">
                <option value="30">Last 30 days</option>
                <option value="90">Last 90 days</option>
                <option value="365">Last 12 months</option>
              </Select>
              <Button>
                <Icon name="refresh" />
                Refresh
              </Button>
            </>
          }
        />
        <Banner tone="info" action={<a href="#notes">Data notes</a>}>
          The week of 2 Aug has no rows at all, so the weekly figures skip it. Figures refresh every
          night at 02:00.
        </Banner>
        <div className="scr-grid-4">
          {STATS.map(([label, value, unit]) => (
            <Stat key={label} label={label} value={value} unit={unit} />
          ))}
        </div>
        <div className="scr-split">
          <Panel variant="well" title="Slowest recipes" headingLevel={2}>
            <Table>
              <thead>
                <TableRow>
                  <TableCell header>Recipe</TableCell>
                  <TableCell header align="end">
                    Runs
                  </TableCell>
                  <TableCell header align="end">
                    Median
                  </TableCell>
                  <TableCell header align="end">
                    Failed
                  </TableCell>
                </TableRow>
              </thead>
              <tbody>
                {SLOWEST.map(([name, runs, median, failed]) => (
                  <TableRow key={name}>
                    <TableCell>{name}</TableCell>
                    <TableCell align="end">{runs}</TableCell>
                    <TableCell align="end">{median}</TableCell>
                    <TableCell align="end">{failed}</TableCell>
                  </TableRow>
                ))}
              </tbody>
            </Table>
          </Panel>
          <Panel variant="well" title="Coverage by project" headingLevel={2}>
            <ul className="scr-stack-3">
              {COVERAGE.map(([name, value]) => (
                <li key={name} className="scr-meter-row">
                  <span className="scr-clip">{name}</span>
                  <Meter
                    kind="measure"
                    value={value}
                    tone={toneOf(value)}
                    label={`Coverage of ${name}`}
                    showValue
                    valueText={`${value}%`}
                  />
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </AppShell>
  );
}
