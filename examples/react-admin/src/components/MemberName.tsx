import { useResource } from "../store/store";

export function MemberName({ id }: { id: string }) {
  const member = useResource("members").data?.find((candidate) => candidate.id === id);
  return <>{member?.name ?? id}</>;
}
