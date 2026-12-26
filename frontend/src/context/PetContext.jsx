import { createContext, useContext, useState, useEffect, useMemo } from "react";
import api from "../services/api";
import { useAuth } from "./AuthContext";

const PetContext = createContext();

const demoPets = [
  { id: "pet-1", name: "Bruno", species: "Dog", breed: "Labrador Retriever", age: "3 Years", owner: "Chandrika Sharma" },
  { id: "pet-2", name: "Coco", species: "Cat", breed: "Persian Cat", age: "2 Years", owner: "Chandrika Sharma" },
];

const defaultVaccinations = [
  { id: "v-1", petId: "pet-1", name: "Rabies Vaccine", date: "2026-01-15", nextDue: "2027-01-15", reminder: "Active" },
  { id: "v-2", petId: "pet-1", name: "DHPP Booster", date: "2025-08-10", nextDue: "2026-08-10", reminder: "Due Soon" },
  { id: "v-3", petId: "pet-2", name: "FVRCP Vaccine", date: "2026-03-20", nextDue: "2027-03-20", reminder: "Active" },
];

const defaultPetAppointments = [
  {
    id: "pet-app-1",
    petId: "pet-1",
    veterinarian: "Dr. Rajesh Vet Clinic",
    date: "2026-08-20",
    time: "10:00 AM",
    reason: "Annual Wellness Checkup",
    reminderEnabled: true,
    reminderTime: "1 day before",
  },
];

const defaultPetRecords = [
  {
    id: "pet-rec-1",
    petId: "pet-1",
    title: "Annual Rabies Immunization Certificate",
    category: "Vaccination History",
    date: "2026-06-18",
    veterinarian: "Dr. Rajesh Vet Clinic",
    tags: ["Vaccination", "Rabies", "Booster"],
    fileName: "Bruno_Rabies_Cert_2026.pdf",
    fileUrl: "#",
    fileType: "application/pdf",
  },
  {
    id: "pet-rec-2",
    petId: "pet-1",
    title: "Bravecto Chewable Antiparasitic Rx",
    category: "Prescriptions",
    date: "2026-04-10",
    veterinarian: "Dr. Rajesh Vet Clinic",
    tags: ["Prescriptions", "Antiparasitic", "Medication"],
    fileName: "Bravecto_Prescription.pdf",
    fileUrl: "#",
    fileType: "application/pdf",
  },
  {
    id: "pet-rec-3",
    petId: "pet-1",
    title: "Canine Hip & Pelvis X-Ray Screening",
    category: "Scan Reports",
    date: "2026-02-14",
    veterinarian: "Apex Diagnostic Pet Radiology",
    tags: ["Imaging", "Radiology", "X-Ray"],
    fileName: "Bruno_Hip_XRay.pdf",
    fileUrl: "#",
    fileType: "application/pdf",
  },
  {
    id: "pet-rec-4",
    petId: "pet-2",
    title: "FVRCP 3-in-1 Feline Vaccine",
    category: "Vaccination History",
    date: "2026-05-22",
    veterinarian: "Feline Health Specialist Hospital",
    tags: ["Vaccination", "FVRCP", "Immunization"],
    fileName: "Coco_FVRCP_Vaccine.pdf",
    fileUrl: "#",
    fileType: "application/pdf",
  },
  {
    id: "pet-rec-5",
    petId: "pet-2",
    title: "Comprehensive Feline Blood Chemistry & Renal Panel",
    category: "Lab Reports",
    date: "2026-01-30",
    veterinarian: "Idexx Bio-Diagnostic Vet Lab",
    tags: ["Lab Reports", "Blood Panel", "Pathology"],
    fileName: "Coco_Renal_Panel_Jan2026.pdf",
    fileUrl: "#",
    fileType: "application/pdf",
  },
];

const isDemoUser = (user) =>
  user?.id === "demo-user-123" || user?.email?.toLowerCase() === "chandrika@example.com";

export function PetProvider({ children }) {
  const { user } = useAuth();
  const userId = user ? user.id || user.email : "guest";
  const [sortOrder, setSortOrder] = useState("desc");

  const [pets, setPets] = useState([]);
  const [activePetId, setActivePetId] = useState(null);
  const [vaccinations, setVaccinations] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [records, setRecords] = useState([]);
  const [prevUserId, setPrevUserId] = useState(null);

  if (userId !== prevUserId) {
    setPrevUserId(userId);
    if (!user) {
      setPets([]);
      setActivePetId(null);
      setVaccinations([]);
      setAppointments([]);
      setRecords([]);
    } else {
      const demo = isDemoUser(user);

      const savedPets = localStorage.getItem(`unicare_pets_${userId}`);
      let userPets = [];
      if (savedPets) {
        try {
          const parsed = JSON.parse(savedPets);
          if (Array.isArray(parsed)) {
            userPets =
              user.email !== "chandrika@example.com"
                ? parsed.filter(
                    (p) => !(p.owner === "Chandrika Sharma" && (p.name === "Bruno" || p.name === "Coco"))
                  )
                : parsed;
          }
        } catch (e) {
          console.error(e);
        }
      } else if (demo) {
        userPets = demoPets;
      }
      setPets(userPets);
      setActivePetId(userPets[0]?.id || userPets[0]?._id || null);

      const savedVacc = localStorage.getItem(`unicare_pet_vaccinations_${userId}`);
      if (savedVacc) {
        try {
          setVaccinations(JSON.parse(savedVacc));
        } catch {
          setVaccinations(demo ? defaultVaccinations : []);
        }
      } else {
        setVaccinations(demo ? defaultVaccinations : []);
      }

      const savedRec = localStorage.getItem(`unicare_pet_records_${userId}`);
      if (savedRec) {
        try {
          setRecords(JSON.parse(savedRec));
        } catch {
          setRecords(demo ? defaultPetRecords : []);
        }
      } else {
        setRecords(demo ? defaultPetRecords : []);
      }

      const savedApp = localStorage.getItem(`unicare_pet_appointments_${userId}`);
      if (savedApp) {
        try {
          setAppointments(JSON.parse(savedApp));
        } catch {
          setAppointments(demo ? defaultPetAppointments : []);
        }
      } else {
        setAppointments(demo ? defaultPetAppointments : []);
      }
    }
  }

  // Re-sync when user or sortOrder changes
  useEffect(() => {
    if (!user) return;

    let cancelled = false;
    const fetchData = async () => {
      try {
        const [petsRes, vaccRes, recRes, appRes] = await Promise.all([
          api.get("/pets"),
          api.get("/pets/vaccinations"),
          api.get(`/pets/records?sort_order=${sortOrder}`),
          api.get("/pets/appointments").catch(() => ({ data: null })),
        ]);
        if (cancelled) return;

        if (Array.isArray(petsRes.data)) {
          const mappedPets = petsRes.data.map((p) => ({ ...p, id: p._id || p.id }));
          setPets(mappedPets);
          setActivePetId((prev) =>
            mappedPets.some((p) => p.id === prev) ? prev : mappedPets[0]?.id || null
          );
        }
        if (Array.isArray(vaccRes.data)) {
          setVaccinations(
            vaccRes.data.map((v) => ({ ...v, id: v._id || v.id, petId: v.pet || v.petId }))
          );
        }
        if (Array.isArray(recRes.data)) {
          setRecords(
            recRes.data.map((r) => ({ ...r, id: r._id || r.id, petId: r.pet || r.petId }))
          );
        }
        if (Array.isArray(appRes?.data)) {
          setAppointments(
            appRes.data.map((a) => ({ ...a, id: a._id || a.id, petId: a.pet || a.petId }))
          );
        }
      } catch (error) {
        console.warn("Using local pet state:", error.message);
      }
    };
    fetchData();

    return () => {
      cancelled = true;
    };
  }, [user, userId, sortOrder]);

  useEffect(() => {
    if (user) {
      localStorage.setItem(`unicare_pets_${userId}`, JSON.stringify(pets));
    }
  }, [pets, userId, user]);

  useEffect(() => {
    if (user) {
      localStorage.setItem(`unicare_pet_vaccinations_${userId}`, JSON.stringify(vaccinations));
    }
  }, [vaccinations, userId, user]);

  useEffect(() => {
    if (user) {
      localStorage.setItem(`unicare_pet_appointments_${userId}`, JSON.stringify(appointments));
    }
  }, [appointments, userId, user]);

  useEffect(() => {
    if (user) {
      localStorage.setItem(`unicare_pet_records_${userId}`, JSON.stringify(records));
    }
  }, [records, userId, user]);

  // Extract internal clinical / vaccination date from pet document using Hybrid Engine
  const extractDateFromDocument = async (file, text) => {
    try {
      const formData = new FormData();
      if (file) formData.append("file", file);
      if (text) formData.append("text", text);

      const res = await api.post("/pets/extract-date", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 45000,
      });
      return res.data;
    } catch (err) {
      console.warn("Could not extract pet date via backend, falling back to local date:", err.message);
      return {
        date: new Date().toISOString().slice(0, 10),
        category: "Medical Documents",
        tags: ["Medical Document"],
        method: "fallback_today",
        confidence: "low",
      };
    }
  };

  const addPet = async (data) => {
    const newPet = { ...data, id: "pet-" + Date.now(), owner: user?.name || "Owner" };
    try {
      const res = await api.post("/pets", { ...data, owner: user?.name || "Owner" });
      if (res.data?._id) newPet.id = res.data._id;
    } catch (error) {
      console.warn("Added pet locally:", error.message);
    }
    setPets((items) => [...items, newPet]);
    setActivePetId(newPet.id);
  };

  const deletePet = async (petId) => {
    try {
      await api.delete(`/pets/${petId}`);
    } catch (error) {
      console.warn("Deleted pet locally:", error.message);
    }
    setPets((items) => {
      const remaining = items.filter((p) => p.id !== petId && p._id !== petId);
      setActivePetId((prev) =>
        prev === petId ? remaining[0]?.id || remaining[0]?._id || null : prev
      );
      return remaining;
    });
    setRecords((items) => items.filter((r) => r.petId !== petId && r.pet !== petId));
    setVaccinations((items) => items.filter((v) => v.petId !== petId && v.pet !== petId));
    setAppointments((items) => items.filter((a) => a.petId !== petId && a.pet !== petId));
  };

  const addVaccination = async (data) => {
    const newVacc = { ...data, id: "v-" + Date.now(), reminder: "Active" };
    try {
      const res = await api.post("/pets/vaccinations", { ...data, pet: data.petId });
      if (res.data?._id) {
        newVacc.id = res.data._id;
        newVacc.petId = res.data.pet || data.petId;
      }
    } catch (error) {
      console.warn("Added vaccination locally:", error.message);
    }
    setVaccinations((items) => [...items, newVacc]);
  };

  const addAppointment = async (data) => {
    const newApp = {
      id: "pet-app-" + Date.now(),
      reminderEnabled: true,
      reminderTime: "1 day before",
      ...data,
    };
    try {
      const res = await api.post("/pets/appointments", { ...newApp, pet: data.petId });
      if (res.data?._id) {
        newApp.id = res.data._id;
        newApp.petId = res.data.pet || data.petId;
      }
    } catch (error) {
      console.warn("Added pet appointment locally:", error.message);
    }
    setAppointments((items) => [newApp, ...items]);
  };

  const updateAppointment = async (id, data) => {
    try {
      await api.put(`/pets/appointments/${id}`, data);
    } catch (error) {
      console.warn("Updated pet appointment locally:", error.message);
    }
    setAppointments((items) =>
      items.map((item) => (item.id === id ? { ...item, ...data } : item))
    );
  };

  const deleteAppointment = async (id) => {
    try {
      await api.delete(`/pets/appointments/${id}`);
    } catch (error) {
      console.warn("Deleted pet appointment locally:", error.message);
    }
    setAppointments((items) => items.filter((item) => item.id !== id));
  };

  const addRecord = async (data) => {
    const cleanData = { ...data };
    delete cleanData.file;
    const newRecord = { ...cleanData, id: "pet-rec-" + Date.now() };
    try {
      const res = await api.post("/pets/records", {
        ...cleanData,
        pet: data.petId,
      });
      if (res.data?._id) newRecord.id = res.data._id;
    } catch (error) {
      console.warn("Added pet record locally:", error.message);
    }
    setRecords((items) => [newRecord, ...items]);
  };

  const deleteRecord = async (id) => {
    try {
      await api.delete(`/pets/records/${id}`);
    } catch (error) {
      console.warn("Deleted pet record locally:", error.message);
    }
    setRecords((items) => items.filter((r) => r.id !== id && r._id !== id));
  };

  const sortedRecords = useMemo(() => {
    return [...records].sort((a, b) => {
      const dateA = new Date(a.date || "1970-01-01").getTime();
      const dateB = new Date(b.date || "1970-01-01").getTime();
      return sortOrder === "desc" ? dateB - dateA : dateA - dateB;
    });
  }, [records, sortOrder]);

  const searchRecords = (query, category, petId) =>
    sortedRecords.filter((record) => {
      const matchPet = !petId || (record.petId || record.pet) === petId;
      const matchCat = !category || record.category === category;
      const matchQuery =
        !query ||
        record.title.toLowerCase().includes(query.toLowerCase()) ||
        (record.veterinarian && record.veterinarian.toLowerCase().includes(query.toLowerCase()));
      return matchPet && matchCat && matchQuery;
    });

  return (
    <PetContext.Provider
      value={{
        pets,
        activePetId,
        setActivePetId,
        vaccinations,
        appointments,
        records: sortedRecords,
        rawRecords: records,
        addPet,
        deletePet,
        addVaccination,
        addAppointment,
        updateAppointment,
        deleteAppointment,
        addRecord,
        deleteRecord,
        extractDateFromDocument,
        searchRecords,
        sortOrder,
        setSortOrder,
      }}
    >
      {children}
    </PetContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const usePets = () => useContext(PetContext);
