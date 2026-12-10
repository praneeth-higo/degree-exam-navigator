import Papa from 'papaparse';
import { DownloadSimple } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { downloadText } from '@/lib/signed-file';
import type { Student } from '../../api/master-data';

interface Props { expected: readonly Student[]; uploadedStudentIds: ReadonlySet<string>; fileLabel: string }
/** Uploaded against expected, with the students whose scripts are still missing. */
export function CoverageCard({ expected, uploadedStudentIds, fileLabel }: Props) {
  const missing = expected.filter(student => !uploadedStudentIds.has(student.id));
  const uploaded = expected.length - missing.length;
  const percent = expected.length === 0 ? 0 : Math.round((uploaded / expected.length) * 100);
  function download() {
    downloadText(Papa.unparse({ fields: ['roll_no', 'full_name'], data: missing.map(student => [student.roll_no, student.full_name]) }), `missing-scripts-${fileLabel}.csv`);
  }
  return <section className="panel" aria-labelledby="coverage-heading">
    <div className="panel-head">
      <h2 id="coverage-heading" className="section-heading">Coverage</h2>
      <p className="text-xs text-muted-foreground"><span className="tabular-nums">{uploaded} of {expected.length}</span> expected scripts uploaded ({percent}%)</p>
      <Button className="ml-auto" variant="outline" size="sm" disabled={missing.length === 0} onClick={download}><DownloadSimple weight="fill" />Download CSV</Button>
    </div>
    <div role="progressbar" aria-label="Scripts uploaded" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="mt-4 h-1.5 overflow-hidden rounded-sm bg-secondary">
      <div className="h-full bg-success" style={{ width: `${percent}%` }} />
    </div>
    {expected.length === 0 && <p className="mt-4 text-xs text-muted-foreground">No active students are in this subject's programme and semester.</p>}
    {expected.length > 0 && missing.length === 0 && <p className="mt-4 text-xs text-muted-foreground">Every expected script is uploaded.</p>}
    {missing.length > 0 && <>
      <h3 className="mt-4 text-xs font-medium">Missing scripts ({missing.length})</h3>
      <ul className="mt-2 max-h-48 overflow-y-auto rounded-lg border text-xs" aria-label="Students with missing scripts">
        {missing.map(student => <li key={student.id} className="border-b px-3 py-2 last:border-b-0"><span className="font-medium tabular-nums">{student.roll_no}</span> · {student.full_name}</li>)}
      </ul>
    </>}
  </section>;
}
