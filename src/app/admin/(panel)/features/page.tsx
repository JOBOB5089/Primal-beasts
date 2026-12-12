import { getFeatures } from "@/lib/repo";
import { FEATURE_STATUS_LABEL, type FeatureStatus } from "@/data/knowledge";
import { updateFeature } from "../../actions";
import { SubmitButton } from "../../ui";
import { Badge, PageHeader, Panel } from "../../kit";

const ORDER: FeatureStatus[] = ["built_verified", "built_untested", "in_development", "planned", "not_available"];

export default async function FeaturesPage() {
  const features = await getFeatures();
  return (
    <>
      <PageHeader title="Feature tracker" sub="Agents read this list. A feature that isn't “Built and verified” or “Built but not tested” is never presented to customers as working." />
      <div className="mb-4 flex flex-wrap gap-2">{ORDER.map((s) => <Badge key={s} kind={s}>{FEATURE_STATUS_LABEL[s]}: {features.filter((f) => f.status === s).length}</Badge>)}</div>
      <Panel>
        <ul className="divide-y divide-line">
          {features.map((f) => (
            <li key={f.key} className="py-3">
              <form action={updateFeature} className="grid items-center gap-2 md:grid-cols-[1fr_200px_1fr_auto]">
                <input type="hidden" name="key" value={f.key} />
                <div>
                  <p className="font-medium">{f.name} {!f.customerFacing && <span className="text-[10px] text-muted">(internal)</span>}</p>
                  <Badge kind={f.status}>{FEATURE_STATUS_LABEL[f.status]}</Badge>
                </div>
                <select name="status" defaultValue={f.status} className="rounded-md border border-line bg-bg px-2 py-1.5 text-sm" aria-label={`${f.name} status`}>
                  {ORDER.map((s) => <option key={s} value={s}>{FEATURE_STATUS_LABEL[s]}</option>)}
                </select>
                <input name="note" defaultValue={f.note} maxLength={300} placeholder="Note" className="rounded-md border border-line bg-bg px-2 py-1.5 text-sm" aria-label={`${f.name} note`} />
                <SubmitButton variant="ghost">Save</SubmitButton>
              </form>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
