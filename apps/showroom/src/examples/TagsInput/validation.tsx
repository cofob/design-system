import { TagsInput } from "@cofob/design-system-react";

const checkEmail = (value: string) => (value.includes("@") ? undefined : `${value} is not an email address.`);

export function TagsInputValidationExample() {
  return <TagsInput label="Invite people" validate={checkEmail} inputMode="email" />;
}
