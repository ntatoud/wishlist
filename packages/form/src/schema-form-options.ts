import { formOptions, revalidateLogic } from "@tanstack/react-form";
import type { AnyFieldApi, StandardSchemaV1 } from "@tanstack/react-form";
import { Schema } from "effect";

interface SchemaFormOptions<Values, Decoded> {
  readonly defaultValues: Values;
  readonly listeners: {
    readonly onChange: (props: { fieldApi: AnyFieldApi }) => void;
  };
  readonly validationLogic: ReturnType<typeof revalidateLogic>;
  readonly validators: {
    readonly onDynamic: StandardSchemaV1<Values, Decoded>;
  };
}

// The refusal of a field by the server (`form.Root` sets it) holds until the user edits that field.
function clearRefusal({ fieldApi }: { fieldApi: AnyFieldApi }): void {
  if (fieldApi.state.meta.errorMap.onServer !== undefined) {
    fieldApi.setErrorMap({ onServer: undefined });
  }
}

export function schemaFormOptions<Values, Decoded>(
  schema: Schema.Codec<Decoded, Values>,
  defaultValues: Values
): SchemaFormOptions<Values, Decoded> {
  const validator: StandardSchemaV1<Values, Decoded> =
    Schema.toStandardSchemaV1(schema);

  return formOptions({
    defaultValues,
    listeners: { onChange: clearRefusal },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: validator },
  });
}

export type { SchemaFormOptions };
