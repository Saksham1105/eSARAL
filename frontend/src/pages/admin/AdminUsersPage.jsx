import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Users, Search, Ban, CheckCircle2 } from 'lucide-react';
import { api } from '../../api/client.js';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadUsers = async (query = q) => {
    setLoading(true);
    setError('');
    try {
      const data = await api.listAdminUsers(query);
      setUsers(data.users || []);
    } catch (err) {
      setError(err.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers('');
  }, []);

  const handleToggle = async (u) => {
    const action = u.accountStatus === 'SUSPENDED' ? 'reactivate' : 'suspend';
    try {
      await api.toggleAdminUserStatus(u.id || u._id, action);
      await loadUsers(q);
    } catch (err) {
      setError(err.message || 'Failed to update user status.');
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/admin/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1677C8] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Admin Overview
          </Link>
          <h1 className="mt-1.5 text-2xl font-bold text-[#0B1F33]">User Account Management</h1>
          <p className="text-sm text-slate-600">Search registered patients and manage account access (private report contents are never exposed).</p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadUsers(q);
          }}
          className="flex gap-2"
        >
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name or email..."
              className="rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-[#1677C8]"
            />
          </div>
          <button type="submit" className="rounded-xl bg-[#0B1F33] px-4 py-2 text-xs font-semibold text-white">
            Search
          </button>
        </form>
      </div>

      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

      <div className="lab-card overflow-hidden rounded-2xl">
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#14B8A6] border-t-transparent" />
          </div>
        ) : users.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No users found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id || u._id}>
                    <td className="px-5 py-3 font-semibold text-[#0B1F33]">
                      <span className="inline-flex items-center gap-2">
                        <Users className="h-4 w-4 text-[#1677C8]" />
                        {u.name}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{u.email}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          u.accountStatus === 'SUSPENDED'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {u.accountStatus}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggle(u)}
                        className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          u.accountStatus === 'SUSPENDED'
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                        }`}
                      >
                        {u.accountStatus === 'SUSPENDED' ? (
                          <><CheckCircle2 className="h-3.5 w-3.5" /> Reactivate</>
                        ) : (
                          <><Ban className="h-3.5 w-3.5" /> Suspend</>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
