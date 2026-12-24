<script lang="ts">
  import { InlineEmoji, Link, Text } from "@cofob/design-system-svelte";

  const heart = {
    src: "https://sticks.cfb.wtf/telegram-emoji/2764.first-frame.a9731b1d2017.webp",
    alt: "heart",
    width: 100,
    height: 100,
  };
</script>

<Text>
  <Link href="#support">Support the project <InlineEmoji image={heart} alt="" repaint /></Link>
</Text>
