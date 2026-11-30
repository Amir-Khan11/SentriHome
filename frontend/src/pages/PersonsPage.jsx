import React, { useState, useEffect, useRef } from 'react';
import { 
  Users, 
  UserPlus, 
  Search, 
  Trash2, 
  CheckCircle2, 
  XCircle, 
  ShieldCheck, 
  ShieldAlert, 
  Camera, 
  Upload, 
  AlertTriangle,
  RefreshCw,
  Lock,
  Unlock,
  Eye
} from 'lucide-react';
import { api } from '../services/api';
import Modal from '../components/Modal';

export default function PersonsPage() {
  const [persons, setPersons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Enrollment Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [roleNotes, setRoleNotes] = useState('Resident');
  const [isAuthorized, setIsAuthorized] = useState(true);
  const [consentGiven, setConsentGiven] = useState(false);
  const [capturedImages, setCapturedImages] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [enrollError, setEnrollError] = useState(null);

  // Camera for enrollment
  const [useWebcamEnroll, setUseWebcamEnroll] = useState(false);
  const modalVideoRef = useRef(null);
  const modalCanvasRef = useRef(null);
  const enrollStreamRef = useRef(null);

  const fetchPersons = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getPersons();
      setPersons(data);
    } catch (err) {
      setError(err.message || 'Failed to fetch registered persons');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPersons();
    return () => {
      stopEnrollCamera();
    };
  }, []);

  const handleToggleAccess = async (id) => {
    try {
      await api.togglePersonAccess(id);
      fetchPersons();
    } catch (err) {
      alert(`Toggle failed: ${err.message}`);
    }
  };

  const handleDelete = async (id, personName) => {
    if (!window.confirm(`Are you sure you want to delete ${personName}? All associated biometric embeddings and face photos will be purged from disk.`)) {
      return;
    }
    try {
      await api.deletePerson(id);
      fetchPersons();
    } catch (err) {
      alert(`Deletion error: ${err.message}`);
    }
  };

  // Start Enrollment Webcam
  const startEnrollCamera = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert(
        'Camera API unavailable in this browser context. Webcam access only works on http://localhost ' +
        'or https:// origins — if you opened this app via a LAN/network IP, switch to http://localhost:8000, ' +
        'or use "Upload Photos" instead.'
      );
      return;
    }
    setUseWebcamEnroll(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 480, height: 480 } });
      enrollStreamRef.current = stream;
      if (modalVideoRef.current) {
        modalVideoRef.current.srcObject = stream;
        try {
          await modalVideoRef.current.play();
        } catch (e) {
          console.warn('Enrollment video play interrupted:', e);
        }
      }
    } catch (err) {
      const reason =
        err?.name === 'NotFoundError' ? 'No webcam was found on this device.' :
        err?.name === 'NotAllowedError' ? 'Camera permission was denied in the browser.' :
        'Camera access denied for enrollment.';
      alert(reason);
      stopEnrollCamera();
    }
  };

  const stopEnrollCamera = () => {
    if (enrollStreamRef.current) {
      enrollStreamRef.current.getTracks().forEach(track => track.stop());
      enrollStreamRef.current = null;
    }
    if (modalVideoRef.current) {
      modalVideoRef.current.srcObject = null;
    }
    setUseWebcamEnroll(false);
  };

  const captureEnrollSample = () => {
    if (!modalVideoRef.current || !modalCanvasRef.current) return;
    const video = modalVideoRef.current;
    const canvas = modalCanvasRef.current;
    canvas.width = video.videoWidth || 480;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setCapturedImages(prev => [...prev, dataUrl]);
  };

  const handleImageFileUpload = (e) => {
    const files = Array.from(e.target.files);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (evt) => {
        setCapturedImages(prev => [...prev, evt.target.result]);
      };
      reader.readAsDataURL(file);
    });
  };

  const resetModal = () => {
    stopEnrollCamera();
    setName('');
    setRoleNotes('Resident');
    setIsAuthorized(true);
    setConsentGiven(false);
    setCapturedImages([]);
    setEnrollError(null);
    setIsModalOpen(false);
  };

  const handleEnrollSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setEnrollError('Person name is required.');
      return;
    }
    if (!consentGiven) {
      setEnrollError('Explicit biometric enrollment consent is mandatory by system privacy policy.');
      return;
    }
    if (capturedImages.length === 0) {
      setEnrollError('Please provide at least one face photo sample (front-facing).');
      return;
    }

    try {
      setSubmitting(true);
      setEnrollError(null);
      await api.registerPerson({
        name: name.trim(),
        role_notes: roleNotes.trim(),
        is_authorized: isAuthorized,
        consent_given: consentGiven,
        images_base64: capturedImages
      });
      resetModal();
      fetchPersons();
    } catch (err) {
      setEnrollError(err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredPersons = persons.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.role_notes && p.role_notes.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100 flex items-center space-x-2">
            <span>Enrolled Biometric Personnel</span>
            <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
              {persons.length} Subjects
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">Manage authorized family members, residents, staff, and access rights</p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold uppercase tracking-wider transition shadow-md shadow-emerald-600/20"
          >
            <UserPlus className="h-4 w-4" />
            <span>Enroll New Person</span>
          </button>
          <button
            onClick={fetchPersons}
            className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 transition"
            title="Refresh list"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-500/15 border border-rose-500/30 text-rose-300 rounded-lg text-xs flex items-center space-x-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter / Search Bar */}
      <div className="security-panel p-4 flex items-center space-x-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name, role (e.g. Resident, Maid, Family)..."
            className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Persons Cards Grid */}
      {filteredPersons.length === 0 ? (
        <div className="security-panel p-12 text-center text-slate-500 text-xs">
          {searchTerm ? 'No registered personnel matching your search.' : 'No personnel enrolled yet. Click "Enroll New Person" to get started.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPersons.map((person) => {
            return (
              <div
                key={person.id}
                className="security-panel p-4 flex flex-col justify-between hover:border-slate-700 transition"
              >
                <div>
                  <div className="flex items-start space-x-3">
                    {/* Face thumbnail */}
                    {person.thumbnail_path ? (
                      <img
                        src={`/media/faces/${person.thumbnail_path.split('/').pop()}`}
                        alt={person.name}
                        className="h-14 w-14 rounded-xl object-cover border border-slate-700/80 bg-slate-900"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="h-14 w-14 rounded-xl bg-slate-800 flex items-center justify-center text-slate-500 border border-slate-700">
                        <Users className="h-6 w-6" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-slate-100 truncate">{person.name}</h3>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                            person.is_authorized
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                          }`}
                        >
                          {person.is_authorized ? 'AUTHORIZED' : 'REVOKED'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">{person.role_notes || 'Resident'}</p>
                      <p className="text-[10px] font-mono text-slate-500 mt-1">
                        {person.samples_count} Face Embeddings Stored
                      </p>
                    </div>
                  </div>
                </div>

                {/* Actions Footer */}
                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <button
                    onClick={() => handleToggleAccess(person.id)}
                    className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                      person.is_authorized
                        ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/20'
                        : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/20'
                    }`}
                  >
                    {person.is_authorized ? (
                      <>
                        <Lock className="h-3 w-3" />
                        <span>Revoke Access</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="h-3 w-3" />
                        <span>Authorize Access</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => handleDelete(person.id, person.name)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition"
                    title="Delete person and purge biometrics"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Enrollment Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={resetModal}
        title="Biometric Face Enrollment"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleEnrollSubmit} className="space-y-4 text-xs">
          {enrollError && (
            <div className="p-3 bg-rose-500/15 border border-rose-500/30 text-rose-300 rounded-lg flex items-center space-x-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{enrollError}</span>
            </div>
          )}

          <div>
            <label className="block font-semibold uppercase text-slate-300 mb-1">
              Full Name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. John Doe"
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500"
              required
            />
          </div>

          <div>
            <label className="block font-semibold uppercase text-slate-300 mb-1">
              Role / Relationship Notes
            </label>
            <input
              type="text"
              value={roleNotes}
              onChange={(e) => setRoleNotes(e.target.value)}
              placeholder="e.g. Homeowner, Eldest Son, Housekeeper, Guest"
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex items-center space-x-2 py-1">
            <input
              type="checkbox"
              id="isAuthCheck"
              checked={isAuthorized}
              onChange={(e) => setIsAuthorized(e.target.checked)}
              className="rounded bg-slate-950 border-slate-800 text-emerald-500 focus:ring-0"
            />
            <label htmlFor="isAuthCheck" className="text-slate-300 font-medium cursor-pointer">
              Grant immediate gate barrier access authorization
            </label>
          </div>

          {/* Photo Capture Section */}
          <div className="border border-slate-800 rounded-lg p-3 bg-slate-950/60 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold uppercase text-slate-300">
                Facial Photo Samples ({capturedImages.length})
              </span>
              <div className="flex space-x-2">
                {!useWebcamEnroll ? (
                  <button
                    type="button"
                    onClick={startEnrollCamera}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded flex items-center space-x-1"
                  >
                    <Camera className="h-3 w-3" />
                    <span>Use Webcam</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopEnrollCamera}
                    className="px-2.5 py-1 bg-rose-900/60 hover:bg-rose-800 text-rose-200 rounded"
                  >
                    Stop Webcam
                  </button>
                )}
                <label className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded flex items-center space-x-1 cursor-pointer">
                  <Upload className="h-3 w-3" />
                  <span>Upload Photos</span>
                  <input type="file" multiple accept="image/*" onChange={handleImageFileUpload} className="hidden" />
                </label>
              </div>
            </div>

            {/* Webcam Live Capture Viewport */}
            {useWebcamEnroll && (
              <div className="relative aspect-video bg-black rounded-lg overflow-hidden border border-slate-800 flex flex-col items-center justify-center">
                <video ref={modalVideoRef} playsInline autoPlay muted className="w-full h-full object-cover" />
                <canvas ref={modalCanvasRef} className="hidden" />
                <button
                  type="button"
                  onClick={captureEnrollSample}
                  className="absolute bottom-3 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-full font-bold shadow-lg flex items-center space-x-1.5"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>Snap Photo Sample</span>
                </button>
              </div>
            )}

            {/* Thumbnails of captured/uploaded images */}
            {capturedImages.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {capturedImages.map((img, i) => (
                  <div key={i} className="relative group">
                    <img src={img} alt="Sample" className="h-16 w-16 rounded-md object-cover border border-slate-700" />
                    <button
                      type="button"
                      onClick={() => setCapturedImages(prev => prev.filter((_, idx) => idx !== i))}
                      className="absolute -top-1 -right-1 bg-rose-600 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <p className="text-[10px] text-slate-500">
              Tip: Provide clear front-facing lighting without sunglasses for optimal recognition accuracy.
            </p>
          </div>

          {/* Biometric GDPR / Privacy Consent Checkbox */}
          <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg flex items-start space-x-2">
            <input
              type="checkbox"
              id="consentCheck"
              checked={consentGiven}
              onChange={(e) => setConsentGiven(e.target.checked)}
              className="mt-0.5 rounded bg-slate-900 border-slate-700 text-emerald-500 focus:ring-0"
              required
            />
            <label htmlFor="consentCheck" className="text-[11px] text-slate-400 cursor-pointer">
              <strong className="text-slate-200">Biometric Consent:</strong> I confirm that this individual has consented to having their facial image and embeddings processed and securely stored for SentriHome access control verification.
            </label>
          </div>

          <div className="flex justify-end space-x-2 pt-2">
            <button
              type="button"
              onClick={resetModal}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-semibold flex items-center space-x-1.5 shadow-lg shadow-emerald-600/30 disabled:opacity-60"
            >
              <UserPlus className="h-4 w-4" />
              <span>{submitting ? 'Extracting Embeddings...' : 'Enroll Person'}</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
