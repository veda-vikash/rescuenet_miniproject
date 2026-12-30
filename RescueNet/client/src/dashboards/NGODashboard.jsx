import { useEffect, useState, useCallback } from 'react';
import { toast } from 'react-toastify';
import {
  LayoutDashboard,
  HeartHandshake,
  PackageOpen,
  IndianRupee,
  Mail,
  Send,
  Users,
  Plus,
  Trash2,
  CheckCircle,
  ClipboardList,
  Map as MapIcon,
  UserPlus,
  Sparkles,
  UserSearch,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import DashboardLayout from '../layouts/DashboardLayout';
import DisasterMap from '../components/DisasterMap';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import api, { UPLOADS_BASE } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

export default function NGODashboard() {
  const { user } = useAuth();
  const { liveEvents } = useSocket();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [campaigns, setCampaigns] = useState([]);
  const [aidRequests, setAidRequests] = useState([]);
  const [allocatedTasks, setAllocatedTasks] = useState([]);
  const [donations, setDonations] = useState([]);
  const [volunteersList, setVolunteersList] = useState([]);
  const [citizensList, setCitizensList] = useState([]);
  const [recipientsList, setRecipientsList] = useState([]);
  const [sosMarkers, setSosMarkers] = useState([]);
  const [shelters, setShelters] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [missingPersons, setMissingPersons] = useState([]);
  const [pythonAnalytics, setPythonAnalytics] = useState(null);

  // Allocate Volunteer Modal (for AidRequest or Custom Task)
  const [allocateModal, setAllocateModal] = useState({
    open: false,
    aid: null,
    volunteerId: '',
    notes: '',
    recommendations: [],
    loadingRecs: false,
    pythonPowered: false,
  });

  const [customTaskModal, setCustomTaskModal] = useState(false);
  const [customTaskForm, setCustomTaskForm] = useState({
    title: '',
    description: '',
    priority: 'High',
    assignedVolunteer: '',
    address: '',
  });

  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailForm, setEmailForm] = useState({
    targetType: 'all_volunteers',
    campaignId: '',
    recipientId: '',
    subject: '',
    message: '',
  });
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailResult, setEmailResult] = useState(null);

  const [campaignModal, setCampaignModal] = useState(false);
  const [donationModal, setDonationModal] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState({ open: false, type: '', id: null });

  const [campaignForm, setCampaignForm] = useState({
    title: '',
    description: '',
    location: '',
    requiredResources: '',
    targetAmount: 100000,
    endDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
  });

  const [donationForm, setDonationForm] = useState({
    donorName: '',
    donationType: 'Monetary',
    amount: 0,
    quantity: '',
    distributionLocation: '',
    campaign: '',
    status: 'Available',
  });

  const fetchData = useCallback(async () => {
    try {
      const [cRes, aRes, tRes, dRes, vRes, citRes, sosRes, shRes, alRes, mpRes, pyRes] = await Promise.all([
        api.get(`/campaigns?ngoId=${user?._id}`),
        api.get('/aid-requests'),
        api.get('/tasks'),
        api.get('/donations'),
        api.get('/users?role=volunteer'),
        api.get('/users?role=citizen'),
        api.get('/sos/map'),
        api.get('/shelters'),
        api.get('/alerts?activeOnly=true'),
        api.get('/missing-persons'),
        api.get('/python/analytics').catch(() => ({ data: null })),
      ]);
      setCampaigns(cRes.data || []);
      setAidRequests(aRes.data || []);
      setAllocatedTasks(tRes.data || []);
      setDonations(dRes.data || []);
      setVolunteersList(vRes.data || []);
      setCitizensList(citRes.data || []);
      setRecipientsList([...(vRes.data || []), ...(citRes.data || [])]);
      setSosMarkers(sosRes.data || []);
      setShelters(shRes.data || []);
      setAlerts(alRes.data || []);
      setMissingPersons(mpRes.data || []);
      setPythonAnalytics(pyRes.data || null);
    } catch {
      toast.error('Failed to load NGO dashboard data');
    } finally {
      setLoading(false);
    }
  }, [user?._id]);

  useEffect(() => {
    fetchData();
  }, [fetchData, liveEvents]);

  const handleCreateCampaign = async (e) => {
    e.preventDefault();
    try {
      await api.post('/campaigns', campaignForm);
      toast.success('Relief campaign created!');
      setCampaignModal(false);
      setCampaignForm({
        title: '',
        description: '',
        location: '',
        requiredResources: '',
        targetAmount: 100000,
        endDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
      });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create campaign');
    }
  };

  const handleToggleCampaignStatus = async (c) => {
    try {
      const nextStatus = c.status === 'Active' ? 'Completed' : 'Active';
      await api.put(`/campaigns/${c._id}`, { status: nextStatus });
      toast.success(`Campaign marked as ${nextStatus}`);
      fetchData();
    } catch {
      toast.error('Failed to update campaign');
    }
  };

  // NGO helps user directly
  const handleAidUpdate = async (aidId, status, assignDirect = false) => {
    try {
      await api.put(`/aid-requests/${aidId}`, {
        status,
        ...(assignDirect ? { assignedTo: user._id, workMode: 'ngo_direct' } : {}),
      });
      toast.success(`User request updated to ${status}`);
      fetchData();
    } catch {
      toast.error('Failed to update aid request');
    }
  };

  // Open Allocate Work to Volunteer modal with Python AI Volunteer Recommendations
  const openAllocateModal = async (aid) => {
    setAllocateModal({
      open: true,
      aid,
      volunteerId: volunteersList[0]?._id || '',
      notes: '',
      recommendations: [],
      loadingRecs: true,
      pythonPowered: false,
    });
    try {
      const res = await api.post('/python/recommend-volunteers', {
        location: aid.location || { lat: 13.0827, lng: 80.2707 },
        category: aid.category,
        urgency: aid.urgency,
      });
      const recs = res.data?.recommendations || [];
      setAllocateModal((prev) => ({
        ...prev,
        recommendations: recs,
        volunteerId: recs[0]?._id || prev.volunteerId,
        loadingRecs: false,
        pythonPowered: Boolean(res.data?.pythonPowered),
      }));
    } catch {
      setAllocateModal((prev) => ({ ...prev, loadingRecs: false }));
    }
  };

  const handleAllocateToVolunteer = async (e) => {
    e.preventDefault();
    if (!allocateModal.volunteerId) {
      toast.error('Please select a volunteer');
      return;
    }
    try {
      await api.put(`/aid-requests/${allocateModal.aid._id}`, {
        action: 'allocate_volunteer',
        volunteerId: allocateModal.volunteerId,
        notes: allocateModal.notes,
      });
      toast.success('Work allocated to Volunteer and RescueTask created!');
      setAllocateModal({
        open: false,
        aid: null,
        volunteerId: '',
        notes: '',
        recommendations: [],
        loadingRecs: false,
        pythonPowered: false,
      });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to allocate work to volunteer');
    }
  };

  const handleCreateCustomTask = async (e) => {
    e.preventDefault();
    try {
      await api.post('/tasks', {
        title: customTaskForm.title,
        description: customTaskForm.description,
        priority: customTaskForm.priority,
        assignedVolunteer: customTaskForm.assignedVolunteer,
        location: {
          lat: 13.0827,
          lng: 80.2707,
          address: customTaskForm.address,
        },
      });
      toast.success('Work allocated to volunteer!');
      setCustomTaskModal(false);
      setCustomTaskForm({ title: '', description: '', priority: 'High', assignedVolunteer: '', address: '' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to allocate task');
    }
  };

  const handleCreateDonation = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...donationForm };
      if (!payload.campaign) delete payload.campaign;
      await api.post('/donations', payload);
      toast.success('Donation recorded successfully!');
      setDonationModal(false);
      setDonationForm({
        donorName: '',
        donationType: 'Monetary',
        amount: 0,
        quantity: '',
        distributionLocation: '',
        campaign: '',
        status: 'Available',
      });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record donation');
    }
  };

  const handleDonationStatus = async (id, status) => {
    try {
      await api.put(`/donations/${id}`, { status });
      toast.success(`Resource marked as ${status}`);
      fetchData();
    } catch {
      toast.error('Failed to update donation');
    }
  };

  const handleDeleteConfirm = async () => {
    try {
      if (confirmDelete.type === 'campaign') {
        await api.delete(`/campaigns/${confirmDelete.id}`);
        toast.success('Campaign deleted');
      } else if (confirmDelete.type === 'donation') {
        await api.delete(`/donations/${confirmDelete.id}`);
        toast.success('Donation record deleted');
      }
      setConfirmDelete({ open: false, type: '', id: null });
      fetchData();
    } catch {
      toast.error('Delete failed');
    }
  };

  const openQuickEmail = ({ targetType, campaignId = '', recipientId = '', subject = '' }) => {
    setEmailResult(null);
    setEmailForm({
      targetType,
      campaignId,
      recipientId,
      subject,
      message: '',
    });
    setEmailModalOpen(true);
  };

  const handleSendEmail = async (e) => {
    e.preventDefault();
    setSendingEmail(true);
    setEmailResult(null);
    try {
      const res = await api.post('/notifications/email', emailForm);
      setEmailResult(res.data);
      toast.success(res.data.message || 'Email notification sent!');
      setEmailForm((prev) => ({ ...prev, subject: '', message: '' }));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send email notification');
    } finally {
      setSendingEmail(false);
    }
  };

  const handleMarkMissingFound = async (id) => {
    try {
      await api.put(`/missing-persons/${id}`, { status: 'Found', isVerified: true });
      toast.success('Missing person marked as Found!');
      fetchData();
    } catch {
      toast.error('Failed to update status');
    }
  };

  const pendingAid = aidRequests.filter((a) => a.status !== 'Delivered').length;
  const totalMonetary = donations
    .filter((d) => d.donationType === 'Monetary')
    .reduce((sum, d) => sum + (Number(d.amount) || 0), 0);

  const donationChartData = ['Monetary', 'Food', 'Water', 'Medicine', 'Clothing', 'Emergency Kits'].map((type) => ({
    name: type,
    count: donations.filter((d) => d.donationType === type).length,
  }));

  const navItems = [
    { id: 'overview', label: 'Overview & Python AI', icon: LayoutDashboard },
    { id: 'aid', label: 'User Help Requests', icon: PackageOpen, badge: pendingAid },
    { id: 'allocations', label: 'Allocate Work to Volunteers', icon: ClipboardList, badge: allocatedTasks.filter((t) => t.status !== 'Completed').length },
    { id: 'map', label: 'Live Relief Map', icon: MapIcon },
    { id: 'volunteers', label: 'Volunteers Directory', icon: Users, badge: volunteersList.length },
    { id: 'missing', label: 'Missing Persons', icon: UserSearch },
    { id: 'campaigns', label: 'Relief Campaigns', icon: HeartHandshake },
    { id: 'donations', label: 'Donations & Resources', icon: IndianRupee },
    { id: 'email', label: 'Email Notifications', icon: Mail },
  ];

  return (
    <DashboardLayout title="NGO Relief Coordination Dashboard" navItems={navItems} activeTab={activeTab} onTabChange={setActiveTab}>
      {loading ? (
        <LoadingSpinner label="Loading NGO operations..." />
      ) : (
        <div className="space-y-6 bg-white">
          {!user?.isVerified && (
            <div className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 rounded-xl text-xs font-medium">
              Your NGO account is pending administrator verification. You can still manage user requests, allocate volunteers, and run campaigns.
            </div>
          )}

          {/* OVERVIEW & PYTHON ANALYTICS */}
          {activeTab === 'overview' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                  <p className="text-xs font-semibold text-slate-500">User Help Requests</p>
                  <p className="text-3xl font-extrabold text-red-600 mt-2">{pendingAid}</p>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                  <p className="text-xs font-semibold text-slate-500">Allocated to Volunteers</p>
                  <p className="text-3xl font-extrabold text-blue-900 mt-2">{allocatedTasks.length}</p>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                  <p className="text-xs font-semibold text-slate-500">Registered Volunteers</p>
                  <p className="text-3xl font-extrabold text-emerald-600 mt-2">{volunteersList.length}</p>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                  <p className="text-xs font-semibold text-slate-500">Monetary Donations</p>
                  <p className="text-3xl font-extrabold text-slate-900 mt-2">₹{totalMonetary.toLocaleString()}</p>
                </div>
              </div>

              {pythonAnalytics && (
                <div className="bg-white rounded-2xl border border-blue-200 p-6 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-blue-900" /> Python FastAPI Demand & Shelter Analytics
                    </h3>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-900 border border-blue-200">
                      {pythonAnalytics.pythonPowered ? 'Live Python FastAPI Connected' : 'Local Fallback Active'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                    <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                      <p className="text-slate-500">Top User Demand</p>
                      <p className="text-lg font-extrabold text-blue-900 mt-1">{pythonAnalytics.summary?.topDemandCategory}</p>
                    </div>
                    <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                      <p className="text-slate-500">Critical Pending</p>
                      <p className="text-lg font-extrabold text-red-600 mt-1">{pythonAnalytics.summary?.criticalPendingRequests}</p>
                    </div>
                    <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                      <p className="text-slate-500">Shelter Beds Available</p>
                      <p className="text-lg font-extrabold text-emerald-600 mt-1">
                        {pythonAnalytics.summary?.shelterAvailableBeds} / {pythonAnalytics.summary?.shelterCapacity}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
                      <p className="text-slate-500">Shelter Occupancy</p>
                      <p className="text-lg font-extrabold text-slate-900 mt-1">{pythonAnalytics.summary?.shelterOccupancyPercent}%</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                <h3 className="text-base font-bold text-slate-900 mb-4">Resource & Donation Breakdown</h3>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={donationChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#dc2626" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}

          {/* USER HELP REQUESTS (HELP USER DIRECTLY OR ALLOCATE TO VOLUNTEER) */}
          {activeTab === 'aid' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">User Help Requirements (Food, Cloth, Shelter, Medicine)</h3>
                  <p className="text-xs text-slate-500">
                    Either help the user directly as an NGO or allocate the work to a Volunteer (with Python AI matching).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openQuickEmail({ targetType: 'all_citizens', subject: 'Relief Distribution & Aid Update' })}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-900 hover:bg-blue-800 text-white text-sm font-semibold rounded-xl cursor-pointer"
                >
                  <Mail className="w-4 h-4" /> Email All Users
                </button>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
                {aidRequests.length === 0 ? (
                  <div className="p-6"><EmptyState title="No user aid requests" /></div>
                ) : (
                  <table className="w-full text-sm text-left">
                    <thead className="bg-white text-xs uppercase text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3">User</th>
                        <th className="px-4 py-3">Requirement & Qty</th>
                        <th className="px-4 py-3">Location</th>
                        <th className="px-4 py-3">Urgency / AI</th>
                        <th className="px-4 py-3">Status & Assignee</th>
                        <th className="px-4 py-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {aidRequests.map((aid) => (
                        <tr key={aid._id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">{aid.citizen?.name}</p>
                            <p className="text-xs text-slate-500">{aid.citizen?.phone}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">{aid.category}</p>
                            <p className="text-xs text-slate-600">{aid.quantity}</p>
                            <p className="text-[11px] text-slate-500 mt-0.5 max-w-xs">{aid.description}</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">{aid.location?.address}</td>
                          <td className="px-4 py-3 space-y-1">
                            <StatusBadge status={aid.urgency} />
                            {aid.aiAnalysis?.priorityScore && (
                              <p className="text-[11px] font-semibold text-blue-900">
                                AI Score: {aid.aiAnalysis.priorityScore}/100
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3 space-y-1">
                            <StatusBadge status={aid.status} />
                            {aid.assignedVolunteer && (
                              <p className="text-[11px] text-blue-900 font-medium">
                                Vol: {aid.assignedVolunteer.name}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1.5">
                              {aid.status === 'Pending' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openAllocateModal(aid)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-900 hover:bg-blue-800 text-white text-xs rounded-lg font-semibold cursor-pointer"
                                  >
                                    <UserPlus className="w-3 h-3" /> Allocate Volunteer
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleAidUpdate(aid._id, 'Assigned', true)}
                                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs rounded-lg font-semibold cursor-pointer"
                                  >
                                    Help User Directly
                                  </button>
                                </>
                              )}
                              {aid.status === 'Assigned' && (
                                <button
                                  type="button"
                                  onClick={() => handleAidUpdate(aid._id, 'In Transit')}
                                  className="px-2.5 py-1 bg-purple-700 text-white text-xs rounded-lg font-semibold cursor-pointer"
                                >
                                  Dispatch
                                </button>
                              )}
                              {aid.status === 'In Transit' && (
                                <button
                                  type="button"
                                  onClick={() => handleAidUpdate(aid._id, 'Delivered')}
                                  className="px-2.5 py-1 bg-emerald-600 text-white text-xs rounded-lg font-semibold cursor-pointer"
                                >
                                  Mark Delivered
                                </button>
                              )}
                              {aid.citizen?._id && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    openQuickEmail({
                                      targetType: 'specific_user',
                                      recipientId: aid.citizen._id,
                                      subject: `Update on your ${aid.category} request`,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs rounded-lg font-semibold cursor-pointer"
                                >
                                  <Mail className="w-3 h-3" /> Email
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* VOLUNTEER WORK ALLOCATION TRACKER */}
          {activeTab === 'allocations' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Work Allocated to Volunteers</h3>
                  <p className="text-xs text-slate-500">
                    Track tasks your NGO assigned to volunteers or create a new custom assignment.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCustomTaskForm((prev) => ({ ...prev, assignedVolunteer: volunteersList[0]?._id || '' }));
                    setCustomTaskModal(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-900 hover:bg-blue-800 text-white text-sm font-semibold rounded-xl cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Allocate Custom Task
                </button>
              </div>

              {allocatedTasks.length === 0 ? (
                <EmptyState
                  title="No work allocated to volunteers yet"
                  description="Go to User Help Requests or click 'Allocate Custom Task' to assign work to a volunteer."
                />
              ) : (
                <div className="space-y-3">
                  {allocatedTasks.map((t) => (
                    <div key={t._id} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-bold text-slate-900">{t.title}</h4>
                          <StatusBadge status={t.priority} />
                          <StatusBadge status={t.status} />
                        </div>
                        <p className="text-xs text-slate-600">{t.description}</p>
                        <p className="text-xs text-slate-500">
                          Volunteer: <span className="font-semibold text-blue-900">{t.assignedVolunteer?.name}</span> ({t.assignedVolunteer?.phone}) • {t.location?.address}
                        </p>
                        {t.progressNotes && (
                          <p className="text-xs text-emerald-700 font-medium">Volunteer Update: {t.progressNotes}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* LIVE RELIEF MAP */}
          {activeTab === 'map' && (
            <div className="space-y-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200">
                <h3 className="text-lg font-bold text-slate-900">Live User Requirements, SOS & Shelters Map</h3>
                <p className="text-xs text-slate-500">
                  Click any blue REQ marker to see what Food, Clothing, or Shelter the user asked for, then Help User Directly or Allocate to Volunteer.
                </p>
              </div>
              <DisasterMap
                sosList={sosMarkers}
                shelters={shelters}
                alerts={alerts}
                aidRequests={aidRequests}
                missingPersons={missingPersons}
                onAidDirectHelp={(aid) => handleAidUpdate(aid._id, 'Assigned', true)}
                onAidAllocate={openAllocateModal}
                height="520px"
              />
            </div>
          )}

          {/* VOLUNTEERS DIRECTORY */}
          {activeTab === 'volunteers' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Registered Volunteers</h3>
                  <p className="text-xs text-slate-500">Coordinate and send email notifications directly to field volunteers.</p>
                </div>
                <button
                  type="button"
                  onClick={() => openQuickEmail({ targetType: 'all_volunteers', subject: 'Volunteer Relief Coordination Update' })}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-900 hover:bg-blue-800 text-white text-sm font-semibold rounded-xl cursor-pointer"
                >
                  <Mail className="w-4 h-4" /> Email All Volunteers
                </button>
              </div>

              {volunteersList.length === 0 ? (
                <EmptyState title="No volunteers found" />
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-white text-xs uppercase text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3">Volunteer</th>
                        <th className="px-4 py-3">Contact</th>
                        <th className="px-4 py-3">Skills</th>
                        <th className="px-4 py-3">Availability</th>
                        <th className="px-4 py-3">Notify</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {volunteersList.map((v) => (
                        <tr key={v._id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3 font-semibold text-slate-900">{v.name}</td>
                          <td className="px-4 py-3 text-xs text-slate-600">
                            <p>{v.email}</p>
                            <p>{v.phone}</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">
                            {v.skills?.length ? v.skills.join(', ') : 'General Support'}
                          </td>
                          <td className="px-4 py-3"><StatusBadge status={v.availability || 'available'} /></td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() =>
                                openQuickEmail({
                                  targetType: 'specific_user',
                                  recipientId: v._id,
                                  subject: `Task / Relief Update for ${v.name}`,
                                })
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                            >
                              <Mail className="w-3.5 h-3.5" /> Send Email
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

          {/* MISSING PERSONS */}
          {activeTab === 'missing' && (
            <div className="space-y-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200">
                <h3 className="text-lg font-bold text-slate-900">Missing Person Reports</h3>
                <p className="text-xs text-slate-500">Coordinate missing person rescue and mark individuals found.</p>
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
                        <p className="text-xs text-blue-900 font-semibold">Contact: {m.contactNumber}</p>
                        {m.status === 'Missing' && (
                          <button
                            type="button"
                            onClick={() => handleMarkMissingFound(m._id)}
                            className="w-full mt-2 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                          >
                            Verify & Mark Found
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* RELIEF CAMPAIGNS */}
          {activeTab === 'campaigns' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between bg-white p-5 rounded-2xl border border-slate-200">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Relief Campaigns</h3>
                  <p className="text-xs text-slate-500">Launch campaigns and coordinate participating volunteers.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setCampaignModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-900 hover:bg-blue-800 text-white text-sm font-semibold rounded-xl cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> New Campaign
                </button>
              </div>

              {campaigns.length === 0 ? (
                <EmptyState title="No campaigns created" description="Create your first relief campaign to mobilize volunteers and donations." />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {campaigns.map((c) => {
                    const progress = c.targetAmount > 0 ? Math.min(100, Math.round((c.raisedAmount / c.targetAmount) * 100)) : 0;
                    return (
                      <div key={c._id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-lg font-bold text-slate-900">{c.title}</h4>
                          <StatusBadge status={c.status} />
                        </div>
                        <p className="text-xs text-slate-600">{c.description}</p>
                        <p className="text-xs font-medium text-slate-700">Location: {c.location}</p>
                        <div>
                          <div className="flex justify-between text-xs font-semibold mb-1">
                            <span>Raised: ₹{c.raisedAmount?.toLocaleString()}</span>
                            <span>Target: ₹{c.targetAmount?.toLocaleString()} ({progress}%)</span>
                          </div>
                          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-600" style={{ width: `${progress}%` }} />
                          </div>
                        </div>
                        <div className="text-xs text-slate-600">
                          <span className="font-semibold">Volunteers ({c.volunteers?.length || 0}): </span>
                          {c.volunteers?.map((v) => v.name).join(', ') || 'None yet'}
                        </div>
                        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() =>
                              openQuickEmail({
                                targetType: 'campaign_volunteers',
                                campaignId: c._id,
                                subject: `Campaign Update: ${c.title}`,
                              })
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-blue-50 text-blue-900 hover:bg-blue-100 rounded-lg cursor-pointer"
                          >
                            <Mail className="w-3.5 h-3.5" /> Email Volunteers
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleCampaignStatus(c)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
                          >
                            <CheckCircle className="w-3.5 h-3.5" />
                            Mark {c.status === 'Active' ? 'Completed' : 'Active'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete({ open: true, type: 'campaign', id: c._id })}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* DONATIONS */}
          {activeTab === 'donations' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between bg-white p-5 rounded-2xl border border-slate-200">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Donation & Resource Inventory</h3>
                  <p className="text-xs text-slate-500">Record monetary and material donations and track relief distribution.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDonationModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-xl cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Donation
                </button>
              </div>

              {donations.length === 0 ? (
                <EmptyState title="No donations recorded" />
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-white text-xs uppercase text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3">Donor</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Amount / Qty</th>
                        <th className="px-4 py-3">Distribution Hub</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Update</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {donations.map((d) => (
                        <tr key={d._id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3 font-semibold text-slate-900">{d.donorName}</td>
                          <td className="px-4 py-3 text-xs">{d.donationType}</td>
                          <td className="px-4 py-3 text-xs font-semibold">
                            {d.donationType === 'Monetary' ? `₹${d.amount?.toLocaleString()}` : d.quantity}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">{d.distributionLocation}</td>
                          <td className="px-4 py-3"><StatusBadge status={d.status} /></td>
                          <td className="px-4 py-3 flex items-center gap-2">
                            <select
                              value={d.status}
                              onChange={(e) => handleDonationStatus(d._id, e.target.value)}
                              className="px-2 py-1 border border-slate-300 rounded-lg text-xs bg-white"
                            >
                              <option value="Available">Available</option>
                              <option value="Partially Distributed">Partially Distributed</option>
                              <option value="Distributed">Distributed</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => setConfirmDelete({ open: true, type: 'donation', id: d._id })}
                              className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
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

          {/* EMAIL */}
          {activeTab === 'email' && (
            <div className="max-w-2xl bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Mail className="w-5 h-5 text-blue-900" /> Send Email Notification
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Send email and in-app notifications directly to volunteers or users.
                </p>
              </div>

              <form onSubmit={handleSendEmail} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Target Recipients</label>
                  <select
                    value={emailForm.targetType}
                    onChange={(e) => setEmailForm({ ...emailForm, targetType: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="all_volunteers">All Registered Volunteers</option>
                    <option value="all_citizens">All Registered Users</option>
                    <option value="campaign_volunteers">Volunteers in a Specific Campaign</option>
                    <option value="specific_user">Specific Volunteer or User</option>
                  </select>
                </div>

                {emailForm.targetType === 'campaign_volunteers' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Select Campaign</label>
                    <select
                      required
                      value={emailForm.campaignId}
                      onChange={(e) => setEmailForm({ ...emailForm, campaignId: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      <option value="">-- Choose Campaign --</option>
                      {campaigns.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.title} ({c.volunteers?.length || 0} volunteers)
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {emailForm.targetType === 'specific_user' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Select Volunteer or User</label>
                    <select
                      required
                      value={emailForm.recipientId}
                      onChange={(e) => setEmailForm({ ...emailForm, recipientId: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      <option value="">-- Choose Recipient --</option>
                      {recipientsList.map((r) => (
                        <option key={r._id} value={r._id}>
                          {r.name} ({r.role.toUpperCase()}) — {r.email}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email Subject</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Urgent Relief Dispatch Schedule"
                    value={emailForm.subject}
                    onChange={(e) => setEmailForm({ ...emailForm, subject: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Message</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Write instructions, relief pickup details, or emergency updates..."
                    value={emailForm.message}
                    onChange={(e) => setEmailForm({ ...emailForm, message: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={sendingEmail}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-900 hover:bg-blue-800 text-white text-sm font-semibold rounded-xl disabled:opacity-60 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  {sendingEmail ? 'Sending Emails...' : 'Send Email Notification'}
                </button>
              </form>

              {emailResult && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs space-y-2">
                  <p className="font-bold text-emerald-900">
                    {emailResult.message} (Mode: {emailResult.mode})
                  </p>
                  {emailResult.previewUrls?.length > 0 && (
                    <div className="space-y-1">
                      <p className="font-semibold text-slate-700">Test Email Previews:</p>
                      {emailResult.previewUrls.map((p) => (
                        <div key={p.email}>
                          <span className="font-medium">{p.email}: </span>
                          <a href={p.previewUrl} target="_blank" rel="noreferrer" className="text-blue-900 underline">
                            View Email Preview
                          </a>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ALLOCATE WORK TO VOLUNTEER MODAL (WITH PYTHON AI MATCHING) */}
      <Modal
        open={allocateModal.open}
        onClose={() => setAllocateModal({ ...allocateModal, open: false })}
        title="Allocate User Request to Volunteer"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleAllocateToVolunteer} className="space-y-4">
          {allocateModal.aid && (
            <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-xs space-y-1">
              <p className="font-bold text-slate-900">
                Requirement: {allocateModal.aid.category} — {allocateModal.aid.quantity}
              </p>
              <p className="text-slate-600">{allocateModal.aid.description}</p>
              <p className="text-slate-500">Location: {allocateModal.aid.location?.address}</p>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-700">Select Volunteer</label>
              <span className="text-[11px] font-semibold text-blue-900 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                {allocateModal.loadingRecs
                  ? 'Scoring with Python AI...'
                  : allocateModal.pythonPowered
                  ? 'Ranked by Python AI'
                  : 'Ranked by Availability'}
              </span>
            </div>

            {allocateModal.recommendations.length > 0 ? (
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {allocateModal.recommendations.map((rec) => (
                  <label
                    key={rec._id}
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer ${
                      allocateModal.volunteerId === rec._id
                        ? 'border-blue-900 bg-blue-50/40'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="radio"
                        name="volunteerId"
                        checked={allocateModal.volunteerId === rec._id}
                        onChange={() => setAllocateModal((prev) => ({ ...prev, volunteerId: rec._id }))}
                      />
                      <div>
                        <p className="text-xs font-bold text-slate-900">{rec.name}</p>
                        <p className="text-[11px] text-slate-500">{rec.reason}</p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-blue-900 text-white text-[11px] font-bold">
                      {rec.matchScore}% Match
                    </span>
                  </label>
                ))}
              </div>
            ) : (
              <select
                required
                value={allocateModal.volunteerId}
                onChange={(e) => setAllocateModal((prev) => ({ ...prev, volunteerId: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="">-- Choose Volunteer --</option>
                {volunteersList.map((v) => (
                  <option key={v._id} value={v._id}>
                    {v.name} ({v.availability})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Instructions for Volunteer (optional)</label>
            <textarea
              rows={2}
              value={allocateModal.notes}
              onChange={(e) => setAllocateModal((prev) => ({ ...prev, notes: e.target.value }))}
              placeholder="Pickup hub, contact details, or delivery instructions..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setAllocateModal({ ...allocateModal, open: false })}
              className="px-4 py-2 text-sm bg-white border border-slate-200 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg cursor-pointer">
              Allocate to Volunteer
            </button>
          </div>
        </form>
      </Modal>

      {/* CUSTOM VOLUNTEER TASK MODAL */}
      <Modal open={customTaskModal} onClose={() => setCustomTaskModal(false)} title="Allocate Custom Task to Volunteer">
        <form onSubmit={handleCreateCustomTask} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Task Title</label>
            <input
              type="text"
              required
              placeholder="e.g., Deliver 30 Food & Clothing Kits"
              value={customTaskForm.title}
              onChange={(e) => setCustomTaskForm({ ...customTaskForm, title: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assign Volunteer</label>
              <select
                required
                value={customTaskForm.assignedVolunteer}
                onChange={(e) => setCustomTaskForm({ ...customTaskForm, assignedVolunteer: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="">-- Select Volunteer --</option>
                {volunteersList.map((v) => (
                  <option key={v._id} value={v._id}>
                    {v.name} ({v.availability})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
              <select
                value={customTaskForm.priority}
                onChange={(e) => setCustomTaskForm({ ...customTaskForm, priority: e.target.value })}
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">Location / Address</label>
            <input
              type="text"
              required
              value={customTaskForm.address}
              onChange={(e) => setCustomTaskForm({ ...customTaskForm, address: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Task Description</label>
            <textarea
              rows={3}
              required
              value={customTaskForm.description}
              onChange={(e) => setCustomTaskForm({ ...customTaskForm, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setCustomTaskModal(false)} className="px-4 py-2 text-sm bg-white border border-slate-200 rounded-lg cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-blue-900 rounded-lg cursor-pointer">
              Allocate Work
            </button>
          </div>
        </form>
      </Modal>

      {/* NEW CAMPAIGN MODAL */}
      <Modal open={campaignModal} onClose={() => setCampaignModal(false)} title="Create Relief Campaign">
        <form onSubmit={handleCreateCampaign} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Campaign Title</label>
            <input
              type="text"
              required
              value={campaignForm.title}
              onChange={(e) => setCampaignForm({ ...campaignForm, title: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Location</label>
            <input
              type="text"
              required
              value={campaignForm.location}
              onChange={(e) => setCampaignForm({ ...campaignForm, location: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Amount (₹)</label>
              <input
                type="number"
                required
                min={0}
                value={campaignForm.targetAmount}
                onChange={(e) => setCampaignForm({ ...campaignForm, targetAmount: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">End Date</label>
              <input
                type="date"
                required
                value={campaignForm.endDate}
                onChange={(e) => setCampaignForm({ ...campaignForm, endDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Required Resources (comma separated)</label>
            <input
              type="text"
              placeholder="Food Packets, Blankets, Water"
              value={campaignForm.requiredResources}
              onChange={(e) => setCampaignForm({ ...campaignForm, requiredResources: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
            <textarea
              rows={3}
              required
              value={campaignForm.description}
              onChange={(e) => setCampaignForm({ ...campaignForm, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setCampaignModal(false)} className="px-4 py-2 text-sm bg-white border border-slate-200 rounded-lg cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-blue-900 rounded-lg cursor-pointer">
              Launch Campaign
            </button>
          </div>
        </form>
      </Modal>

      {/* NEW DONATION MODAL */}
      <Modal open={donationModal} onClose={() => setDonationModal(false)} title="Record Donation / Resource">
        <form onSubmit={handleCreateDonation} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Donor Name</label>
            <input
              type="text"
              required
              value={donationForm.donorName}
              onChange={(e) => setDonationForm({ ...donationForm, donorName: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Donation Type</label>
              <select
                value={donationForm.donationType}
                onChange={(e) => setDonationForm({ ...donationForm, donationType: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="Monetary">Monetary</option>
                <option value="Food">Food</option>
                <option value="Water">Water</option>
                <option value="Medicine">Medicine</option>
                <option value="Clothing">Clothing</option>
                <option value="Emergency Kits">Emergency Kits</option>
                <option value="Other">Other</option>
              </select>
            </div>
            {donationForm.donationType === 'Monetary' ? (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Amount (₹)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={donationForm.amount}
                  onChange={(e) => setDonationForm({ ...donationForm, amount: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity / Units</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., 200 Kits"
                  value={donationForm.quantity}
                  onChange={(e) => setDonationForm({ ...donationForm, quantity: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
              </div>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Link to Campaign (Optional)</label>
            <select
              value={donationForm.campaign}
              onChange={(e) => setDonationForm({ ...donationForm, campaign: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="">General Relief Fund</option>
              {campaigns.map((c) => (
                <option key={c._id} value={c._id}>{c.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Distribution Location</label>
            <input
              type="text"
              required
              value={donationForm.distributionLocation}
              onChange={(e) => setDonationForm({ ...donationForm, distributionLocation: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setDonationModal(false)} className="px-4 py-2 text-sm bg-white border border-slate-200 rounded-lg cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-red-600 rounded-lg cursor-pointer">
              Save Record
            </button>
          </div>
        </form>
      </Modal>

      {/* QUICK EMAIL NOTIFICATION MODAL */}
      <Modal open={emailModalOpen} onClose={() => setEmailModalOpen(false)} title="Send Email Notification">
        <form onSubmit={handleSendEmail} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Target Group</label>
            <select
              value={emailForm.targetType}
              onChange={(e) => setEmailForm({ ...emailForm, targetType: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="all_volunteers">All Registered Volunteers</option>
              <option value="all_citizens">All Registered Users</option>
              <option value="campaign_volunteers">Campaign Volunteers</option>
              <option value="specific_user">Specific Volunteer or User</option>
            </select>
          </div>
          {emailForm.targetType === 'specific_user' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Recipient</label>
              <select
                required
                value={emailForm.recipientId}
                onChange={(e) => setEmailForm({ ...emailForm, recipientId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="">-- Choose Recipient --</option>
                {recipientsList.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.name} ({r.role.toUpperCase()}) — {r.email}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Subject</label>
            <input
              type="text"
              required
              value={emailForm.subject}
              onChange={(e) => setEmailForm({ ...emailForm, subject: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Message</label>
            <textarea
              rows={4}
              required
              value={emailForm.message}
              onChange={(e) => setEmailForm({ ...emailForm, message: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
          </div>
          {emailResult && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs space-y-1">
              <p className="font-bold text-emerald-900">{emailResult.message} (Mode: {emailResult.mode})</p>
              {emailResult.previewUrls?.map((p) => (
                <div key={p.email}>
                  <span>{p.email}: </span>
                  <a href={p.previewUrl} target="_blank" rel="noreferrer" className="text-blue-900 underline">
                    View Email Preview
                  </a>
                </div>
              ))}
            </div>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setEmailModalOpen(false)} className="px-4 py-2 text-sm bg-white border border-slate-200 rounded-lg cursor-pointer">
              Close
            </button>
            <button
              type="submit"
              disabled={sendingEmail}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-blue-900 rounded-lg cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              {sendingEmail ? 'Sending...' : 'Send Email'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmDelete.open}
        title="Confirm Deletion"
        message="Are you sure you want to permanently remove this record?"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setConfirmDelete({ open: false, type: '', id: null })}
      />
    </DashboardLayout>
  );
}
