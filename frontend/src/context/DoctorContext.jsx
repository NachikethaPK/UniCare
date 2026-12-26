import { createContext, useContext, useState, useEffect, useMemo, useCallback } from "react";
import api from "../services/api";
import { useAuth } from "./AuthContext";

const DoctorContext = createContext();

const initialDemoHistories = [
  {
    id: "hist-1",
    patientName: "Chandrika Sharma",
    patientEmail: "chandrika@example.com",
    patientPhone: "+91 98765 12345",
    doctor: "Dr. Ananya Rao",
    doctorEmail: "ananya.rao@hospital.unicare",
    date: "2026-11-10",
    time: "10:30 AM",
    speciality: "Cardiologist",
    diagnosis: "Stage 1 Essential Hypertension",
    symptoms: "Mild exertion fatigue, morning headaches, BP 142/92 mmHg",
    clinicalNotes:
      "Patient instructed on low-sodium dietary protocol (DASH diet) and 30-minute daily cardio walk. Echocardiogram normal. Recheck in 3 weeks.",
    prescription:
      "Amlodipine 5mg OD (morning) x 30 days\nTelmisartan 20mg OD (night) x 30 days",
    vitals: {
      bp: "142/92 mmHg",
      heartRate: "78 bpm",
      temperature: "98.4 °F",
      spo2: "99%",
      weight: "64 kg",
    },
    followUpDate: "2026-12-01",
  },
];

const isObjectId = (id) => typeof id === "string" && /^[0-9a-fA-F]{24}$/.test(id);

export const DoctorProvider = ({ children }) => {
  const { user } = useAuth();
  const todayStr = useMemo(() => new Date().toISOString().split("T")[0], []);

  const doctorEmail = (user?.email || "").toLowerCase().trim();
  const doctorName = (user?.name || "").trim();
  const doctorId = user?.id || "guest-doctor";

  const scheduleKey = `unicare_doctor_schedule_${doctorId}`;
  const historiesKey = `unicare_doctor_histories_${doctorId}`;

  const [schedule, setSchedule] = useState([]);
  const [patientHistories, setPatientHistories] = useState([]);

  const refreshSchedule = useCallback(async () => {
    if (!user || user.role !== "doctor") return;
    try {
      const res = await api.get("/appointments/doctor/schedule");
      if (Array.isArray(res.data)) {
        setSchedule(res.data.map((item) => ({ ...item, id: item._id || item.id })));
      }
    } catch {
      // Local fallback already loaded
    }
  }, [user]);

  const refreshHistories = useCallback(async () => {
    if (!user || user.role !== "doctor") return;
    try {
      const res = await api.get("/patient-history");
      if (Array.isArray(res.data)) {
        setPatientHistories(res.data.map((item) => ({ ...item, id: item._id || item.id })));
      }
    } catch {
      // Local fallback already loaded
    }
  }, [user]);

  // Reload state when doctor user changes
  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      if (!user || user.role !== "doctor") {
        setSchedule([]);
        setPatientHistories([]);
        return;
      }

      const savedSchedule = localStorage.getItem(scheduleKey);
      if (savedSchedule) {
        try {
          setSchedule(JSON.parse(savedSchedule));
        } catch {
          setSchedule([]);
        }
      } else {
        setSchedule([]);
      }

      const savedHistories = localStorage.getItem(historiesKey);
      if (savedHistories) {
        try {
          setPatientHistories(JSON.parse(savedHistories));
        } catch {
          setPatientHistories([]);
        }
      } else if (doctorEmail.endsWith("@hospital.unicare")) {
        setPatientHistories(initialDemoHistories);
      } else {
        setPatientHistories([]);
      }

      refreshSchedule();
      refreshHistories();
    });
    return () => {
      cancelled = true;
    };
  }, [user, doctorEmail, scheduleKey, historiesKey, refreshSchedule, refreshHistories]);

  useEffect(() => {
    if (user?.role === "doctor") {
      localStorage.setItem(scheduleKey, JSON.stringify(schedule));
    }
  }, [schedule, scheduleKey, user]);

  useEffect(() => {
    if (user?.role === "doctor") {
      localStorage.setItem(historiesKey, JSON.stringify(patientHistories));
    }
  }, [patientHistories, historiesKey, user]);

  const updateAppointmentStatus = async (id, status, notes = "") => {
    if (isObjectId(id)) {
      try {
        await api.put(`/appointments/${id}`, { status, ...(notes ? { clinicalNotes: notes } : {}) });
      } catch (err) {
        console.warn("Updated appointment status locally:", err.message);
      }
    }
    setSchedule((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status, ...(notes ? { clinicalNotes: notes } : {}) } : item
      )
    );
  };

  const addWalkInAppointment = async (appointmentData) => {
    const newEntry = {
      id: "walkin-" + Date.now(),
      doctor: doctorName || "Doctor",
      doctorEmail,
      speciality: user?.doctorDetails?.speciality || "General Medicine",
      status: "Upcoming",
      date: todayStr,
      time: "Now",
      ...appointmentData,
    };
    try {
      const res = await api.post("/appointments", newEntry);
      if (res.data?._id) {
        newEntry.id = res.data._id;
      }
    } catch (err) {
      console.warn("Created walk-in appointment locally:", err.message);
    }
    setSchedule((prev) => [newEntry, ...prev]);
    return newEntry;
  };

  const addPatientHistory = async (recordData) => {
    const newRecord = {
      id: "hist-" + Date.now(),
      doctor: doctorName || "Doctor",
      doctorEmail,
      speciality: user?.doctorDetails?.speciality || "General Medicine",
      date: todayStr,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      vitals: {
        bp: "",
        heartRate: "",
        temperature: "",
        spo2: "",
        weight: "",
        ...(recordData.vitals || {}),
      },
      ...recordData,
    };

    try {
      const res = await api.post("/patient-history", newRecord);
      if (res.data?._id) {
        newRecord.id = res.data._id;
      }
    } catch (err) {
      console.warn("Created patient history locally:", err.message);
    }

    setPatientHistories((prev) => [newRecord, ...prev]);
    return newRecord;
  };

  const updatePatientHistory = async (id, updatedFields) => {
    if (isObjectId(id)) {
      try {
        await api.put(`/patient-history/${id}`, updatedFields);
      } catch (err) {
        console.warn("Updated patient history locally:", err.message);
      }
    }
    setPatientHistories((prev) =>
      prev.map((rec) => (rec.id === id ? { ...rec, ...updatedFields } : rec))
    );
  };

  const deletePatientHistory = async (id) => {
    if (isObjectId(id)) {
      try {
        await api.delete(`/patient-history/${id}`);
      } catch (err) {
        console.warn("Deleted patient history locally:", err.message);
      }
    }
    setPatientHistories((prev) => prev.filter((rec) => rec.id !== id));
  };

  const getPatientHistoryByEmail = useCallback(
    (email) => {
      if (!email) return [];
      const clean = email.toLowerCase().trim();
      return patientHistories.filter(
        (rec) => rec.patientEmail && rec.patientEmail.toLowerCase().trim() === clean
      );
    },
    [patientHistories]
  );

  return (
    <DoctorContext.Provider
      value={{
        schedule,
        todayStr,
        patientHistories,
        updateAppointmentStatus,
        addWalkInAppointment,
        addPatientHistory,
        updatePatientHistory,
        deletePatientHistory,
        getPatientHistoryByEmail,
        refreshSchedule,
        refreshHistories,
      }}
    >
      {children}
    </DoctorContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useDoctor = () => useContext(DoctorContext);
