import { FiUsers } from "react-icons/fi";
import PageHeader from "@/components/ui/PageHeader";
import EmptyState from "@/components/ui/EmptyState";
import RoleCheckBox from "@/components/RoleCheckBox/roleCheckBox";

export default function UserTable({ datas = [], username }) {
  return (
    <div className="space-y-6">
      <PageHeader
        icon={FiUsers}
        title="User List"
        subtitle="Review accounts and manage manager access."
      />

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table-modern">
            <thead>
              <tr>
                <th>ID</th>
                <th>Username</th>
                <th>Email</th>
                <th>Role</th>
              </tr>
            </thead>
            <tbody>
              {datas.map((user) => {
                const isCurrent = username === user.username;
                return (
                  <tr key={user.id} className={isCurrent ? "bg-[var(--color-accent)]/10" : ""}>
                    <td className="number-mono text-muted">{user.id}</td>
                    <td className="font-semibold">
                      {user.username}
                      {isCurrent && (
                        <span className="ml-2 text-[11px] font-semibold uppercase tracking-wide text-accent">
                          You
                        </span>
                      )}
                    </td>
                    <td className="text-secondary">{user.email}</td>
                    <td>
                      <RoleCheckBox id={user.id} role={user.role} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {datas.length === 0 && (
          <EmptyState
            icon={FiUsers}
            title="No users found"
            description="Accounts will appear here once they are created."
          />
        )}
      </div>
    </div>
  );
}
