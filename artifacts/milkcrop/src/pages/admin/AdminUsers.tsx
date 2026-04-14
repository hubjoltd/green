import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, ShieldCheck, X, Eye, EyeOff, User, AlertCircle, History, Clock } from "lucide-react";
import { getAdminUsername } from "./AdminLogin";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

type AdminUser = { id: number; username: string; role: string; active: boolean; createdAt: string };
type Role = { id: number; name: string; label: string; color: string; permissions: Record<string, boolean>; isSystem: boolean };
type AuditEntry = { id: number; action: string; targetUsername: string; performedBy: string; details: string | null; createdAt: string };

const ACTION_CONFIG: Record<string, { label: string; color: string }> = {
  create:     { label: "Created",     color: "bg-green-100 text-green-700" },
  update:     { label: "Updated",     color: "bg-blue-100 text-blue-700" },
  deactivate: { label: "Deactivated", color: "bg-orange-100 text-orange-700" },
  delete:     { label: "Deleted",     color: "bg-red-100 text-red-700" },
};

function getAdminUser() {
  return localStorage.getItem("milkcrop_admin_user") || "system";
}

async function apiRequest(url: string, method: string, body?: object) {
  const res = await fetch(`${BASE}${url}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      "x-admin-user": getAdminUser(),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export default function AdminUsers() {
  const queryClient = useQueryClient();
  const currentUser = getAdminUsername();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [form, setForm] = useState({ username: "", password: "", role: "" });
  const [showPwd, setShowPwd] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [formError, setFormError] = useState("");

  const { data: users = [], isLoading: usersLoading } = useQuery<AdminUser[]>({
    queryKey: ["admin-users"],
    queryFn: () => apiRequest("/api/admin/users", "GET"),
  });

  const { data: roles = [], isLoading: rolesLoading } = useQuery<Role[]>({
    queryKey: ["admin-roles"],
    queryFn: () => apiRequest("/api/admin/roles", "GET"),
  });

  const { data: auditLogs = [] } = useQuery<AuditEntry[]>({
    queryKey: ["admin-users-audit"],
    queryFn: () => apiRequest("/api/admin/users/audit", "GET"),
    refetchInterval: 15000,
  });

  const getRoleInfo = (roleName: string): Role =>
    roles.find((r) => r.name === roleName) || {
      id: 0, name: roleName, label: roleName, color: "bg-gray-100 text-gray-800", permissions: {}, isSystem: false,
    };

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    queryClient.invalidateQueries({ queryKey: ["admin-users-audit"] });
  };

  const createMutation = useMutation({
    mutationFn: (data: { username: string; password: string; role: string }) =>
      apiRequest("/api/admin/users", "POST", data),
    onSuccess: () => { invalidateAll(); closeForm(); },
    onError: (e: Error) => setFormError(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...data }: { id: number; role?: string; active?: boolean; password?: string }) =>
      apiRequest(`/api/admin/users/${id}`, "PUT", data),
    onSuccess: () => { invalidateAll(); closeForm(); },
    onError: (e: Error) => setFormError(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/admin/users/${id}`, "DELETE"),
    onSuccess: () => { invalidateAll(); setDeleteId(null); },
  });

  const defaultRole = roles[0]?.name || "staff";

  const openCreate = () => {
    setEditing(null);
    setForm({ username: "", password: "", role: defaultRole });
    setFormError("");
    setShowForm(true);
  };

  const openEdit = (user: AdminUser) => {
    setEditing(user);
    setForm({ username: user.username, password: "", role: user.role });
    setFormError("");
    setShowForm(true);
  };

  const closeForm = () => { setShowForm(false); setEditing(null); setFormError(""); };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (editing) {
      const updates: any = { id: editing.id, role: form.role };
      if (form.password) updates.password = form.password;
      updateMutation.mutate(updates);
    } else {
      if (!form.password) return setFormError("Password is required");
      createMutation.mutate({ username: form.username, password: form.password, role: form.role });
    }
  };

  const isLoading = usersLoading || rolesLoading;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white">Admin Users</h1>
          <p className="text-green-300 text-sm mt-1">Manage team access and roles</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2.5 bg-yellow-400 hover:bg-yellow-300 text-gray-900 rounded-xl text-sm font-bold transition-colors"
        >
          <Plus className="w-4 h-4" /> Add User
        </button>
      </div>

      {/* Role legend */}
      {roles.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {roles.map((role) => (
            <div key={role.id} className="bg-green-900 rounded-xl p-4 border border-green-700">
              <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold mb-2 ${role.color}`}>
                <ShieldCheck className="w-3 h-3" /> {role.label}
              </div>
              <p className="text-green-400 text-xs">
                {Object.values(role.permissions).filter(Boolean).length} permissions
                {role.isSystem && <span className="ml-1 text-green-600">· system</span>}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Users list */}
      <div className="bg-green-900 rounded-2xl border border-green-700 overflow-hidden">
        <div className="px-5 py-4 border-b border-green-700">
          <div className="text-white font-bold text-sm">Team Members ({users.length})</div>
        </div>

        {isLoading ? (
          <div className="py-16 flex justify-center">
            <div className="w-8 h-8 border-4 border-yellow-400/30 border-t-yellow-400 rounded-full animate-spin" />
          </div>
        ) : users.length === 0 ? (
          <div className="py-16 text-center text-green-400">No admin users found.</div>
        ) : (
          <div className="divide-y divide-green-800/60">
            {users.map((user) => {
              const roleInfo = getRoleInfo(user.role);
              const isSelf = user.username === currentUser;
              return (
                <div key={user.id} className="flex items-center gap-4 px-5 py-4 hover:bg-green-800/20 transition-colors">
                  <div className="w-10 h-10 rounded-full bg-yellow-400/10 flex items-center justify-center flex-shrink-0">
                    <span className="text-yellow-300 font-bold text-sm uppercase">{user.username.charAt(0)}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-white font-semibold text-sm">{user.username}</span>
                      {isSelf && <span className="text-yellow-400 text-xs bg-yellow-400/10 px-2 py-0.5 rounded-full font-semibold">You</span>}
                      {!user.active && <span className="text-red-400 text-xs bg-red-400/10 px-2 py-0.5 rounded-full font-semibold">Inactive</span>}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${roleInfo.color}`}>{roleInfo.label}</span>
                      <span className="text-green-500 text-xs">
                        Added {new Date(user.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => openEdit(user)}
                      className="p-2 rounded-lg bg-green-800 text-green-300 hover:bg-green-700 hover:text-white transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    {!isSelf && (
                      <button
                        onClick={() => setDeleteId(user.id)}
                        className="p-2 rounded-lg bg-red-900/30 text-red-400 hover:bg-red-900/60 hover:text-red-300 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Activity Log */}
      <div className="bg-green-900 rounded-2xl border border-green-700 overflow-hidden">
        <div className="px-5 py-4 border-b border-green-700 flex items-center gap-2">
          <History className="w-4 h-4 text-green-400" />
          <span className="text-white font-bold text-sm">Activity Log</span>
          <span className="text-green-500 text-xs">({auditLogs.length})</span>
        </div>

        {auditLogs.length === 0 ? (
          <div className="py-10 text-center text-green-500 text-sm">No activity recorded yet.</div>
        ) : (
          <div className="divide-y divide-green-800/60 max-h-72 overflow-y-auto">
            {auditLogs.map((log) => {
              const cfg = ACTION_CONFIG[log.action] ?? { label: log.action, color: "bg-gray-100 text-gray-700" };
              return (
                <div key={log.id} className="flex items-center gap-3 px-5 py-3">
                  <Clock className="w-3.5 h-3.5 text-green-600 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${cfg.color}`}>{cfg.label}</span>
                      <span className="text-white text-xs font-semibold">{log.targetUsername}</span>
                      {log.details && <span className="text-green-400 text-xs">· {log.details}</span>}
                    </div>
                    <div className="text-green-600 text-xs mt-0.5">by {log.performedBy}</div>
                  </div>
                  <span className="text-green-600 text-xs flex-shrink-0">
                    {new Date(log.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}{" "}
                    {new Date(log.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-green-900 border border-green-700 rounded-2xl w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between px-6 py-5 border-b border-green-700">
              <h2 className="text-white font-bold text-lg">{editing ? "Edit User" : "Add Admin User"}</h2>
              <button onClick={closeForm} className="text-green-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {!editing && (
                <div>
                  <label className="block text-green-300 text-xs font-semibold mb-1.5 uppercase tracking-wide">Username</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-green-500" />
                    <input
                      type="text"
                      value={form.username}
                      onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
                      placeholder="Enter username"
                      required
                      className="w-full bg-green-800 border border-green-700 text-white placeholder-green-500 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-green-300 text-xs font-semibold mb-1.5 uppercase tracking-wide">
                  {editing ? "New Password (leave blank to keep current)" : "Password"}
                </label>
                <div className="relative">
                  <input
                    type={showPwd ? "text" : "password"}
                    value={form.password}
                    onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                    placeholder={editing ? "Leave blank to keep current" : "Enter password"}
                    required={!editing}
                    className="w-full bg-green-800 border border-green-700 text-white placeholder-green-500 rounded-xl py-3 pl-4 pr-10 text-sm focus:outline-none focus:border-yellow-400 transition-colors"
                  />
                  <button type="button" onClick={() => setShowPwd((p) => !p)} className="absolute right-3 top-1/2 -translate-y-1/2 text-green-500">
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Dynamic role picker */}
              <div>
                <label className="block text-green-300 text-xs font-semibold mb-1.5 uppercase tracking-wide">Role</label>
                {roles.length === 0 ? (
                  <p className="text-green-500 text-xs">Loading roles…</p>
                ) : (
                  <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                    {roles.map((role) => (
                      <button
                        key={role.id}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, role: role.name }))}
                        className={`p-3 rounded-xl border text-left transition-all ${
                          form.role === role.name
                            ? "border-yellow-400 bg-yellow-400/10"
                            : "border-green-700 hover:border-green-500"
                        }`}
                      >
                        <div className={`text-xs font-bold px-2 py-0.5 rounded-full inline-block mb-1 ${role.color}`}>{role.label}</div>
                        <div className="text-green-400 text-[10px] leading-tight">
                          {Object.values(role.permissions).filter(Boolean).length} permissions
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {editing && (
                <div>
                  <label className="block text-green-300 text-xs font-semibold mb-1.5 uppercase tracking-wide">Status</label>
                  <div className="flex gap-2">
                    {[true, false].map((active) => (
                      <button
                        key={String(active)}
                        type="button"
                        onClick={() => updateMutation.mutate({ id: editing.id, active })}
                        className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all border ${
                          editing.active === active
                            ? active
                              ? "bg-green-400/20 border-green-400 text-green-300"
                              : "bg-red-400/20 border-red-400 text-red-300"
                            : "border-green-700 text-green-500 hover:border-green-500"
                        }`}
                      >
                        {active ? "Active" : "Inactive"}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {formError && (
                <div className="flex items-center gap-2 bg-red-500/20 border border-red-400/40 text-red-300 text-sm rounded-xl px-4 py-2.5">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" /> {formError}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={closeForm} className="flex-1 py-3 rounded-xl border border-green-700 text-green-300 text-sm font-semibold hover:bg-green-800 transition-colors">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="flex-1 py-3 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-gray-900 text-sm font-black transition-colors disabled:opacity-70"
                >
                  {editing ? "Save Changes" : "Create User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteId !== null && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-green-900 border border-green-700 rounded-2xl w-full max-w-sm p-6 text-center shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6 text-red-400" />
            </div>
            <h3 className="text-white font-bold text-lg mb-2">Delete User?</h3>
            <p className="text-green-300 text-sm mb-6">This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="flex-1 py-3 rounded-xl border border-green-700 text-green-300 text-sm font-semibold hover:bg-green-800 transition-colors">
                Cancel
              </button>
              <button
                onClick={() => deleteMutation.mutate(deleteId!)}
                disabled={deleteMutation.isPending}
                className="flex-1 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold transition-colors disabled:opacity-70"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
