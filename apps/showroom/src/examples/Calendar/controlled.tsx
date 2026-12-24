import { Button, Calendar, Stack, Text } from "@cofob/design-system-react";
import { useState } from "react";

const today = "2026-07-14";

export function CalendarControlledExample() {
  const [value, setValue] = useState(today);
  const [month, setMonth] = useState("2026-07");
  return (
    <Stack>
      <Calendar value={value} onValueChange={setValue} month={month} onMonthChange={setMonth} />
      <Text>
        Day {value}, month {month}
      </Text>
      <Button
        onClick={() => {
          setValue(today);
          setMonth("2026-07");
        }}
      >
        Show 14 July
      </Button>
    </Stack>
  );
}
