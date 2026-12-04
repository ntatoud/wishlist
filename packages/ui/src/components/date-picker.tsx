"use client";

import {
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiCalendarLine,
  RiCloseLine,
} from "@remixicon/react";
import {
  CalendarDay,
  CalendarGrid,
  CalendarHeading,
  CalendarMonthSelect,
  CalendarNext,
  CalendarPrevious,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
  CalendarYearSelect,
  DatePicker as DatePickerPrimitive,
  DatePickerClear,
  DatePickerContent,
  DatePickerInput,
  DatePickerTrigger,
} from "@ui-sdk/react/date-picker";
import { useEffect, useEffectEvent, useState } from "react";
import type { ComponentProps, ReactElement } from "react";

import { m } from "@zenvie/i18n/messages";
import { getLocale } from "@zenvie/i18n/runtime";
import { Button } from "@zenvie/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  inputGroupInputClassName,
} from "@zenvie/ui/input-group";

type PrimitiveProps = ComponentProps<typeof DatePickerPrimitive>;

type InputProps = ComponentProps<typeof DatePickerInput>;

// Hoisted: the same calendar in every picker, in the Language of the page.
const weekday = (index: number): ReactElement => (
  <CalendarWeekday
    index={index}
    className="text-muted-foreground size-9 text-[0.8rem] font-normal pointer-coarse:size-10"
  />
);

// Native selects: a phone opens its own wheel for them.
const calendarSelectClassName =
  "hover:bg-accent focus-visible:ring-ring/50 bg-popover h-8 cursor-pointer rounded-2xl px-2 text-sm font-medium capitalize outline-none focus-visible:ring-3 pointer-coarse:text-base";

// ui-sdk marks a picked day `data-selected=""`, which the theme's `data-selected:` (`="true"`) misses: style it by `aria-selected`.
const day = ({ date }: { date: string }): ReactElement => (
  <CalendarDay
    value={date}
    className="hover:bg-accent hover:text-accent-foreground focus-visible:ring-ring/50 aria-selected:bg-primary aria-selected:text-primary-foreground data-today:not-aria-selected:bg-muted data-outside:text-muted-foreground size-9 rounded-full text-center text-sm tabular-nums outline-none focus-visible:ring-3 data-disabled:pointer-events-none data-disabled:opacity-50 data-today:font-semibold data-unavailable:line-through pointer-coarse:size-10"
  />
);

// ui-sdk keeps text that is not a date as a draft and calls no `onValueChange`: its state alone says so, from the
// commit (Enter or blur) that reads the text until the next one.
function ReportInvalid({
  invalid,
  commits,
  onInvalidChange,
}: Readonly<{
  invalid: boolean;
  commits: number;
  onInvalidChange: ((invalid: boolean) => void) | undefined;
}>): null {
  const report = useEffectEvent((next: boolean) => {
    onInvalidChange?.(next);
  });

  useEffect(() => {
    report(invalid);
  }, [invalid, commits]);

  return null;
}

/**
 * A date typed in the input, or picked in a calendar it opens, kept as `YYYY-MM-DD`, or `null` for none.
 * Dates, month and weekday names follow the current Language.
 */
function DatePicker({
  size = "md",
  onValueChange,
  onInvalidChange,
  id,
  onBlur,
  "aria-label": ariaLabel,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
  ...props
}: Pick<PrimitiveProps, "onOpenChange" | "name"> &
  Pick<
    InputProps,
    "id" | "onBlur" | "aria-label" | "aria-invalid" | "aria-describedby"
  > & {
    size?: NonNullable<ComponentProps<typeof InputGroup>["size"]>;
    value?: string | null;
    onValueChange?: (value: string | null) => void;
    /** Whether the input holds text that is not a date, which leaves the value as it was: after each commit, and `false` on an edit. */
    onInvalidChange?: (invalid: boolean) => void;
  }): ReactElement {
  const [commits, setCommits] = useState(0);

  return (
    <DatePickerPrimitive
      locale={getLocale()}
      // Single mode: a range, the other shape of the value, never comes.
      onValueChange={(next) => {
        onValueChange?.(Array.isArray(next) ? null : next);
      }}
      {...props}
    >
      {({ invalid }) => (
        <>
          <ReportInvalid
            invalid={invalid}
            commits={commits}
            onInvalidChange={onInvalidChange}
          />
          <InputGroup size={size}>
            <DatePickerInput
              className={inputGroupInputClassName}
              id={id}
              placeholder={m.ui_date_placeholder()}
              onBlur={(event) => {
                setCommits((count) => count + 1);
                onBlur?.(event);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  setCommits((count) => count + 1);
                }
              }}
              // An edit drops the verdict on the text before it: the next commit gives a new one.
              onChange={() => {
                onInvalidChange?.(false);
              }}
              aria-label={ariaLabel}
              aria-invalid={ariaInvalid}
              aria-describedby={ariaDescribedBy}
            />
            <InputGroupAddon align="inline-end">
              <DatePickerClear
                render={<InputGroupButton variant="ghost" size="icon-xs" />}
                className="data-empty:hidden"
                aria-label={m.ui_clear_date()}
              >
                <RiCloseLine aria-hidden="true" />
              </DatePickerClear>
              <DatePickerTrigger
                render={<InputGroupButton variant="ghost" size="icon-xs" />}
                aria-label={m.ui_choose_date()}
              >
                <RiCalendarLine
                  aria-hidden="true"
                  className="text-muted-foreground"
                />
              </DatePickerTrigger>
            </InputGroupAddon>
          </InputGroup>
          <DatePickerContent
            aria-label={m.ui_calendar()}
            collisionPadding={16}
            sideOffset={6}
            className="bg-popover text-popover-foreground ring-foreground/5 dark:ring-foreground/10 z-50 flex origin-(--transform-origin) flex-col gap-2 rounded-3xl p-3 shadow-lg ring-1 outline-hidden transition-[opacity,scale] duration-150 ease-out data-ending-style:opacity-0 data-ending-style:duration-100 data-starting-style:opacity-0 motion-safe:data-ending-style:scale-95 motion-safe:data-starting-style:scale-95"
          >
            <div className="flex items-center justify-between gap-2">
              <CalendarPrevious
                render={<Button variant="ghost" size="icon-sm" />}
                aria-label={m.ui_previous_month()}
              >
                <RiArrowLeftSLine aria-hidden="true" />
              </CalendarPrevious>
              {/* Hidden, but kept: screen readers hear the month change through it. */}
              <CalendarHeading className="sr-only" />
              <div className="flex items-center gap-1">
                <CalendarMonthSelect
                  aria-label={m.ui_month()}
                  className={calendarSelectClassName}
                />
                <CalendarYearSelect
                  aria-label={m.ui_year()}
                  className={calendarSelectClassName}
                />
              </div>
              <CalendarNext
                render={<Button variant="ghost" size="icon-sm" />}
                aria-label={m.ui_next_month()}
              >
                <RiArrowRightSLine aria-hidden="true" />
              </CalendarNext>
            </div>
            <CalendarGrid className="border-collapse">
              <CalendarWeekdays>{weekday}</CalendarWeekdays>
              <CalendarWeeks>{day}</CalendarWeeks>
            </CalendarGrid>
          </DatePickerContent>
        </>
      )}
    </DatePickerPrimitive>
  );
}

export { DatePicker };
