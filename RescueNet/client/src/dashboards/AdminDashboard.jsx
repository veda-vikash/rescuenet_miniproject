import { useEffect, useState, useCallback } from 'react';
import { toast } from 'react-toastify';
import {
  LayoutDashboard,
  ShieldAlert,
  ClipboardList,
  AlertTriangle,
  Building2,
  UserSearch,
  PackageOpen,
  IndianRupee,
  Users,
  Plus,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import DashboardLayout from '../layouts/DashboardLayout';
import DisasterMap from '../components/DisasterMap';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import api from '../services/api';
import { useSocket } from '../context/SocketContext';

const CHART_COLORS = ['#dc2626', '#1e3a8a', '#7c3aed', '#16a34a', '#ea580c'];

export default function AdminDashboard() {
  const { liveEvents } = useSocket();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState({ counts: {}, charts: { sosByStatus: [], aidByCategory: [], donationsByType: [] } });
  const [sosList, setSosList] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [shelters, setShelters] = useState([]);
  const [missingPersons, setMissingPersons] = useState([]);
  const [aidRequests, setAidRequests] = useState([]);
  const [donations, setDonations] = useState([]);
  const [users, setUsers] = useState([]);

  // Modals
  const [alertModal, setAlertModal] = useState(false);
  const [shelterModal, setShelterModal] = useState(false);
  const [taskModal, setTaskModal] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState({ open: false, endpoint: '', label: '' });

  const [alertForm, setAlertForm] = useState({
    disasterType: 'Flood',
    title: '',
    titleTa: '',
    titleHi: '',
    description: '',
    descriptionTa: '',
    descriptionHi: '',
    affectedArea: '',
    severity: 'High',
    lat: 13.0827,
    lng: 80.2707,
  });

  const [shelterForm, setShelterForm] = useState({
    name: '',
    address: '',
    contactNumber: '',
    capacity: 200,
    availableBeds: 200,
    facilities: 'Drinking Water, First Aid, Power Backup',
    status: 'Open',
    lat: 13.04,
    lng: 80.23,
  });

  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    priority: 'High',
    assignedVolunteer: '',
    address: '',
    lat: 13.0827,
    lng: 80.2707,
  });

  const fetchAll = useCallback(async () => {
    try {
      const [st, sos, tk, al, sh, mp, aid, dn, us] = await Promise.all([
        api.get('/stats'),
        api.get('/sos'),
        api.get('/tasks'),
        api.get('/alerts'),
        api.get('/shelters'),
        api.get('/missing-persons'),
        api.get('/aid-requests'),
        api.get('/donations'),
        api.get('/users'),
      ]);
      setStats(st.data);
      setSosList(sos.data);
      setTasks(tk.data);
      setAlerts(al.data);
      setShelters(sh.data);
      setMissingPersons(mp.data);
      setAidRequests(aid.data);
      setDonations(dn.data);
      setUsers(us.data);
    } catch {
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll, liveEvents]);

  const volunteers = users.filter((u) => u.role === 'volunteer');
  const ngos = users.filter((u) => u.role === 'ngo');

  // Handlers
  const handleAssignSOS = async (sosId, assignedTo) => {
    if (!assignedTo) return;
    const targetUser = users.find((u) => u._id === assignedTo);
    try {
      await api.put(`/sos/${sosId}`, {
        assignedTo,
        assignedRole: targetUser?.role === 'ngo' ? 'ngo' : 'volunteer',
        status: 'Assigned',
      });
      toast.success('Rescue team assigned to SOS');
      fetchAll();
    } catch {
      toast.error('Failed to assign SOS');
    }
  };

  const handleSOSStatus = async (sosId, status) => {
    try {
      await api.put(`/sos/${sosId}`, { status });
      toast.success(`SOS status updated to ${status}`);
      fetchAll();
    } catch {
      toast.error('Failed to update SOS status');
    }
  };

  const handleCreateAlert = async (e) => {
    e.preventDefault();
    try {
      await api.post('/alerts', {
        ...alertForm,
        location: { lat: Number(alertForm.lat), lng: Number(alertForm.lng) },
      });
      toast.success('Disaster alert broadcasted!');
      setAlertModal(false);
      setAlertForm({ ...alertForm, title: '', titleTa: '', titleHi: '', description: '', descriptionTa: '', descriptionHi: '', affectedArea: '' });
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create alert');
    }
  };

  const handleToggleAlert = async (alert) => {
    try {
      await api.put(`/alerts/${alert._id}`, { isActive: !alert.isActive });
      toast.success('Alert visibility updated');
      fetchAll();
    } catch {
      toast.error('Failed to update alert');
    }
  };

  const handleCreateShelter = async (e) => {
    e.preventDefault();
    try {
      await api.post('/shelters', {
        ...shelterForm,
        location: { lat: Number(shelterForm.lat), lng: Number(shelterForm.lng) },
      });
      toast.success('Shelter added!');
      setShelterModal(false);
      setShelterForm({ ...shelterForm, name: '', address: '', contactNumber: '' });
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add shelter');
    }
  };

  const handleShelterStatus = async (shelterId, status) => {
    try {
      await api.put(`/shelters/${shelterId}`, { status });
      toast.success('Shelter status updated');
      fetchAll();
    } catch {
      toast.error('Update failed');
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      await api.post('/tasks', {
        title: taskForm.title,
        description: taskForm.description,
        priority: taskForm.priority,
        assignedVolunteer: taskForm.assignedVolunteer,
        location: {
          lat: Number(taskForm.lat),
          lng: Number(taskForm.lng),
          address: taskForm.address,
        },
      });
      toast.success('Rescue task assigned!');
      setTaskModal(false);
      setTaskForm({ ...taskForm, title: '', description: '', address: '' });
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to assign task');
    }
  };

  const handleUpdateMissing = async (id, update) => {
    try {
      await api.put(`/missing-persons/${id}`, update);
      toast.success('Missing person report updated');
      fetchAll();
    } catch {
      toast.error('Update failed');
    }
  };

  const handleUpdateAid = async (id, update) => {
    try {
      await api.put(`/aid-requests/${id}`, update);
      toast.success('Aid request updated');
      fetchAll();
    } catch {
      toast.error('Update failed');
    }
  };

  const handleUpdateUser = async (id, update) => {
    try {
      await api.put(`/users/${id}`, update);
      toast.success('User updated');
      fetchAll();
    } catch {
      toast.error('Failed to update user');
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(confirmDelete.endpoint);
      toast.success(`${confirmDelete.label} deleted`);
      setConfirmDelete({ open: false, endpoint: '', label: '' });
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  const c = stats.counts || {};
  const navItems = [
    { id: 'overview', label: 'Command Overview', icon: LayoutDashboard },
    { id: 'sos', label: 'SOS Requests', icon: ShieldAlert, badge: c.activeSOS || 0 },
    { id: 'tasks', label: 'Rescue Tasks', icon: ClipboardList },
    { id: 'alerts', label: 'Disaster Alerts', icon: AlertTriangle },
    { id: 'shelters', label: 'Shelters', icon: Building2 },
    { id: 'missing', label: 'Missing Persons', icon: UserSearch },
    { id: 'aid', label: 'Aid Requests', icon: PackageOpen, badge: c.pendingAid || 0 },
    { id: 'donations', label: 'Donations', icon: IndianRupee },
    { id: 'users', label: 'Users & NGOs', icon: Users },
  ];

  return (
    <DashboardLayout title="Admin Emergency Command Center" navItems={navItems} activeTab={activeTab} onTabChange={setActiveTab}>
      {loading ? (
        <LoadingSpinner label="Loading command center..." />
      ) : (
        <div className="space-y-6">
          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {[
                  { label: 'Total Users', val: c.totalUsers || 0, color: 'text-blue-900' },
                  { label: 'Volunteers', val: c.totalVolunteers || 0, color: 'text-emerald-600' },
                  { label: 'Registered NGOs', val: c.totalNGOs || 0, color: 'text-purple-700' },
                  { label: 'Active SOS', val: c.activeSOS || 0, color: 'text-red-600' },
                  { label: 'Shelters', val: c.totalShelters || 0, color: 'text-slate-900' },
                  { label: 'Missing Reports', val: c.missingReports || 0, color: 'text-orange-600' },
                  { label: 'Active Alerts', val: c.activeAlerts || 0, color: 'text-red-700' },
                  { label: 'Pending Aid', val: c.pendingAid || 0, color: 'text-amber-600' },
                  { label: 'Total Donations', val: c.totalDonations || 0, color: 'text-blue-800' },
                  { label: 'Funds Raised', val: `₹${(c.totalMonetaryDonations || 0).toLocaleString()}`, color: 'text-emerald-700' },
                ].map((card) => (
                  <div key={card.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase">{card.label}</p>
                    <p className={`text-2xl font-extrabold mt-1 ${card.color}`}>{card.val}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                  <h3 className="text-sm font-bold text-slate-800 mb-3">SOS Requests by Status</h3>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={stats.charts?.sosByStatus || []} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={75} label>
                          {(stats.charts?.sosByStatus || []).map((_, idx) => (
                            <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                  <h3 className="text-sm font-bold text-slate-800 mb-3">Aid Requests by Category</h3>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.charts?.aidByCategory || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#1e3a8a" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <DisasterMap sosList={sosList} shelters={shelters} alerts={alerts} height="380px" />
            </>
          )}

          {/* SOS MANAGEMENT */}
          {activeTab === 'sos' && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
              {sosList.length === 0 ? (
                <div className="p-6"><EmptyState title="No SOS requests" /></div>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">Citizen & Contact</th>
                      <th className="px-4 py-3">Emergency</th>
                      <th className="px-4 py-3">Location</th>
                      <th className="px-4 py-3">Priority</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Assign Team</th>
                      <th className="px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sosList.map((sos) => (
                      <tr key={sos._id} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{sos.citizen?.name}</p>
                          <p className="text-xs text-slate-500">{sos.contactNumber}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-red-700">{sos.emergencyType}</p>
                          <p className="text-xs text-slate-600 max-w-xs truncate">{sos.description}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {sos.location?.address || `${sos.location?.lat}, ${sos.location?.lng}`}
                        </td>
                        <td className="px-4 py-3"><StatusBadge status={sos.priority} /></td>
                        <td className="px-4 py-3">
                          <select
                            value={sos.status}
                            onChange={(e) => handleSOSStatus(sos._id, e.target.value)}
                            className="px-2 py-1 border border-slate-300 rounded-lg text-xs bg-white"
                          >
                            <option value="Pending">Pending</option>
                            <option value="Assigned">Assigned</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Resolved">Resolved</option>
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={sos.assignedTo?._id || ''}
                            onChange={(e) => handleAssignSOS(sos._id, e.target.value)}
                            className="px-2 py-1 border border-slate-300 rounded-lg text-xs bg-white max-w-[160px]"
                          >
                            <option value="">-- Select Team --</option>
                            {volunteers.map((v) => (
                              <option key={v._id} value={v._id}>Vol: {v.name} ({v.availability})</option>
                            ))}
                            {ngos.map((n) => (
                              <option key={n._id} value={n._id}>NGO: {n.organizationName || n.name}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => setConfirmDelete({ open: true, endpoint: `/sos/${sos._id}`, label: 'SOS Request' })}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* RESCUE TASKS */}
          {activeTab === 'tasks' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-white p-5 rounded-2xl border border-slate-200">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Volunteer Rescue Tasks</h3>
                  <p className="text-xs text-slate-500">Assign emergency tasks to available volunteers and monitor progress.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setTaskModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-900 text-white text-sm font-semibold rounded-xl cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Assign Task
                </button>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">Task</th>
                      <th className="px-4 py-3">Volunteer</th>
                      <th className="px-4 py-3">Priority</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Notes</th>
                      <th className="px-4 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tasks.map((t) => (
                      <tr key={t._id} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{t.title}</p>
                          <p className="text-xs text-slate-500">{t.location?.address}</p>
                        </td>
                        <td className="px-4 py-3 text-xs font-medium">{t.assignedVolunteer?.name}</td>
                        <td className="px-4 py-3"><StatusBadge status={t.priority} /></td>
                        <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                        <td className="px-4 py-3 text-xs text-slate-600">{t.progressNotes || '—'}</td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => setConfirmDelete({ open: true, endpoint: `/tasks/${t._id}`, label: 'Task' })}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ALERTS */}
          {activeTab === 'alerts' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-white p-5 rounded-2xl border border-slate-200">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Disaster Alerts (English & Tamil)</h3>
                  <p className="text-xs text-slate-500">Broadcast real-time emergency warnings to all connected citizens.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setAlertModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white text-sm font-semibold rounded-xl cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Create Alert
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {alerts.map((a) => (
                  <div key={a._id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-red-600 uppercase">{a.disasterType}</span>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={a.severity} />
                        <StatusBadge status={a.isActive ? 'Active' : 'Closed'} />
                      </div>
                    </div>
                    <h4 className="font-bold text-slate-900">{a.title}</h4>
                    {a.titleTa && <p className="text-xs text-blue-900 font-medium">{a.titleTa}</p>}
                    {a.titleHi && <p className="text-xs text-emerald-800 font-medium">{a.titleHi}</p>}
                    <p className="text-xs text-slate-600">{a.description}</p>
                    <p className="text-xs font-semibold text-slate-700">Area: {a.affectedArea}</p>
                    <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => handleToggleAlert(a)}
                        className="px-3 py-1 text-xs font-semibold bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                      >
                        {a.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete({ open: true, endpoint: `/alerts/${a._id}`, label: 'Alert' })}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SHELTERS */}
          {activeTab === 'shelters' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-white p-5 rounded-2xl border border-slate-200">
                <h3 className="text-lg font-bold text-slate-900">Emergency Shelters</h3>
                <button
                  type="button"
                  onClick={() => setShelterModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-900 text-white text-sm font-semibold rounded-xl cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Shelter
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {shelters.map((s) => (
                  <div key={s._id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2 shadow-xs">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-slate-900">{s.name}</h4>
                      <StatusBadge status={s.status} />
                    </div>
                    <p className="text-xs text-slate-600">{s.address}</p>
                    <p className="text-xs font-semibold text-emerald-700">Beds: {s.availableBeds} / {s.capacity}</p>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <select
                        value={s.status}
                        onChange={(e) => handleShelterStatus(s._id, e.target.value)}
                        className="px-2 py-1 border border-slate-300 rounded text-xs bg-white"
                      >
                        <option value="Open">Open</option>
                        <option value="Full">Full</option>
                        <option value="Closed">Closed</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete({ open: true, endpoint: `/shelters/${s._id}`, label: 'Shelter' })}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* MISSING PERSONS */}
          {activeTab === 'missing' && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Person</th>
                    <th className="px-4 py-3">Last Seen</th>
                    <th className="px-4 py-3">Verified</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {missingPersons.map((m) => (
                    <tr key={m._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{m.name} ({m.age}, {m.gender})</p>
                        <p className="text-xs text-slate-500">Contact: {m.contactNumber}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{m.lastSeenLocation}</td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleUpdateMissing(m._id, { isVerified: !m.isVerified })}
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                            m.isVerified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {m.isVerified ? 'Verified' : 'Verify Now'}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={m.status}
                          onChange={(e) => handleUpdateMissing(m._id, { status: e.target.value })}
                          className="px-2 py-1 border border-slate-300 rounded text-xs bg-white"
                        >
                          <option value="Missing">Missing</option>
                          <option value="Found">Found</option>
                          <option value="Closed">Closed</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setConfirmDelete({ open: true, endpoint: `/missing-persons/${m._id}`, label: 'Report' })}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* AID REQUESTS */}
          {activeTab === 'aid' && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Citizen</th>
                    <th className="px-4 py-3">Category & Qty</th>
                    <th className="px-4 py-3">Urgency</th>
                    <th className="px-4 py-3">Assign NGO / Vol</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {aidRequests.map((aid) => (
                    <tr key={aid._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold">{aid.citizen?.name}</td>
                      <td className="px-4 py-3 text-xs">{aid.category} — {aid.quantity}</td>
                      <td className="px-4 py-3"><StatusBadge status={aid.urgency} /></td>
                      <td className="px-4 py-3">
                        <select
                          value={aid.assignedTo?._id || ''}
                          onChange={(e) => handleUpdateAid(aid._id, { assignedTo: e.target.value })}
                          className="px-2 py-1 border border-slate-300 rounded text-xs bg-white"
                        >
                          <option value="">Unassigned</option>
                          {ngos.map((n) => (
                            <option key={n._id} value={n._id}>NGO: {n.organizationName || n.name}</option>
                          ))}
                          {volunteers.map((v) => (
                            <option key={v._id} value={v._id}>Vol: {v.name}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={aid.status}
                          onChange={(e) => handleUpdateAid(aid._id, { status: e.target.value })}
                          className="px-2 py-1 border border-slate-300 rounded text-xs bg-white"
                        >
                          <option value="Pending">Pending</option>
                          <option value="Assigned">Assigned</option>
                          <option value="In Transit">In Transit</option>
                          <option value="Delivered">Delivered</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* DONATIONS */}
          {activeTab === 'donations' && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Donor</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Amount / Qty</th>
                    <th className="px-4 py-3">Recorded By</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {donations.map((d) => (
                    <tr key={d._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold">{d.donorName}</td>
                      <td className="px-4 py-3 text-xs">{d.donationType}</td>
                      <td className="px-4 py-3 text-xs font-semibold">
                        {d.donationType === 'Monetary' ? `₹${d.amount?.toLocaleString()}` : d.quantity}
                      </td>
                      <td className="px-4 py-3 text-xs">{d.recordedBy?.organizationName || d.recordedBy?.name}</td>
                      <td className="px-4 py-3 text-xs">{d.distributionLocation}</td>
                      <td className="px-4 py-3"><StatusBadge status={d.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* USERS & NGOS */}
          {activeTab === 'users' && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Name & Org</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Verification</th>
                    <th className="px-4 py-3">Account</th>
                    <th className="px-4 py-3">Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{u.name}</p>
                        {u.organizationName && <p className="text-xs text-blue-900">{u.organizationName}</p>}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{u.email}</td>
                      <td className="px-4 py-3 uppercase text-xs font-bold">{u.role}</td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleUpdateUser(u._id, { isVerified: !u.isVerified })}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                            u.isVerified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3" /> {u.isVerified ? 'Verified' : 'Verify'}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleUpdateUser(u._id, { isActive: !u.isActive })}
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                            u.isActive ? 'bg-blue-100 text-blue-900' : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {u.isActive ? 'Active' : 'Suspended'}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setConfirmDelete({ open: true, endpoint: `/users/${u._id}`, label: 'User' })}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* CREATE ALERT MODAL */}
      <Modal open={alertModal} onClose={() => setAlertModal(false)} title="Broadcast Disaster Alert">
        <form onSubmit={handleCreateAlert} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Disaster Type</label>
              <select
                value={alertForm.disasterType}
                onChange={(e) => setAlertForm({ ...alertForm, disasterType: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="Flood">Flood</option>
                <option value="Cyclone">Cyclone</option>
                <option value="Earthquake">Earthquake</option>
                <option value="Fire">Fire</option>
                <option value="Landslide">Landslide</option>
                <option value="Tsunami">Tsunami</option>
                <option value="Heatwave">Heatwave</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Severity</label>
              <select
                value={alertForm.severity}
                onChange={(e) => setAlertForm({ ...alertForm, severity: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Title (English)</label>
            <input
              type="text"
              required
              value={alertForm.title}
              onChange={(e) => setAlertForm({ ...alertForm, title: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Title (Tamil - Optional)</label>
            <input
              type="text"
              value={alertForm.titleTa}
              onChange={(e) => setAlertForm({ ...alertForm, titleTa: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Title (Hindi - Optional)</label>
            <input
              type="text"
              value={alertForm.titleHi}
              onChange={(e) => setAlertForm({ ...alertForm, titleHi: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Affected Area</label>
            <input
              type="text"
              required
              value={alertForm.affectedArea}
              onChange={(e) => setAlertForm({ ...alertForm, affectedArea: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Latitude</label>
              <input
                type="number"
                step="any"
                required
                value={alertForm.lat}
                onChange={(e) => setAlertForm({ ...alertForm, lat: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Longitude</label>
              <input
                type="number"
                step="any"
                required
                value={alertForm.lng}
                onChange={(e) => setAlertForm({ ...alertForm, lng: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description (English)</label>
            <textarea
              rows={2}
              required
              value={alertForm.description}
              onChange={(e) => setAlertForm({ ...alertForm, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description (Tamil - Optional)</label>
            <textarea
              rows={2}
              value={alertForm.descriptionTa}
              onChange={(e) => setAlertForm({ ...alertForm, descriptionTa: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description (Hindi - Optional)</label>
            <textarea
              rows={2}
              value={alertForm.descriptionHi}
              onChange={(e) => setAlertForm({ ...alertForm, descriptionHi: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setAlertModal(false)} className="px-4 py-2 text-sm bg-slate-100 rounded-lg cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-red-600 rounded-lg cursor-pointer">
              Broadcast Alert
            </button>
          </div>
        </form>
      </Modal>

      {/* CREATE SHELTER MODAL */}
      <Modal open={shelterModal} onClose={() => setShelterModal(false)} title="Add Emergency Shelter">
        <form onSubmit={handleCreateShelter} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Shelter Name</label>
            <input
              type="text"
              required
              value={shelterForm.name}
              onChange={(e) => setShelterForm({ ...shelterForm, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
            <input
              type="text"
              required
              value={shelterForm.address}
              onChange={(e) => setShelterForm({ ...shelterForm, address: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Contact</label>
              <input
                type="text"
                required
                value={shelterForm.contactNumber}
                onChange={(e) => setShelterForm({ ...shelterForm, contactNumber: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Capacity</label>
              <input
                type="number"
                required
                min={1}
                value={shelterForm.capacity}
                onChange={(e) => setShelterForm({ ...shelterForm, capacity: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Available Beds</label>
              <input
                type="number"
                required
                min={0}
                value={shelterForm.availableBeds}
                onChange={(e) => setShelterForm({ ...shelterForm, availableBeds: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Latitude</label>
              <input
                type="number"
                step="any"
                required
                value={shelterForm.lat}
                onChange={(e) => setShelterForm({ ...shelterForm, lat: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Longitude</label>
              <input
                type="number"
                step="any"
                required
                value={shelterForm.lng}
                onChange={(e) => setShelterForm({ ...shelterForm, lng: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Facilities (comma separated)</label>
            <input
              type="text"
              value={shelterForm.facilities}
              onChange={(e) => setShelterForm({ ...shelterForm, facilities: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShelterModal(false)} className="px-4 py-2 text-sm bg-slate-100 rounded-lg cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-blue-900 rounded-lg cursor-pointer">
              Save Shelter
            </button>
          </div>
        </form>
      </Modal>

      {/* ASSIGN TASK MODAL */}
      <Modal open={taskModal} onClose={() => setTaskModal(false)} title="Assign Rescue Task">
        <form onSubmit={handleCreateTask} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Task Title</label>
            <input
              type="text"
              required
              value={taskForm.title}
              onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assign Volunteer</label>
              <select
                required
                value={taskForm.assignedVolunteer}
                onChange={(e) => setTaskForm({ ...taskForm, assignedVolunteer: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="">-- Select Volunteer --</option>
                {volunteers.map((v) => (
                  <option key={v._id} value={v._id}>{v.name} ({v.availability})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
              <select
                value={taskForm.priority}
                onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Location Address</label>
            <input
              type="text"
              required
              value={taskForm.address}
              onChange={(e) => setTaskForm({ ...taskForm, address: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Task Description</label>
            <textarea
              rows={3}
              required
              value={taskForm.description}
              onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setTaskModal(false)} className="px-4 py-2 text-sm bg-slate-100 rounded-lg cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-blue-900 rounded-lg cursor-pointer">
              Assign Task
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmDelete.open}
        title="Confirm Deletion"
        message={`Are you sure you want to delete this ${confirmDelete.label}? This action cannot be undone.`}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete({ open: false, endpoint: '', label: '' })}
      />
    </DashboardLayout>
  );
}
