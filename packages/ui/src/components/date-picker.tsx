"use client";

import {
  CalendarDay,
  CalendarGrid,
  CalendarHeading,
  CalendarNext,
  CalendarPrevious,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
  DatePicker as DatePickerPrimitive,
  DatePickerClear,
  DatePickerContent,
  DatePickerInput,
  DatePickerTrigger,
} from "@ui-sdk/react/date-picker";
import {
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  XIcon,
} from "lucide-react";
import type { ComponentProps, ReactElement } from "react";

import { m } from "@wishlist/i18n/messages";
import { getLocale } from "@wishlist/i18n/runtime";
import { Button } from "@wishlist/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  inputGroupInputClassName,
} from "@wishlist/ui/input-group";

type PrimitiveProps = ComponentProps<typeof DatePickerPrimitive>;

type InputProps = ComponentProps<typeof DatePickerInput>;

// Hoisted: the same calendar in every picker, in the Language of the page.
const weekday = (index: number): ReactElement => (
  <CalendarWeekday
    index={index}
    className="text-muted-foreground size-9 text-[0.8rem] font-normal pointer-coarse:size-10"
  />
);

// ui-sdk marks a picked day `data-selected=""`, which the theme's `data-selected:` (`="true"`) misses: style it by `aria-selected`.
const day = ({ date }: { date: string }): ReactElement => (
  <CalendarDay
    value={date}
    className="hover:bg-accent hover:text-accent-foreground focus-visible:ring-ring/50 aria-selected:bg-primary aria-selected:text-primary-foreground data-today:not-aria-selected:bg-muted data-outside:text-muted-foreground size-9 rounded-full text-center text-sm tabular-nums outline-none focus-visible:ring-3 data-disabled:pointer-events-none data-disabled:opacity-50 data-today:font-semibold data-unavailable:line-through pointer-coarse:size-10"
  />
);

/**
 * A date typed in the input, or picked in a calendar it opens, kept as `YYYY-MM-DD`, or `null` for none.
 * Dates, month and weekday names follow the current Language.
 */
function DatePicker({
  className,
  size = "md",
  onValueChange,
  id,
  placeholder,
  onBlur,
  "aria-label": ariaLabel,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
  ...props
}: Pick<
  PrimitiveProps,
  "onOpenChange" | "disabled" | "required" | "name" | "min" | "max"
> &
  Pick<
    InputProps,
    | "id"
    | "placeholder"
    | "onBlur"
    | "aria-label"
    | "aria-invalid"
    | "aria-describedby"
  > & {
    className?: string | undefined;
    size?: NonNullable<ComponentProps<typeof InputGroup>["size"]>;
    value?: string | null;
    defaultValue?: string | null;
    onValueChange?: (value: string | null) => void;
  }): ReactElement {
  return (
    <DatePickerPrimitive
      locale={getLocale()}
      // Single mode: a range, the other shape of the value, never comes.
      onValueChange={(next) => {
        onValueChange?.(Array.isArray(next) ? null : next);
      }}
      {...props}
    >
      <InputGroup size={size} className={className}>
        <DatePickerInput
          className={inputGroupInputClassName}
          id={id}
          placeholder={placeholder ?? m.ui_date_placeholder()}
          onBlur={onBlur}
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
            <XIcon aria-hidden="true" />
          </DatePickerClear>
          <DatePickerTrigger
            render={<InputGroupButton variant="ghost" size="icon-xs" />}
            aria-label={m.ui_choose_date()}
          >
            <CalendarIcon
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
            <ChevronLeftIcon aria-hidden="true" />
          </CalendarPrevious>
          <CalendarHeading className="text-sm font-medium first-letter:uppercase" />
          <CalendarNext
            render={<Button variant="ghost" size="icon-sm" />}
            aria-label={m.ui_next_month()}
          >
            <ChevronRightIcon aria-hidden="true" />
          </CalendarNext>
        </div>
        <CalendarGrid className="border-collapse">
          <CalendarWeekdays>{weekday}</CalendarWeekdays>
          <CalendarWeeks>{day}</CalendarWeeks>
        </CalendarGrid>
      </DatePickerContent>
    </DatePickerPrimitive>
  );
}

export { DatePicker };
