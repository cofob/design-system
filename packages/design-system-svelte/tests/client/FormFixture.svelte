<script lang="ts">
  import {
    Checkbox,
    CheckboxGroup,
    Combobox,
    DateField,
    Fieldset,
    FileUpload,
    Form,
    NumberField,
    PasswordInput,
    RadioGroup,
    SearchField,
    SegmentedControl,
    Select,
    Slider,
    Switch,
    TagsInput,
    TimeField,
    Textarea,
    TextField,
    type FormErrors,
  } from "../../src/lib/index.js";

  interface Props {
    errors?: FormErrors;
    pending?: boolean;
    onsubmit?: (event: SubmitEvent) => void;
  }
  let { errors, pending, onsubmit }: Props = $props();
  const options = [
    { value: "a", label: "A" },
    { value: "b", label: "B" },
  ];
</script>

<Form {errors} {pending} {onsubmit} summary="Problems">
  <TextField label="Text" name="text" />
  <Textarea label="Area" name="area" />
  <Select label="Select" name="select" {options} />
  <NumberField label="Number" name="number" />
  <CheckboxGroup label="Checks" name="checks" {options}>
    <Checkbox label="C" name="checks" value="c" />
  </CheckboxGroup>
  <RadioGroup label="Radios" name="radios" {options} />
  <SegmentedControl label="Segments" name="segments" {options} />
  <Checkbox label="Check" name="check" />
  <Switch label="Switch" name="switch" />
  <Slider label="Slider" name="slider" />
  <Combobox label="Combo" name="combo" {options} />
  <FileUpload label="Files" name="files" />
  <DateField label="Date" name="date" />
  <TimeField label="Time" name="time" />
  <PasswordInput label="Password" name="password" />
  <SearchField label="Search" name="search" />
  <TagsInput label="Tags" name="tags" />
  <Combobox label="Combos" name="combos" multiple {options} />
  <Fieldset label="Set" name="set"><TextField label="Inner" name="inner" /></Fieldset>
</Form>
