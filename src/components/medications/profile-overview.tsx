import { ProfileAvatar } from "@/components/profiles/profile-avatar";
import { getMessages } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/locales";
import { computeStock, groupByUrgency, overallUrgency } from "@/lib/medications/stock";
import type { Medication } from "@/lib/medications/types";
import type { Profile } from "@/lib/profiles/types";
import { initialOf } from "@/lib/profiles/validation";
import { AddMedicationDialog } from "./add-medication-dialog";
import type { OverviewItem } from "./medication-card";
import { MedicationGroups, NoMedications, RunOutTiles } from "./medication-overview";
import { OrderListDialog } from "./order-list-dialog";
import { StockIllustration } from "./stock-illustration";

/**
 * One profile's screen (mock 176:226): header, run-out tiles and the medication stock.
 * No hooks and no data access, so the signed-in page and the demo both render it; each passes
 * the page's `locale`.
 */
export function ProfileOverview({
  profile,
  medications,
  today,
  locale,
}: {
  profile: Profile;
  medications: Medication[];
  today: string;
  locale: Locale;
}) {
  const items: OverviewItem[] = medications.map((medication) => ({
    id: medication.id,
    name: medication.name,
    dailyDose: medication.dailyDose,
    packageSize: medication.packageSize,
    pillsCounted: medication.pillsCounted,
    countedOn: medication.countedOn,
    pausedOn: medication.pausedOn,
    schedule: medication.schedule,
    stock: computeStock(medication, today),
  }));
  // Each group comes back sorted by compareByRunOut, ran-out items first in red.
  const groups = groupByUrgency(items);
  const runningOut = groups.red.length;
  const t = getMessages(locale);

  const addButton = <AddMedicationDialog profileId={profile.id} profileName={profile.name} today={today} />;

  return (
    <div className="flex flex-col gap-12">
      <StockIllustration urgency={overallUrgency(items)} />
      {/* Long names wrap within the header illustration's faded left edge, before the solid part. */}
      <div className="flex flex-col gap-3 lg:max-w-[60%]">
        <div className="flex items-start gap-3 sm:gap-4">
          <ProfileAvatar
            initial={initialOf(profile.name)}
            avatarColor={profile.avatarColor}
            avatar={profile.avatar}
            size="header"
          />
          {/* min-w-0 lets a long name wrap instead of pushing past the screen edge. */}
          <h1 className="min-w-0 font-heading text-4xl font-normal break-words text-foreground sm:text-[54px]">
            <span className="block text-lg sm:text-xl">{t.profiles.label}</span>{" "}
            <span title={profile.name} className="line-clamp-2 text-primary">
              {profile.name}
            </span>
          </h1>
        </div>
        <div className="flex flex-col gap-3 text-sm leading-[18px] text-brand-subtle">
          <p>
            {t.medications.overview.totalMedications}{" "}
            <span className="font-extrabold">{items.length}</span>
          </p>
          {runningOut > 0 ? (
            <p className="font-extrabold text-urgency-red">
              {t.medications.overview.runningOut(runningOut)}
            </p>
          ) : null}
        </div>
      </div>

      {items.length > 0 ? <RunOutTiles groups={groups} locale={locale} /> : null}

      <section aria-labelledby="medication-stock-heading" className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="medication-stock-heading"
            className="font-heading text-2xl font-normal text-foreground sm:text-[32px]"
          >
            {t.medications.overview.stockHeading}{" "}
            <span className="text-xl font-light text-brand-subtle">({items.length})</span>
          </h2>
          {items.length > 0 ? (
            <div className="flex flex-wrap gap-3">
              <OrderListDialog profileId={profile.id} profileName={profile.name} groups={groups} />
              {addButton}
            </div>
          ) : null}
        </div>
        {items.length > 0 ? (
          <MedicationGroups groups={groups} today={today} locale={locale} />
        ) : (
          <NoMedications action={addButton} locale={locale} />
        )}
      </section>
    </div>
  );
}
