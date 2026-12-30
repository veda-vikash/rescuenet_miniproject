import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import StatusBadge from './StatusBadge';

const createCustomIcon = (color, label) =>
  L.divIcon({
    className: 'custom-map-marker',
    html: `<div style="background:${color};color:#fff;width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:10px;border:2.5px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,0.3);">${label}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
  });

const sosIcon = createCustomIcon('#dc2626', 'SOS');
const shelterIcon = createCustomIcon('#16a34a', 'SH');
const alertIcon = createCustomIcon('#ea580c', 'AL');
const aidIcon = createCustomIcon('#2563eb', 'REQ');
const missingIcon = createCustomIcon('#7c3aed', 'MP');
const pickerIcon = createCustomIcon('#0f172a', 'PIN');

function MapClickHandler({ onSelectLocation }) {
  useMapEvents({
    click(e) {
      if (onSelectLocation) {
        onSelectLocation({
          lat: Number(e.latlng.lat.toFixed(6)),
          lng: Number(e.latlng.lng.toFixed(6)),
        });
      }
    },
  });
  return null;
}

export default function DisasterMap({
  sosList = [],
  shelters = [],
  alerts = [],
  aidRequests = [],
  missingPersons = [],
  center = [13.02, 80.24],
  zoom = 11,
  height = '420px',
  selectedLocation = null,
  onSelectLocation = null,
  onAidDirectHelp = null,
  onAidAllocate = null,
}) {
  return (
    <div className="rounded-xl overflow-hidden border border-slate-200 shadow-xs bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-white border-b border-slate-200 text-xs font-medium text-slate-700">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-blue-600 inline-block" /> User Requirements ({aidRequests.length})
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-red-600 inline-block" /> SOS Requests ({sosList.length})
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-green-600 inline-block" /> Shelters ({shelters.length})
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-violet-600 inline-block" /> Missing Persons ({missingPersons.length})
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-orange-600 inline-block" /> Alerts ({alerts.length})
          </span>
        </div>
        {onSelectLocation && (
          <span className="text-blue-900 font-semibold">Click anywhere on the map to pin coordinates</span>
        )}
      </div>

      <MapContainer center={center} zoom={zoom} style={{ height, width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {onSelectLocation && <MapClickHandler onSelectLocation={onSelectLocation} />}

        {selectedLocation && (
          <Marker position={[selectedLocation.lat, selectedLocation.lng]} icon={pickerIcon}>
            <Popup>
              <div className="text-xs">
                <p className="font-bold text-slate-900">Selected Map Pin</p>
                <p>{selectedLocation.lat}, {selectedLocation.lng}</p>
              </div>
            </Popup>
          </Marker>
        )}

        {aidRequests.map((aid) =>
          aid.location?.lat && aid.location?.lng ? (
            <Marker key={`aid-${aid._id}`} position={[aid.location.lat, aid.location.lng]} icon={aidIcon}>
              <Popup>
                <div className="space-y-1.5 min-w-[210px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-blue-700 text-sm">Need: {aid.category}</span>
                    <StatusBadge status={aid.urgency} />
                  </div>
                  <p className="text-xs font-semibold text-slate-900">Qty: {aid.quantity}</p>
                  <p className="text-xs text-slate-700">{aid.description}</p>
                  <p className="text-xs text-slate-500">{aid.location.address}</p>
                  {aid.citizen?.name && (
                    <p className="text-xs text-slate-700">
                      User: {aid.citizen.name} ({aid.citizen.phone || 'N/A'})
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <StatusBadge status={aid.status} />
                    {aid.targetAudience && (
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-semibold">
                        To: {aid.targetAudience}
                      </span>
                    )}
                    {aid.aiAnalysis?.priorityScore && (
                      <span className="px-2 py-0.5 bg-blue-50 text-blue-900 rounded text-[10px] font-semibold">
                        AI Score: {aid.aiAnalysis.priorityScore}
                      </span>
                    )}
                  </div>
                  {(onAidDirectHelp || onAidAllocate) && aid.status === 'Pending' && (
                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                      {onAidDirectHelp && (
                        <button
                          type="button"
                          onClick={() => onAidDirectHelp(aid)}
                          className="px-2.5 py-1 bg-emerald-600 text-white text-[11px] font-semibold rounded cursor-pointer"
                        >
                          Help User
                        </button>
                      )}
                      {onAidAllocate && (
                        <button
                          type="button"
                          onClick={() => onAidAllocate(aid)}
                          className="px-2.5 py-1 bg-blue-900 text-white text-[11px] font-semibold rounded cursor-pointer"
                        >
                          Allocate Volunteer
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          ) : null
        )}

        {sosList.map((sos) =>
          sos.location?.lat && sos.location?.lng ? (
            <Marker key={`sos-${sos._id}`} position={[sos.location.lat, sos.location.lng]} icon={sosIcon}>
              <Popup>
                <div className="space-y-1 min-w-[180px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-red-700 text-sm">SOS: {sos.emergencyType}</span>
                    <StatusBadge status={sos.priority} />
                  </div>
                  <p className="text-xs text-slate-700">{sos.description}</p>
                  <p className="text-xs text-slate-500">{sos.location.address || `${sos.location.lat}, ${sos.location.lng}`}</p>
                  <div className="pt-1">
                    <StatusBadge status={sos.status} />
                  </div>
                </div>
              </Popup>
            </Marker>
          ) : null
        )}

        {shelters.map((shelter) =>
          shelter.location?.lat && shelter.location?.lng ? (
            <Marker key={`shelter-${shelter._id}`} position={[shelter.location.lat, shelter.location.lng]} icon={shelterIcon}>
              <Popup>
                <div className="space-y-1 min-w-[190px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-green-800 text-sm">{shelter.name}</span>
                    <StatusBadge status={shelter.status} />
                  </div>
                  <p className="text-xs text-slate-600">{shelter.address}</p>
                  <p className="text-xs font-semibold text-slate-800">
                    Available Beds: {shelter.availableBeds} / {shelter.capacity}
                  </p>
                  <p className="text-xs text-slate-500">Contact: {shelter.contactNumber}</p>
                </div>
              </Popup>
            </Marker>
          ) : null
        )}

        {missingPersons.map((mp) =>
          mp.location?.lat && mp.location?.lng ? (
            <Marker key={`mp-${mp._id}`} position={[mp.location.lat, mp.location.lng]} icon={missingIcon}>
              <Popup>
                <div className="space-y-1 min-w-[180px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-violet-800 text-sm">Missing: {mp.name}</span>
                    <StatusBadge status={mp.status} />
                  </div>
                  <p className="text-xs text-slate-600">Age: {mp.age} • {mp.gender}</p>
                  <p className="text-xs text-slate-700">Last Seen: {mp.lastSeenLocation}</p>
                  <p className="text-xs text-blue-900 font-semibold">Contact: {mp.contactNumber}</p>
                </div>
              </Popup>
            </Marker>
          ) : null
        )}

        {alerts.map((alert) =>
          alert.location?.lat && alert.location?.lng ? (
            <Marker key={`alert-${alert._id}`} position={[alert.location.lat, alert.location.lng]} icon={alertIcon}>
              <Popup>
                <div className="space-y-1 min-w-[190px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-orange-700 text-sm">{alert.disasterType} Alert</span>
                    <StatusBadge status={alert.severity} />
                  </div>
                  <p className="text-xs font-semibold text-slate-800">{alert.title}</p>
                  <p className="text-xs text-slate-600">{alert.affectedArea}</p>
                </div>
              </Popup>
            </Marker>
          ) : null
        )}
      </MapContainer>
    </div>
  );
}
