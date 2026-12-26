import { createContext, useContext, useState, useEffect, useMemo, useCallback } from "react";
import api from "../services/api";
import { useAuth } from "./AuthContext";
import { useBloodDonation } from "./BloodDonationContext";

const HospitalContext = createContext();

const initialRosters = {
  default: [
    {
      id: "doc-hosp-1",
      name: "Dr. Ananya Rao",
      email: "ananya.rao@hospital.unicare",
      speciality: "Senior Cardiologist",
      department: "Cardiology Center",
      status: "Available",
      shift: "08:00 AM - 04:00 PM",
      room: "Cardiology Suite 102",
      contact: "Ext 401 / +91 98765 43210",
      experience: "12 Years",
    },
    {
      id: "doc-hosp-2",
      name: "Dr. Rajesh K. Nair",
      email: "rajesh.nair@apollo.unicare",
      speciality: "Trauma & Emergency Surgeon",
      department: "Emergency & Trauma Bay",
      status: "On Call",
      shift: "24h Emergency On-Call",
      room: "Trauma OT 2",
      contact: "Ext 405 / +91 98765 43299",
      experience: "14 Years",
    },
    {
      id: "doc-hosp-3",
      name: "Dr. Priya Swaminathan",
      email: "priya.s@apollo.unicare",
      speciality: "Critical Care & Anesthesiology",
      department: "Intensive Care Unit (ICU)",
      status: "In Surgery",
      shift: "10:00 AM - 06:00 PM",
      room: "ICU Pod A",
      contact: "Ext 412 / +91 98765 43288",
      experience: "9 Years",
    },
  ],
};

export const HospitalProvider = ({ children }) => {
  const { user } = useAuth();
  const { requests, addHospitalRequest, updateRequestStatus, deleteRequest } = useBloodDonation();

  const hospitalId = user?.id || "hosp-apollo";
  const hospitalName = user?.name || "Apollo Multispeciality Hospital";
  const storageKey = `unicare_hospital_roster_${hospitalId}`;

  const [hospitalDoctors, setHospitalDoctors] = useState([]);

  const refreshDoctors = useCallback(async () => {
    if (!user || user.role !== "hospital") return;
    try {
      const res = await api.get(
        `/hospital-doctors?hospitalId=${hospitalId}&hospitalName=${encodeURIComponent(hospitalName)}`
      );
      if (Array.isArray(res.data)) {
        setHospitalDoctors(res.data.map((d) => ({ ...d, id: d._id || d.id })));
      }
    } catch {
      // Local fallback in effect
    }
  }, [user, hospitalId, hospitalName]);

  const hospitalSyncKey = user?.role === "hospital" ? storageKey : "none";
  const [prevHospitalSyncKey, setPrevHospitalSyncKey] = useState(null);

  if (hospitalSyncKey !== prevHospitalSyncKey) {
    setPrevHospitalSyncKey(hospitalSyncKey);
    if (!user || user.role !== "hospital") {
      setHospitalDoctors([]);
    } else {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        try {
          setHospitalDoctors(JSON.parse(saved));
        } catch {
          setHospitalDoctors([]);
        }
      } else if (user.email?.endsWith("@hospital.unicare")) {
        setHospitalDoctors(initialRosters.default);
      } else {
        setHospitalDoctors([]);
      }
    }
  }

  useEffect(() => {
    if (!user || user.role !== "hospital") return;
    const timer = setTimeout(() => {
      refreshDoctors();
    }, 0);
    return () => clearTimeout(timer);
  }, [user, refreshDoctors]);

  useEffect(() => {
    if (user?.role === "hospital") {
      localStorage.setItem(storageKey, JSON.stringify(hospitalDoctors));
    }
  }, [hospitalDoctors, storageKey, user]);

  // Emergency Requests posted by this hospital
  const hospitalRequests = useMemo(() => {
    const cleanName = hospitalName.toLowerCase().trim();
    return requests.filter((r) => {
      const matchId = r.hospitalId === hospitalId;
      const matchName = r.hospitalName && r.hospitalName.toLowerCase().trim().includes(cleanName);
      return matchId || matchName;
    });
  }, [requests, hospitalId, hospitalName]);

  const postBloodEmergency = async (form) => {
    const newAlert = {
      hospitalId,
      hospitalName,
      hospitalAddress: user?.hospitalDetails?.address || "Medical Complex, Bengaluru",
      lat: Number(user?.hospitalDetails?.lat) || 12.8932,
      lng: Number(user?.hospitalDetails?.lng) || 77.5975,
      contact: form.contact || user?.hospitalDetails?.emergencyContact || "+91 80 2630 4055",
      bloodGroup: form.bloodGroup,
      unitsNeeded: Number(form.unitsNeeded) || 1,
      urgency: form.urgency || "Critical",
      department: form.department || "Emergency ICU Ward",
      patient: form.patient || `Trauma Emergency #${Math.floor(100 + Math.random() * 900)}`,
      clinicalNotes: form.clinicalNotes || "",
      status: "Pending",
    };

    return await addHospitalRequest(newAlert);
  };

  const updateDoctorStatus = async (id, status) => {
    try {
      await api.put(`/hospital-doctors/${id}`, { status });
    } catch (err) {
      console.warn("Updated doctor status locally:", err.message);
    }

    setHospitalDoctors((prev) =>
      prev.map((doc) => (doc.id === id ? { ...doc, status } : doc))
    );
  };

  const addDoctorToRoster = async (docData) => {
    const newDoc = {
      id: "doc-hosp-" + Date.now(),
      hospitalId,
      hospitalName,
      name: docData.name.startsWith("Dr.") ? docData.name : `Dr. ${docData.name}`,
      email: docData.email || "",
      speciality: docData.speciality || "General Physician",
      department: docData.department || "OPD Ward",
      status: docData.status || "Available",
      shift: docData.shift || "09:00 AM - 05:00 PM",
      room: docData.room || "Room 101",
      contact: docData.contact || "",
      experience: docData.experience || "5 Years",
    };

    try {
      const res = await api.post("/hospital-doctors", newDoc);
      if (res.data?._id) {
        newDoc.id = res.data._id;
      }
    } catch (err) {
      console.warn("Created doctor locally:", err.message);
    }

    setHospitalDoctors((prev) => [newDoc, ...prev]);
    return newDoc;
  };

  const removeDoctorFromRoster = async (id) => {
    try {
      await api.delete(`/hospital-doctors/${id}`);
    } catch (err) {
      console.warn("Deleted doctor locally:", err.message);
    }
    setHospitalDoctors((prev) => prev.filter((doc) => doc.id !== id));
  };

  return (
    <HospitalContext.Provider
      value={{
        hospitalName,
        hospitalId,
        hospitalRequests,
        postBloodEmergency,
        updateRequestStatus,
        deleteRequest,
        hospitalDoctors,
        updateDoctorStatus,
        addDoctorToRoster,
        removeDoctorFromRoster,
        refreshDoctors,
      }}
    >
      {children}
    </HospitalContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useHospital = () => useContext(HospitalContext);
