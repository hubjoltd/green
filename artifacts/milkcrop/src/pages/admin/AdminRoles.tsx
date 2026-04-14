import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, ShieldCheck, X, Lock, AlertCircle, Check } from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const PERMISSION_KEYS = [
  "dashboard",
  "orders_view",
  "orders_update",
  "products_view",
  "products_edit",
  "customers_view",
  "lab_reports",
  "offers",
  "reviews",
  "sales_reports",
  "settings",
  "admin_users",
  "role_management",
] as const;

type PermissionKey = (typeof PERMISSION_KEYS)[number];

const PERMISSION_LABELS: Record<PermissionKey, { label: string; group: string }> = {
  dashboard:       { label: "View Dashboard",      group: "General" },
  orders_view:     { label: "View Orders",          group: "Orders" },
  orders_update:   { label: "Update Order Status",  group: "Orders" },
  products_view:   { label: "View Products",        group: "Products" },
  products_edit:   { label: "Add / Edit Products",  group: "Products" },
  customers_view:  { label: "View Customers",       group: "Customers" },
  lab_reports:     { label: "Manage Lab Reports",   group: "Content" },
  offers:          { label: "Manage Offers",        group: "Content" },
  reviews:         { label: "Manage Reviews",       group: "Content" },
  sales_reports:   { label: "Sales Reports",        group: "Analytics" },
  settings:        { label: "Site Settings",        group: "Admin" },
  admin_users:     { label: "Manage Admin Users",   group: "Admin" },
  role_management: { label: "Manage Roles",         group: "Admin" },
};

const COLOR_OPTIONS = [
  { value: "bg-yellow-100 text-yellow-800", preview: "bg-yellow-400", label: "Gold" },
  { value: "bg-blue-100 text-blue-800",     preview: "bg-blue-500",   label: "Blue" },
  { value: "bg-green-100 text-green-800",   preview: "bg-green-500",  label: "Green" },
  { value: "bg-purple-100 text-purple-800", preview: "bg-purple-500", label: "Purple" },
  { value: "bg-pink-100 text-pink-800",     preview: "bg-pink-500",   label: "Pink" },
  { value: "bg-orange-100 text-orange-800", preview: "bg-orange-500", label: "Orange" },
  { value: "bg-red-100 text-red-800",       preview: "bg-red-500",    label: "Red" },
  { value: "bg-gray-100 text-gray-800",     preview: "bg-gray-400",   label: "Gray" },
];

type Role = {
  id: number;
  name: string;
  label: string;
  color: string;
  permissions: Partial<Record<PermissionKey, boolean>>;
  isSystem: boolean;
  createdAt: string;
};

async function apiRequest(url: string, method: string, body?: object) {
  const res = await fetch(`${BASE}${url}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

const GROUPS = ["General", "Orders", "Products", "Customers", "Content", "Analytics", "Admin"];

function emptyPermissions(): Record<PermissionKey, boolean> {
  return Object.fromEntries(PERMISSION_KEYS.map((k) => [k, false])) as Record<PermissionKey, boolean>;
}

export default function AdminRoles() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Role | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [formError, setFormError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [form, setForm] = useState({
    label: "",
    color: COLOR_OPTIONS[7].value,
    permissions: emptyPermissions(),
  });

  const { data: roles = [], isLoading } = useQuery<Role[]>({
    queryKey: ["admin-roles"],
    queryFn: () => apiRequest("/api/admin/roles", "GET"),
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof form) => apiRequest("/api/admin/roles", "POST", data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin-roles"] }); closeForm(); },
    onError: (e: Error) => setFormError(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...data }: { id: number } & typeof form) =>
      apiRequest(`/api/admin/roles/${id}`, "PUT", data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin-roles"] }); closeForm(); },
    onError: (e: Error) => setFormError(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/admin/roles/${id}`, "DELETE"),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin-roles"] }); setDeleteId(null); setDeleteError(""); },
    onError: (e: Error) => setDeleteError(e.message),
  });

  const openCreate = () => {
    setEditing(null);
    setForm({ label: "", color: COLOR_OPTIONS[7].value, permissions: emptyPermissions() });
    setFormError("");
    setShowForm(true);
  };

  const openEdit = (role: Role) => {
    setEditing(role);
    const perms = emptyPermissions();
    for (const k of PERMISSION_KEYS) {
      if (role.permissions[k] !== undefined) perms[k] = !!role.permissions[k];
    }
    setForm({ label: role.label, color: role.color, permissions: perms });
    setFormError("");
    setShowForm(true);
  };

  const closeForm = () => { setShowForm(false); setEditing(null); setFormError(""); };

  const togglePermission = (key: PermissionKey) =>
    setForm((f) => ({ ...f, permissions: { ...f.permissions, [key]: !f.permissions[key] } }));

  const toggleGroup = (group: string) => {
    const groupKeys = PERMISSION_KEYS.filter((k) => PERMISSION_LABELS[k].group === group);
    const allOn = groupKeys.every((k) => form.permissions[k]);
    setForm((f) => ({
      ...f,
      permissions: { ...f.permissions, ...Object.fromEntries(groupKeys.map((k) => [k, !allOn])) },
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!form.label.trim()) return setFormError("Role name is required");
    if (editing) {
      updateMutation.mutate({ id: editing.id, ...form });
    } else {
      createMutation.mutate(form);
    }
  };

  const countPerms = (role: Role) => PERMISSION_KEYS.filter((k) => role.permissions[k]).length;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white">Roles & Privileges</h1>
          <p className="text-green-300 text-sm mt-1">Create and manage access roles for your team</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2.5 bg-yellow-400 hover:bg-yellow-300 text-gray-900 rounded-xl text-sm font-bold transition-colors"
        >
          <Plus className="w-4 h-4" /> New Role
        </button>
      </div>

      {/* Role cards */}
      {isLoading ? (
        <div className="py-20 flex justify-center">
          <div className="w-8 h-8 border-4 border-yellow-400/30 border-t-yellow-400 rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {roles.map((role) => (
            <div key={role.id} className="bg-green-900 border border-green-700 rounded-2xl p-5 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-yellow-400/10 flex items-center justify-center flex-shrink-0">
                    <ShieldCheck className="w-5 h-5 text-yellow-400" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-white font-bold text-sm">{role.label}</span>
                      {role.isSystem && <Lock className="w-3 h-3 text-green-500" title="System role — cannot be deleted" />}
                    </div>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full mt-1 inline-block ${role.color}`}>
                      {role.name}
                    </span>
                  </div>
                </div>
                <div className="flex gap-1.5 flex-shrink-0">
                  <button
                    onClick={() => openEdit(role)}
                    className="p-1.5 rounded-lg bg-green-800 text-green-300 hover:bg-green-700 hover:text-white transition-colors"
                    title="Edit role"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  {!role.isSystem && (
                    <button
                      onClick={() => { setDeleteId(role.id); setDeleteError(""); }}
                      className="p-1.5 rounded-lg bg-red-900/30 text-red-400 hover:bg-red-900/60 hover:text-red-300 transition-colors"
                      title="Delete role"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Permission group tags */}
              <div className="flex flex-wrap gap-1.5">
                {GROUPS.map((group) => {
                  const keys = PERMISSION_KEYS.filter((k) => PERMISSION_LABELS[k].group === group);
                  const count = keys.filter((k) => role.permissions[k]).length;
                  if (count === 0) return null;
                  return (
                    <span key={group} className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-green-800 text-green-300">
                      {group} {count}/{keys.length}
                    </span>
                  );
                })}
              </div>

              <div className="text-xs text-green-500 border-t border-green-800 pt-3">
                {countPerms(role)} of {PERMISSION_KEYS.length} permissions enabled
                {role.isSystem && <span className="ml-2 text-green-700">· System role</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Permissions matrix */}
      {roles.length > 0 && (
        <div className="bg-green-900 border border-green-700 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-green-700">
            <div className="text-white font-bold text-sm">Permissions Matrix</div>
            <p className="text-green-400 text-xs mt-0.5">Full comparison across all roles</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-green-800">
                  <th className="text-left text-green-400 text-xs font-semibold px-5 py-3 w-48">Permission</th>
                  {roles.map((r) => (
                    <th key={r.id} className="text-center text-xs font-semibold px-3 py-3">
                      <span className={`px-2 py-0.5 rounded-full ${r.color}`}>{r.label}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {GROUPS.map((group) => {
                  const groupKeys = PERMISSION_KEYS.filter((k) => PERMISSION_LABELS[k].group === group);
                  return [
                    <tr key={`g-${group}`} className="bg-green-800/30">
                      <td colSpan={roles.length + 1} className="px-5 py-2 text-green-400 text-xs font-bold uppercase tracking-wider">
                        {group}
                      </td>
                    </tr>,
                    ...groupKeys.map((key) => (
                      <tr key={key} className="border-b border-green-800/40 hover:bg-green-800/20 transition-colors">
                        <td className="px-5 py-3 text-green-200 text-xs">{PERMISSION_LABELS[key].label}</td>
                        {roles.map((r) => (
                          <td key={r.id} className="px-3 py-3 text-center">
                            {r.permissions[key] ? (
                              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-green-500/20">
                                <Check className="w-3 h-3 text-green-400" />
                              </span>
                            ) : (
                              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-red-500/10">
                                <X className="w-3 h-3 text-red-500/60" />
                              </span>
                            )}
                          </td>
                        ))}
                      </tr>
                    )),
                  ];
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-start justify-center p-4 overflow-y-auto">
          <div className="bg-green-900 border border-green-700 rounded-2xl w-full max-w-lg shadow-2xl my-8">
            <div className="flex items-center justify-between px-6 py-5 border-b border-green-700">
              <h2 className="text-white font-bold text-lg">{editing ? "Edit Role" : "Create New Role"}</h2>
              <button onClick={closeForm} className="text-green-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {/* Name */}
              <div>
                <label className="block text-green-300 text-xs font-semibold mb-1.5 uppercase tracking-wide">Role Name</label>
                <input
                  type="text"
                  value={form.label}
                  onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
                  placeholder="e.g. Delivery Manager"
                  disabled={editing?.isSystem}
                  className="w-full bg-green-800 border border-green-700 text-white placeholder-green-500 rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-yellow-400 transition-colors disabled:opacity-60"
                />
                {!editing?.isSystem && form.label && (
                  <p className="text-green-500 text-xs mt-1">
                    Slug: <span className="text-green-300">{form.label.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "")}</span>
                  </p>
                )}
              </div>

              {/* Color */}
              <div>
                <label className="block text-green-300 text-xs font-semibold mb-2 uppercase tracking-wide">Badge Color</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {COLOR_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, color: opt.value }))}
                      className={`w-7 h-7 rounded-full ${opt.preview} transition-all ${
                        form.color === opt.value
                          ? "ring-2 ring-white ring-offset-2 ring-offset-green-900 scale-110"
                          : "opacity-70 hover:opacity-100"
                      }`}
                      title={opt.label}
                    />
                  ))}
                </div>
                <span className={`inline-block text-xs font-semibold px-3 py-1 rounded-full ${form.color}`}>
                  {form.label || "Preview"}
                </span>
              </div>

              {/* Permissions */}
              <div>
                <label className="block text-green-300 text-xs font-semibold mb-3 uppercase tracking-wide">Permissions</label>
                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {GROUPS.map((group) => {
                    const groupKeys = PERMISSION_KEYS.filter((k) => PERMISSION_LABELS[k].group === group);
                    const allOn = groupKeys.every((k) => form.permissions[k]);
                    const someOn = groupKeys.some((k) => form.permissions[k]);
                    return (
                      <div key={group} className="bg-green-800/40 rounded-xl p-3">
                        <button
                          type="button"
                          onClick={() => toggleGroup(group)}
                          className="flex items-center justify-between w-full mb-2"
                        >
                          <span className="text-green-300 text-xs font-bold uppercase tracking-wide">{group}</span>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                            allOn ? "bg-green-500/20 text-green-300" : someOn ? "bg-yellow-500/20 text-yellow-300" : "bg-green-900 text-green-600"
                          }`}>
                            {allOn ? "All on" : someOn ? "Partial" : "All off"}
                          </span>
                        </button>
                        <div className="space-y-1.5">
                          {groupKeys.map((key) => (
                            <label key={key} className="flex items-center gap-3 cursor-pointer group" onClick={() => togglePermission(key)}>
                              <div className={`w-4 h-4 rounded flex items-center justify-center flex-shrink-0 border transition-all ${
                                form.permissions[key]
                                  ? "bg-yellow-400 border-yellow-400"
                                  : "border-green-600 bg-green-900 group-hover:border-green-400"
                              }`}>
                                {form.permissions[key] && <Check className="w-2.5 h-2.5 text-gray-900" />}
                              </div>
                              <span className="text-xs text-green-200 group-hover:text-white transition-colors">
                                {PERMISSION_LABELS[key].label}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {formError && (
                <div className="flex items-center gap-2 bg-red-500/20 border border-red-400/40 text-red-300 text-sm rounded-xl px-4 py-2.5">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" /> {formError}
                </div>
              )}

              <div className="flex gap-3 pt-1">
                <button type="button" onClick={closeForm} className="flex-1 py-3 rounded-xl border border-green-700 text-green-300 text-sm font-semibold hover:bg-green-800 transition-colors">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="flex-1 py-3 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-gray-900 text-sm font-black transition-colors disabled:opacity-70"
                >
                  {editing ? "Save Changes" : "Create Role"}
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
            <h3 className="text-white font-bold text-lg mb-2">Delete Role?</h3>
            <p className="text-green-300 text-sm mb-5">
              This role will be permanently removed. Users with this role will keep the label but may lose access.
            </p>
            {deleteError && (
              <div className="flex items-center gap-2 bg-red-500/20 border border-red-400/40 text-red-300 text-sm rounded-xl px-4 py-2.5 mb-4 text-left">
                <AlertCircle className="w-4 h-4 flex-shrink-0" /> {deleteError}
              </div>
            )}
            <div className="flex gap-3">
              <button onClick={() => { setDeleteId(null); setDeleteError(""); }} className="flex-1 py-3 rounded-xl border border-green-700 text-green-300 text-sm font-semibold hover:bg-green-800 transition-colors">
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
