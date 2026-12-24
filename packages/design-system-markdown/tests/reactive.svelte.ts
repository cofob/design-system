/** Props that a test can change after mount. */
export function reactiveProps<Props extends object>(initial: Props): Props {
  const props = $state(initial);
  return props;
}
