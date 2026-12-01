import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { Option } from "effect";

import {
  FEATURE_FLAGS,
  featureFlagKind,
} from "@wishlist/contracts/feature-flags/feature-flag";
import type {
  FeatureFlag,
  FeatureFlagKind,
  FeatureFlagStates,
} from "@wishlist/contracts/feature-flags/feature-flag";
import { m } from "@wishlist/i18n/messages";
import { matchQuery } from "@wishlist/ui-state";
import { Button } from "@wishlist/ui/button";
import {
  SettingsCard,
  SettingsRowControl,
  SettingsRowText,
} from "@wishlist/ui/settings-card";
import { Skeleton } from "@wishlist/ui/skeleton";
import { Switch } from "@wishlist/ui/switch";
import { toast } from "@wishlist/ui/toast";

import { api } from "#/lib/api.ts";
import { featureFlagsQueryOptions } from "#/modules/feature-flags/feature-flags.ts";

/** What an Admin reads of each flag; a new flag fails to compile without. */
const FLAG_TEXTS = {
  "christmas-theme": {
    description: m.admin_feature_flags_christmas_theme_description,
    label: m.admin_feature_flags_christmas_theme_label,
  },
} as const satisfies Record<
  typeof FeatureFlag.Type,
  { readonly description: () => string; readonly label: () => string }
>;

/** The sections of the page, one per kind of flag, in this order. */
const SECTIONS = [
  {
    description: m.admin_feature_flags_release_description,
    kind: "release",
    title: m.admin_feature_flags_release_title,
  },
  {
    description: m.admin_feature_flags_operational_description,
    kind: "operational",
    title: m.admin_feature_flags_operational_title,
  },
] as const satisfies readonly {
  readonly description: () => string;
  readonly kind: typeof FeatureFlagKind.Type;
  readonly title: () => string;
}[];

const Flags = ({
  states,
}: {
  readonly states: typeof FeatureFlagStates.Type;
}) => {
  const router = useRouter();

  const set = useMutation(
    api.featureFlags.set.mutationOptions({
      onError: () => {
        toast.error(m.admin_feature_flags_update_failed());
      },
      onSuccess: async (data, _variables, _onMutateResult, { client }) => {
        client.setQueryData(
          api.featureFlags.list.queryOptions().queryKey,
          data
        );
        client.setQueryData(featureFlagsQueryOptions.queryKey, data);
        // The router context holds the flags the app reads: a tab shows or
        // hides at once for the Admin, as it will at others' next navigation.
        await router.invalidate();
      },
    })
  );

  // A kind without any flag yet shows no section.
  const sections = SECTIONS.flatMap((section) => {
    const flags = FEATURE_FLAGS.filter(
      (flag) => featureFlagKind(flag) === section.kind
    );

    return flags.length > 0 ? [{ ...section, flags }] : [];
  });

  return (
    <div className="flex flex-col gap-8">
      {sections.map((section) => (
        <section
          aria-labelledby={`feature-flags-${section.kind}`}
          className="flex flex-col gap-3"
          key={section.kind}
        >
          <div className="flex flex-col gap-1">
            <h2
              className="text-lg font-semibold"
              id={`feature-flags-${section.kind}`}
            >
              {section.title()}
            </h2>
            <p className="text-muted-foreground text-sm">
              {section.description()}
            </p>
          </div>
          <SettingsCard>
            {section.flags.map((flag) => {
              const texts = FLAG_TEXTS[flag];
              const descriptionId = `feature-flag-${flag}-description`;

              return (
                <div data-slot="field" key={flag}>
                  <SettingsRowText>
                    <p className="font-medium">{texts.label()}</p>
                    <p
                      className="text-muted-foreground text-sm"
                      id={descriptionId}
                    >
                      {texts.description()}
                    </p>
                    <code className="text-muted-foreground text-xs">
                      {flag}
                    </code>
                  </SettingsRowText>
                  <SettingsRowControl className="items-start @xl:items-end">
                    <Switch
                      aria-describedby={descriptionId}
                      aria-label={texts.label()}
                      checked={states[flag]}
                      disabled={set.isPending}
                      onCheckedChange={(enabled) => {
                        set.mutate({
                          params: { name: flag },
                          payload: { enabled },
                        });
                      }}
                    />
                  </SettingsRowControl>
                </div>
              );
            })}
          </SettingsCard>
        </section>
      ))}
    </div>
  );
};

export const FeatureFlagsList = () => {
  const flags = useQuery(api.featureFlags.list.queryOptions());

  const retry = async () => {
    await flags.refetch();
  };

  return matchQuery(flags, {
    Error: () => (
      <p
        className="text-destructive flex items-center gap-2 text-sm"
        role="alert"
      >
        <span>{m.admin_feature_flags_load_failed()}</span>
        <Button
          disabled={flags.isFetching}
          onClick={retry}
          size="sm"
          variant="link"
        >
          {m.common_try_again()}
        </Button>
      </p>
    ),
    // The skeletons are hidden from a screen reader, which hears the status instead.
    Pending: () => (
      <>
        <output className="sr-only">{m.admin_feature_flags_loading()}</output>
        {/* A row per flag, the height of the rows to come. */}
        <SettingsCard aria-hidden="true">
          {FEATURE_FLAGS.map((flag) => (
            <div className="flex h-20 items-center px-5" key={flag}>
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </SettingsCard>
      </>
    ),
    Success: ({ data, refreshError }) => (
      <div className="flex flex-col gap-4">
        {Option.isSome(refreshError) && (
          <p className="text-destructive text-sm" role="alert">
            {m.admin_feature_flags_refresh_failed()}
          </p>
        )}
        <Flags states={data} />
      </div>
    ),
  });
};
