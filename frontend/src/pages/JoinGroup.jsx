import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../lib/api";
import { groupPath, useData, useSave } from "../lib/data";
import { Actions, Empty, GroupIcon, Result } from "../components/ui";
export default function JoinGroup() {
  const code = encodeURIComponent(useParams().inviteCode);
  const navigate = useNavigate();
  const query = useData("/groups/invitations/" + code + "/preview");
  const save = useSave(
    () => api.post("/groups/join/" + code),
    ({ group }) => navigate(groupPath(group), { replace: true }),
  );
  const group = query.data?.group;
  if (query.error?.status === 404)
    return (
      <Empty title="Invite unavailable">
        <p>This link is no longer valid.</p>
        <Link to="/app/groups" className="btn secondary">
          Back to groups
        </Link>
      </Empty>
    );
  return (
    <Result query={query}>
      {group && (
        <form
          className="invite stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (!save.isPending) save.mutate();
          }}
        >
          <GroupIcon group={group} />
          <p>Group invitation from {group.createdBy?.name}</p>
          <h1>{group.name}</h1>
          <p>{group.description}</p>
          <p>
            {group.memberCount} {group.memberCount === 1 ? "member" : "members"}
          </p>
          <Actions cancel={() => navigate("/app/groups")} save={save} label="Accept invite" />
        </form>
      )}
    </Result>
  );
}
