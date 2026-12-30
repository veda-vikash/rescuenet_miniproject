import { useEffect, useState, useCallback } from 'react';
import { toast } from 'react-toastify';
import {
  LayoutDashboard,
  ShieldAlert,
  Building2,
  UserSearch,
  PackageOpen,
  MapPin,
  PhoneCall,
  AlertTriangle,
  Search,
  Plus,
  LocateFixed,
  Sparkles,
  Utensils,
  Shirt,
  Home,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import DisasterMap from '../components/DisasterMap';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import LoadingSpinner from '../components/LoadingSpinner';
import Modal from '../components/Modal';
import api, { UPLOADS_BASE } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useSocket } from '../context/SocketContext';
import { useGeolocation } from '../hooks/useGeolocation';

export default function CitizenDashboard() {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const { liveEvents } = useSocket();
  const { coords, setCoords, locating, geoError, detectLocation } = useGeolocation();

  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [alerts, setAlerts] = useState([]);
  const [shelters, setShelters] = useState([]);
  const [mySOS, setMySOS] = useState([]);
  const [missingPersons, setMissingPersons] = useState([]);
  const [aidRequests, setAidRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [shelterSearch, setShelterSearch] = useState('');
  const [missingSearch, setMissingSearch] = useState('');
  const [missingFilter, setMissingFilter] = useState('');

  // Modals
  const [sosModalOpen, setSosModalOpen] = useState(false);
  const [missingModalOpen, setMissingModalOpen] = useState(false);
  const [aidModalOpen, setAidModalOpen] = useState(false);

  const [aiPreview, setAiPreview] = useState(null);
  const [analyzingAi, setAnalyzingAi] = useState(false);

  const [sosForm, setSosForm] = useState({
    emergencyType: 'Flood Rescue',
    priority: 'Critical',
    contactNumber: user?.phone || '',
    description: '',
    address: user?.address || '',
  });

  const [missingForm, setMissingForm] = useState({
    name: '',
    age: '',
    gender: 'Male',
    lastSeenLocation: '',
    lastSeenDate: new Date().toISOString().slice(0, 10),
    description: '',
    contactNumber: user?.phone || '',
    photo: null,
  });

  const [aidForm, setAidForm] = useState({
    category: 'Food',
    quantity: '',
    urgency: 'High',
    targetAudience: 'Both',
    address: user?.address || '',
    description: '',
  });

  const fetchData = useCallback(async () => {
    try {
      const mpQuery = user?._id
        ? `/missing-persons?verifiedOnly=true&reportedBy=${user._id}`
        : '/missing-persons?verifiedOnly=true';
      const [aRes, sRes, sosRes, mRes, aidRes, nRes] = await Promise.all([
        api.get('/alerts?activeOnly=true'),
        api.get('/shelters'),
        api.get('/sos'),
        api.get(mpQuery),
        api.get('/aid-requests'),
        api.get('/notifications'),
      ]);
      setAlerts(aRes.data);
      setShelters(sRes.data);
      setMySOS(sosRes.data);
      setMissingPersons(mRes.data);
      setAidRequests(aidRes.data);
      setNotifications(nRes.data);
    } catch {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, [user?._id]);

  useEffect(() => {
    fetchData();
  }, [fetchData, liveEvents]);

  const handleFindNearestShelters = async () => {
    detectLocation();
    try {
      const res = await api.get(`/shelters?lat=${coords.lat}&lng=${coords.lng}&search=${encodeURIComponent(shelterSearch)}`);
      setShelters(res.data);
      toast.info('Shelters sorted by nearest distance');
    } catch {
      toast.error('Could not search shelters');
    }
  };

  const handleSearchShelters = async (e) => {
    e.preventDefault();
    try {
      const res = await api.get(`/shelters?search=${encodeURIComponent(shelterSearch)}`);
      setShelters(res.data);
    } catch {
      toast.error('Shelter search failed');
    }
  };

  const handleSubmitSOS = async (e) => {
    e.preventDefault();
    try {
      await api.post('/sos', {
        emergencyType: sosForm.emergencyType,
        priority: sosForm.priority,
        contactNumber: sosForm.contactNumber,
        description: sosForm.description,
        location: {
          lat: Number(coords.lat),
          lng: Number(coords.lng),
          address: sosForm.address,
        },
      });
      toast.success('Emergency SOS sent! Rescue teams have been alerted.');
      setSosModalOpen(false);
      setSosForm({ ...sosForm, description: '' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit SOS');
    }
  };

  const handleSubmitMissing = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      fd.append('name', missingForm.name);
      fd.append('age', missingForm.age);
      fd.append('gender', missingForm.gender);
      fd.append('lastSeenLocation', missingForm.lastSeenLocation);
      fd.append('lastSeenDate', missingForm.lastSeenDate);
      fd.append('description', missingForm.description);
      fd.append('contactNumber', missingForm.contactNumber);
      fd.append('lat', coords.lat);
      fd.append('lng', coords.lng);
      if (missingForm.photo) fd.append('photo', missingForm.photo);

      await api.post('/missing-persons', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Missing person report submitted and shared with NGOs & Volunteers.');
      setMissingModalOpen(false);
      setMissingForm({ ...missingForm, name: '', age: '', lastSeenLocation: '', description: '', photo: null });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit report');
    }
  };

  const handleAnalyzeWithPython = async () => {
    setAnalyzingAi(true);
    try {
      const res = await api.post('/python/analyze-request', {
        category: aidForm.category,
        quantity: aidForm.quantity,
        description: aidForm.description,
        urgency: aidForm.urgency,
      });
      setAiPreview(res.data);
    } catch {
      toast.error('Could not run Python AI triage preview');
    } finally {
      setAnalyzingAi(false);
    }
  };

  const handleSubmitAid = async (e) => {
    e.preventDefault();
    try {
      await api.post('/aid-requests', {
        category: aidForm.category,
        quantity: aidForm.quantity,
        urgency: aidForm.urgency,
        targetAudience: aidForm.targetAudience,
        description: aidForm.description,
        location: {
          lat: Number(coords.lat),
          lng: Number(coords.lng),
          address: aidForm.address,
        },
      });
      toast.success(`Help request for ${aidForm.category} sent to ${aidForm.targetAudience}!`);
      setAidModalOpen(false);
      setAiPreview(null);
      setAidForm({ ...aidForm, quantity: '', description: '' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit aid request');
    }
  };

  const openQuickAidModal = (category = 'Food') => {
    setAiPreview(null);
    setAidForm((prev) => ({ ...prev, category }));
    setAidModalOpen(true);
  };

  const navItems = [
    { id: 'overview', label: 'Overview & Quick Help', icon: LayoutDashboard },
    { id: 'aid', label: 'Request Food / Cloth / Shelter', icon: PackageOpen, badge: aidRequests.filter((a) => a.status !== 'Delivered').length },
    { id: 'shelters', label: 'Relief Map & Shelters', icon: Building2 },
    { id: 'missing', label: 'Missing Persons', icon: UserSearch },
  ];

  const filteredMissing = missingPersons.filter((m) => {
    const matchStatus = !missingFilter || m.status === missingFilter;
    const matchSearch =
      !missingSearch ||
      m.name.toLowerCase().includes(missingSearch.toLowerCase()) ||
      m.lastSeenLocation.toLowerCase().includes(missingSearch.toLowerCase());
    return matchStatus && matchSearch;
  });

  const workModeLabel = (aid) => {
    if (aid.workMode === 'ngo_allocated') return 'NGO Allocated to Volunteer';
    if (aid.workMode === 'ngo_direct') return 'NGO Direct Help';
    if (aid.workMode === 'volunteer_independent') return 'Volunteer Independent Help';
    return 'Waiting for NGO / Volunteer';
  };

  return (
    <DashboardLayout title="User Disaster Relief Dashboard" navItems={navItems} activeTab={activeTab} onTabChange={setActiveTab}>
      {loading ? (
        <LoadingSpinner label="Loading emergency feed..." />
      ) : (
        <div className="space-y-6 bg-white">
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <>
              {/* Clean White Hero Card + SOS + Quick Help Buttons */}
              <div className="bg-white text-slate-900 border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xs">
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-900 text-xs font-semibold">
                    User Relief Portal • Connected to NGOs & Volunteers
                  </div>
                  <h2 className="text-2xl font-extrabold text-slate-900">Welcome, {user?.name}</h2>
                  <p className="text-sm text-slate-600 max-w-xl">
                    Request immediate help for Food, Clothing, Shelter, or report Missing Persons on the map. Your requirements are sent directly to NGOs and Volunteers.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openQuickAidModal('Food')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Utensils className="w-3.5 h-3.5" /> Request Food
                    </button>
                    <button
                      type="button"
                      onClick={() => openQuickAidModal('Clothing')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs font-semibold cursor-pointer"
                    >
                      <Shirt className="w-3.5 h-3.5 text-blue-900" /> Request Clothing
                    </button>
                    <button
                      type="button"
                      onClick={() => openQuickAidModal('Shelter')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs font-semibold cursor-pointer"
                    >
                      <Home className="w-3.5 h-3.5 text-emerald-600" /> Request Shelter
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('shelters')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5" /> Request via Map
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    detectLocation();
                    setSosModalOpen(true);
                  }}
                  className="shrink-0 w-40 h-40 rounded-full bg-red-600 hover:bg-red-700 text-white font-extrabold flex flex-col items-center justify-center gap-1.5 shadow-lg border-4 border-red-200 sos-pulse transition cursor-pointer"
                >
                  <PhoneCall className="w-9 h-9" />
                  <span className="text-base tracking-wide">SEND SOS</span>
                  <span className="text-[11px] font-medium text-red-100">Tap for Emergency</span>
                </button>
              </div>

              {/* Active Disaster Alerts */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-red-600" /> Active Disaster Alerts
                  </h3>
                </div>
                {alerts.length === 0 ? (
                  <EmptyState title="No active disaster alerts" description="Your region currently has no active emergency advisories." />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {alerts.map((alert) => (
                      <div key={alert._id} className="p-4 rounded-xl border border-red-200 bg-red-50/40">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold uppercase text-red-700">{alert.disasterType}</span>
                          <StatusBadge status={alert.severity} />
                        </div>
                        <h4 className="font-bold text-slate-900 mt-1">
                          {lang === 'ta' && alert.titleTa
                            ? alert.titleTa
                            : lang === 'hi' && alert.titleHi
                            ? alert.titleHi
                            : alert.title}
                        </h4>
                        <p className="text-xs text-slate-600 mt-1">
                          {lang === 'ta' && alert.descriptionTa
                            ? alert.descriptionTa
                            : lang === 'hi' && alert.descriptionHi
                            ? alert.descriptionHi
                            : alert.description}
                        </p>
                        <p className="text-[11px] font-semibold text-slate-700 mt-2">Affected Area: {alert.affectedArea}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* My SOS Requests + Recent Notifications */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                  <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <ShieldAlert className="w-5 h-5 text-blue-900" /> My SOS Requests
                  </h3>
                  {mySOS.length === 0 ? (
                    <EmptyState title="No SOS requests submitted" description="Use the red SEND SOS button above if you need immediate emergency rescue." />
                  ) : (
                    <div className="space-y-3">
                      {mySOS.map((sos) => (
                        <div key={sos._id} className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900">{sos.emergencyType}</span>
                              <StatusBadge status={sos.priority} />
                            </div>
                            <p className="text-xs text-slate-600 mt-1">{sos.description}</p>
                            <p className="text-[11px] text-slate-500 mt-1">
                              Location: {sos.location?.address || `${sos.location?.lat}, ${sos.location?.lng}`}
                            </p>
                            {sos.assignedTo && (
                              <p className="text-xs text-blue-900 font-medium mt-1">
                                Assigned Team: {sos.assignedTo.organizationName || sos.assignedTo.name} ({sos.assignedTo.phone})
                              </p>
                            )}
                          </div>
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <StatusBadge status={sos.status} />
                            <span className="text-[10px] text-slate-400">
                              {new Date(sos.createdAt).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                  <h3 className="text-lg font-bold text-slate-900 mb-4">Recent Notifications</h3>
                  {notifications.length === 0 ? (
                    <EmptyState title="No notifications" description="Real-time updates will appear here." />
                  ) : (
                    <div className="space-y-3 max-h-80 overflow-y-auto">
                      {notifications.slice(0, 8).map((n) => (
                        <div key={n._id} className="p-3 rounded-xl bg-white border border-slate-200 text-xs">
                          <p className="font-bold text-slate-900">{n.title}</p>
                          <p className="text-slate-600 mt-0.5">{n.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* SHELTERS & INTERACTIVE RELIEF MAP TAB */}
          {activeTab === 'shelters' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
                <form onSubmit={handleSearchShelters} className="flex-1 flex gap-2 w-full">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={shelterSearch}
                      onChange={(e) => setShelterSearch(e.target.value)}
                      placeholder="Search shelters by name, locality, or facility..."
                      className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-900"
                    />
                  </div>
                  <button type="submit" className="px-4 py-2 bg-blue-900 text-white rounded-xl text-sm font-semibold hover:bg-blue-800 cursor-pointer">
                    Search
                  </button>
                </form>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleFindNearestShelters}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold cursor-pointer shrink-0"
                  >
                    <LocateFixed className="w-4 h-4" />
                    {locating ? 'Locating...' : 'Find Nearest Shelters'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openQuickAidModal('Food')}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-semibold cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    Request Help at Pin ({coords.lat.toFixed(3)}, {coords.lng.toFixed(3)})
                  </button>
                </div>
              </div>

              <DisasterMap
                sosList={mySOS}
                shelters={shelters}
                alerts={alerts}
                aidRequests={aidRequests}
                missingPersons={missingPersons}
                selectedLocation={coords}
                onSelectLocation={(pos) => {
                  setCoords(pos);
                  toast.info(`Map pin set to ${pos.lat}, ${pos.lng}. Click "Request Help at Pin" to submit a request here.`);
                }}
                height="430px"
              />

              {shelters.length === 0 ? (
                <EmptyState title="No shelters found" description="Try clearing your search filter." />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {shelters.map((s) => (
                    <div key={s._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-bold text-slate-900">{s.name}</h4>
                        <StatusBadge status={s.status} />
                      </div>
                      <p className="text-xs text-slate-600 flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                        {s.address}
                      </p>
                      {s.distanceKm !== undefined && (
                        <p className="text-xs font-bold text-emerald-700">Distance: {s.distanceKm} km away</p>
                      )}
                      <div className="flex items-center justify-between text-xs bg-white border border-slate-200 p-2.5 rounded-lg font-semibold">
                        <span className="text-emerald-700">Available Beds: {s.availableBeds}</span>
                        <span className="text-slate-600">Capacity: {s.capacity}</span>
                      </div>
                      <p className="text-xs text-slate-600">Contact: {s.contactNumber}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {s.facilities?.map((f) => (
                          <span key={f} className="px-2 py-0.5 bg-blue-50 text-blue-900 rounded-md text-[11px] font-medium">
                            {f}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MISSING PERSONS TAB */}
          {activeTab === 'missing' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200">
                <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                  <input
                    type="text"
                    placeholder="Search name or location..."
                    value={missingSearch}
                    onChange={(e) => setMissingSearch(e.target.value)}
                    className="px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm w-full sm:w-64"
                  />
                  <select
                    value={missingFilter}
                    onChange={(e) => setMissingFilter(e.target.value)}
                    className="px-3.5 py-2 border border-slate-300 rounded-xl text-sm bg-white"
                  >
                    <option value="">All Statuses</option>
                    <option value="Missing">Missing</option>
                    <option value="Found">Found</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => setMissingModalOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-xl cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" /> Report Missing Person
                </button>
              </div>

              {filteredMissing.length === 0 ? (
                <EmptyState title="No missing person reports" description="Submit a report to alert NGOs and Volunteers." />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredMissing.map((m) => (
                    <div key={m._id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                      {m.photoUrl ? (
                        <img src={`${UPLOADS_BASE}${m.photoUrl}`} alt={m.name} className="w-full h-44 object-cover" />
                      ) : (
                        <div className="w-full h-32 bg-slate-50 border-b border-slate-100 flex items-center justify-center text-slate-400 text-xs">
                          No Photo Provided
                        </div>
                      )}
                      <div className="p-5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-bold text-slate-900">{m.name}</h4>
                          <div className="flex items-center gap-1">
                            {!m.isVerified && (
                              <span className="px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-full text-[10px] font-semibold">
                                Pending Review
                              </span>
                            )}
                            <StatusBadge status={m.status} />
                          </div>
                        </div>
                        <p className="text-xs text-slate-600">Age: {m.age} • Gender: {m.gender}</p>
                        <p className="text-xs text-slate-700 font-medium">Last Seen: {m.lastSeenLocation}</p>
                        <p className="text-xs text-slate-500">{m.description}</p>
                        {m.sightingNotes && (
                          <p className="text-xs text-emerald-700 font-medium">Update: {m.sightingNotes}</p>
                        )}
                        <p className="text-xs text-blue-900 font-semibold pt-1">Contact: {m.contactNumber}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* AID REQUESTS TAB */}
          {activeTab === 'aid' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Request Help (Food, Clothing, Shelter, Medicine)</h3>
                  <p className="text-xs text-slate-500">
                    Submit your requirements with a map pin directly to Volunteers, NGOs, or Both.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    detectLocation();
                    openQuickAidModal('Food');
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-900 hover:bg-blue-800 text-white text-sm font-semibold rounded-xl cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> New Help Request
                </button>
              </div>

              {aidRequests.length === 0 ? (
                <EmptyState title="No aid requests yet" description="Submit a request for food, clothing, shelter, or medical supplies." />
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-white text-xs uppercase text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3">Requirement</th>
                        <th className="px-4 py-3">Sent To</th>
                        <th className="px-4 py-3">Location</th>
                        <th className="px-4 py-3">Urgency / AI</th>
                        <th className="px-4 py-3">Status & Mode</th>
                        <th className="px-4 py-3">Handler</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {aidRequests.map((aid) => (
                        <tr key={aid._id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">{aid.category}</p>
                            <p className="text-xs text-slate-600">{aid.quantity}</p>
                          </td>
                          <td className="px-4 py-3 text-xs font-semibold text-blue-900">
                            {aid.targetAudience || 'Both'}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">{aid.location?.address}</td>
                          <td className="px-4 py-3 space-y-1">
                            <StatusBadge status={aid.urgency} />
                            {aid.aiAnalysis?.priorityScore && (
                              <p className="text-[11px] text-slate-500">
                                AI Score: <span className="font-bold text-blue-900">{aid.aiAnalysis.priorityScore}/100</span>
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3 space-y-1">
                            <StatusBadge status={aid.status} />
                            <p className="text-[11px] text-slate-500">{workModeLabel(aid)}</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-700">
                            {aid.assignedVolunteer ? (
                              <span>
                                Vol: <span className="font-semibold">{aid.assignedVolunteer.name}</span>
                                {aid.assignedTo && aid.workMode === 'ngo_allocated' && (
                                  <span className="block text-[11px] text-slate-500">
                                    via {aid.assignedTo.organizationName || aid.assignedTo.name}
                                  </span>
                                )}
                              </span>
                            ) : aid.assignedTo ? (
                              <span className="font-semibold">{aid.assignedTo.organizationName || aid.assignedTo.name}</span>
                            ) : (
                              'Unassigned'
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SOS MODAL */}
      <Modal open={sosModalOpen} onClose={() => setSosModalOpen(false)} title="Submit Emergency SOS Request" maxWidth="max-w-2xl">
        <form onSubmit={handleSubmitSOS} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Emergency Type</label>
              <select
                value={sosForm.emergencyType}
                onChange={(e) => setSosForm({ ...sosForm, emergencyType: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="Flood Rescue">Flood Rescue</option>
                <option value="Medical">Medical</option>
                <option value="Fire">Fire</option>
                <option value="Trapped">Trapped</option>
                <option value="Evacuation">Evacuation</option>
                <option value="Food/Water">Food/Water</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Priority Level</label>
              <select
                value={sosForm.priority}
                onChange={(e) => setSosForm({ ...sosForm, priority: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Number</label>
              <input
                type="text"
                required
                value={sosForm.contactNumber}
                onChange={(e) => setSosForm({ ...sosForm, contactNumber: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Landmark / Address</label>
              <input
                type="text"
                required
                placeholder="Street, area, landmark"
                value={sosForm.address}
                onChange={(e) => setSosForm({ ...sosForm, address: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              />
            </div>
          </div>

          <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">GPS Coordinates (Click map or enter manually)</span>
              <button
                type="button"
                onClick={detectLocation}
                className="text-xs font-semibold text-blue-900 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <LocateFixed className="w-3.5 h-3.5" /> {locating ? 'Detecting...' : 'Use My GPS'}
              </button>
            </div>
            {geoError && <p className="text-[11px] text-amber-700">{geoError}</p>}
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="any"
                required
                value={coords.lat}
                onChange={(e) => setCoords({ ...coords, lat: Number(e.target.value) })}
                placeholder="Latitude"
                className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
              />
              <input
                type="number"
                step="any"
                required
                value={coords.lng}
                onChange={(e) => setCoords({ ...coords, lng: Number(e.target.value) })}
                placeholder="Longitude"
                className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
              />
            </div>
            <DisasterMap
              center={[coords.lat, coords.lng]}
              zoom={13}
              height="200px"
              selectedLocation={coords}
              onSelectLocation={setCoords}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Emergency Description</label>
            <textarea
              rows={3}
              required
              placeholder="Describe number of people, injuries, water level, or immediate danger..."
              value={sosForm.description}
              onChange={(e) => setSosForm({ ...sosForm, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setSosModalOpen(false)} className="px-4 py-2 text-sm bg-white border border-slate-200 rounded-lg cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer">
              Dispatch Emergency SOS
            </button>
          </div>
        </form>
      </Modal>

      {/* MISSING PERSON MODAL */}
      <Modal open={missingModalOpen} onClose={() => setMissingModalOpen(false)} title="Report Missing Person">
        <form onSubmit={handleSubmitMissing} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Person Name</label>
              <input
                type="text"
                required
                value={missingForm.name}
                onChange={(e) => setMissingForm({ ...missingForm, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Age</label>
              <input
                type="number"
                required
                min={0}
                max={120}
                value={missingForm.age}
                onChange={(e) => setMissingForm({ ...missingForm, age: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
              <select
                value={missingForm.gender}
                onChange={(e) => setMissingForm({ ...missingForm, gender: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Last Seen Date</label>
              <input
                type="date"
                required
                value={missingForm.lastSeenDate}
                onChange={(e) => setMissingForm({ ...missingForm, lastSeenDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Last Seen Location</label>
            <input
              type="text"
              required
              value={missingForm.lastSeenLocation}
              onChange={(e) => setMissingForm({ ...missingForm, lastSeenLocation: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Number</label>
            <input
              type="text"
              required
              value={missingForm.contactNumber}
              onChange={(e) => setMissingForm({ ...missingForm, contactNumber: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Photograph (optional)</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setMissingForm({ ...missingForm, photo: e.target.files?.[0] || null })}
              className="w-full text-xs text-slate-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Identifying Description</label>
            <textarea
              rows={3}
              required
              value={missingForm.description}
              onChange={(e) => setMissingForm({ ...missingForm, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setMissingModalOpen(false)} className="px-4 py-2 text-sm bg-white border border-slate-200 rounded-lg cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer">
              Submit Report
            </button>
          </div>
        </form>
      </Modal>

      {/* AID REQUEST MODAL WITH MAP PICKER & PYTHON AI PREVIEW */}
      <Modal open={aidModalOpen} onClose={() => setAidModalOpen(false)} title="Request Essential Help (Food, Cloth, Shelter)" maxWidth="max-w-2xl">
        <form onSubmit={handleSubmitAid} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Requirement Type</label>
              <select
                value={aidForm.category}
                onChange={(e) => setAidForm({ ...aidForm, category: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="Food">Food</option>
                <option value="Clothing">Clothing (Cloth)</option>
                <option value="Shelter">Shelter</option>
                <option value="Drinking Water">Drinking Water</option>
                <option value="Medicine">Medicine</option>
                <option value="Emergency Kits">Emergency Kits</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Urgency</label>
              <select
                value={aidForm.urgency}
                onChange={(e) => setAidForm({ ...aidForm, urgency: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Send Request To</label>
              <select
                value={aidForm.targetAudience}
                onChange={(e) => setAidForm({ ...aidForm, targetAudience: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="Both">Both (NGO & Volunteer)</option>
                <option value="NGO">NGO</option>
                <option value="Volunteer">Volunteer</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity / People Affected</label>
              <input
                type="text"
                required
                placeholder="e.g., 10 Food Packets / 5 Blankets / 4 Shelter Beds"
                value={aidForm.quantity}
                onChange={(e) => setAidForm({ ...aidForm, quantity: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Delivery / Pickup Address</label>
              <input
                type="text"
                required
                value={aidForm.address}
                onChange={(e) => setAidForm({ ...aidForm, address: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Requirement Details</label>
            <textarea
              rows={2}
              required
              placeholder="Explain exact needs (children/elderly, allergies, clothing sizes, shelter accessibility)..."
              value={aidForm.description}
              onChange={(e) => setAidForm({ ...aidForm, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            />
          </div>

          {/* Map Location Pin Picker */}
          <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                Pin Exact Location on Map ({coords.lat.toFixed(4)}, {coords.lng.toFixed(4)})
              </span>
              <button
                type="button"
                onClick={detectLocation}
                className="text-xs font-semibold text-blue-900 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <LocateFixed className="w-3.5 h-3.5" /> {locating ? 'Detecting...' : 'Use My GPS'}
              </button>
            </div>
            <DisasterMap
              center={[coords.lat, coords.lng]}
              zoom={13}
              height="190px"
              selectedLocation={coords}
              onSelectLocation={setCoords}
            />
          </div>

          {/* Python AI Preview */}
          <div className="bg-white border border-blue-200 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" /> Python AI Priority & Relief Kit Check
              </span>
              <button
                type="button"
                onClick={handleAnalyzeWithPython}
                disabled={analyzingAi}
                className="px-3 py-1 text-xs font-semibold bg-blue-50 hover:bg-blue-100 text-blue-900 rounded-lg cursor-pointer"
              >
                {analyzingAi ? 'Analyzing...' : 'Preview AI Triage'}
              </button>
            </div>
            {aiPreview && (
              <div className="text-xs text-slate-700 space-y-1 pt-1 border-t border-slate-100">
                <p className="font-semibold text-slate-900">{aiPreview.triageSummary}</p>
                <p>Suggested Kit: {aiPreview.suggestedKit?.join(', ')}</p>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setAidModalOpen(false)} className="px-4 py-2 text-sm bg-white border border-slate-200 rounded-lg cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg cursor-pointer">
              Submit Help Request
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
