import React, { useState } from "react";
import { useListUsers, useCreateUser, useDeleteUser } from "@workspace/api-client-react";
import { Plus, Trash2, Shield, Mail, Clock } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { BadgeCustom } from "@/components/ui/badge-custom";

export default function Settings() {
  const { data: users, isLoading } = useListUsers();
  const createUserMutation = useCreateUser();
  const deleteUserMutation = useDeleteUser();
  const queryClient = useQueryClient();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "", email: "", role: "team_member" as any, availableHoursPerWeek: 40
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createUserMutation.mutate({ data: formData }, {
      onSuccess: () => {
        setIsModalOpen(false);
        setFormData({ name: "", email: "", role: "team_member", availableHoursPerWeek: 40 });
        queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      }
    });
  };

  const handleDelete = (id: number) => {
    if(confirm("Are you sure you want to remove this user?")) {
      deleteUserMutation.mutate({ id }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/users"] })
      });
    }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Configuration</h1>
          <p className="text-muted-foreground mt-1">Manage system settings and user access.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center px-4 py-2.5 bg-primary text-primary-foreground font-medium rounded-xl hover:shadow-lg hover:-translate-y-0.5 transition-all"
        >
          <Plus className="h-5 w-5 mr-2" /> Add User
        </button>
      </div>

      <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-border/50">
          <h3 className="text-xl font-display font-semibold">User Management</h3>
          <p className="text-sm text-muted-foreground">Control who has access to the task manager and their weekly capacity.</p>
        </div>
        
        {isLoading ? (
          <div className="p-8 text-center">Loading users...</div>
        ) : (
          <ul className="divide-y divide-border/50">
            {users?.map(user => (
              <li key={user.id} className="p-4 sm:px-6 hover:bg-secondary/30 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center transition-colors">
                <div className="flex items-center gap-4">
                   <div className="h-12 w-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-bold text-lg shadow-inner">
                    {user.name.charAt(0).toUpperCase()}
                   </div>
                   <div>
                     <h4 className="font-semibold text-foreground text-base">{user.name}</h4>
                     <div className="flex items-center text-sm text-muted-foreground gap-3 mt-1">
                       <span className="flex items-center"><Mail className="h-3.5 w-3.5 mr-1"/> {user.email}</span>
                       <span className="flex items-center"><Clock className="h-3.5 w-3.5 mr-1"/> {user.availableHoursPerWeek}h/week</span>
                     </div>
                   </div>
                </div>
                <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                  <BadgeCustom variant="outline" className="capitalize">
                    <Shield className="h-3 w-3 mr-1.5 opacity-70" />
                    {user.role.replace('_', ' ')}
                  </BadgeCustom>
                  <button 
                    onClick={() => handleDelete(user.id)}
                    className="p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive rounded-lg transition-colors"
                    title="Remove user"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
            {users?.length === 0 && (
               <li className="p-8 text-center text-muted-foreground">No users configured.</li>
            )}
          </ul>
        )}
      </div>

      {/* Create User Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
          <div className="relative bg-card rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-border/50">
              <h2 className="text-xl font-display font-bold">Add New User</h2>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">Full Name</label>
                <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full px-3 py-2 bg-background border border-border rounded-xl focus:border-primary focus:ring-1 focus:ring-primary" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">Email Address</label>
                <input required type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full px-3 py-2 bg-background border border-border rounded-xl focus:border-primary focus:ring-1 focus:ring-primary" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5">Role</label>
                  <select value={formData.role} onChange={e => setFormData({...formData, role: e.target.value as any})} className="w-full px-3 py-2 bg-background border border-border rounded-xl focus:border-primary focus:ring-1 focus:ring-primary">
                    <option value="admin">Admin</option>
                    <option value="project_manager">Project Manager</option>
                    <option value="team_member">Team Member</option>
                    <option value="viewer">Viewer</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">Capacity (hrs/wk)</label>
                  <input type="number" min="0" max="168" value={formData.availableHoursPerWeek} onChange={e => setFormData({...formData, availableHoursPerWeek: Number(e.target.value)})} className="w-full px-3 py-2 bg-background border border-border rounded-xl focus:border-primary focus:ring-1 focus:ring-primary" />
                </div>
              </div>
              <div className="pt-4 flex justify-end gap-3 border-t border-border/50 mt-6">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-medium hover:bg-secondary rounded-xl">Cancel</button>
                <button type="submit" disabled={createUserMutation.isPending} className="px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-xl">{createUserMutation.isPending ? "Adding..." : "Add User"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
