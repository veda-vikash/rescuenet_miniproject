import { useEffect, useState, useCallback } from 'react';
import { toast } from 'react-toastify';
import {
  LayoutDashboard,
  Map as MapIcon,
  HeartHandshake,
  CheckCircle2,
  XCircle,
  Play,
  ClipboardList,
  HandHelping,
  UserSearch,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import DashboardLayout from '../layouts/DashboardLayout';
import DisasterMap from '../components/DisasterMap';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import api, { UPLOADS_BASE } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

export default function VolunteerDashboard() {
  const { user, updateProfile } = useAuth();
  const { liveEvents } = useSocket();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [tasks, setTasks] = useState([]);
  const [aidRequests, setAidRequests] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [sosMarkers, setSosMarkers] = useState([]);
  const [shelters, setShelters] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [missingPersons, setMissingPersons] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [progressModal, setProgressModal] = useState({ open: false, task: null, notes: '', status: 'In Progress' });
  const [sightingModal, setSightingModal] = useState({ open: false, person: null, notes: '', status: 'Missing' });

  const fetchData = useCallback(async () => {
    try {
      const [tRes, aidRes, cRes, sosRes, shRes, aRes, mpRes, nRes] = await Promise.all([
        api.get('/tasks'),
        api.get('/aid-requests'),
        api.get('/campaigns'),
        api.get('/sos/map'),
        api.get('/shelters'),
        api.get('/alerts?activeOnly=true'),
        api.get('/missing-persons'),
        api.get('/notifications'),
      ]);
      setTasks(tRes.data || []);
      setAidRequests(aidRes.data || []);
      setCampaigns(cRes.data || []);
      setSosMarkers(sosRes.data || []);
      setShelters(shRes.data || []);
      setAlerts(aRes.data || []);
      setMissingPersons(mpRes.data || []);
      setNotifications(nRes.data || []);
    } catch {
      toast.error('Failed to load volunteer data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData, liveEvents]);

  const handleAvailabilityChange = async (availability) => {
    try {
      await updateProfile({ availability });
      toast.success(`Availability updated to ${availability}`);
    } catch {
      toast.error('Failed to update availability');
    }
  };

  const handleTaskStatus = async (taskId, status, progressNotes = undefined) => {
    try {
      await api.put(`/tasks/${taskId}`, { status, progressNotes });
      toast.success(`NGO task marked as ${status}`);
      setProgressModal({ open: false, task: null, notes: '', status: 'In Progress' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update task');
    }
  };

  // Independent direct help to a user (separate from NGO work)
  const handleDirectHelpUser = async (aid) => {
    try {
      await api.put(`/aid-requests/${aid._id}`, {
        status: 'Assigned',
        assignedTo: user._id,
        assignedVolunteer: user._id,
        workMode: 'volunteer_independent',
      });
      toast.success(`Claimed ${aid.category} request independently to help ${aid.citizen?.name || 'user'}!`);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not claim user request');
    }
  };

  const handleIndependentAidStatus = async (aidId, status) => {
    try {
      await api.put(`/aid-requests/${aidId}`, {
        status,
        workMode: 'volunteer_independent',
      });
      toast.success(`Direct user help marked as ${status}`);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update request status');
    }
  };

  const handleToggleCampaign = async (campaignId) => {
    try {
      await api.post(`/campaigns/${campaignId}/join`);
      toast.success('Campaign participation updated');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const handleUpdateSighting = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/missing-persons/${sightingModal.person._id}`, {
        status: sightingModal.status,
        sightingNotes: sightingModal.notes,
      });
      toast.success('Missing person sighting/status updated');
      setSightingModal({ open: false, person: null, notes: '', status: 'Missing' });
      fetchData();
    } catch {
      toast.error('Failed to update missing person report');
    }
  };

  // Separate NGO-assigned work vs Volunteer independent direct help
  const openUserRequests = aidRequests.filter(
    (a) => a.status === 'Pending' && (a.targetAudience === 'Both' || a.targetAudience === 'Volunteer' || !a.targetAudience)
  );
  const myIndependentHelp = aidRequests.filter(
    (a) => a.workMode === 'volunteer_independent' && String(a.assignedVolunteer?._id || a.assignedTo?._id) === String(user?._id)
  );

  const completedCount = tasks.filter((t) => t.status === 'Completed').length;
  const activeNgoCount = tasks.filter((t) => ['Pending', 'Accepted', 'In Progress'].includes(t.status)).length;
  const chartData = [
    { name: 'NGO Pending', count: tasks.filter((t) => t.status === 'Pending').length },
    { name: 'NGO Active', count: tasks.filter((t) => ['Accepted', 'In Progress'].includes(t.status)).length },
    { name: 'NGO Done', count: completedCount },
    { name: 'Direct Help', count: myIndependentHelp.length },
  ];

  const navItems = [
    { id: 'overview', label: 'NGO-Allocated Work', icon: LayoutDashboard, badge: activeNgoCount },
    { id: 'user_help', label: 'Help Users Directly', icon: HandHelping, badge: openUserRequests.length },
    { id: 'map', label: 'Live Relief Map', icon: MapIcon },
    { id: 'missing', label: 'Missing Persons', icon: UserSearch },
    { id: 'campaigns', label: 'NGO Campaigns', icon: HeartHandshake },
  ];

  return (
    <DashboardLayout title="Volunteer Operations Dashboard" navItems={navItems} activeTab={activeTab} onTabChange={setActiveTab}>
      {loading ? (
        <LoadingSpinner label="Loading volunteer operations..." />
      ) : (
        <div className="space-y-6 bg-white">
          {/* Welcome & Availability Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">Welcome, {user?.name}</h2>
              <p className="text-xs text-slate-500 mt-1">
                Skills: {user?.skills?.length ? user.skills.join(', ') : 'General Rescue Support'} • Separate tracks for{' '}
                <span className="font-semibold text-blue-900">NGO-Allocated Work</span> and{' '}
                <span className="font-semibold text-emerald-700">Direct Independent User Help</span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600 mr-1">Availability:</span>
              {['available', 'busy', 'offline'].map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => handleAvailabilityChange(status)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold capitalize transition cursor-pointer ${
                    user?.availability === status
                      ? 'bg-blue-900 text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {/* TAB 1: NGO-ALLOCATED WORK */}
          {activeTab === 'overview' && (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white rounded-2xl border border-slate-200 p-5">
                    <p className="text-xs font-semibold text-slate-500">NGO Tasks Assigned</p>
                    <p className="text-3xl font-extrabold text-blue-900 mt-2">{tasks.length}</p>
                  </div>
                  <div className="bg-white rounded-2xl border border-slate-200 p-5">
                    <p className="text-xs font-semibold text-slate-500">Active NGO Work</p>
                    <p className="text-3xl font-extrabold text-amber-600 mt-2">{activeNgoCount}</p>
                  </div>
                  <div className="bg-white rounded-2xl border border-slate-200 p-5">
                    <p className="text-xs font-semibold text-slate-500">NGO Completed</p>
                    <p className="text-3xl font-extrabold text-emerald-600 mt-2">{completedCount}</p>
                  </div>
                  <div className="bg-white rounded-2xl border border-slate-200 p-5">
                    <p className="text-xs font-semibold text-slate-500">Direct User Help</p>
                    <p className="text-3xl font-extrabold text-violet-700 mt-2">{myIndependentHelp.length}</p>
                  </div>
                </div>

                <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5">
                  <h3 className="text-sm font-bold text-slate-800 mb-3">NGO Work vs Direct User Help Statistics</h3>
                  <div className="h-44">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#1e3a8a" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* NGO Assigned Work List */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <ClipboardList className="w-5 h-5 text-blue-900" /> NGO-Allocated Work & Rescue Tasks
                  </h3>
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-50 text-blue-900 border border-blue-200">
                    Assigned by NGO / Control Room
                  </span>
                </div>
                {tasks.length === 0 ? (
                  <EmptyState
                    title="No NGO work allocated yet"
                    description="When an NGO allocates a user request or rescue task to you, it will appear here. You can also switch to 'Help Users Directly' to assist users independently."
                  />
                ) : (
                  <div className="space-y-4">
                    {tasks.map((task) => (
                      <div key={task._id} className="p-4 rounded-xl border border-slate-200 bg-white flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-bold text-slate-900">{task.title}</h4>
                            <StatusBadge status={task.priority} />
                            <StatusBadge status={task.status} />
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-900 border border-blue-200">
                              From: {task.assignedBy?.organizationName || task.assignedBy?.name || 'NGO'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600">{task.description}</p>
                          <p className="text-xs text-slate-500">Location: {task.location?.address}</p>
                          {task.progressNotes && (
                            <p className="text-xs text-blue-900 font-medium">Notes: {task.progressNotes}</p>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {task.status === 'Pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleTaskStatus(task._id, 'Accepted')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                              </button>
                              <button
                                type="button"
                                onClick={() => handleTaskStatus(task._id, 'Rejected')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" /> Reject
                              </button>
                            </>
                          )}
                          {(task.status === 'Accepted' || task.status === 'In Progress') && (
                            <button
                              type="button"
                              onClick={() =>
                                setProgressModal({
                                  open: true,
                                  task,
                                  notes: task.progressNotes || '',
                                  status: task.status === 'Accepted' ? 'In Progress' : 'Completed',
                                })
                              }
                              className="inline-flex items-center gap-1 px-3.5 py-1.5 bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5" /> Update Progress
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Notifications */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                <h3 className="text-lg font-bold text-slate-900 mb-4">Recent Notifications</h3>
                {notifications.length === 0 ? (
                  <EmptyState title="No notifications yet" description="NGO and user request updates will appear here." />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {notifications.slice(0, 6).map((n) => (
                      <div key={n._id} className="p-3.5 rounded-xl bg-white border border-slate-200 text-xs">
                        <p className="font-bold text-slate-900">{n.title}</p>
                        <p className="text-slate-600 mt-1">{n.message}</p>
                        <p className="text-[10px] text-slate-400 mt-1">{new Date(n.createdAt).toLocaleString()}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* TAB 2: DIRECT USER HELP (SEPARATE / INDEPENDENT FROM NGO WORK) */}
          {activeTab === 'user_help' && (
            <div className="space-y-6">
              {/* Open User Requests */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">Open User Requirements (Food, Cloth, Shelter, Medicine)</h3>
                    <p className="text-xs text-slate-500">
                      Help users directly on your own (independent of NGO work allocation).
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                    Independent Volunteer Work
                  </span>
                </div>

                {openUserRequests.length === 0 ? (
                  <EmptyState title="No open user requests right now" description="All current user requests are already assigned or delivered." />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {openUserRequests.map((aid) => (
                      <div key={aid._id} className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-xs font-bold text-blue-900 uppercase">{aid.category}</span>
                            <h4 className="font-bold text-slate-900">{aid.quantity}</h4>
                          </div>
                          <StatusBadge status={aid.urgency} />
                        </div>
                        <p className="text-xs text-slate-600">{aid.description}</p>
                        <p className="text-xs text-slate-500">Location: {aid.location?.address}</p>
                        <p className="text-xs text-slate-700">
                          User: <span className="font-semibold">{aid.citizen?.name}</span> ({aid.citizen?.phone || 'N/A'})
                        </p>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                          <span className="text-[11px] font-semibold text-slate-500">
                            Requested to: {aid.targetAudience || 'Both'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDirectHelpUser(aid)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                          >
                            <HandHelping className="w-3.5 h-3.5" /> Help This User
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* My Independent User Help Claims */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
                <h3 className="text-lg font-bold text-slate-900">My Independent Direct User Help</h3>
                {myIndependentHelp.length === 0 ? (
                  <EmptyState title="No direct user help claimed yet" description="Claim an open user request above to help independently." />
                ) : (
                  <div className="space-y-3">
                    {myIndependentHelp.map((aid) => (
                      <div key={aid._id} className="p-4 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900">{aid.category}: {aid.quantity}</span>
                            <StatusBadge status={aid.status} />
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                              Independent Work
                            </span>
                          </div>
                          <p className="text-xs text-slate-600">{aid.description}</p>
                          <p className="text-xs text-slate-500">
                            User: {aid.citizen?.name} ({aid.citizen?.phone}) • {aid.location?.address}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {aid.status === 'Assigned' && (
                            <button
                              type="button"
                              onClick={() => handleIndependentAidStatus(aid._id, 'In Transit')}
                              className="px-3 py-1.5 bg-purple-700 hover:bg-purple-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                            >
                              Mark In Transit
                            </button>
                          )}
                          {(aid.status === 'Assigned' || aid.status === 'In Transit') && (
                            <button
                              type="button"
                              onClick={() => handleIndependentAidStatus(aid._id, 'Delivered')}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                            >
                              Mark Delivered
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: LIVE RELIEF MAP */}
          {activeTab === 'map' && (
            <div className="space-y-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200">
                <h3 className="text-lg font-bold text-slate-900">Live User Requirements, SOS & Shelter Map</h3>
                <p className="text-xs text-slate-500">
                  Click any blue REQ marker to see what Food, Clothing, or Shelter the user requested and click &quot;Help User&quot; directly.
                </p>
              </div>
              <DisasterMap
                sosList={sosMarkers}
                shelters={shelters}
                alerts={alerts}
                aidRequests={aidRequests}
                missingPersons={missingPersons}
                onAidDirectHelp={handleDirectHelpUser}
                height="520px"
              />
            </div>
          )}

          {/* TAB 4: MISSING PERSONS */}
          {activeTab === 'missing' && (
            <div className="space-y-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200">
                <h3 className="text-lg font-bold text-slate-900">Missing Person Search & Sighting Updates</h3>
                <p className="text-xs text-slate-500">Assist families and NGOs by updating sightings or marking found individuals.</p>
              </div>
              {missingPersons.length === 0 ? (
                <EmptyState title="No missing person reports" />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {missingPersons.map((m) => (
                    <div key={m._id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                      {m.photoUrl ? (
                        <img src={`${UPLOADS_BASE}${m.photoUrl}`} alt={m.name} className="w-full h-40 object-cover" />
                      ) : (
                        <div className="w-full h-28 bg-slate-50 border-b border-slate-100 flex items-center justify-center text-slate-400 text-xs">
                          No Photo Provided
                        </div>
                      )}
                      <div className="p-5 space-y-2">
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-slate-900">{m.name}</h4>
                          <StatusBadge status={m.status} />
                        </div>
                        <p className="text-xs text-slate-600">Age: {m.age} • {m.gender}</p>
                        <p className="text-xs text-slate-700 font-medium">Last Seen: {m.lastSeenLocation}</p>
                        <p className="text-xs text-slate-500">{m.description}</p>
                        {m.sightingNotes && <p className="text-xs text-emerald-700 font-medium">Sighting: {m.sightingNotes}</p>}
                        <button
                          type="button"
                          onClick={() =>
                            setSightingModal({ open: true, person: m, notes: m.sightingNotes || '', status: m.status })
                          }
                          className="w-full mt-2 px-3 py-1.5 bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                        >
                          Log Sighting / Update Status
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: NGO CAMPAIGNS */}
          {activeTab === 'campaigns' && (
            <div className="space-y-4">
              {campaigns.length === 0 ? (
                <EmptyState title="No relief campaigns available" description="NGO relief campaigns will appear here." />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {campaigns.map((c) => {
                    const isJoined = c.volunteers?.some((v) => v._id === user?._id);
                    return (
                      <div key={c._id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-xs font-bold text-blue-900">
                              {c.ngo?.organizationName || c.ngo?.name}
                            </span>
                            <h4 className="text-lg font-bold text-slate-900">{c.title}</h4>
                          </div>
                          <StatusBadge status={c.status} />
                        </div>
                        <p className="text-xs text-slate-600">{c.description}</p>
                        <p className="text-xs font-medium text-slate-700">Location: {c.location}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {c.requiredResources?.map((r) => (
                            <span key={r} className="px-2 py-0.5 bg-white border border-slate-200 text-slate-700 rounded text-[11px]">
                              {r}
                            </span>
                          ))}
                        </div>
                        <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                          <span className="text-xs text-slate-500">
                            {c.volunteers?.length || 0} Volunteers Joined
                          </span>
                          {c.status === 'Active' && (
                            <button
                              type="button"
                              onClick={() => handleToggleCampaign(c._id)}
                              className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                                isJoined
                                  ? 'bg-white border border-slate-300 text-slate-800 hover:bg-slate-50'
                                  : 'bg-blue-900 text-white hover:bg-blue-800'
                              }`}
                            >
                              {isJoined ? 'Leave Campaign' : 'Participate'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Update NGO Task Progress Modal */}
      <Modal
        open={progressModal.open}
        onClose={() => setProgressModal({ ...progressModal, open: false })}
        title="Update NGO Rescue Task Progress"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Task Status</label>
            <select
              value={progressModal.status}
              onChange={(e) => setProgressModal({ ...progressModal, status: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Progress Notes</label>
            <textarea
              rows={3}
              value={progressModal.notes}
              onChange={(e) => setProgressModal({ ...progressModal, notes: e.target.value })}
              placeholder="Share rescue update, supplies delivered, or blockers..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setProgressModal({ ...progressModal, open: false })}
              className="px-4 py-2 text-sm bg-white border border-slate-200 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleTaskStatus(progressModal.task._id, progressModal.status, progressModal.notes)}
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg cursor-pointer"
            >
              Save Update
            </button>
          </div>
        </div>
      </Modal>

      {/* Missing Person Sighting Modal */}
      <Modal
        open={sightingModal.open}
        onClose={() => setSightingModal({ ...sightingModal, open: false })}
        title={`Update Report: ${sightingModal.person?.name || ''}`}
      >
        <form onSubmit={handleUpdateSighting} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
            <select
              value={sightingModal.status}
              onChange={(e) => setSightingModal({ ...sightingModal, status: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="Missing">Missing</option>
              <option value="Found">Found</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Sighting / Location Notes</label>
            <textarea
              rows={3}
              value={sightingModal.notes}
              onChange={(e) => setSightingModal({ ...sightingModal, notes: e.target.value })}
              placeholder="Where was the person seen or located?"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setSightingModal({ ...sightingModal, open: false })}
              className="px-4 py-2 text-sm bg-white border border-slate-200 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg cursor-pointer"
            >
              Save Update
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
