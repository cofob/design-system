import {
  AppShell,
  BlueLine,
  CodeBlock,
  Container,
  Figure,
  Heading,
  Inline,
  Lightbox,
  Link,
  PostCard,
  Prose,
  Section,
  Stack,
  Tag,
  Text,
} from "@cofob/design-system-react";

const diagram =
  "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='1280' height='480' viewBox='0 0 128 48'><path fill='%23e0f2fe' d='M0 0h128v48H0'/><path fill='none' stroke='%230369a1' d='M28 12l36 12 36-12M28 36l36-12'/><path fill='%230369a1' d='M16 6h16v12H16zM16 30h16v12H16zM56 14h16v20H56zM96 6h16v12H96z'/></svg>";

const morePosts = [
  {
    href: "/blog/backups/",
    title: "Backups with restic",
    excerpt: "One repository, a daily timer, and a monthly restore test.",
    published: "2 May 2026",
    publishedAt: "2026-05-02",
    tags: ["linux"],
  },
];

export function ArticlePage() {
  return (
    <AppShell>
      <main>
        <Container size="narrow">
          <Section>
            <Stack gap="xl">
              <Stack gap="lg">
                <Stack>
                  <Link href="/blog/" underline="hover">
                    All posts
                  </Link>
                  <Heading level={1} size="2xl">
                    How to set up <BlueLine>WireGuard</BlueLine>
                  </Heading>
                  <Inline gap="sm">
                    <Text as="span" size="sm" tone="muted">
                      <time dateTime="2026-07-19">19 July 2026</time>
                    </Text>
                    <Tag>linux</Tag>
                    <Tag>network</Tag>
                  </Inline>
                </Stack>
                {/* Prose styles plain elements. Do not use Heading or Text in it. */}
                <Prose>
                  <p>
                    <a href="https://www.wireguard.com/">WireGuard</a> connects my phone and my laptop to the
                    server at home.
                  </p>
                  <Lightbox>
                    <Figure caption="All traffic goes through one server.">
                      <a href={diagram}>
                        <img
                          src={diagram}
                          alt="A phone and a laptop connect to a server, and the server connects to the home network"
                          width={1280}
                          height={480}
                        />
                      </a>
                    </Figure>
                  </Lightbox>
                  <h2>Install the server</h2>
                  <p>
                    The package is <code>wireguard</code> on Debian. Create the key of the server after the
                    installation.
                  </p>
                  <CodeBlock
                    language="bash"
                    code={"apt install wireguard\nwg genkey > /etc/wireguard/private.key"}
                  />
                  <h2>Add a client</h2>
                  <ul>
                    <li>Create a key pair for each device.</li>
                    <li>Give each device its own address.</li>
                  </ul>
                </Prose>
              </Stack>
              <Stack>
                <Heading level={2} size="lg">
                  More posts
                </Heading>
                {morePosts.map((post) => (
                  <PostCard key={post.href} post={post} headingLevel={3} />
                ))}
              </Stack>
            </Stack>
          </Section>
        </Container>
      </main>
    </AppShell>
  );
}
